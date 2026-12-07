/** Utilities for classifying transient Gemini API failures. */
export function getGeminiHttpStatus(error: unknown): number | null {
  if (!error) return null;

  const value = error as any;
  const candidates = [
    value?.status,
    value?.code,
    value?.error?.code,
    value?.response?.status,
    value?.cause?.status,
  ];

  for (const candidate of candidates) {
    const parsed = typeof candidate === 'number' ? candidate : Number(String(candidate ?? '').trim());
    if (Number.isInteger(parsed) && parsed >= 400 && parsed <= 599) return parsed;
  }

  const message = typeof value?.message === 'string' ? value.message : String(error);
  const match = message.match(/\b(408|429|500|502|503|504)\b/);
  return match ? Number(match[1]) : null;
}

export function isRetryableGeminiError(error: unknown): boolean {
  const status = getGeminiHttpStatus(error);
  return status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

/** Exponential delay with a small jitter to avoid synchronized retries. */
export function getGeminiRetryDelayMs(retryIndex: number, randomValue = Math.random()): number {
  const safeIndex = Math.max(0, Math.min(6, Math.floor(retryIndex)));
  const baseDelay = Math.min(60000, 1000 * (2 ** safeIndex));
  // Up to 25% jitter (capped at 3 seconds) prevents synchronized retries.
  const jitter = Math.max(0, Math.min(1, randomValue)) * Math.min(3000, baseDelay * 0.25);
  return Math.min(60000, Math.round(baseDelay + jitter));
}
