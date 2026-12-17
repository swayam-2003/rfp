export function ollamaNativeBase(openAiBaseUrl: string): string {
  return openAiBaseUrl.replace(/\/v1\/?$/, '').replace(/\/$/, '');
}

export async function listOllamaModelNames(nativeBase: string): Promise<string[]> {
  const res = await fetch(`${nativeBase}/api/tags`, {
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) return [];
  const payload = (await res.json()) as {
    models?: Array<{ name?: string; model?: string }>;
  };
  return (payload.models ?? [])
    .map((m) => m.name || m.model || '')
    .filter(Boolean);
}

/** Prefer requested name; else same family; else first installed instruct model. */
export function pickInstalledOllamaModel(
  wanted: string,
  installed: string[],
): string {
  if (!wanted) return installed[0] ?? wanted;
  if (installed.includes(wanted)) return wanted;
  const noTag = wanted.split(':')[0];
  const family = installed.find((n) => n === noTag || n.startsWith(`${noTag}:`));
  if (family) return family;
  const instruct = installed.find((n) => /instruct|qwen2\.5:7b/i.test(n));
  return instruct ?? installed[0] ?? wanted;
}

export async function ollamaChatJson(input: {
  nativeBase: string;
  model: string;
  system: string;
  user: string;
  numPredict: number;
  temperature?: number;
}): Promise<string> {
  const res = await fetch(`${input.nativeBase}/api/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    signal: AbortSignal.timeout(15 * 60 * 1000),
    body: JSON.stringify({
      model: input.model,
      stream: false,
      format: 'json',
      options: {
        temperature: input.temperature ?? 0,
        num_predict: input.numPredict,
      },
      messages: [
        { role: 'system', content: input.system },
        { role: 'user', content: input.user },
      ],
    }),
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`OLLAMA_${res.status}:${text.slice(0, 400)}`);
    (err as Error & { status: number }).status = res.status;
    throw err;
  }
  const payload = JSON.parse(text) as { message?: { content?: string } };
  return payload.message?.content?.trim() ?? text;
}