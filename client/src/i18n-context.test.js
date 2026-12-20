import test from "node:test";
import assert from "node:assert/strict";
import { translations } from "./i18n-context.js";

test("English and Portuguese translation keys stay in parity", () => {
  const en = Object.keys(translations.en).sort();
  const pt = Object.keys(translations.pt).sort();
  assert.deepEqual(pt, en);
});

test("all translation values are non-empty strings", () => {
  for (const [lang, entries] of Object.entries(translations)) {
    for (const [key, value] of Object.entries(entries)) {
      assert.equal(typeof value, "string", `${lang}.${key} must be a string`);
      assert.ok(value.trim().length > 0, `${lang}.${key} must not be empty`);
    }
  }
});
