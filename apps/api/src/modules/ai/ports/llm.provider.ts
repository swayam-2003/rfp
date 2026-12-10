import { z, ZodTypeAny } from 'zod';

export interface LlmJsonRequest<T extends ZodTypeAny> {
  system: string;
  user: string;
  schema: T;
  purpose: string;
  organizationId: string;
  userId?: string;
}

export interface LlmJsonResult<T> {
  data: T;
}

export abstract class LlmProvider {
  abstract generateJson<T extends ZodTypeAny>(
    req: LlmJsonRequest<T>,
  ): Promise<LlmJsonResult<z.infer<T>>>;
}