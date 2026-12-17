import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ZodTypeAny, z } from 'zod';
import { parseLlmJson } from '../parse-llm-json';
import { LlmJsonRequest, LlmJsonResult, LlmProvider } from '../ports/llm.provider';

export type OllamaLlmConfig = {
  baseUrl: string;
  apiKey: string;
  defaultModel: string;
  parseModel: string;
  assistantModel: string;
};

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
  if (purpose.includes('extract-reqs') || purpose.includes('extract-rfp')) {
    return 8192;
  }
  if (purpose.includes('extract')) return 4096;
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
      signal: AbortSignal.timeout(15 * 60 * 1000),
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
    let parsed: unknown = parseLlmJson(raw);
    if (Array.isArray(parsed)) parsed = { requirements: parsed };
    return { data: req.schema.parse(parsed) };
  }
}

@Injectable()
export class OllamaLlmProvider {
  withConfig(config: OllamaLlmConfig, modelOverride?: string): LlmProvider {
    return new OllamaSession(config, modelOverride);
  }
}