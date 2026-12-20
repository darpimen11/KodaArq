import test from "node:test";
import assert from "node:assert/strict";
import { LEGACY_STORAGE, STORAGE, migrateLegacyStorage } from "./brand.js";

function createMemoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    key(index) {
      return [...data.keys()][index] ?? null;
    },
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    },
    snapshot() {
      return Object.fromEntries(data);
    },
  };
}

function createCookieDocument(initial = {}) {
  const cookies = new Map(Object.entries(initial));
  return {
    get cookie() {
      return [...cookies.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
    },
    set cookie(raw) {
      const [pair, ...attributes] = String(raw).split(";").map((part) => part.trim());
      const index = pair.indexOf("=");
      if (index === -1) return;
      const name = pair.slice(0, index);
      const value = pair.slice(index + 1);
      const expired = attributes.some((attr) => /^max-age=0$/i.test(attr));
      if (expired) cookies.delete(name);
      else cookies.set(name, value);
    },
    snapshot() {
      return Object.fromEntries(cookies);
    },
  };
}

test("legacy storage keys migrate to KodaArq keys and legacy keys are removed", () => {
  const storage = createMemoryStorage({
    [LEGACY_STORAGE.lang]: "pt",
    [LEGACY_STORAGE.usage]: '{"count":1,"lastReset":123}',
    [LEGACY_STORAGE.history]: '[{"url":"https://github.com/a/b"}]',
    [LEGACY_STORAGE.lastUserRequest]: "456",
    cache_a_b_en: '{"analysis":"old"}',
    unrelated: "keep",
  });

  migrateLegacyStorage(storage, null);

  assert.equal(storage.getItem(STORAGE.lang), "pt");
  assert.equal(storage.getItem(STORAGE.usage), '{"count":1,"lastReset":123}');
  assert.equal(storage.getItem(STORAGE.history), '[{"url":"https://github.com/a/b"}]');
  assert.equal(storage.getItem(STORAGE.lastUserRequest), "456");
  assert.equal(storage.getItem(LEGACY_STORAGE.lang), null);
  assert.equal(storage.getItem(LEGACY_STORAGE.usage), null);
  assert.equal(storage.getItem("cache_a_b_en"), null);
  assert.equal(storage.getItem("unrelated"), "keep");
});

test("existing KodaArq values win and migration is idempotent", () => {
  const storage = createMemoryStorage({
    [STORAGE.lang]: "en",
    [LEGACY_STORAGE.lang]: "pt",
    [LEGACY_STORAGE.userProvider]: "openrouter",
  });

  migrateLegacyStorage(storage, null);
  migrateLegacyStorage(storage, null);

  assert.equal(storage.getItem(STORAGE.lang), "en");
  assert.equal(storage.getItem(STORAGE.userProvider), "openrouter");
  assert.equal(storage.getItem(LEGACY_STORAGE.lang), null);
});

test("legacy usage cookie migrates to KodaArq cookie and is cleared", () => {
  const document = createCookieDocument({
    [LEGACY_STORAGE.usageCookie]: encodeURIComponent('{"count":0}'),
  });

  migrateLegacyStorage(null, document);

  assert.equal(document.snapshot()[STORAGE.usageCookie], encodeURIComponent('{"count":0}'));
  assert.equal(document.snapshot()[LEGACY_STORAGE.usageCookie], undefined);
});
