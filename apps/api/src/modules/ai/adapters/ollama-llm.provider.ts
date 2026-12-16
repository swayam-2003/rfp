import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ZodTypeAny, z } from 'zod';
import { LlmJsonRequest, LlmJsonResult, LlmProvider } from '../ports/llm.provider';

export type OllamaLlmConfig = {
  baseUrl: string;
  apiKey: string;
  defaultModel: string;
  parseModel: string;
  assistantModel: string;
};

function parseJsonPayload(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) return JSON.parse(fenced[1].trim());
    throw new Error('Model did not return valid JSON');
  }
}

function modelForPurpose(config: OllamaLlmConfig, purpose: string): string {
  if (purpose === 'xpedioo-assistant') return config.assistantModel;
  if (
    purpose.includes('extract') ||
    purpose.includes('assess') ||
    purpose.includes('draft-requirement') ||
    purpose.includes('ingest')
  ) {
    return config.parseModel;
  }
  return config.defaultModel;
}

function maxTokensForPurpose(purpose: string): number {
  if (purpose === 'xpedioo-assistant') return 550;
  if (purpose === 'health-check') return 128;
  return 2048;
}

class OllamaSession extends LlmProvider {
  constructor(
    private readonly config: OllamaLlmConfig,
    private readonly modelOverride?: string,
  ) {
    super();
  }

  async generateJson<T extends ZodTypeAny>(
    req: LlmJsonRequest<T>,
  ): Promise<LlmJsonResult<z.infer<T>>> {
    const model =
      this.modelOverride ?? modelForPurpose(this.config, req.purpose);
    const url = `${this.config.baseUrl.replace(/\/$/, '')}/chat/completions`;
    const body = {
      model,
      max_tokens: maxTokensForPurpose(req.purpose),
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
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new ServiceUnavailableException(
        `Ollama API error (${res.status}): ${text.slice(0, 300)}`,
      );
    }
    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw =
      payload.choices?.[0]?.message?.content?.trim() ??
      '{"text":"No response from model"}';
    return { data: req.schema.parse(parseJsonPayload(raw)) };
  }
}

@Injectable()
export class OllamaLlmProvider {
  withConfig(config: OllamaLlmConfig, modelOverride?: string): LlmProvider {
    return new OllamaSession(config, modelOverride);
  }
}