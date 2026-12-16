import { DIRS, start, step, push, solve, won, water, moves } from './rules.js';
import { CHAPTERS, LEVELS, DEMO } from './levels.js';
import { play, setSound, wake } from './sound.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- colors ----------
// Ground is listed by height, from the deep channel (-1) to turf (3): [top, side].
const SKIES = [
  { sky: ['#f7c9b4', '#f6e3cf'], ink: '#17323a', panel: 'rgba(255,255,255,.5)', solid: '#fff6ee', sea: [22, 112, 124], light: [255, 190, 160, 0.05] },
  { sky: ['#a9dbe0', '#e2f2e6'], ink: '#0f3038', panel: 'rgba(255,255,255,.55)', solid: '#f6fcfa', sea: [10, 118, 138], light: [255, 255, 255, 0] },
  { sky: ['#e59a6b', '#f3cf9a'], ink: '#33192a', panel: 'rgba(255,246,228,.5)', solid: '#fff3df', sea: [24, 92, 126], light: [255, 140, 70, 0.07] },
  { sky: ['#14213f', '#2f4a66'], ink: '#eef3ef', panel: 'rgba(255,255,255,.13)', solid: '#22375a', sea: [18, 84, 132], light: [20, 34, 92, 0.24] },
];
const GROUND = { '-1': ['#6d6a58', '#57564a'], 0: ['#b1935f', '#927648'], 1: ['#d3b475', '#b3935a'], 2: ['#ecd9a4', '#cdb57c'], 3: ['#7fa05a', '#a98f5c'] };
const STONE = ['#8d9291', '#6c7172'];

// ---------- saved progress ----------
// Some browsers block storage inside embedded pages. The game still works, it just forgets.
const store = {
  data: { best: {}, sound: true, last: 0 },
  load() { try { Object.assign(this.data, JSON.parse(localStorage.getItem('slack-water') || '{}')); } catch {}
    const d = this.data, whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi; // saved data may be old or damaged
    d.best = Object.fromEntries(Object.entries(Object(d.best)).filter(([i, v]) => whole(Number(i), 0, LEVELS.length - 1) && whole(v, 1, 1e6)));
    if (!whole(d.last, 0, LEVELS.length - 1)) d.last = 0;
    d.sound = d.sound !== false;
  },
  save() { try { localStorage.setItem('slack-water', JSON.stringify(this.data)); } catch {} },
};
store.load();
const solved = () => Object.keys(store.data.best).length;
const open = (i) => i in store.data.best || i < solved() + 3;

// ---------- game state ----------
let n = 0, lv = LEVELS[0], carded = false, L, S, past = [], anim = null, queue = [], demo = null, hint = null, shake = 0, finished = false, shownTurn = 0, sky = SKIES[0];
const chapterOf = (i) => CHAPTERS.findLastIndex((c) => i >= c.from);

function load(i) { // i is a level number, or 'demo' for the title screen
  n = i; lv = LEVELS[i] || DEMO; [L, S] = start(lv); past = []; anim = null; queue = []; carded = false; hint = null; finished = false; shownTurn = 0;
  sky = SKIES[lv === DEMO ? 2 : chapterOf(i)];
  const css = document.documentElement.style;
  css.setProperty('--ink', sky.ink); css.setProperty('--panel', sky.panel); css.setProperty('--panel-solid', sky.solid); css.setProperty('--sky', sky.sky[1]);
  $('title').textContent = `${i + 1}. ${lv.name}`;
  $('done').hidden = true;
  say(tipFor(0));
  layout(); refresh();
}

const bits = (v) => v.toString(2).replace(/0/g, '').length;
const touch = matchMedia('(pointer: coarse)').matches;
const tipFor = (m) => { const v = lv; return m === 0 ? (v.tip || '') + (n !== 0 ? '' : touch ? ' Swipe or tap to step.' : ' Arrow keys to step.') : m < 5 ? v.then || '' : ''; };
function say(t) { $('tip').textContent = t; }
function refresh() {
  const c = L.cockles.length, got = bits(S.got), m = past.length;
  $('count').textContent = `${got} of ${c} cockle${c > 1 ? 's' : ''}, ${m} move${m === 1 ? '' : 's'}`;
  $('b-undo').disabled = $('b-restart').disabled = !m;
  $('scene').setAttribute('aria-label', describe());
  $('chart').setAttribute('aria-label', `Tide chart. Water now at ${water(L, S.t)}, then ${[1, 2, 3, 4].map((k) => water(L, S.t + k)).join(', ')}.`);
  $('b-hint').classList.remove('call'); $('b-wait').classList.remove('call');
}
function describe() {
  const ok = moves(L, S);
  return `The bird is in row ${Math.floor(S.p / L.w) + 1}, column ${S.p % L.w + 1}. It can ${ok.length ? ok.map((d) => d === 'wait' ? 'wait' : 'go ' + d).join(', ') : 'not move. Undo'}.`;
}

