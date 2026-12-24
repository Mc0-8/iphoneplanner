import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { checkAnswer, splitCards, joinCards } from '../js/notes-format.js';
import { parseQuickAdd } from '../js/parse.js';

test('typed quiz answers', () => {
  const cases = [
    // numbers and maths signs must match
    ['3', '-3', 'wrong'], ['x+1', 'x-1', 'wrong'], ['20000', '10000', 'wrong'], ['12y+10', '12x+10', 'wrong'], ['=', '≠', 'wrong'],
    ['1067 battle of hastings', '1066 battle of hastings', 'wrong'],
    ['+', '+', 'right'], ['∅', '∅', 'right'], ['−3', '-3', 'right'], ['X + 1', 'x+1', 'right'], ['1914.', '1914', 'right'], ['5cm', '5 cm', 'right'],
    // words stay forgiving
    ['cafe', 'Café', 'right'], ['mitochondria', 'The mitochondria', 'right'], ['well known', 'well-known', 'right'],
    ['mitocondria', 'mitochondria', 'close'], ['the revolucion of 1789', 'The Revolution of 1789', 'close'],
    ['Lyon', 'Paris', 'wrong'], ['', 'Paris', 'wrong'], ['', '+', 'wrong'],
  ];
  for (const [typed, answer, want] of cases) assert.equal(checkAnswer(typed, answer), want, `"${typed}" for "${answer}"`);
});

test('a note keeps its text and cards', () => {
  const text = 'Body\n\nQ: One?\nA: Yes\n\nC: The capital is {Paris}';
  const { body, cards } = splitCards(text);
  assert.equal(joinCards(body, cards), text);
});

test('quick add leaves ordinary words alone', () => {
  assert.deepEqual(parseQuickAdd('java constructor homework').fields, {});
  assert.equal(parseQuickAdd('essay 2h').fields.duration, 120);
});

test('the offline cache is never changed between releases', async () => {
  const on = {}, puts = [], deleted = [];
  const cache = { match: async () => undefined, put: (r) => puts.push(r) };
  const caches = { open: async () => cache, keys: async () => ['planner-v1', 'another-app'], delete: async (k) => deleted.push(k) };
  vm.runInNewContext(await readFile(new URL('../sw.js', import.meta.url), 'utf8'), {
    self: { addEventListener: (type, fn) => { on[type] = fn; }, clients: { claim() {} } },
    caches, URL, location: { origin: 'https://x.test' }, fetch: async () => ({ ok: true, clone: () => ({}) }),
  });
  let work;
  on.fetch({ request: { method: 'GET', url: 'https://x.test/js/app.js' }, respondWith: (p) => { work = p; } });
  await work;
  assert.deepEqual(puts, []);
  on.activate({ waitUntil: (p) => { work = p; } });
  await work;
  assert.deepEqual(deleted, ['planner-v1'], 'other apps on the same address keep their cache');
});
