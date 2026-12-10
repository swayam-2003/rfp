import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ZodTypeAny, z } from 'zod';
import { LlmJsonRequest, LlmJsonResult, LlmProvider } from '../ports/llm.provider';

class AnthropicSession extends LlmProvider {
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
      max_tokens: 4096,
      system: `${req.system}\nRespond with valid JSON only, no markdown.`,
      messages: [{ role: 'user', content: req.user }],
    };
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new ServiceUnavailableException(
        `Anthropic API error (${res.status}): ${text.slice(0, 200)}`,
      );
    }
    const payload = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    const text =
      payload.content?.find((c) => c.type === 'text')?.text?.trim() ?? '{}';
    const json = JSON.parse(text) as unknown;
    return { data: req.schema.parse(json) };
  }
}

@Injectable()
export class AnthropicLlmProvider {
  withCredentials(apiKey: string, model: string): LlmProvider {
    return new AnthropicSession(apiKey, model);
  }
}