const through = (p, dir) => p + DIRS[dir][0] + DIRS[dir][1] * L.w;
function go(dir) {
  if (finished || (demo === null && document.body.className)) return;
  if (anim && anim.k < 0.82) { if (queue.length < 4) queue.push(dir); return; } // quick presses wait their turn
  const next = step(L, S, dir);
  if (!next) {
    if (demo !== null) return;
    shake = 1; play.no(); queue = [];
    const why = moves(L, S).length ? whyNot(dir) : 'The tide has you. Undo a move or two.'; if (why) say(why);
    return;
  }
  const mid = through(S.p, dir), W = water(L, S.t), W2 = water(L, S.t + 1);
  anim = { a: S, b: next, mid, dir, k: 0, ms: calm.matches ? 90 : 330, W, W2 };
  past.push(S); S = next; hint = null;
  if (demo === null) {
    say(tipFor(past.length));
    if (dir !== 'wait') play.step();
    if (W2 !== W) play.tide(W2, W2 > W);
    const moved = next.rocks.findIndex((r, i) => r !== anim.a.rocks[i]);
    if (moved >= 0) (next.rocks[moved] < 0 ? play.drop : play.rock)();
    if (next.got !== anim.a.got) play.cockle(bits(next.got) - 1);
    else if (S.rafts.includes(S.p) && L.cockles.some((c, i) => c === S.p && !(S.got & (1 << i)))) say('The raft is covering that cockle. Come back for it on foot.');
    if (!moves(L, S).length && !won(L, S)) say('The tide has you. Undo a move or two.');
  }
  if (won(L, S)) { finished = true; if (demo === null) setTimeout(win, 620, past.length, record(past.length)); }
  refresh();
}
function whyNot(dir) {
  const to = through(S.p, dir), [dx, dy] = DIRS[dir], x = S.p % L.w + dx, y = Math.floor(S.p / L.w) + dy;
  if (x < 0 || y < 0 || x >= L.w || y >= L.d) return '';
  if (S.rocks.includes(to) && !push(L, S, to, dx, dy)) return 'The rock is stuck that way.';
  return dir === 'wait' ? 'Not here. This spot is about to flood.' : 'That spot will be under water after this move.';
}
function undo() {
  if (demo !== null || document.body.className) return;
  if (queue.length) { queue.pop(); return; } // take back a step that has not happened yet
  if (!past.length) return;
  const a = S; S = past.pop(); finished = false; carded = false; hint = null; $('done').hidden = true;
  anim = { a, b: S, mid: S.p, back: true, k: 0, ms: calm.matches ? 60 : 160, W: water(L, a.t), W2: water(L, S.t) };
  say(tipFor(past.length)); refresh();
}
function restart() { if (demo === null) load(n); }
function showHint() {
  if (finished) return;
  const r = solve(L, S);
  if (!r.path) { say('There is no way home from here. Undo a few moves.'); hint = null; return; }
  hint = r.path[0];
  const k = r.path.length;
  say(hint === 'wait' ? `Wait here. Home is ${k} move${k === 1 ? '' : 's'} away.` : `Go ${hint}. Home is ${k} move${k === 1 ? '' : 's'} away.`);
  $('b-wait').classList.toggle('call', hint === 'wait');
}
function record(count) { // saved at once, so leaving early cannot lose it. Returns true on the win that completes the set.
  const old = store.data.best[n];
  if (!old || count < old) store.data.best[n] = count;
  store.data.last = Math.min(n + 1, LEVELS.length - 1); store.save();
  return !old && solved() === LEVELS.length;
}
function win(count, all) {
  if (!finished || past.length !== count) return; // undone in the meantime
  play.win();
  carded = true;
  const par = lv.par, last = n === LEVELS.length - 1;
  $('done-h').textContent = count <= par ? 'Home, and not a step wasted' : 'Home and dry';
  $('done-p').textContent = (count <= par ? `${count} moves. Nobody can do it in fewer.` : `${count} moves. It can be done in ${par}.`) + (all ? ' That was the last of the thirty. Thank you for playing.' : '');
  $('done-thanks').hidden = !all; // shown once, on the win that completes the set
  $('b-next').textContent = last ? 'See all levels' : 'Next level';
  if (!document.body.className) { $('done').hidden = false; $('b-next').focus({ preventScroll: true }); }
}

