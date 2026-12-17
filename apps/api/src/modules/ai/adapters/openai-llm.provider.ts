import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ZodTypeAny, z } from 'zod';
import { LlmJsonRequest, LlmJsonResult, LlmProvider } from '../ports/llm.provider';

class OpenAiSession extends LlmProvider {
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
      max_completion_tokens: maxCompletionTokens(req.purpose),
      temperature: req.purpose.includes('extract') ? 0 : 0.2,
      response_format: { type: 'json_object' as const },
      messages: [
        {
          role: 'system',
          content: `${req.system}\nRespond with valid JSON only, no markdown fences.`,
        },
        { role: 'user', content: req.user },
      ],
    };
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(
        req.purpose === 'health-check' ? 30_000 : 180_000,
      ),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new ServiceUnavailableException(
        `OpenAI API error (${res.status}): ${text.slice(0, 300)}`,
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

function maxCompletionTokens(purpose: string): number {
  if (purpose === 'xpedioo-assistant') return 550;
  if (purpose === 'health-check') return 128;
  if (
    purpose.includes('extract-reqs') ||
    purpose.includes('extract-rfp') ||
    purpose.includes('ingest') ||
    purpose.includes('assess')
  ) {
    return 4096;
  }
  return 2048;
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
export class OpenAiLlmProvider {
  withCredentials(apiKey: string, model: string): LlmProvider {
    return new OpenAiSession(apiKey, model);
  }
}
