import test from 'node:test';
import assert from 'node:assert/strict';
import { parseShopeePrice } from '../src/utils/priceParser.ts';

test('parses Shopee k shorthand using Vietnamese decimal comma', () => {
  assert.equal(parseShopeePrice('10,0k'), 10_000);
  assert.equal(parseShopeePrice('10,5k'), 10_500);
  assert.equal(parseShopeePrice('100k+'), 100_000);
});

test('parses million shorthand', () => {
  assert.equal(parseShopeePrice('1,5tr'), 1_500_000);
  assert.equal(parseShopeePrice('2 triệu'), 2_000_000);
});

test('keeps full VND values intact', () => {
  assert.equal(parseShopeePrice('1.500đ'), 1_500);
  assert.equal(parseShopeePrice('1.500.000₫'), 1_500_000);
  assert.equal(parseShopeePrice('159000'), 159_000);
});

test('uses the first price when the export contains a range', () => {
  assert.equal(parseShopeePrice('10,0k - 80,0k'), 10_000);
  assert.equal(parseShopeePrice('10.000đ - 80.000đ'), 10_000);
});

test('returns NaN for an empty or non-price value', () => {
  assert.equal(Number.isNaN(parseShopeePrice('')), true);
  assert.equal(Number.isNaN(parseShopeePrice('Không rõ')), true);
});