// ---------- screens ----------
function home() {
  load('demo'); demo = 0; document.body.className = 'home'; $('home').hidden = false; $('levels').hidden = true;
  demoPath = solve(L, S).path; demoWait = 1200;
  $('b-play').textContent = solved() ? 'Continue' : 'Play';
  layout();
}
let demoPath = [], demoWait = 0;
function runDemo(dt) {
  if (demo === null || anim || document.hidden || calm.matches) return;
  if ((demoWait -= dt) > 0) return;
  if (demo < demoPath.length) { go(demoPath[demo++]); demoWait = 420; if (demo === demoPath.length) demoWait = 2200; }
  else { load('demo'); demo = 0; demoWait = 1000; }
}
function enter(i) { demo = null; document.body.className = ''; $('home').hidden = true; $('levels').hidden = true; load(i); }
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
const FAN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20L4 10.500A8.500 8.500 0 0120 10.500z"/></svg>';
let cameFromHome = false;
function levels() {
  cameFromHome = demo !== null; document.body.className = 'list'; $('home').hidden = true; $('done').hidden = true;
  $('list').innerHTML = CHAPTERS.map((c, ci) => {
    const end = CHAPTERS[ci + 1]?.from ?? LEVELS.length;
    return `<section><h2>${c.name}</h2><ol>${LEVELS.slice(c.from, end).map((lv, k) => {
      const i = c.from + k, best = store.data.best[i];
      const state = best ? (best <= lv.par ? `solved in the fewest moves` : `solved in ${best} moves`) : open(i) ? '' : 'locked';
      return `<li><button data-i="${i}" ${open(i) ? '' : 'disabled'} class="${best && best <= lv.par ? 'best' : ''}" aria-label="${i + 1} ${lv.name}${state ? ', ' + state : ''}"><b>${i + 1}</b> <span>${lv.name}</span>${best ? (best <= lv.par ? FAN : TICK) : ''}</button></li>`;
    }).join('')}</ol></section>`;
  }).join('');
  $('levels').hidden = false; $('levels').scrollTop = 0;
  (document.querySelector(`#list [data-i="${cameFromHome ? store.data.last : n}"]:enabled`) || $('b-back')).focus();
}
function back() { if (cameFromHome) home(); else { document.body.className = ''; $('levels').hidden = true; if (carded) { $('done').hidden = false; $('b-next').focus({ preventScroll: true }); } } }

// ---------- layout ----------
const cv = $('scene'), g = cv.getContext('2d'), ch = $('chart'), q = ch.getContext('2d');
let vw = 0, vh = 0, dpr = 1, C = 60, D = 48, H = 7, ox = 0, oy = 0;
function layout() {
  dpr = Math.min(2, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight;
  if (cv.width !== Math.round(vw * dpr) || cv.height !== Math.round(vh * dpr)) { cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); }
  const cr = ch.getBoundingClientRect();
  ch.width = Math.round(cr.width * dpr); ch.height = Math.round(cr.height * dpr);
  let top, bottom, right = vw;
  if (demo !== null) { const h = $('home'), p = h.querySelector('p').getBoundingClientRect(), b = $('b-play').getBoundingClientRect(); top = p.bottom + 12; bottom = b.top - 16; }
  else {
    top = $('tip').getBoundingClientRect().bottom + 6; bottom = $('deck').getBoundingClientRect().top - 14;
    if (vh <= 520) { right = vw - 280; bottom = vh - 12; }
    else top = Math.max(top, $('bar').getBoundingClientRect().bottom + 50); // leave room for two lines of advice
  }
  // the block is d rows deep, plus 3 steps of height above and 2.2 below, plus room for a bird at the back
  const units = L.d * 0.8 + 5.2 * 0.125 + 0.45;
  C = Math.max(20, Math.min((right - 20) / (L.w + 0.5), (bottom - top) / units, 118)); D = C * 0.8; H = C * 0.125;
  ox = (right - C * L.w) / 2; oy = top + (bottom - top - C * units) / 2 + 3 * H + C * 0.45;
}
addEventListener('resize', () => L && layout());

// ---------- drawing helpers ----------
const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const snap = (v) => Math.round(v * dpr) / dpr;
const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const cx = (i) => i % L.w, cy = (i) => Math.floor(i / L.w);
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, 7); }

function ground(i, h, stone, t) {
  const x = cx(i), y = cy(i), X = snap(ox + x * C), X2 = snap(ox + (x + 1) * C), Y = snap(oy + y * D - h * H), Y2 = snap(oy + (y + 1) * D - h * H), w = X2 - X;
  const kind = Math.round(h);
  // front face, one band of color per step of height, matching the tide chart
  const floor = y === L.d - 1 ? -2.2 : -1.2;
  for (let k = kind; k > floor; k--) {
    const a = k === kind ? h : k, yy = snap(oy + (y + 1) * D - a * H), yb = snap(oy + (y + 1) * D - Math.max(floor, k - 1) * H);
    g.fillStyle = (GROUND[k] || GROUND[-1])[1]; g.fillRect(X, yy, w, yb - yy);
  }
  g.fillStyle = GROUND[kind][0]; g.fillRect(X, Y, w, Y2 - Y);
  if ((x + y) % 2) { g.fillStyle = 'rgba(60,40,10,.045)'; g.fillRect(X, Y, w, Y2 - Y); }
  const px = (k) => X + C * (0.1 + 0.8 * rnd(i, k)), py = (k) => Y + D * (0.12 + 0.76 * rnd(i, k + 50));
  if (stone) { // a rock went in here: cobbles set in ground of this height
    g.lineWidth = Math.max(1, C * 0.02); g.strokeStyle = STONE[1];
    for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#a9aeab' : '#8d9291'; ell(g, X + C * [0.25, 0.73, 0.5, 0.24, 0.76][k], Y + D * [0.27, 0.25, 0.52, 0.77, 0.76][k], C * 0.12, D * 0.12); g.fill(); g.stroke(); }
  } else if (kind <= 0) { // ripples left by the water
    g.strokeStyle = kind < 0 ? 'rgba(30,34,28,.25)' : 'rgba(90,62,24,.32)'; g.lineWidth = Math.max(1, C * 0.022); g.lineCap = 'round';
    for (let k = 0; k < 4; k++) { const a = X + C * (0.1 + 0.3 * rnd(i, k)), b = Y + D * (0.18 + 0.21 * k), l = C * (0.3 + 0.2 * rnd(i, k + 9)); g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + l / 4, b - D * 0.06, a + l / 2, b); g.quadraticCurveTo(a + l * 0.75, b + D * 0.06, a + l, b); g.stroke(); }
  } else if (kind === 1) {
    g.strokeStyle = 'rgba(120,84,36,.3)'; g.lineWidth = Math.max(1, C * 0.02); g.lineCap = 'round';
    for (let k = 0; k < 2; k++) { const a = px(k) - C * 0.1, b = py(k); g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + C * 0.1, b - D * 0.05, a + C * 0.2, b); g.stroke(); }
  } else if (kind === 2) {
    g.fillStyle = 'rgba(140,104,50,.4)'; for (let k = 0; k < 6; k++) { ell(g, px(k), py(k), C * 0.014, C * 0.011); g.fill(); }
  } else { // turf
    g.lineWidth = Math.max(1, C * 0.024); g.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      const a = px(k), b = py(k) + D * 0.06, s = C * (0.07 + 0.06 * rnd(i, k + 20)), sway = calm.matches ? 0 : Math.sin(t / 900 + a / 40) * C * 0.012;
      g.strokeStyle = k % 3 ? '#5f8142' : '#a6bd73'; g.beginPath(); g.moveTo(a, b); g.lineTo(a - s * 0.4 + sway, b - s); g.moveTo(a, b); g.lineTo(a + s * 0.35 + sway, b - s * 0.9); g.stroke();
    }
  }
}

