// The whole rulebook, with no drawing in it. The game, the solver and the tests all use this file.
//
// Every turn the bird steps one cell (or waits) and the tide moves to its next level.
//  - Ground of height h is dry when the water level is h or lower. The bird must end the turn dry or on a raft.
//  - A rock slides along level ground. Pushed over an edge, it drops in and raises that cell by one.
//  - A raft that is afloat drifts one cell up the map when the tide rises and one cell down when it falls.
//  - Pick up every cockle, then get back to the nest.

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0], wait: [0, 0] };
export const DEEP = -1;

// A level row is cells separated by spaces. Each cell is a height (~ 0 1 2 3) and an optional thing on it:
// n nest, c cockle, o rock, r raft.
// Returns [level facts that never change, starting state].
export function start(level) {
  const rows = level.map.map((r) => r.trim().split(/\s+/));
  const w = rows[0].length, d = rows.length;
  const h = new Int8Array(w * d), cockles = [], rocks = [], rafts = [];
  let nest = -1;
  rows.forEach((row, y) => {
    if (row.length !== w) throw new Error(`${level.name}: row ${y} has ${row.length} cells, expected ${w}`);
    row.forEach((cell, x) => {
      const i = y * w + x;
      h[i] = cell[0] === '~' ? DEEP : Number(cell[0]);
      const thing = cell[1];
      if (thing === 'n') nest = i;
      else if (thing === 'c') cockles.push(i);
      else if (thing === 'o') rocks.push(i);
      else if (thing === 'r') rafts.push(i);
      else if (thing) throw new Error(`${level.name}: unknown thing "${thing}"`);
    });
  });
  if (nest < 0) throw new Error(`${level.name}: no nest`);
  const L = { name: level.name, w, d, h, nest, cockles, tide: level.tide };
  return [L, { p: nest, t: 0, got: 0, rocks, rafts, h }];
}

export const water = (L, t) => L.tide[t % L.tide.length];

function shift(L, i, dx, dy) {
  const x = (i % L.w) + dx, y = Math.floor(i / L.w) + dy;
  return x < 0 || y < 0 || x >= L.w || y >= L.d ? -1 : y * L.w + x;
}

// Pushes the rock at cell `to`. Returns the new rocks and ground, or null when it will not budge.
// A rock that has dropped in is recorded as -1.
export function push(L, s, to, dx, dy) {
  const { rocks, rafts, h } = s, k = rocks.indexOf(to), m = shift(L, to, dx, dy);
  if (m < 0 || rocks.includes(m) || rafts.includes(m) || m === L.nest || h[m] > h[to]) return null;
  const c = L.cockles.indexOf(m);
  if (c >= 0 && !(s.got & (1 << c))) return null;
  const moved = rocks.slice();
  if (h[m] === h[to]) { moved[k] = m; return { rocks: moved, h }; }
  const filled = h.slice(); filled[m] += 1; moved[k] = -1;
  return { rocks: moved, h: filled };
}

// Returns the next state, or null when the move is not allowed.
export function step(L, s, dir) {
  const [dx, dy] = DIRS[dir];
  const to = shift(L, s.p, dx, dy);
  if (to < 0) return null;
  const W = water(L, s.t), W2 = water(L, s.t + 1);
  let { rocks, rafts, h } = s;
  if (rocks.includes(to)) {
    const pushed = push(L, s, to, dx, dy);
    if (!pushed) return null;
    ({ rocks, h } = pushed);
  }

  let p = to;
  const drift = Math.sign(W2 - W);
  if (drift && rafts.length) {
    const order = rafts.map((_, i) => i).sort((a, b) => (rafts[a] - rafts[b]) * drift); // leading raft first
    rafts = rafts.slice();
    for (const i of order) {
      const from = rafts[i];
      if (h[from] >= W2) continue; // aground
      const m = shift(L, from, 0, -drift);
      if (m < 0 || h[m] >= W2 || rocks.includes(m) || rafts.includes(m)) continue;
      rafts[i] = m;
      if (p === from) p = m;
    }
  }

  const aboard = rafts.includes(p);
  if (!aboard && h[p] < W2) return null;
  let got = s.got;
  if (!aboard) { const c = L.cockles.indexOf(p); if (c >= 0) got |= 1 << c; }
  return { p, t: (s.t + 1) % L.tide.length, got, rocks, rafts, h };
}

export const won = (L, s) => s.p === L.nest && s.got === (1 << L.cockles.length) - 1;
export const moves = (L, s) => Object.keys(DIRS).filter((d) => step(L, s, d));

export function key(s) {
  const a = s.rocks.length > 1 ? s.rocks.slice().sort((x, y) => x - y) : s.rocks;
  const b = s.rafts.length > 1 ? s.rafts.slice().sort((x, y) => x - y) : s.rafts;
  return `${s.p},${s.t},${s.got}|${a}|${b}|${s.rocks.includes(-1) ? s.h.join('') : ''}`;
}

// Shortest solution by breadth-first search. Returns { path, states } or { path: null }.
export function solve(L, s0, cap = 400000) {
  const seen = new Map([[key(s0), null]]);
  let layer = [[s0, key(s0)]], n = 0;
  while (layer.length) {
    const next = [];
    for (const [s, ks] of layer) {
      for (const d in DIRS) {
        const q = step(L, s, d);
        if (!q) continue;
        const kq = key(q);
        if (seen.has(kq)) continue;
        seen.set(kq, [ks, d]);
        if (won(L, q)) {
          const path = [];
          for (let c = kq; seen.get(c); c = seen.get(c)[0]) path.unshift(seen.get(c)[1]);
          return { path, states: seen.size };
        }
        next.push([q, kq]);
        if (++n > cap) return { path: null, capped: true, states: seen.size };
      }
    }
    layer = next;
  }
  return { path: null, states: seen.size };
}
