import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ZodTypeAny, z } from 'zod';
import { parseLlmJson } from '../parse-llm-json';
import { LlmJsonRequest, LlmJsonResult, LlmProvider } from '../ports/llm.provider';
import {
  listOllamaModelNames,
  ollamaChatJson,
  ollamaNativeBase,
  pickInstalledOllamaModel,
} from './ollama-native';

export type OllamaLlmConfig = {
  baseUrl: string;
  apiKey: string;
  defaultModel: string;
  parseModel: string;
  assistantModel: string;
  temperature: number;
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
  if (
    purpose.includes('extract-reqs') ||
    purpose.includes('extract-rfp') ||
    purpose.includes('assess')
  ) {
    return 4096;
  }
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
    const native = ollamaNativeBase(this.config.baseUrl);
    const wanted =
      this.modelOverride ?? modelForPurpose(this.config, req.purpose);
    const installed = await listOllamaModelNames(native);
    if (!installed.length) {
      throw new ServiceUnavailableException(
        'Ollama is running but has no models. In PowerShell: ollama list — if empty, OLLAMA_MODELS points at the wrong folder (use %USERPROFILE%\\.ollama\\models).',
      );
    }
    const model = pickInstalledOllamaModel(wanted, installed);
    if (installed.length && !installed.includes(wanted) && model !== wanted) {
      console.warn(`[ollama] ${wanted} missing; using ${model}`);
    }
    const raw = await this.chat(native, model, req, installed);
    let parsed: unknown = parseLlmJson(raw);
    if (Array.isArray(parsed)) parsed = { requirements: parsed };
    return { data: req.schema.parse(parsed) };
  }

  private async chat(
    native: string,
    model: string,
    req: LlmJsonRequest<ZodTypeAny>,
    installed: string[],
  ): Promise<string> {
    try {
      return await ollamaChatJson({
        nativeBase: native,
        model,
        system: `${req.system}\nRespond with valid JSON only.`,
        user: req.user,
        numPredict: maxTokensForPurpose(req.purpose),
        temperature: this.config.temperature,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      const fallback = pickInstalledOllamaModel(
        this.config.defaultModel,
        installed.filter((n) => n !== model),
      );
      if (msg.includes('OLLAMA_404') && fallback && fallback !== model) {
        return ollamaChatJson({
          nativeBase: native,
          model: fallback,
          system: `${req.system}\nRespond with valid JSON only.`,
          user: req.user,
          numPredict: maxTokensForPurpose(req.purpose),
          temperature: this.config.temperature,
        });
      }
      throw new ServiceUnavailableException(
        msg.startsWith('OLLAMA_')
          ? `Ollama ${msg.replace('OLLAMA_', '')}`
          : `Ollama failed: ${msg.slice(0, 280)}`,
      );
    }
  }
}

@Injectable()
export class OllamaLlmProvider {
  withConfig(config: OllamaLlmConfig, modelOverride?: string): LlmProvider {
    return new OllamaSession(config, modelOverride);
  }
}