const sea = (a, k = 1) => `rgba(${sky.sea.map((v) => Math.round(v * k))},${a})`;
function waterTop(i, W, h, t, hs) {
  const x = cx(i), y = cy(i), X = snap(ox + x * C), X2 = snap(ox + (x + 1) * C), Y = snap(oy + y * D - W * H), Y2 = snap(oy + (y + 1) * D - W * H);
  g.fillStyle = sea(Math.min(0.88, 0.56 + 0.1 * (W - h))); g.fillRect(X, Y, X2 - X, Y2 - Y);
  const tt = calm.matches ? 0 : t / 1000;
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = Math.max(1, C * 0.02); g.lineCap = 'round';
  for (let k = 0; k < 2; k++) {
    const a = X + C * (0.12 + 0.45 * rnd(i, k + 3)) + Math.sin(tt * 0.7 + i + k * 2) * C * 0.04, b = Y + D * (0.3 + 0.4 * k + 0.08 * rnd(i, k)), l = C * (0.16 + 0.1 * Math.sin(tt * 0.9 + i * 2 + k));
    if (l > C * 0.09) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + l / 2, b - D * 0.05, a + l, b); g.stroke(); }
  }
  // foam wherever the water meets dry ground
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(1.5, C * 0.045);
  const dry = (j) => hs[j] >= W - 0.02, foam = (ax, ay, bx, by) => {
    const vert = ax === bx; g.beginPath();
    for (let k = 0; k <= 8; k++) { const u = k / 8, o = Math.sin(u * 9 + i * 1.7 + tt * 1.6) * C * 0.014, fx = mix(ax, bx, u) + (vert ? o : 0), fy = mix(ay, by, u) + (vert ? 0 : o); if (k) g.lineTo(fx, fy); else g.moveTo(fx, fy); } g.stroke();
  };
  const e = C * 0.03;
  if (x > 0 && dry(i - 1)) foam(X + e, Y, X + e, Y2);
  if (x < L.w - 1 && dry(i + 1)) foam(X2 - e, Y, X2 - e, Y2);
  if (y > 0 && dry(i - L.w)) foam(X, Y + e, X2, Y + e);
  if (y < L.d - 1 && dry(i + L.w) && hs[i + L.w] - W < 0.6) foam(X, Y2 - e, X2, Y2 - e);
  if (y === L.d - 1) { // cut-away front of the block
    const b = snap(oy + L.d * D + 2.2 * H), f = snap(oy + (y + 1) * D - h * H);
    g.fillStyle = sea(0.62, 0.86); g.fillRect(X, Y2, X2 - X, Math.min(b, f) - Y2);
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(X, Y2, X2 - X, Math.max(1, C * 0.018));
  }
}

