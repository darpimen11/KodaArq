import test from "node:test";
import assert from "node:assert/strict";
import { STORAGE } from "../brand.js";
import {
  applyTheme,
  normalizeTheme,
  persistTheme,
  readStoredTheme,
  THEME_DARK,
  THEME_LIGHT,
} from "./theme.js";

function createStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    snapshot() {
      return Object.fromEntries(data);
    },
  };
}

function createDocument() {
  const classes = new Set(["dark"]);
  const meta = {
    content: "#0b1120",
    setAttribute(name, value) {
      if (name === "content") this.content = value;
    },
  };
  return {
    meta,
    classes,
    documentElement: {
      style: {},
      classList: {
        toggle(name, force) {
          if (force) classes.add(name);
          else classes.delete(name);
          return classes.has(name);
        },
      },
    },
    querySelector(selector) {
      return selector.includes("theme-color") ? meta : null;
    },
  };
}

test("dark is the default theme and invalid values fall back to dark", () => {
  assert.equal(readStoredTheme(createStorage()), THEME_DARK);
  assert.equal(normalizeTheme("sepia"), THEME_DARK);
  assert.equal(normalizeTheme(THEME_LIGHT), THEME_LIGHT);
});

test("stored light theme is read and persisted under the KodaArq key", () => {
  const storage = createStorage({ [STORAGE.theme]: THEME_LIGHT });
  assert.equal(readStoredTheme(storage), THEME_LIGHT);

  persistTheme(THEME_LIGHT, storage);
  assert.equal(storage.snapshot()[STORAGE.theme], THEME_LIGHT);
});

test("applyTheme toggles the root class, color scheme and theme-color metadata", () => {
  const doc = createDocument();

  applyTheme(THEME_LIGHT, doc);
  assert.equal(doc.classes.has("dark"), false);
  assert.equal(doc.documentElement.style.colorScheme, "light");
  assert.equal(doc.meta.content, "#f8fafc");

  applyTheme(THEME_DARK, doc);
  assert.equal(doc.classes.has("dark"), true);
  assert.equal(doc.documentElement.style.colorScheme, "dark");
  assert.equal(doc.meta.content, "#0b1120");
});
