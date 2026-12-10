import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ZodTypeAny, z } from 'zod';
import { LlmJsonRequest, LlmJsonResult, LlmProvider } from '../ports/llm.provider';

class OpenRouterSession extends LlmProvider {
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {
    super();
  }

  async generateJson<T extends ZodTypeAny>(
    req: LlmJsonRequest<T>,
  ): Promise<LlmJsonResult<z.infer<T>>> {
    const body = {
      model: this.model,
      max_tokens: req.purpose === 'xpedioo-assistant' ? 400 : 1024,
      temperature: 0.2,
      response_format: { type: 'json_object' as const },
      messages: [
        {
          role: 'system',
          content: `${req.system}\nRespond with valid JSON only, no markdown fences.`,
        },
        { role: 'user', content: req.user },
      ],
    };
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${this.apiKey}`,
        'http-referer': 'http://localhost:5173',
        'x-title': 'RFP Studio',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new ServiceUnavailableException(
        `OpenRouter API error (${res.status}): ${text.slice(0, 300)}`,
      );
    }
    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw =
      payload.choices?.[0]?.message?.content?.trim() ??
      '{"text":"No response from model"}';
    const json = parseJsonPayload(raw);
    return { data: req.schema.parse(json) };
  }
}

function parseJsonPayload(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) return JSON.parse(fenced[1].trim());
    throw new Error('Model did not return valid JSON');
  }
}

@Injectable()
export class OpenRouterLlmProvider {
  withCredentials(apiKey: string, model: string): LlmProvider {
    return new OpenRouterSession(apiKey, model);
  }
}