function cockle(c, x, y, s, full = true) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(0, 0.32); c.quadraticCurveTo(-0.5, 0.1, -0.42, -0.16); c.quadraticCurveTo(-0.3, -0.42, 0, -0.42); c.quadraticCurveTo(0.3, -0.42, 0.42, -0.16); c.quadraticCurveTo(0.5, 0.1, 0, 0.32); c.closePath();
  c.lineJoin = 'round'; c.lineWidth = 0.075;
  if (full) { c.fillStyle = '#fdf0e2'; c.fill(); }
  c.strokeStyle = full ? '#8d4436' : 'rgba(90,60,40,.6)'; c.stroke();
  if (full) { c.lineWidth = 0.05; c.strokeStyle = '#d98570'; for (const a of [-0.27, -0.1, 0.1, 0.27]) { c.beginPath(); c.moveTo(a * 0.2, 0.24); c.quadraticCurveTo(a * 1.1, 0, a, -0.31 + Math.abs(a) * 0.35); c.stroke(); } }
  c.restore();
}
const BOULDER = new Path2D('M-.4 .14C-.46-.14-.28-.42 0-.43C.3-.43 .44-.16 .4 .14C.34 .3-.34 .3-.4 .14Z');
function rock(x, y, s, seed) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(30,24,10,.22)'; ell(g, 0.03, 0.2, 0.42, 0.14); g.fill();
  g.fillStyle = STONE[0]; g.fill(BOULDER); g.save(); g.clip(BOULDER);
  g.fillStyle = STONE[1]; ell(g, 0.12, 0.28, 0.5, 0.28); g.fill();
  g.fillStyle = '#b3b8b4'; ell(g, -0.12, -0.3, 0.22, 0.1, -0.3); g.fill();
  g.fillStyle = '#e8e6da'; for (let k = 0; k < 4; k++) { ell(g, -0.24 + 0.16 * k + 0.05 * rnd(seed, k), 0.06 + 0.08 * rnd(seed, k + 4), 0.035, 0.03); g.fill(); }
  g.restore(); g.lineWidth = 0.05; g.strokeStyle = '#3f4546'; g.stroke(BOULDER); g.restore();
}
function raft(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 0.035; g.strokeStyle = '#4c3322'; g.lineJoin = 'round';
  for (let k = 0; k < 4; k++) {
    const yy = -0.3 + k * 0.16, j = [0.02, -0.03, 0.03, -0.01][k];
    g.beginPath(); if (g.roundRect) g.roundRect(-0.43 + j, yy, 0.86, 0.17, 0.08); else g.rect(-0.43 + j, yy, 0.86, 0.17); g.fillStyle = k % 2 ? '#a87c52' : '#b98d60'; g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0.4 + j, yy + 0.085, 0.035, 0.065, 0, 0, 7); g.fillStyle = '#e0bd8c'; g.fill(); g.stroke();
  }
  g.strokeStyle = '#f0e3c4'; g.lineWidth = 0.055; for (const a of [-0.24, 0.2]) { g.beginPath(); g.moveTo(a, -0.3); g.lineTo(a, 0.34); g.stroke(); }
  g.restore();
}
function nest(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(60,44,16,.35)'; ell(g, 0, 0.04, 0.4, 0.25); g.fill();
  for (let k = 0; k < 15; k++) { const a = k / 15 * 6.283; g.fillStyle = ['#f3ead6', '#c9b28a', '#8d7a5c'][k % 3]; ell(g, Math.cos(a) * 0.37, 0.04 + Math.sin(a) * 0.235, 0.075, 0.055, a); g.fill(); }
  for (const [a, b, r] of [[-0.11, 0.02, -0.5], [0.11, 0, 0.5], [0, 0.11, 0]]) { g.fillStyle = '#d9c79b'; ell(g, a, b, 0.085, 0.11, r); g.fill(); g.fillStyle = '#5b4527'; for (let k = 0; k < 4; k++) { ell(g, a + 0.09 * (rnd(k, a * 9) - 0.5), b + 0.12 * (rnd(k, b * 9) - 0.5), 0.013, 0.013); g.fill(); } }
  g.restore();
}
const PLUMAGE = new Path2D('M-.46-.1Q-.2-.33 .1-.32Q.12-.58 .28-.585Q.43-.57 .42-.43Q.41-.2 .25-.1Q.1-.15-.06-.06Q-.22-.02-.46-.1Z');
let facing = 1;
function bird(x, y, s, o) { // x, y is where the feet are
  g.save(); g.translate(x, y); g.scale(s * facing, s); g.lineCap = 'round'; g.lineJoin = 'round';
  const { stride = 0, lift = 0, peck = 0, sit = 0, t = 0 } = o;
  if (!sit) { g.fillStyle = 'rgba(30,24,10,.22)'; ell(g, 0, 0.01, 0.24, 0.07); g.fill(); }
  const up = -lift - (sit ? 0.04 : 0.3) + (calm.matches ? 0 : Math.sin(t / 500) * 0.008);
  if (!sit) { // legs
    g.strokeStyle = '#e88a8f'; g.lineWidth = 0.05;
    for (const k of [1, -1]) { const f = k * stride * 0.17 + k * 0.05; g.beginPath(); g.moveTo(k * 0.05, up + 0.02); g.lineTo(f * 0.6 + 0.02, up * 0.5 - lift * 0.4); g.lineTo(f, -lift * 0.7); g.lineTo(f + 0.09, -lift * 0.7 + 0.005); g.stroke(); }
  }
  g.translate(0, up); g.rotate(peck * 0.5);
  if (sky === SKIES[3]) { g.strokeStyle = '#b9cbe0'; g.lineWidth = 0.09; g.stroke(PLUMAGE); } // keeps the dark head visible at night
  // white belly, then black back, wing and head
  g.fillStyle = '#fbfaf4'; g.strokeStyle = '#16181c'; g.lineWidth = 0.035;
  ell(g, 0, -0.1, 0.3, 0.19, -0.12); g.fill(); g.stroke();
  g.fillStyle = '#1d2026'; g.fill(PLUMAGE);
  g.strokeStyle = '#fbfaf4'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(-0.24, -0.13); g.quadraticCurveTo(-0.08, -0.2, 0.06, -0.19); g.stroke();
  g.fillStyle = '#e2451f'; g.beginPath(); g.moveTo(0.39, -0.5); g.lineTo(0.82, -0.415); g.lineTo(0.81, -0.385); g.lineTo(0.4, -0.4); g.closePath(); g.fill();
  g.fillStyle = '#e2451f'; ell(g, 0.31, -0.475, 0.052, 0.052); g.fill(); g.fillStyle = '#16181c'; ell(g, 0.317, -0.475, 0.024, 0.024); g.fill();
  g.restore();
}

