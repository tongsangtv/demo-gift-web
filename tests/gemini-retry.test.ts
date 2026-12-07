import test from 'node:test';
import assert from 'node:assert/strict';
import { getGeminiHttpStatus, getGeminiRetryDelayMs, isRetryableGeminiError } from '../src/utils/geminiRetry.ts';

test('recognizes Gemini 503 errors from SDK status and nested JSON messages', () => {
  assert.equal(getGeminiHttpStatus({ status: 503 }), 503);
  assert.equal(getGeminiHttpStatus(new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}')), 503);
  assert.equal(isRetryableGeminiError(new Error('503 UNAVAILABLE')), true);
});

test('does not retry non-transient client errors', () => {
  assert.equal(getGeminiHttpStatus({ status: 400 }), 400);
  assert.equal(isRetryableGeminiError({ status: 400 }), false);
  assert.equal(isRetryableGeminiError({ status: 403 }), false);
});

test('uses increasing retry delays with bounded jitter', () => {
  assert.equal(getGeminiRetryDelayMs(0, 0), 1000);
  assert.equal(getGeminiRetryDelayMs(1, 1), 2500);
  assert.equal(getGeminiRetryDelayMs(2, 0), 4000);
  assert.equal(getGeminiRetryDelayMs(3, 1), 10000);
  assert.equal(getGeminiRetryDelayMs(6, 1), 60000);
});
