import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildShopeeGiftMetadata,
  inferGiftCategory,
  inferGiftPersonalities,
  normalizeAIProductMetadata,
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


test('accepts well-formed Gemini metadata and keeps only supported personality labels', () => {
  const metadata = normalizeAIProductMetadata({
    version: 1,
    provider: 'gemini',
    category: 'tech',
    categoryName: 'Công nghệ & Tiện ích',
    relationships: ['lover', 'coworker'],
    relationshipFit: {
      lover: 'Món đồ này có thể gắn với sở thích công nghệ chung của hai người.',
      coworker: 'Có thể phù hợp làm quà nhỏ cho đồng nghiệp thường sử dụng phụ kiện công nghệ.',
    },
    personalities: ['practical', 'made_up'],
    personalityFitAdvice: {
      practical: 'Tính hữu dụng của món đồ phù hợp với người ưu tiên công cụ hỗ trợ công việc hằng ngày.',
    },
    occasions: ['birthday', 'invalid'],
    shortDesc: 'Một phụ kiện công nghệ nhỏ gọn với công dụng cần được đối chiếu trên trang bán hàng.',
    whyItFits: 'Sản phẩm này phù hợp hơn với người đang có nhu cầu cụ thể về nhóm phụ kiện công nghệ này.',
    presentationTip: 'Có thể đặt sản phẩm cùng một tấm thiệp nêu rõ tình huống sử dụng mà bạn nghĩ người nhận đang cần.',
    shoppingAdvice: 'Đối chiếu phiên bản, khả năng tương thích và thông tin phụ kiện thực tế trước khi đặt mua.',
    tags: ['phụ kiện công nghệ'],
  });

  assert.ok(metadata);
  assert.deepEqual(metadata?.personalities, ['practical']);
  assert.deepEqual(metadata?.relationships, ['lover', 'coworker']);
  assert.deepEqual(metadata?.occasions, ['birthday']);
});

test('rejects incomplete Gemini metadata instead of showing generic empty sections', () => {
  assert.equal(normalizeAIProductMetadata({ version: 1, provider: 'gemini', category: 'other' }), null);
});
