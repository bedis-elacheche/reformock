import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

import { signWebhook, verifyWebhook } from "../../src/utils/webhook-signature.ts";

const key = crypto.randomBytes(32);
const signingKey = key.toString("base64");
const payload = JSON.stringify({ flowId: "abc", flowType: "SupplierInvoice" });
const now = 1_800_000_000;

function signed(timestamp = now) {
  return {
    payload,
    signature: signWebhook(payload, timestamp, key),
    timestamp: String(timestamp),
    signingKey,
    now,
  };
}

test("verifyWebhook accepts a valid signature", () => {
  assert.equal(verifyWebhook(signed()), true);
});

test("verifyWebhook rejects a wrong signature", () => {
  const other = crypto.randomBytes(32);
  assert.equal(verifyWebhook({ ...signed(), signature: signWebhook(payload, now, other) }), false);
  assert.equal(verifyWebhook({ ...signed(), signature: "not-a-signature" }), false);
  assert.equal(verifyWebhook({ ...signed(), signature: undefined }), false);
});

test("verifyWebhook rejects a tampered body", () => {
  assert.equal(verifyWebhook({ ...signed(), payload: payload.replace("abc", "abd") }), false);
});

test("verifyWebhook rejects a signature replayed with another timestamp", () => {
  const original = signed(now - 10);
  assert.equal(verifyWebhook({ ...original, timestamp: String(now) }), false);
});

test("verifyWebhook rejects a stale or future timestamp", () => {
  assert.equal(verifyWebhook(signed(now - 301)), false);
  assert.equal(verifyWebhook(signed(now + 301)), false);
  assert.equal(verifyWebhook(signed(now - 300)), true);
  assert.equal(verifyWebhook({ ...signed(now - 60), toleranceSeconds: 30 }), false);
});

test("verifyWebhook rejects a missing or malformed timestamp", () => {
  assert.equal(verifyWebhook({ ...signed(), timestamp: undefined }), false);
  assert.equal(verifyWebhook({ ...signed(), timestamp: "12abc" }), false);
  assert.equal(verifyWebhook({ ...signed(), timestamp: "" }), false);
});

test("verifyWebhook fails closed on an invalid tolerance or clock", () => {
  assert.equal(verifyWebhook({ ...signed(), toleranceSeconds: Number.NaN }), false);
  assert.equal(verifyWebhook({ ...signed(), toleranceSeconds: -1 }), false);
  assert.equal(verifyWebhook({ ...signed(), now: Number.NaN }), false);
});