// ---------- one frame ----------
function frame(t) {
  const W0 = anim ? anim.W : water(L, S.t), W1 = anim ? anim.W2 : W0, k = anim ? anim.k : 1;
  const ka = anim?.back ? ease(k) : ease(k / 0.52), kb = anim?.back ? ease(k) : ease((k - 0.4) / 0.6);
  const W = mix(W0, W1, kb), A = anim ? anim.a : S, B = S, settled = !anim;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bg = g.createLinearGradient(0, 0, 0, vh); bg.addColorStop(0, sky.sky[0]); bg.addColorStop(1, sky.sky[1]); g.fillStyle = bg; g.fillRect(0, 0, vw, vh);
  // the block's shadow
  const bw = C * L.w, by = oy + L.d * D + 2.2 * H; g.fillStyle = sky === SKIES[3] ? 'rgba(4,8,24,.45)' : 'rgba(40,30,40,.16)'; g.fillRect(ox + C * 0.1, by, bw, C * 0.12);

  const hs = Array.from(B.h, (v, i) => mix(A.h[i], v, anim ? ease((k - 0.45) / 0.3) : 1));
  const floor = (i) => hs[i];
  // raft positions and the bird
  const rafts = B.rafts.map((r, i) => { const a = A.rafts[i], x = mix(cx(a), cx(r), kb), y = mix(cy(a), cy(r), kb), z = Math.max(mix(floor(a), floor(r), kb), W); return { x, y, z, i, cell: r, from: a, bob: W > floor(r) + 0.05 && !calm.matches ? Math.sin(t / 700 + i * 2) * 0.1 : 0 }; });
  const stand = (p, rs, useFrom) => { const r = rafts.find((f) => (useFrom ? f.from : f.cell) === p); return r ? r.z + r.bob + 0.75 : floor(p); };
  const mid = anim ? anim.mid : B.p, hop = anim && anim.dir !== 'wait' && !anim.back && A.p !== mid;
  const b = { x: mix(mix(cx(A.p), cx(mid), ka), cx(B.p), anim?.back ? 0 : kb), y: mix(mix(cy(A.p), cy(mid), ka), cy(B.p), anim?.back ? 0 : kb) };
  if (anim?.back) { b.x = mix(cx(A.p), cx(B.p), ka); b.y = mix(cy(A.p), cy(B.p), ka); }
  b.z = anim ? mix(stand(A.p, A.rafts, true), stand(B.p, B.rafts, false), ka) : stand(B.p, B.rafts, false);
  if (anim && !anim.back) { const dx = cx(mid) - cx(A.p); if (dx) facing = Math.sign(dx); }
  if (shake > 0) b.x += Math.sin(shake * 16) * 0.05 * shake;
  const onNest = settled && finished;

  const next = water(L, B.t + 1), options = settled && demo === null && !finished ? moves(L, B) : [];
  for (let y = 0; y < L.d; y++) {
    for (let x = 0; x < L.w; x++) ground(y * L.w + x, hs[y * L.w + x], B.h[y * L.w + x] !== L.h[y * L.w + x], t);
    if (y) for (let x = 0; x < L.w; x++) { const i = y * L.w + x; if (hs[i] - hs[i - L.w] > 0.05) { g.fillStyle = 'rgba(255,250,225,.55)'; g.fillRect(ox + x * C, oy + y * D - hs[i] * H, C, Math.max(1.5, C * 0.028)); } }
    // soft shade from a higher neighbor on the left
    for (let x = 1; x < L.w; x++) { const i = y * L.w + x, d = hs[i - 1] - hs[i]; if (d > 0.05) { g.fillStyle = 'rgba(40,26,8,.2)'; g.fillRect(ox + x * C, oy + y * D - hs[i] * H, C * 0.055 * d, D); } }
    const at = (p) => [ox + (cx(p) + 0.5) * C, oy + (cy(p) + 0.5) * D - floor(p) * H];
    if (cy(L.nest) === y) nest(...at(L.nest), C);
    L.cockles.forEach((p, i) => { if (cy(p) !== y) return; const had = A.got & (1 << i), has = B.got & (1 << i); if (has && (had || ka > 0.9 || settled)) return; const [X, Y] = at(p); g.fillStyle = 'rgba(50,34,10,.25)'; ell(g, X, Y + C * 0.1, C * 0.15, C * 0.05); g.fill(); cockle(g, X, Y, C * 0.4); });
    // rocks: the part above the water is drawn again after the water
    const dryRocks = [];
    A.rocks.forEach((a, i) => {
      let r = B.rocks[i]; if (a < 0 && r < 0) return;
      const fell = anim && (a < 0 || r < 0), start = a < 0 ? r : a;
      if (fell) { if (anim.back) return; if (k > 0.75) return; r = start + DIRS[anim.dir][0] + DIRS[anim.dir][1] * L.w; } // sinks into the cell it fills
      if (r < 0) return;
      const rx = mix(cx(start), cx(r), ka), ry = mix(cy(start), cy(r), ka); if (Math.ceil(ry - 0.01) !== y) return;
      const z = mix(floor(start), floor(r), ka > 0.6 ? (ka - 0.6) / 0.4 : 0) - (fell ? ease((k - 0.5) / 0.25) * 1.2 : 0);
      const X = ox + (rx + 0.5) * C, Y = oy + (ry + 0.5) * D - z * H; rock(X, Y, C * 0.95, i); if (W > z) dryRocks.push([X, Y, i, W - z]);
    });
    for (let x = 0; x < L.w; x++) { const i = y * L.w + x; if (hs[i] < W - 0.02) waterTop(i, W, hs[i], t, hs); }
    for (const [X, Y, i, deep] of dryRocks) { g.save(); g.beginPath(); g.rect(X - C, Y - C * 2, C * 2, C * 2 + C * 0.1 - deep * H); g.clip(); rock(X, Y, C * 0.95, i); g.restore(); }
    // where the water will reach on the next turn
    if (settled && demo === null && !finished && next > W) for (let x = 0; x < L.w; x++) {
      const i = y * L.w + x; if (hs[i] < W || hs[i] >= next) continue;
      const X = ox + x * C, Y = oy + y * D - hs[i] * H; g.save(); g.beginPath(); g.rect(X, Y, C, D); g.clip(); g.strokeStyle = sea(0.42); g.lineWidth = Math.max(1.2, C * 0.03); g.beginPath();
      for (let u = -D; u < C; u += C / 5) { g.moveTo(X + u, Y + D); g.lineTo(X + u + D, Y); } g.stroke(); g.restore();
    }
    for (const r of rafts) if (Math.ceil(r.y - 0.01) === y) raft(ox + (r.x + 0.5) * C, oy + (r.y + 0.5) * D - (r.z + r.bob) * H, C);
    for (const d of options) { // places the bird can go
      if (d === 'wait') continue; const p = through(B.p, d); if (cy(p) !== y) continue;
      const r = rafts.find((f) => f.cell === p), z = r ? r.z + r.bob + 0.3 : Math.max(floor(p), W), X = ox + (cx(p) + 0.5) * C, Y = oy + (y + 0.5) * D - z * H, big = hint === d, pulse = big && !calm.matches ? 1 + 0.15 * Math.sin(t / 160) : 1;
      const clear = L.cockles.some((c, i) => c === p && !(B.got & (1 << i))) || B.rocks.includes(p) ? D * 0.36 : 0;
      g.fillStyle = big ? '#e2451f' : '#fff'; g.strokeStyle = 'rgba(20,30,40,.55)'; g.lineWidth = Math.max(1, C * 0.022); ell(g, X, Y + clear, C * (big ? 0.13 : 0.066) * pulse, C * (big ? 0.1 : 0.052) * pulse); g.fill(); g.stroke();
    }
    if (Math.max(0, Math.min(L.d - 1, Math.ceil(b.y - 0.01))) === y) {
      const X = ox + (b.x + 0.5) * C, Y = oy + (b.y + 0.62) * D - b.z * H;
      const took = anim && !anim.back && anim.a.got !== B.got;
      bird(X, Y - (onNest ? C * 0.02 : 0), C * 0.92, { stride: hop ? Math.sin(ka * 6.283) : 0, lift: hop ? Math.sin(ka * 3.1416) * 0.16 : 0, peck: took ? Math.sin(Math.max(0, (k - 0.45) / 0.55) * 3.1416) : 0, sit: onNest, t });
    }
  }
  if (sky.light[3]) { g.fillStyle = `rgba(${sky.light})`; g.fillRect(0, 0, vw, vh); }
}

