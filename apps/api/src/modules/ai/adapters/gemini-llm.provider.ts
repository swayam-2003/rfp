import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ZodTypeAny, z } from 'zod';
import { LlmJsonRequest, LlmJsonResult, LlmProvider } from '../ports/llm.provider';

class GeminiSession extends LlmProvider {
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {
    super();
  }

  async generateJson<T extends ZodTypeAny>(
    req: LlmJsonRequest<T>,
  ): Promise<LlmJsonResult<z.infer<T>>> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
    const body = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `${req.system}\n\n${req.user}\n\nRespond with valid JSON only.`,
            },
          ],
        },
      ],
      generationConfig: { responseMimeType: 'application/json' },
    };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new ServiceUnavailableException(
        `Gemini API error (${res.status}): ${text.slice(0, 200)}`,
      );
    }
    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text =
      payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '{}';
    const json = JSON.parse(text) as unknown;
    return { data: req.schema.parse(json) };
  }
}

@Injectable()
export class GeminiLlmProvider {
  withCredentials(apiKey: string, model: string): LlmProvider {
    return new GeminiSession(apiKey, model);
  }
}