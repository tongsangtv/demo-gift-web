/** Parse JSON returned by Gemini without silently repairing or inventing missing text. */
export class GeminiInvalidOutputError extends Error {
  readonly code = "GEMINI_INVALID_OUTPUT";
  readonly retryable = true;

  constructor(message: string) {
    super(message);
    this.name = "GeminiInvalidOutputError";
  }
}

export function getGeminiFinishReason(response: unknown): string | null {
  const value = response as any;
  const reason = value?.candidates?.[0]?.finishReason;
  return typeof reason === "string" ? reason.toUpperCase() : null;
}

/**
 * Extract the first complete JSON object/array from a model response.
 * A quote/brace-aware scan avoids truncating JSON at braces inside strings.
 * Incomplete output is rejected so partial metadata is never saved.
 */
export function cleanJsonOutput(raw: string): any {
  if (typeof raw !== "string" || !raw.trim()) {
    throw new GeminiInvalidOutputError("Gemini trả về nội dung JSON rỗng.");
  }

  let cleaned = raw.replace(/^\uFEFF/, "").trim();
  cleaned = cleaned
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();

  const start = cleaned.search(/[\[{]/);
  if (start < 0) {
    throw new GeminiInvalidOutputError("Gemini không trả về object/array JSON.");
  }

  const stack: string[] = [];
  let inString = false;
  let escaped = false;

  for (let index = start; index < cleaned.length; index += 1) {
    const char = cleaned[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "{" || char === "[") {
      stack.push(char);
      continue;
    }
    if (char === "}" || char === "]") {
      const opening = stack.pop();
      if ((char === "}" && opening !== "{") || (char === "]" && opening !== "[")) {
        throw new GeminiInvalidOutputError("Gemini trả về JSON có dấu ngoặc không khớp.");
      }
      if (stack.length === 0) {
        const candidate = cleaned.slice(start, index + 1);
        try {
          return JSON.parse(candidate);
        } catch (error: any) {
          throw new GeminiInvalidOutputError(
            `Gemini trả về JSON sai định dạng: ${error?.message || "không thể phân tích JSON"}`,
          );
        }
      }
    }
  }

  throw new GeminiInvalidOutputError(
    "Phản hồi JSON từ Gemini chưa hoàn tất (có thể bị cắt giữa chừng); chưa lưu metadata nào.",
  );
}
