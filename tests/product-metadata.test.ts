import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildShopeeGiftMetadata,
  inferGiftCategory,
  inferGiftPersonalities,
} from '../src/utils/productMetadata.ts';

test('classifies products using title clues before a broad imported category', () => {
  assert.equal(inferGiftCategory('Bộ nến thơm tinh dầu', 'Quà tặng khác'), 'wellness');
  assert.equal(inferGiftCategory('Bộ boardgame chơi nhóm', 'Nghệ thuật & Handmade'), 'books_chill');
  assert.equal(inferGiftCategory('Máy in ảnh mini', 'Quà tặng khác'), 'tech');
});

test('assigns different personality suggestions across distinct product groups', () => {
  const candleTraits = inferGiftPersonalities('Bộ nến thơm tinh dầu', 'wellness');
  const boardGameTraits = inferGiftPersonalities('Bộ boardgame chơi nhóm', 'books_chill');
  const sportTraits = inferGiftPersonalities('Bình nước thể thao dã ngoại', 'sports');

  assert.ok(candleTraits.includes('homebody'));
  assert.ok(boardGameTraits.includes('extrovert'));
  assert.ok(sportTraits.includes('adventurous'));
  assert.notDeepEqual(candleTraits, boardGameTraits);
});

test('does not invent a personality match when the product has no classifiable clues', () => {
  assert.deepEqual(inferGiftPersonalities('Sản phẩm mã XZ-401', 'other'), []);
});

test('generates product-specific detail text and distinct relationship guidance', () => {
  const candle = buildShopeeGiftMetadata({ title: 'Bộ nến thơm tinh dầu', categoryName: 'Quà tặng khác' }, 'https://shopee.vn/product/1/2');
  const boardGame = buildShopeeGiftMetadata({ title: 'Bộ boardgame chơi nhóm', categoryName: 'Quà tặng khác' });

  assert.match(candle.whyItFits, /Bộ nến thơm tinh dầu/);
  assert.match(boardGame.whyItFits, /Bộ boardgame chơi nhóm/);
  assert.notEqual(candle.categoryName, boardGame.categoryName);
  assert.notEqual(candle.presentationTip, boardGame.presentationTip);
  assert.notEqual(candle.shoppingAdvice, boardGame.shoppingAdvice);
  assert.notEqual(candle.relationshipFit.lover, candle.relationshipFit.family);
  assert.ok(candle.personalities.includes('homebody'));
});
