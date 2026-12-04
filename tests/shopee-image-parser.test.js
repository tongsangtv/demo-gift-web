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