// The tide chart: the bands are the same ground colors, so the water covers exactly what it will flood.
function chart() {
  const w = ch.width / dpr, h = ch.height / dpr; if (!w || demo !== null) return;
  q.setTransform(dpr, 0, 0, dpr, 0, 0);
  const band = h / 5.1, y = (v) => h - (v + 0.6) * band, colW = Math.max(50, w / 8.2), X = (i) => (i - shownTurn + 0.6) * colW;
  q.fillStyle = GROUND[-1][0]; q.fillRect(0, y(0), w, h); for (let k = 0; k < 4; k++) { q.fillStyle = GROUND[k][0]; q.fillRect(0, k === 3 ? 0 : y(k + 1), w, k === 3 ? y(3) : band + 1); }
  q.fillStyle = 'rgba(60,40,10,.1)'; for (let k = 0; k < 4; k++) q.fillRect(0, y(k), w, 1);
  const lv = (i) => water(L, ((i % L.tide.length) + L.tide.length) % L.tide.length), a = Math.floor(shownTurn) - 2, e = a + 13;
  const line = () => { q.moveTo(X(a), y(lv(a))); for (let i = a; i < e; i++) { const m = (X(i) + X(i + 1)) / 2, f = colW * 0.2; q.lineTo(X(i) + f, y(lv(i))); q.bezierCurveTo(m, y(lv(i)), m, y(lv(i + 1)), X(i + 1) - f, y(lv(i + 1))); } q.lineTo(X(e), y(lv(e))); };
  q.beginPath(); line(); q.lineTo(X(e), h); q.lineTo(X(a), h); q.closePath(); q.fillStyle = sea(0.72); q.fill();
  q.beginPath(); line(); q.strokeStyle = '#fff'; q.lineWidth = 3; q.stroke();
  for (let i = a; i < e; i++) { if (i < 0) continue; q.fillStyle = 'rgba(255,255,255,.95)'; q.beginPath(); q.arc(X(i), y(lv(i)), 4, 0, 7); q.fill(); }
  // now
  const nx = X(shownTurn), ny = y(mix(lv(Math.floor(shownTurn)), lv(Math.ceil(shownTurn)), ease(shownTurn % 1)));
  q.fillStyle = 'rgba(255,255,255,.2)'; q.fillRect(nx - colW / 2, 0, colW, h);
  q.fillStyle = '#e2451f'; q.strokeStyle = '#fff'; q.lineWidth = 2.5; q.beginPath(); q.arc(nx, ny, 7.5, 0, 7); q.fill(); q.stroke();
  q.font = '700 15px Averia, Georgia, serif'; q.textAlign = 'center'; q.textBaseline = 'alphabetic';
  const label = (s, x) => { q.lineWidth = 4; q.lineJoin = 'round'; q.strokeStyle = 'rgba(16,52,62,.85)'; q.strokeText(s, x, 17); q.fillStyle = '#fff'; q.fillText(s, x, 17); };
  label('Now', nx); label('Next', nx + colW);
}

