// Searches for good levels: random coastline, then hill-climbing on a puzzle score.
// node tools/gen.mjs <kind: tide|rock|raft|all> <seed> <seconds> <minLen> <maxLen>
import { start, step, solve, key, DIRS } from '../src/rules.js';
const [kind = 'tide', seed = '1', secs = '20', lo = '10', hi = '22'] = process.argv.slice(2);
let a = Number(seed) * 2654435761 >>> 0;
const R = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ri = (n) => Math.floor(R() * n), pick = (x) => x[ri(x.length)];
const TIDES = { tide: [[0,1],[0,1,2,1],[0,0,2,2],[1,0,2],[0,1,2],[2,1,0],[0,2,1,2],[0,1,2,3,2,1],[0,0,1,2,2,1]], rock: [[0,1],[0,1,2,1],[1,2],[0,1,2],[0,0,2,2]], raft: [[0,1,2,1],[1,2],[0,0,2,2],[0,1,2,3,2,1],[0,1],[1,2,3,2]] };
TIDES.all = [...TIDES.rock, ...TIDES.raft];
const need = { tide: [0,0], rock: [1,0], raft: [0,1], all: [1,1] }[kind];
const things = { rock: () => 1 + ri(3), raft: () => 1 + ri(2) };
function fresh() {
  const w = 5 + ri(2), d = 4 + ri(2);
  const h = Array.from({ length: w * d }, (_, i) => { const y = Math.floor(i / w); return Math.max(-1, Math.min(3, Math.round(2.8 - 3.2 * y / (d - 1) + (R() - .5) * 1.6))); });
  const g = { w, d, h, e: Array(w * d).fill(''), tide: pick(TIDES[kind]) };
  const put = (c, n) => { while (n) { const i = ri(w * d); if (!g.e[i]) { g.e[i] = c; n--; } } };
  put('n', 1); put('c', 2 + ri(2)); if (need[0]) put('o', things.rock()); if (need[1]) put('r', things.raft());
  return g;
}
const near = (g, i) => [i % g.w ? i - 1 : -1, i % g.w < g.w - 1 ? i + 1 : -1, i - g.w, i + g.w].filter((j) => j >= 0 && j < g.h.length);
function mutate(g) {
  const m = { ...g, h: g.h.slice(), e: g.e.slice() };
  for (let n = 1 + ri(3); n--;) {
    const i = ri(g.w * g.d), r = R();
    if (r < .3) m.h[i] = Math.max(-1, Math.min(3, m.h[i] + pick([-1, 1])));
    else if (r < .65) { const n = near(g, i); m.h[i] = m.h[pick(n)]; }
    else if (r < .72 && m.e[i] && m.e[i] !== 'n') { if (m.e.filter((x) => x === m.e[i]).length > 1) m.e[i] = ''; }
    else if (r < .93) { const j = ri(g.w * g.d); [m.e[i], m.e[j]] = [m.e[j], m.e[i]]; }
    else m.tide = pick(TIDES[kind]);
  }
  return m;
}
const toLevel = (g, drop) => ({ name: '?', tide: g.tide, map: Array.from({ length: g.d }, (_, y) => g.h.slice(y * g.w, (y + 1) * g.w).map((v, x) => (v < 0 ? '~' : v) + (g.e[y * g.w + x] === drop ? '' : g.e[y * g.w + x])).join(' ')) });
function score(g) {
  const n = g.e.indexOf('n'); if (g.h[n] < Math.max(...g.tide)) return -1;       // nest never floods
  for (let i = 0; i < g.h.length; i++) if (g.e[i] === 'c' && g.h[i] < Math.min(...g.tide)) return -1;
  const lv = toLevel(g), [L, s] = start(lv), r = solve(L, s, 25000);
  if (!r.path) return -1;
  const len = r.path.length; if (len < +lo) return len / 100;
  let score = 10 + Math.min(len, +hi) - Math.max(0, len - +hi) * 2;
  if (need[0]) { const q = start(toLevel(g, 'o')); if (solve(...q, 25000).path) return 1; }
  if (need[1]) { const q = start(toLevel(g, 'r')); if (solve(...q, 25000).path) return 1; }
  // how much the tide matters, how often the obvious step is wrong, how tight the route is
  const dry = { ...L, tide: [0] }, flat = solve(dry, { ...s, t: 0 }, 25000).path?.length ?? len;
  score += Math.min(10, len - flat);
  let waits = 0, pace = 0, back = 0, tight = 0, c = s, seen = new Set(), pushes = 0, rides = 0;
  const goals = (q) => { const left = L.cockles.filter((_, i) => !(q.got & (1 << i))); const t = left.length ? left : [L.nest]; return Math.min(...t.map((i) => Math.abs(i % L.w - q.p % L.w) + Math.abs(Math.floor(i / L.w) - Math.floor(q.p / L.w)))); };
  for (const d of r.path) {
    const opts = Object.keys(DIRS).filter((o) => step(L, c, o)).length; if (opts <= 2) tight++;
    const nx = step(L, c, d); if (d === 'wait') waits++; else if (nx.got === c.got && goals(nx) > goals(c)) back++;
    if (nx.rocks.join() !== c.rocks.join()) pushes++; if (nx.rafts.includes(nx.p)) rides++;
    const k = nx.p + ',' + nx.got + ',' + nx.rocks; if (seen.has(k)) pace++; seen.add(k); c = nx;
  }
  score += back * 2 + tight * .5 - Math.max(0, waits - 1) * 3 - Math.max(0, pace - 2) * 1.5 + Math.min(pushes, 8) + Math.min(rides, 6);
  // smooth, readable land; no spare pieces; few different heights beside each other
  let rough = 0; g.h.forEach((v, i) => near(g, i).forEach((j) => { if (j > i) rough += Math.min(2, Math.abs(v - g.h[j])); }));
  let lonely = 0; g.h.forEach((v, i) => { if (!near(g, i).some((j) => g.h[j] === v)) lonely++; });
  const used = new Set(); let z = s; for (const d of r.path) { const q = step(L, z, d); q.rocks.forEach((v, i) => { if (v !== z.rocks[i]) used.add('o' + i); }); q.rafts.forEach((v, i) => { if (v === q.p) used.add('r' + i); }); z = q; }
  const spare = s.rocks.length + s.rafts.length - used.size;
  score += 14 - rough * .35 - lonely * 1.6 - spare * 4;
  g.info = { rough, lonely, len, flat, waits, back, pace, pushes, rides, states: r.states };
  return score;
}
const best = [], end = Date.now() + secs * 1000;
while (Date.now() < end) {
  let g, v = -1; for (let i = 0; i < 400 && v < 0; i++) { g = fresh(); v = score(g); }
  for (let stale = 0; stale < 260 && Date.now() < end;) { const m = mutate(g), q = score(m); if (q > v) { g = m; v = q; stale = 0; } else { if (q === v) g = m; stale++; } }
  if (v > 10) best.push([v, g]);
}
best.sort((x, y) => y[0] - x[0]);
for (const [v, g] of best.slice(0, 5)) console.log(JSON.stringify({ v: +v.toFixed(1), ...g.info, ...toLevel(g) }));
