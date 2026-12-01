import assert from "node:assert/strict";
import test from "node:test";
import { TypeBrowser } from "../src/Models/TypeBrowser.js";

const names = (count) => Array.from({ length: count }, (_, index) => `pokemon-${index + 1}`);

test("shows at most 20 names per page", () => {
  const browser = new TypeBrowser();
  browser.setType("fire", names(45));

  assert.equal(browser.items.length, 20);
  assert.equal(browser.pageCount, 3);
  browser.next();
  browser.next();
  assert.deepEqual(browser.items, names(45).slice(40));
});

test("has no previous page on the first page and no next page on the last", () => {
  const browser = new TypeBrowser();
  browser.setType("fire", names(21));

  assert.equal(browser.hasPrevious, false);
  assert.equal(browser.hasNext, true);
  browser.next();
  assert.equal(browser.hasPrevious, true);
  assert.equal(browser.hasNext, false);
});

test("next and previous stay inside the page range", () => {
  const browser = new TypeBrowser();
  browser.setType("fire", names(5));

  browser.previous();
  browser.next();
  assert.equal(browser.page, 0);
});

test("setting a new type goes back to page one", () => {
  const browser = new TypeBrowser();
  browser.setType("fire", names(60));
  browser.next();
  browser.setType("water", names(60));

  assert.equal(browser.page, 0);
});

test("an empty type has no pages", () => {
  const browser = new TypeBrowser();
  browser.setType("shadow", []);

  assert.equal(browser.pageCount, 0);
  assert.equal(browser.hasNext, false);
  assert.deepEqual(browser.items, []);
});
