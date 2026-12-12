import test from 'node:test'; import assert from 'node:assert/strict';
import { start, step, push, solve, won, water, DIRS } from '../src/rules.js'; import { LEVELS, CHAPTERS } from '../src/levels.js';
const play = (lv, path) => { let [L, s] = start({ name: 't', ...lv }); for (const d of path) { s = step(L, s, d); if (!s) return [L, null]; } return [L, s]; };

test('every level can be solved, and par is the fewest moves possible', () => {
  assert.equal(LEVELS.length, 30); assert.equal(new Set(LEVELS.map((l) => l.name)).size, 30); assert.equal(CHAPTERS.length, 4);
  for (const lv of LEVELS) { const [L, s] = start(lv), r = solve(L, s); assert.equal(r.path?.length, lv.par, lv.name); let q = s; for (const d of r.path) q = step(L, q, d); assert.ok(won(L, q), lv.name); }
});
test('no level starts with ground that breaks the rules', () => {
  for (const lv of LEVELS) { const [L, s] = start(lv); assert.ok(L.h[L.nest] >= Math.max(...L.tide), lv.name + ': the nest must never flood'); for (const p of [...s.rocks, ...s.rafts]) assert.ok(!L.cockles.includes(p) && p !== L.nest); }
});
test('the bird cannot end a turn under water', () => {
  assert.equal(play({ tide: [0, 1], map: ['2n 0 0c'] }, ['right'])[1], null);
  assert.ok(play({ tide: [0, 1], map: ['2n 0 0c'] }, ['wait', 'right'])[1]);
});
test('a rock slides on level ground, fills a lower cell, and never climbs', () => {
  assert.deepEqual(play({ tide: [0], map: ['1n 1o 1 1c'] }, ['right'])[1].rocks, [2]);
  const [, s] = play({ tide: [0], map: ['1n 1o ~ 1c'] }, ['right']); assert.equal(s.h[2], 0); assert.deepEqual(s.rocks, [-1]);
  assert.equal(play({ tide: [0], map: ['1n 1o 2 1c'] }, ['right'])[1], null);
  assert.equal(play({ tide: [0], map: ['1n 1o 1o 1c'] }, ['right'])[1], null);
  assert.equal(play({ tide: [0], map: ['1n 1o 1c'] }, ['right'])[1], null, 'rocks must not cover a cockle');
});
test('rafts ride up on a rising tide, down on a falling one, and carry the bird', () => {
  const lv = { tide: [0, 1, 2, 1], map: ['3 3c', '~ 3', '~ 3', '3n 3', '~r 3'] };
  const [L, s] = start(lv); const a = step(L, s, 'down'); assert.equal(a.rafts[0], 8, 'blocked by the shore above'); assert.equal(a.p, 8);
  const t = { tide: [0, 1, 2, 1], map: ['3 3c', '~ 3', '~ 3', '~r 3n'] }; let [M, q] = start(t);
  q = step(M, q, 'left'); assert.deepEqual([q.p, q.rafts[0]], [4, 4]); q = step(M, q, 'wait'); assert.deepEqual([q.p, q.rafts[0]], [2, 2]); q = step(M, q, 'wait'); assert.equal(q.p, 4);
});
test('a raft that is aground stays put', () => { const [L, s] = start({ name: 't', tide: [0, 1], map: ['1 1', '1r 1n', '1 1c'] }); assert.deepEqual(step(L, s, 'wait').rafts, [2]); });
test('states are never changed in place, so undo is safe', () => {
  for (const lv of LEVELS) { const [L, s] = start(lv), before = JSON.stringify([s, [...s.h]]); for (const d in DIRS) step(L, s, d); assert.equal(JSON.stringify([s, [...s.h]]), before); }
});
test('the tide repeats', () => { const [L] = start(LEVELS[4]); assert.equal(water(L, 0), water(L, 3)); });
test('rock and raft levels need their rocks and rafts', () => {
  LEVELS.forEach((lv, i) => { for (const c of ['o', 'r']) { if (!lv.map.some((r) => r.includes(c))) continue; const bare = { ...lv, map: lv.map.map((r) => r.replaceAll(c, '')) }; assert.equal(solve(...start(bare)).path, null, `${i + 1} ${lv.name} can be won without ${c}`); } });
});
test('a rock that can move is told apart from a move the tide forbids', () => {
  let [L, s] = start(LEVELS[29]); s = step(L, s, 'down'); assert.equal(step(L, s, 'down'), null); assert.ok(push(L, s, s.p + L.w, 0, 1), 'the rock itself is free');
});
