import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanJsonOutput, getGeminiFinishReason, GeminiInvalidOutputError } from '../src/utils/geminiJson.ts';

test('parses a JSON object returned in a markdown code fence', () => {
  const parsed = cleanJsonOutput('```json\n{"products":[{"productId":"p1","whyItFits":"Có chi tiết riêng."}]}\n```');
  assert.equal(parsed.products[0].productId, 'p1');
});

test('extracts the first complete JSON object when harmless text surrounds it', () => {
  const parsed = cleanJsonOutput('Kết quả:\n{"ok":true,"text":"có { dấu ngoặc } trong chuỗi"}\nHoàn tất');
  assert.equal(parsed.ok, true);
  assert.equal(parsed.text, 'có { dấu ngoặc } trong chuỗi');
});

test('rejects truncated unterminated strings without returning partial JSON', () => {
  assert.throws(
    () => cleanJsonOutput('{"products":[{"productId":"p1","shortDesc":"đoạn văn chưa đóng}'),
    (error: unknown) => error instanceof GeminiInvalidOutputError && /chưa hoàn tất/.test(error.message),
  );
});

test('rejects mismatched brackets as an invalid model response', () => {
  assert.throws(
    () => cleanJsonOutput('{"products":]}'),
    (error: unknown) => error instanceof GeminiInvalidOutputError,
  );
});

test('reads Gemini MAX_TOKENS finish reason from candidate metadata', () => {
  assert.equal(getGeminiFinishReason({ candidates: [{ finishReason: 'MAX_TOKENS' }] }), 'MAX_TOKENS');
  assert.equal(getGeminiFinishReason({ candidates: [{ finishReason: 'STOP' }] }), 'STOP');
  assert.equal(getGeminiFinishReason({ candidates: [] }), null);
});
