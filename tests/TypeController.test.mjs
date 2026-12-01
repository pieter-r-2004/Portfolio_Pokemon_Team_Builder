import assert from "node:assert/strict";
import test from "node:test";
import { TypeController } from "../src/Controllers/TypeController.js";

class TypeViewStub {
  types = null;
  message = "";
  retry = false;
  page = null;
  handlers = {};

  onSelectType(handler) { this.handlers.selectType = handler; }
  onSelectPokemon(handler) { this.handlers.selectPokemon = handler; }
  onPrevious(handler) { this.handlers.previous = handler; }
  onNext(handler) { this.handlers.next = handler; }
  onRetry(handler) { this.handlers.retry = handler; }

  renderTypes(names) { this.types = names; }
  clear() { this.message = ""; this.page = null; }

  showMessage(message, { retry = false } = {}) {
    this.message = message;
    this.retry = retry;
    this.page = null;
  }

  renderPage(browser) {
    this.message = "";
    this.page = { items: [...browser.items], page: browser.page, hasNext: browser.hasNext };
  }
}

const entries = (count) =>
  Array.from({ length: count }, (_, index) => ({ pokemon: { name: `p${index + 1}` } }));

function setup({ list, get } = {}) {
  const view = new TypeViewStub();
  const opened = [];
  const api = {
    type: {
      list: list ?? (async () => ({ results: [{ name: "fire" }, { name: "water" }] })),
      get: get ?? (async () => ({ pokemon: entries(45) })),
    },
  };
  const controller = new TypeController(api, view, { search: (name) => opened.push(name) });
  return { view, controller, opened };
}

test("loads Pokémon types into the dropdown without shadow, unknown, or stellar", async () => {
  const { view, controller } = setup({
    list: async () => ({
      results: [
        { name: "fire" }, { name: "shadow" }, { name: "water" },
        { name: "unknown" }, { name: "stellar" }, { name: "fairy" },
      ],
    }),
  });
  await controller.init();

  assert.deepEqual(view.types, ["fire", "water", "fairy"]);
  assert.equal(view.message, "");
});

test("offers a retry when the types cannot load, and retry loads them", async () => {
  let fail = true;
  const { view, controller } = setup({
    list: async () => {
      if (fail) throw new Error("offline");
      return { results: [{ name: "fire" }] };
    },
  });
  await controller.init();
  assert.equal(view.retry, true);

  fail = false;
  await view.handlers.retry();
  assert.deepEqual(view.types, ["fire"]);
});

test("shows the first 20 results, then pages with next and previous", async () => {
  const { view, controller } = setup();
  await controller.init();
  await view.handlers.selectType("fire");

  assert.equal(view.page.items.length, 20);
  assert.equal(view.page.items[0], "p1");

  view.handlers.next();
  assert.equal(view.page.items[0], "p21");
  view.handlers.previous();
  assert.equal(view.page.page, 0);
});

test("selecting another type resets to page one", async () => {
  const { view, controller } = setup();
  await controller.init();
  await view.handlers.selectType("fire");
  view.handlers.next();
  await view.handlers.selectType("water");

  assert.equal(view.page.page, 0);
});

test("shows a loading message while the type is fetched", async () => {
  let release;
  const { view, controller } = setup({
    get: () => new Promise((resolve) => { release = resolve; }),
  });
  await controller.init();
  const selecting = view.handlers.selectType("fire");

  assert.match(view.message, /laden/i);
  release({ pokemon: entries(1) });
  await selecting;
});

test("shows a message for a type without Pokémon", async () => {
  const { view, controller } = setup({ get: async () => ({ pokemon: [] }) });
  await controller.init();
  await view.handlers.selectType("shadow");

  assert.match(view.message, /geen pokémon/i);
  assert.equal(view.page, null);
});

test("offers a retry when a type cannot load", async () => {
  let fail = true;
  const { view, controller } = setup({
    get: async () => {
      if (fail) throw new Error("offline");
      return { pokemon: entries(3) };
    },
  });
  await controller.init();
  await view.handlers.selectType("fire");
  assert.equal(view.retry, true);

  fail = false;
  await view.handlers.retry();
  assert.deepEqual(view.page.items, ["p1", "p2", "p3"]);
});

test("ignores an outdated response after a newer selection", async () => {
  const pending = {};
  const { view, controller } = setup({
    get: (type) => new Promise((resolve) => { pending[type] = resolve; }),
  });
  await controller.init();
  const slow = view.handlers.selectType("fire");
  const fast = view.handlers.selectType("water");

  pending.water({ pokemon: [{ pokemon: { name: "squirtle" } }] });
  await fast;
  pending.fire({ pokemon: [{ pokemon: { name: "charmander" } }] });
  await slow;

  assert.deepEqual(view.page.items, ["squirtle"]);
  assert.equal(controller.browser.type, "water");
});

test("opens the details of a selected Pokémon", async () => {
  const { view, controller, opened } = setup();
  await controller.init();
  view.handlers.selectPokemon("charmander");

  assert.deepEqual(opened, ["charmander"]);
});