let lastT = 0;
function tick(t) {
  requestAnimationFrame(tick); // asked for first, so one bad frame can never freeze the game
  const dt = Math.min(60, t - lastT); lastT = t;
  if (anim) { anim.k += dt * (1 + 1.4 * queue.length) / anim.ms; if (anim.k >= 1) anim = null; }
  if (queue.length && (!anim || anim.k >= 0.82)) go(queue.shift());
  if (shake > 0) shake = Math.max(0, shake - dt / 260);
  const target = past.length; shownTurn += (target - shownTurn) * Math.min(1, dt / (calm.matches ? 1 : 90)); if (Math.abs(target - shownTurn) < 0.004) shownTurn = target;
  runDemo(dt);
  frame(t); chart();
}

// ---------- input ----------
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', ' ': 'wait' };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  wake();
  const c = e.key.length === 1 ? e.key.toLowerCase() : e.key, onButton = e.target instanceof HTMLButtonElement;
  if (onButton && (c === ' ' || c === 'Enter')) return; // let the button have it
  if (c === 'm') return toggleSound();
  if (c === 'Escape') { if (document.body.className === 'list') back(); else if (!document.body.className) levels(); return; }
  if (document.body.className) return;
  if (KEYS[c]) { e.preventDefault(); if (!$('done').hidden || (e.repeat && queue.length)) return; go(KEYS[c]); }
  else if (c === 'z' || c === 'u' || c === 'Backspace') { e.preventDefault(); undo(); }
  else if (c === 'r') restart();
  else if (c === 'h') showHint();
});
let down = null;
cv.addEventListener('pointerdown', (e) => { wake(); down = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
addEventListener('pointerup', (e) => {
  if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; const p = down; down = null;
  if (document.body.className || finished) return;
  const dir = (x, y) => Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
  if (Math.hypot(dx, dy) > 22) return go(dir(dx, dy)); // swipe
  const bx = ox + (cx(S.p) + 0.5) * C, by = oy + (cy(S.p) + 0.5) * D - S.h[S.p] * H, tx = p.x - bx, ty = (p.y - by) / 0.8;
  if (Math.abs(tx) < C * 0.5 && Math.abs(ty) < C * 0.5) go('wait'); else go(dir(tx, ty)); // tap
});
addEventListener('pointercancel', () => { down = null; });
function toggleSound() { store.data.sound = !store.data.sound; store.save(); showSound(); }
function showSound() { setSound(store.data.sound); $('b-sound').setAttribute('aria-pressed', store.data.sound); }
const on = (id, f) => $(id).addEventListener('click', (e) => { wake(); f(); if (e.detail) $(id).blur(); }); // give the keys back after a click
on('b-undo', undo); on('b-wait', () => go('wait')); on('b-restart', restart); on('b-hint', showHint);
on('b-levels', levels); on('b-home-levels', levels); on('b-back', back); on('b-sound', toggleSound);
on('b-play', () => enter(store.data.last)); on('b-again', () => load(n));
on('b-next', () => n === LEVELS.length - 1 ? levels() : enter(n + 1));
$('list').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) enter(Number(b.dataset.i)); });

showSound(); home();
document.fonts?.ready.then(layout);
requestAnimationFrame(tick);
