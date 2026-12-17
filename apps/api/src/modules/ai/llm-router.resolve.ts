import type { AiProviderId } from '../users/user-ai.types';
import type { ResolvedUserAiCredentials } from '../users/user-ai.service';

export function userOverridesOrgLlm(
  orgProvider: AiProviderId,
  creds: ResolvedUserAiCredentials,
): boolean {
  if (orgProvider === 'fake' || orgProvider === 'ollama') return false;
  return (
    creds.provider === orgProvider && Boolean(creds.apiKey?.trim())
  );
}

export function userFallbackLlm(
  creds: ResolvedUserAiCredentials,
): boolean {
  return (
    creds.provider !== 'fake' &&
    creds.provider !== 'ollama' &&
    Boolean(creds.apiKey?.trim())
  );
}