import test from "node:test";
import assert from "node:assert/strict";
import { extractShopeeImageIdsFromMarkup } from "../server/shopeeImageParser.js";

test("extracts modern Shopee PDP image_id in product_images state", () => {
  const html = `<script>window.__PAGE_STATE__ = {"data":{"product_images":{"images":[{"image_id":"vn-11134207-7ras8-mockimg01"}]}}};</script>`;
  assert.deepEqual(extractShopeeImageIdsFromMarkup(html), ["vn-11134207-7ras8-mockimg01"]);
});

test("extracts image_id from JS object literals and single quotes", () => {
  const html = `<script>const state = { product_images: { images: [{ image_id: 'vn-11134207-7ras8-mockimg02' }] } };</script>`;
  assert.deepEqual(extractShopeeImageIdsFromMarkup(html), ["vn-11134207-7ras8-mockimg02"]);
});

test("extracts escaped JSON embedded inside script strings", () => {
  const html = `<script>window.state = "{\\\"data\\\":{\\\"product_images\\\":{\\\"images\\\":[{\\\"image_id\\\":\\\"vn-11134207-7ras8-mockimg03\\\"}]}}}";</script>`;
  assert.deepEqual(extractShopeeImageIdsFromMarkup(html), ["vn-11134207-7ras8-mockimg03"]);
});

test("supports legacy item.image cover hash", () => {
  const html = `<script>const state = { item: { image: "vn-11134207-7ras8-legacycover" } };</script>`;
  assert.deepEqual(extractShopeeImageIdsFromMarkup(html), ["vn-11134207-7ras8-legacycover"]);
});

test("supports legacy images arrays and deduplicates IDs", () => {
  const html = `<script>const item = { images: ["legacy-image-hash-01", "legacy-image-hash-02"] };</script>`;
  assert.deepEqual(extractShopeeImageIdsFromMarkup(html), ["legacy-image-hash-01", "legacy-image-hash-02"]);
});

test("does not accept arbitrary URLs or too-short tokens as image IDs", () => {
  const html = `<script>{ image_id: "short", image_id: "https://example.com/a.jpg" }</script>`;
  assert.deepEqual(extractShopeeImageIdsFromMarkup(html), []);
});


test("recognizes Shopee generic storefront page title and rejects it before image parsing", async () => {
  const { isShopeeGenericLandingPage, getShopeePageTitle } = await import("../server/shopeeImageParser.js");
  const html = `<html><head><title>Shopee Việt Nam | Mua và Bán Trên Ứng Dụng Di Động Hoặc Website</title></head><body><script>const state={image_id:"unrelated-banner-id"}</script></body></html>`;
  assert.equal(getShopeePageTitle(html), "Shopee Việt Nam | Mua và Bán Trên Ứng Dụng Di Động Hoặc Website");
  assert.equal(isShopeeGenericLandingPage(html), true);
});

test("does not classify a real product title as a generic Shopee landing page", async () => {
  const { isShopeeGenericLandingPage } = await import("../server/shopeeImageParser.js");
  const html = `<html><head><title>Dép bánh mì vân nhám nam nữ, dép nữ đi trong nhà - Shopee</title></head></html>`;
  assert.equal(isShopeeGenericLandingPage(html), false);
});


test("does not reject a real product page because bundled scripts mention captcha", async () => {
  const { isShopeeVerificationPage } = await import("../server/shopeeImageParser.js");
  const html = `<html><head><title>Dép bánh mì vân nhám nam nữ - Shopee Việt Nam</title></head><body><script>const captchaLibrary = "captcha challenge handler"; const state={product_images:{images:[{image_id:"vn-11134207-7ras8-realproduct01"}]}};</script><h1>Dép bánh mì vân nhám nam nữ</h1></body></html>`;
  assert.equal(isShopeeVerificationPage(html), false);
});

test("recognizes a visible verification interstitial", async () => {
  const { isShopeeVerificationPage } = await import("../server/shopeeImageParser.js");
  const html = `<html><head><title>Security Verification</title></head><body><h1>Verify you are human</h1><p>Complete the security check to continue.</p></body></html>`;
  assert.equal(isShopeeVerificationPage(html), true);
});


test("a product page with captcha code in scripts still yields its Shopee CDN image URL", async () => {
  const { isShopeeVerificationPage, extractShopeeImageIdsFromMarkup, toShopeeCdnImageUrl } = await import("../server/shopeeImageParser.js");
  const html = `<html><head><title>Dép bánh mì vân nhám nam nữ - Shopee Việt Nam</title></head><body><script>const captchaLibrary = "captcha challenge handler"; window.__PAGE_STATE__={product_images:{images:[{image_id:"vn-11134207-7ras8-realproduct01"}]}};</script><h1>Dép bánh mì vân nhám nam nữ</h1></body></html>`;
  assert.equal(isShopeeVerificationPage(html), false);
  const imageIds = extractShopeeImageIdsFromMarkup(html);
  assert.equal(imageIds[0], "vn-11134207-7ras8-realproduct01");
  assert.equal(toShopeeCdnImageUrl(imageIds[0]), "https://down-vn.img.susercontent.com/file/vn-11134207-7ras8-realproduct01");
});

test("CDN conversion refuses non-Shopee absolute image URLs", async () => {
  const { toShopeeCdnImageUrl } = await import("../server/shopeeImageParser.js");
  assert.equal(toShopeeCdnImageUrl("https://example.com/image.jpg"), null);
});
