// The main screen, inside the pod. The room is drawn art; the numbers, monitor picture, highlights and pop-ups are live.
(() => {
'use strict';
/* ---------- what the displays show: the numbers live in the game's state, which starts out as data/stats.csv ---------- */
const LIFE = ['health', 'oxygen', 'hunger', 'thirst', 'energy', 'exhaustion'], SHIP = ['fuel', 'hull'], STORES = ['food', 'water', 'first_aid'];
const PICTURE = { health: 'heart', oxygen: 'air', hunger: 'food', thirst: 'drop', energy: 'bolt', exhaustion: 'sleep', fuel: 'fuel', hull: 'hull' };
let stats, state, LOG;
const shown = id => Math.floor(state[id]); // numbers are kept with their fractions and always shown rounded down
const reading = id => [stats[id].name, PICTURE[id], shown(id)];
const NUM = '#9ad6ee', DIM = '#274b55';

/* ---------- where things sit in each version of the room (art pixels) ---------- */
const ROOMS = {
  L: { w: 470, h: 260, ox: 75, oy: 40, sw: 320, sh: 180, mon: [268, 66], lsS: [7, 5, 123, 28], cols: 3, stS: [[161, 7, 187, 26], [224, 7, 250, 26], [288, 7, 314, 26]], shpS: [237, 116, 313, 128], pod: [61, 158, 152, 78] },
  P: { w: 350, h: 500, ox: 85, oy: 55, sw: 180, sh: 360, mon: [168, 106], lsS: [5, 5, 69, 44], cols: 2, stS: [[77, 5, 106, 24], [113, 5, 142, 24], [149, 5, 177, 24]], shpS: [120, 172, 176, 195], pod: [71, 287, 190, 128], tall: true }
};
// ids in the map picture (red channel / 10) -> the part they belong to
const PART = { 1: 'life', 2: 'life', 3: 'food', 4: 'food', 5: 'water', 6: 'water', 7: 'aid', 8: 'aid', 9: 'ship', 10: 'ship', 11: 'log', 12: 'log', 17: 'log', 13: 'pod' };
const NAMES = { life: 'Life Support', food: 'Food', water: 'Water', aid: 'First Aid', pod: 'Stasis Pod', log: 'Communications Log', ship: 'Ship Status' };

/* ---------- small pixel lettering ---------- */
const F = {}; // each letter: rows from the top of a capital down to the tail of a g
`L #... #... #... #... #... #... ####|S .### #... #... .##. ...# ...# ###.|F #### #... #... ###. #... #... #...|W #...# #...# #...# #.#.# #.#.# ##.## #...#|A .##. #..# #..# #### #..# #..# #..#|C .### #... #... #... #... #... .###|D ###. #..# #..# #..# #..# #..# ###.
i # . # # # # #|f .## .#. ### .#. .#. .#. .#.|e .... .... .##. #..# #### #... .###|u .... .... #..# #..# #..# #..# .###|p .... .... ###. #..# #..# #..# ###. #... #...|o .... .... .##. #..# #..# #..# .##.|r ... ... #.# ##. #.. #.. #..|t .#. .#. ### .#. .#. .#. .##|d ...# ...# .### #..# #..# #..# .###|a .... .... .##. ...# .### #..# .###|m ..... ..... ####. #.#.# #.#.# #.#.# #.#.#|n .... .... ###. #..# #..# #..# #..#|c .... .... .### #... #... #... .###|s .... .... .### #... .##. ...# ###.|h #... #... ###. #..# #..# #..# #..#|y .... .... #..# #..# #..# .### ...# ...# .##.|g .... .... .### #..# #..# .### ...# ...# .##.
0 ### #.# #.# #.# #.# #.# ###|1 .#. ##. .#. .#. .#. .#. ###|2 ### ..# ..# ### #.. #.. ###|3 ### ..# ..# .## ..# ..# ###|4 #.# #.# #.# ### ..# ..# ..#|5 ### #.. #.. ### ..# ..# ###|6 ### #.. #.. ### #.# #.# ###|7 ### ..# ..# ..# .#. .#. .#.|8 ### #.# #.# ### #.# #.# ###|9 ### #.# #.# ### ..# ..# ###`.split(/[|\n]/).forEach(l => { const p = l.split(' '); F[p[0]] = p.slice(1); });
const BOLD = `.###. ##.## ##.## ##.## ##.## ##.## .###.|..##. .###. ..##. ..##. ..##. ..##. .####|####. ...## ...## .###. ##... ##... #####|####. ...## ...## .###. ...## ...## ####.|##.## ##.## ##.## ##### ...## ...## ...##|##### ##... ##... ####. ...## ...## ####.|.###. ##... ##... ####. ##.## ##.## .###.|##### ...## ...## ..##. ..##. .##.. .##..|.###. ##.## ##.## .###. ##.## ##.## .###.|.###. ##.## ##.## .#### ...## ...## .###.`.split('|').map(l => l.split(' '));
const ICON = {
  heart: '.##..##. ######## ######## ######## .######. ..####.. ...##... ........', air: '.###.... #...#... #...#... #...#... #...###. .###...# .....##. ....####',
  food: '...####. ..###### ..###### ..###### ..#####. ..##.... ###..... .##.....', drop: '...##... ...##... ..####.. ..####.. .######. .######. .######. ..####..',
  bolt: '....##.. ...##... ..##.... .######. ....##.. ...##... ..##.... ..#.....', sleep: '#####... ...#.... ..#..... .#...### #####..# ......#. .....### ........',
  fuel: '.###..#. .#.#..## ######.# #....#.# #.##.#.# #.##.#.# #....#.# ######..', hull: '######## ##....## ##....## ##....## .##..##. .##..##. ..####.. ...##...' };
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd' };

/* ---------- set-up ---------- */
const $ = id => document.getElementById(id), cv = $('roomCanvas'), g = cv.getContext('2d'), A = {};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rnd = (a, b) => { const s = Math.sin(a * 127.1 + (b || 0) * 311.7) * 43758.5453; return s - Math.floor(s); };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let R, K, W, H, S, dx, dy, ids, glow, uv, pic, px, ph, heat, smoke, hover = null, focus = null, tipAt = null, logBox, lampBox, monBox, boxes, shutIds;
function size() {
  const d = devicePixelRatio || 1, vw = innerWidth, vh = innerHeight; K = vw / vh > 1.05 ? 'L' : 'P'; R = ROOMS[K];
  let k = Math.min(vw * d / R.sw, vh * d / R.sh); if (k >= 4) k = Math.floor(k); // whole screen pixels per art pixel when there is room
  S = k / d; W = Math.ceil(vw / S); H = Math.ceil(vh / S); cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px'; g.imageSmoothingEnabled = false;
  dx = Math.round((W - R.sw) / 2) - R.ox; dy = Math.round((H - R.sh) / 2) - R.oy; if (R.tall) dy = Math.max(Math.min(dy, -R.oy + 24), Math.min(0, H - R.h)); // where the room picture goes
  const st = $('room').style; st.setProperty('--art', S + 'px'); st.setProperty('--fs', clamp(Math.min(vw * (R.tall ? .062 : .034), vh * (R.tall ? .034 : .062)), 20, 40) + 'px'); st.setProperty('--ps', (R.tall ? clamp(Math.min(vw * .062, vh * .034), 20, 40) : clamp(vh * .037, 17, 40)) + 'px');
  readMap(); hideTip();
  // the test panel starts at the top of the monitor in the wide room, and under ship status in the upright one
  st.setProperty('--panel-top', (R.tall ? boxes.ship[3] + dy + 3 : monBox[1] + dy) * S + 'px'); $('room').classList.toggle('wide', !R.tall);
}
function readMap() {
  const m = A['room_' + K + '_map'], c = canvas(R.w, R.h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0); const q = x.getImageData(0, 0, R.w, R.h).data;
  ids = new Uint8Array(R.w * R.h); uv = []; const lo = [255, 255], hi = [0, 0], box = {}, grow = (k, i) => { const X = i % R.w, Y = i / R.w | 0, b = box[k] || (box[k] = [X, Y, X, Y]); b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y); };
  for (let i = 0; i < ids.length; i++) { const id = ids[i] = Math.round(q[i * 4] / 10); if (id === 16) { const a = q[i * 4 + 1], c = q[i * 4 + 2]; uv.push(i, a, c); lo[0] = Math.min(lo[0], a); lo[1] = Math.min(lo[1], c); hi[0] = Math.max(hi[0], a); hi[1] = Math.max(hi[1], c); }
    const p = PART[id]; if (id === 12) grow('scr', i); if (id === 17) grow('lamp', i); if (p) { const X = i % R.w, Y = i / R.w | 0, b = box[p] || (box[p] = [X, Y, X, Y]); b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y); } }
  for (let i = 0; i < uv.length; i += 3) for (let k = 0; k < 2; k++) uv[i + 1 + k] = clamp(Math.floor((uv[i + 1 + k] - lo[k]) / (hi[k] - lo[k]) * R.mon[k]), 0, R.mon[k] - 1);
  logBox = box.scr; lampBox = box.lamp; boxes = box; monBox = [1e9, 1e9, 0, 0]; for (let q = 0; q < uv.length; q += 3) { const X = uv[q] % R.w, Y = uv[q] / R.w | 0; monBox = [Math.min(monBox[0], X), Math.min(monBox[1], Y), Math.max(monBox[2], X), Math.max(monBox[3], Y)]; }
  // the stasis pod's control panel counts as part of the pod
  { const b = box.pod; for (let Y = Math.round(b[1] + (b[3] - b[1]) * .45); Y <= b[3]; Y++) { let f = -1, l = -1; for (let X = b[0]; X <= b[2]; X++) if (ids[Y * R.w + X] === 13) { if (f < 0) f = X; l = X; } for (let X = f; f >= 0 && X <= l; X++) ids[Y * R.w + X] = 13; } }
  // a highlight for each part: a light wash and a bright edge
  glow = {}; shutIds = new Uint8Array(R.w * R.h);
  { x.drawImage(A['room_' + K + '_shut'], 0, 0); const q2 = x.getImageData(0, 0, R.w, R.h).data; for (let i = 0; i < shutIds.length; i++) shutIds[i] = q2[i * 4] > 60 || ids[i] === 13 && i / R.w > box.pod[1] + (box.pod[3] - box.pod[1]) * .45 ? 13 : ids[i] === 13 ? 0 : ids[i]; }
  for (const p of [...Object.keys(NAMES), 'shut']) {
    const c = canvas(R.w, R.h), x = c.getContext('2d'), im = x.createImageData(R.w, R.h), own = p === 'shut' ? i => shutIds[i] === 13 : i => PART[ids[i]] === p;
    for (let y = 2; y < R.h - 2; y++) for (let X = 2; X < R.w - 2; X++) { const i = y * R.w + X, o = i * 4; if (own(i)) { im.data.set([255, 214, 110, 34], o); } else if (own(i - 1) || own(i + 1) || own(i - R.w) || own(i + R.w)) im.data.set([255, 233, 150, 255], o); }
    x.putImageData(im, 0, 0); glow[p] = c;
  }
  const keys = $('keys'); keys.textContent = '';
  for (const p of ['life', 'food', 'water', 'aid', 'log', 'pod', 'ship']) {
    const b = document.createElement('button'), r = box[p]; b.type = 'button'; b.dataset.part = p;
    Object.assign(b.style, { left: (r[0] + dx) * S + 'px', top: (r[1] + dy) * S + 'px', width: (r[2] - r[0]) * S + 'px', height: (r[3] - r[1]) * S + 'px' });
    b.onclick = () => open(p, b); b.onfocus = () => { if (b.matches(':focus-visible')) { focus = p; showTip(NAMES[p], partBox(p)); } }; b.onblur = () => { focus = null; hideTip(); }; keys.append(b);
  }
  labels();
  pic = canvas(...R.mon); px = pic.getContext('2d', { willReadFrequently: true }); heat = new Float32Array(R.mon[0] * R.mon[1]); smoke = new Float32Array(heat.length);
}

function labels() { // what a screen reader says for each part
  const say = ids => ': ' + ids.map(id => stats[id].name + ' ' + shown(id)).join(', '), more = { food: ': ' + shown('food'), water: ': ' + shown('water'), aid: ': ' + shown('first_aid'), life: say(LIFE), ship: say(['day', ...SHIP]) };
  for (const b of $('keys').children) b.setAttribute('aria-label', NAMES[b.dataset.part] + (more[b.dataset.part] || ''));
}

/* ---------- drawing helpers ---------- */
const text = (s, x, y, col) => { g.fillStyle = col; for (const ch of s) { if (ch === ' ') { x += 3; continue; } const l = F[ch]; l.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') g.fillRect(x + i, y + j, 1, 1); }); x += l[0].length + 1; } return x; };
const bold = (n, x, y, col) => { g.fillStyle = col; for (const ch of String(n)) { BOLD[ch].forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '#') g.fillRect(x + i, y + j, 1, 1); }); x += 6; } return x; };
const width = s => [...s].reduce((n, ch) => n + (ch === ' ' ? 3 : F[ch][0].length + 1), -1);
const icon = (n, x, y, col) => { g.fillStyle = col; ICON[n].split(' ').forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') g.fillRect(x + i, y + j, 1, 1); }); };
function seg(n, x, y) { // one large display digit, 8 x 13, with its unlit bars faintly visible
  const bars = { a: [1, 0, 6, 2], b: [6, 1, 2, 5], c: [6, 7, 2, 5], d: [1, 11, 6, 2], e: [0, 7, 2, 5], f: [0, 1, 2, 5], g: [1, 5, 6, 2] };
  for (const b in bars) { g.fillStyle = '#0f2027'; g.fillRect(x + bars[b][0], y + bars[b][1], bars[b][2], bars[b][3]); }
  if (n !== null) for (const b of SEG[n]) { g.fillStyle = NUM; g.fillRect(x + bars[b][0], y + bars[b][1], bars[b][2], bars[b][3]); }
}
const X = v => Math.round(v + R.ox + dx), Y = v => Math.round(v + R.oy + dy);

/* ---------- the monitor's camera picture ---------- */
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
const FIRE = [[90, 20, 16], [150, 40, 18], [211, 85, 22], [246, 146, 42], [255, 207, 92], [255, 242, 189]], SMOKE = [[126, 84, 122], [99, 64, 104], [70, 45, 78], [48, 32, 58]];
function plume(f, t, seed, n, life, x, y, vx, vy, spread, r0, r1, v) {
  const [w, h] = R.mon;
  for (let i = 0; i < n; i++) {
    const p = t / life + i / n, k = Math.floor(p), a = p - k, u = rnd(i + seed, k), q = rnd(i + seed + 50, k), cx = x + (u - .5) * spread * (1 + a) + vx * a, cy = y + vy * a * (.7 + .6 * q), r = r0 + (r1 - r0) * a, s = v * (1 - a) * Math.min(1, a * 8 + .3);
    for (let j = Math.max(0, cy - r | 0); j <= Math.min(h - 1, cy + r); j++) for (let m = Math.max(0, cx - r | 0); m <= Math.min(w - 1, cx + r); m++) { const d = 1 - ((m - cx) ** 2 + (j - cy) ** 2) / (r * r); if (d > 0) f[j * w + m] += s * d * d; }
  }
}
function monitor(t) {
  const [w, h] = R.mon, hz = Math.round(h * (R.tall ? .60 : .62)), z = R.tall ? .60 : .52, wr = R.tall ? 1.05 : .92, bx = Math.round(w * (R.tall ? .66 : .70));
  px.imageSmoothingEnabled = true; const sx = w * (R.tall ? .34 : .40);
  px.fillStyle = '#c98f8f'; px.fillRect(0, 0, w, h);
  { const z2 = Math.max(z, w / 520), ow = 540 * z2; px.drawImage(A.sky, Math.round(clamp(sx - 284 * z2, w - ow, 0)), hz - 250 * z2, ow, 430 * z2); }
  px.drawImage(A.far1, -60, hz - 122 * .5 + 6, 640 * .6, 160 * .5);
  px.imageSmoothingEnabled = false;
  plume(smoke, t * .7, 11, 34, 8, bx + 1, hz - 34 * wr, 44 * wr, -80 * wr, 8 * wr, 4 * wr + 1, 20 * wr, .5); plume(heat, t, 12, 26, 1.1, bx + 1, hz - 26 * wr, 3, -24 * wr, 14 * wr, 4 * wr + 1, 1.4, .45);
  flush(0); px.imageSmoothingEnabled = true; px.drawImage(A.wreck_small, bx - 55 * wr, hz - 50 * wr, 110 * wr, 80 * wr); px.imageSmoothingEnabled = false;
  plume(heat, t, 13, 18, .9, bx, hz - 21 * wr, 2, -14 * wr, 10 * wr, 3 * wr + 1, 1.3, .45); plume(heat, t, 14, 8, .8, bx + 16 * wr, hz - 2, 1, -9 * wr, 5, 2, 1.2, .5); flush(1.2);
  px.drawImage(A.far2, 40, 10, 420, 110, -20, hz - 34, 420 * .75, 110 * .62);
  px.drawImage(A.ground, 90, 44, w, h - hz + 14, 0, hz - 10 + (R.tall ? 0 : -2), w, h - hz + 14);
  for (let i = 0; i < 26; i++) { const d = .5 + rnd(i, 1), x = (rnd(i, 2) * (w + 20) + t * 22 * d) % (w + 20) - 10; px.fillStyle = i % 3 ? '#b68095' : '#e2b19f'; px.fillRect(x | 0, hz - 8 + rnd(i, 3) * (h - hz + 8) | 0, d > 1 ? 2 : 1, 1); }
}
let fim; function flush(min) {
  const [w, h] = R.mon; if (!fim || fim.c.width !== w) { const c = canvas(w, h), x = c.getContext('2d'); fim = { c, x, im: x.createImageData(w, h) }; } const d = fim.im.data;
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i++) { const b = B4[(j & 3) * 4 + (k & 3)], a = heat[i], s = smoke[i], o = i * 4; let c = null; const v = a * 6 + b * 1.1 - .7; if (a > .05 && v > min) c = FIRE[Math.min(5, v | 0)]; else if (s > .06 && s + b * .8 > .42) c = SMOKE[clamp((s - .4) * 3.6 + b | 0, 0, 3)]; if (c) { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } else d[o + 3] = 0; heat[i] = smoke[i] = 0; }
  fim.x.putImageData(fim.im, 0, 0); px.drawImage(fim.c, 0, 0);
}
let mon; function paintMonitor(t) {
  monitor(t); const [w, h] = R.mon, s = px.getImageData(0, 0, w, h).data; if (!mon || mon.c.width !== R.w || mon.c.height !== R.h) { const c = canvas(R.w, R.h), x = c.getContext('2d'); mon = { c, x, im: x.createImageData(R.w, R.h) }; mon.im.data.fill(0); }
  const d = mon.im.data, roll = calm ? -99 : (t * 9) % (h + 60), gl = !calm && rnd(Math.floor(t * 7), 5) > .985 ? rnd(Math.floor(t * 7), 6) * h | 0 : -9; // a slow bright band, and now and then a slipped line
  for (let q = 0; q < uv.length; q += 3) { const i = uv[q], v = uv[q + 2]; let u = uv[q + 1]; if (Math.abs(v - gl) < 2) u = Math.min(w - 1, u + 5);
    const o = (v * w + u) * 4, e = i * 4, ex = Math.min(u, w - 1 - u) / w, ey = Math.min(v, h - 1 - v) / h; let m = ((i / R.w | 0) & 1 ? 1.03 : .90) * (.80 + .20 * Math.min(1, Math.min(ex * 22, ey * 9))); if (Math.abs(v - roll) < 4) m *= 1.07;
    d[e] = s[o] * m; d[e + 1] = s[o + 1] * m; d[e + 2] = s[o + 2] * m + 3; d[e + 3] = 255; }
  mon.x.putImageData(mon.im, 0, 0); g.drawImage(mon.c, dx, dy);
}

/* ---------- the broken light: one or two soft flickers every 10 to 15 seconds ---------- */
const flicks = [];
function light(t) {
  if (calm) return 0;
  while (!flicks.length || flicks[flicks.length - 1][0] < t + 20) { const n = flicks.length, last = n ? flicks[n - 1][0] : -6; flicks.push([last + 10 + Math.random() * 5, Math.random() < .55 ? 2 : 1, .5 + Math.random() * .35]); }
  let b = 0;
  for (const [at, n, gap] of flicks) for (let i = 0; i < n; i++) { const a = t - at - i * gap, len = .30 + .12 * i; if (a > 0 && a < len) b = Math.max(b, Math.sin(Math.PI * Math.min(1, a / len)) ** .7 * (i ? 1 : .75)); }
  return Math.round(b * 6) / 6;
}

/* ---------- the stat icons on a display, and where they are for tooltips ---------- */
let spots = [];
function stat(id, x, y, named) { const s = reading(id); icon(s[1], x, y, NUM); const e = s[2] > 99 ? text(String(s[2]), x + 11, y, NUM) : bold(s[2], x + 11, y, NUM); // three thin digits take the room of two bold ones
  if (named) spots.push({ name: s[0], icon: s[1], x0: x - 2, y0: y - 2, x1: Math.max(e, x + 23), y1: y + 9 }); }
function displays(t) {
  spots = [];
  const L = R.lsS, rows = LIFE.length / R.cols, cw = (L[2] - L[0]) / R.cols, rh = (L[3] - L[1]) / rows, order = R.tall ? [0, 1, 2, 3, 4, 5] : [0, 2, 4, 1, 3, 5]; // pairs stay together: health and oxygen, hunger and thirst, energy and exhaustion
  order.forEach((k, i) => stat(LIFE[k], X(L[0] + (i % R.cols) * cw + (cw - 23) / 2), Y(L[1] + Math.floor(i / R.cols) * rh + (rh - 7) / 2)));
  STORES.forEach((id, i) => { const d = R.stS[i], s = String(shown(id)).padStart(2, '0'), x = X((d[0] + d[2]) / 2) - 9, y = Y((d[1] + d[3]) / 2) - 6; [...s].forEach((n, k) => seg(+n, x + k * 10, y)); });
  const h = R.shpS, day = 'Day ' + shown('day');
  if (R.tall) { text(day, X((h[0] + h[2]) / 2) - (width(day) >> 1), Y(h[1] + 2), NUM); SHIP.forEach((s, i) => stat(s, X(h[0] + 4 + i * 27), Y(h[1] + 13), true)); }
  else { const w = width(day), left = w > 25 ? 0 : 1, x0 = Math.max(26, left + w + 2), gap = Math.min(26, 54 - x0); text(day, X(h[0] + left), Y(h[1] + 3), NUM); SHIP.forEach((s, i) => stat(s, X(h[0] + x0 + i * gap), Y(h[1] + 3), true)); } // a longer day number moves the rest along
  // the comms set: a voice trace on its little screen, and a light that blinks when there are messages
  const b = logBox; if (b) { const x0 = b[0] + dx, x1 = b[2] + dx, my = Math.round((b[1] + b[3]) / 2) + dy, hh = Math.max(1, (b[3] - b[1] >> 1) - 1); for (let x = x0 + 1; x < x1; x += 2) { const k = calm ? .4 : Math.abs(Math.sin(x * .7 + t * 1.3) * Math.sin(x * .23 - t * .6)), a = Math.round(k * hh); g.fillStyle = k > .5 ? NUM : '#3d6c74'; g.fillRect(x, my - a, 1, a * 2 + 1); } }
  if (lampBox && (calm || t % 2.4 < .5)) { g.fillStyle = '#ff5a3a'; g.fillRect(lampBox[0] + dx, lampBox[1] + dy, lampBox[2] - lampBox[0] + 1, lampBox[3] - lampBox[1] + 1); }
}

/* ---------- the stasis pod: open and empty, or shut with someone inside ---------- */
let shutPod = false;
function pod(b) { // the room picture has it open; the shut one is laid over it
  if (!shutPod) return; const [x, y] = R.pod; g.drawImage(A['room_' + K + '_pod_off'], x + dx, y + dy);
  if (b > 0) { g.globalAlpha = b; g.drawImage(A['room_' + K + '_pod_on'], x + dx, y + dy); g.globalAlpha = 1; }
}

/* ---------- frame ---------- */
let t0 = 0, held = null;
function render(t, force) {
  g.drawImage(A['room_' + K + '_off'], dx, dy); const b = force === undefined ? light(t) : force;
  if (b > 0) { g.globalAlpha = b; g.drawImage(A['room_' + K + '_on'], dx, dy); g.globalAlpha = 1; }
  pod(b);
  // panels keep going past the edge of the picture on very wide or tall windows
  g.fillStyle = '#050409'; if (dx > 0) { g.fillRect(0, 0, dx, H); g.fillRect(dx + R.w, 0, W, H); } if (dy > 0) g.fillRect(0, 0, W, dy); if (dy + R.h < H) g.fillRect(0, dy + R.h, W, H);
  paintMonitor(t); displays(t);
  // dust drifting through the good light
  for (let i = 0; i < 16; i++) { const x = X(R.sw * (.5 + .5 * rnd(i, 1)) + Math.sin(t * .3 + i) * 6), y = Y(R.sh * (.52 + .4 * ((rnd(i, 2) + t * .012 * (1 + rnd(i, 3))) % 1))); g.fillStyle = 'rgba(255,233,176,' + (.10 + .12 * Math.sin(t * .8 + i * 2) ** 2).toFixed(2) + ')'; g.fillRect(x, y, 1, 1); }
  const p = hover || focus; if (p && $('veil').hidden) g.drawImage(glow[p === 'pod' && shutPod ? 'shut' : p], dx, dy);
}
let last = 0; function tick(now) { requestAnimationFrame(tick); if (now - last < 32) return; last = now; if (held === null) render((now - t0) / 1000); }

/* ---------- pointer, tooltips, pop-ups ---------- */
const at = e => { const x = Math.floor(e.clientX / S), y = Math.floor(e.clientY / S), i = (y - dy) * R.w + x - dx, inside = x - dx >= 0 && x - dx < R.w && y - dy >= 0 && y - dy < R.h; return { x, y, part: inside ? PART[(shutPod ? shutIds : ids)[i]] || null : null, spot: spots.find(s => x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) }; };
const spotBox = s => [s.x0, s.y0, s.x1, s.y1], partBox = p => { const b = boxes[p]; return [Math.max(0, b[0] + dx), Math.max(0, b[1] + dy), Math.min(W, b[2] + dx), Math.min(H, b[3] + dy)]; };
function showTip(name, b) { // names above the monitor sit beside their part, names below it sit underneath, so the picture stays clear
  const T = $('tip'); if (tipAt === name) return; tipAt = name; T.textContent = name; T.hidden = false; const w = T.offsetWidth, h = T.offsetHeight, gap = 6, top = (monBox[1] + dy) * S, bot = (monBox[3] + dy + 1) * S; let x, y;
  if (b[1] * S < top) { x = b[2] * S + gap + 4; if (x + w > innerWidth - 8) x = b[0] * S - w - gap - 4; y = clamp((b[1] + b[3]) / 2 * S - h / 2, gap, Math.max(gap, top - h - gap)); }
  else { x = (b[0] + b[2]) / 2 * S - w / 2; y = b[3] * S + gap + 4; if (y + h > innerHeight - 6) y = Math.max(bot + gap, innerHeight - h - 10); }
  T.style.left = clamp(x, 8, innerWidth - w - 8) + 'px'; T.style.top = y + 'px';
}
// On a phone the thumb hides whatever is near it, so names go clear of it: left and up, else left and down, else right and up.
// The upper left corner has room for none of those, so names there go far down. Names may cover part of the monitor.
const THUMB = { x: 40, y: 30, far: 105, edge: 6 };
const iconCanvas = (n, col) => { const c = canvas(8, 8), x = c.getContext('2d'); x.fillStyle = col; ICON[n].split(' ').forEach((row, j) => { for (let i = 0; i < 8; i++) if (row[i] === '#') x.fillRect(i, j, 1, 1); }); return c; };
function fillTip(name, ic) { const T = $('tip'); tipAt = name; T.textContent = ''; if (ic) { const c = iconCanvas(ic, NUM); c.className = 'ic'; T.append(c); } T.append(name); T.hidden = false; return T; }
function showTouchTip(name, ic, tx, ty, corner) {
  const T = fillTip(name, ic), w = T.offsetWidth, h = T.offsetHeight, e = THUMB.edge, L = tx - THUMB.x - w, Rt = tx + THUMB.x, U = ty - THUMB.y - h, D = ty + THUMB.y;
  const fits = ([x, y]) => x >= e && y >= e && x + w <= innerWidth - e && y + h <= innerHeight - e;
  const far = [e + 6, Math.min(ty + THUMB.far, innerHeight - h - e)], spot = corner ? far : [[L, U], [L, D], [Rt, U], [Rt, D]].find(fits) || far;
  T.style.left = spot[0] + 'px'; T.style.top = spot[1] + 'px';
}
function hideTip() { lit(null); tipAt = null; $('tip').hidden = true; }
const nameAt = a => a.spot ? showTip(a.spot.name, spotBox(a.spot)) : a.part ? showTip(NAMES[a.part], partBox(a.part)) : hideTip();
const stage = $('room'); let from = null, press = 0, wasHold = false;
stage.addEventListener('contextmenu', e => e.preventDefault());
stage.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || !$('veil').hidden) return; if (e.target !== cv) { hover = null; hideTip(); return; } const a = at(e); hover = a.part; cv.style.cursor = a.part ? 'pointer' : ''; nameAt(a); });
stage.addEventListener('pointerleave', e => { if (e.pointerType === 'touch') return; hover = null; hideTip(); });
stage.addEventListener('pointerdown', e => { wasHold = false; if (e.pointerType !== 'touch' || e.target !== cv) return; const a = at(e); hover = a.part; clearTimeout(press); press = setTimeout(() => { if (a.part) { wasHold = true; const q = a.spot; showTouchTip(q ? q.name : NAMES[a.part], q && q.icon, e.clientX, e.clientY, a.part === 'life'); } }, 380); });
const lift = e => { if (e.pointerType !== 'touch') return; clearTimeout(press); hover = null; hideTip(); };
stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift);
cv.addEventListener('click', e => { if (wasHold) { wasHold = false; return; } const a = at(e); hideTip(); if (a.part) open(a.part, null); });
function open(p, by) {
  if (p === 'pod') { shutPod = !shutPod; return; } // for now a click switches between the two
  from = by || document.querySelector('#keys [data-part=' + p + ']'); hover = null; hideTip(); $('name').textContent = NAMES[p]; const b = $('body'); b.textContent = '';
  $('pop').classList.toggle('big', p === 'life'); if (p === 'life') lifeOverlay(b);
  if (p === 'log') { const add = (s, c) => { const q = document.createElement('p'); q.textContent = s; if (c) q.className = c; b.append(q); }; add('Day ' + shown('day'), 'day'); LOG.forEach(s => add(s)); }
  $('veil').hidden = false; $('keys').inert = true; place(); (by ? $('close') : $('pop')).focus();
}
// Life support up close: the same screen, large, with one tile per stat
let tipTimer = 0; const lit = q => { for (const x of document.querySelectorAll('.stat.on')) x.classList.remove('on'); if (q) q.classList.add('on'); };
function lifeOverlay(b) {
  for (const [k0, [name, ic, v]] of LIFE.map(reading).entries()) {
    const q = document.createElement('button'); q.type = 'button'; q.className = 'stat'; q.setAttribute('aria-label', name + ' ' + v);
    const n = canvas(String(v).length * 6 - 1, 7), x = n.getContext('2d'); x.fillStyle = NUM; [...String(v)].forEach((ch, k) => BOLD[ch].forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '#') x.fillRect(k * 6 + i, j, 1, 1); }));
    const c = iconCanvas(ic, NUM); c.className = 'i'; n.className = 'n'; q.style.setProperty('--wide', [0, 3, 1, 4, 2, 5][k0]); // three across, the pairs stack just as on the small screen
    q.append(c, n); b.append(q);
    const above = () => { const T = fillTip(name), t = q.getBoundingClientRect(), k = c.getBoundingClientRect(), w = T.offsetWidth, h = T.offsetHeight; T.style.left = clamp((t.left + t.right - w) / 2, 8, innerWidth - w - 8) + 'px'; T.style.top = Math.max(6, k.top - h - 8, t.top - h * .32) + 'px'; };
    q.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') above(); });
    q.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hideTip(); });
    q.addEventListener('focus', () => { if (q.matches(':focus-visible')) above(); }); q.addEventListener('blur', () => { if (tipAt === name) hideTip(); });
    q.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; clearTimeout(tipTimer); q.dataset.at = performance.now(); lit(q); showTouchTip(name, null, e.clientX, e.clientY); });
    const lift = e => { if (e.pointerType !== 'touch') return; e.stopPropagation(); clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, performance.now() - q.dataset.at < 380 ? 1500 : 0); }; // a quick tap leaves the name up for a moment
    q.addEventListener('pointerup', lift); q.addEventListener('pointercancel', lift);
  }
}
function place() { // pop-ups open under the monitor, and the dimming leaves it alone
  if ($('pop').classList.contains('big')) { // sized so icons and numbers land on whole pixels
    const m = 10 * S + 16, st = $('pop').style, cols = innerWidth > innerHeight ? 3 : 2, w = Math.min(innerWidth - m, cols === 3 ? innerHeight * 1.5 : innerHeight * .75, 1100), h = Math.min(innerHeight - m, cols === 3 ? w * .66 : w * 1.45), head = 56, tw = (w - 40) / cols, th = (h - head - 40) / (6 / cols), u = Math.max(3, Math.floor(Math.min(tw * .50, th * .50) / 8));
    $('veil').style.background = 'rgba(5,4,9,.72)'; $('veil').style.paddingTop = (innerHeight - h) / 2 + 'px'; st.setProperty('--w', w + 'px'); st.setProperty('--h', h + 'px'); st.setProperty('--cols', cols); $('pop').classList.toggle('three', cols === 3); st.setProperty('--u', u + 'px'); st.setProperty('--v', Math.max(2, Math.round(u * .62)) + 'px'); return;
  }
  const v = $('veil').style, y0 = (monBox[1] + dy - 3) * S, y1 = (monBox[3] + dy + 4) * S, x0 = (monBox[0] + dx - 4) * S, x1 = (monBox[2] + dx + 5) * S; v.paddingTop = y1 + 8 + 'px';
  v.background = 'none'; const D = 'rgba(5,4,9,.66)', r = (x, y, w, h) => `linear-gradient(${D},${D}) ${x}px ${y}px/${Math.max(0, w)}px ${Math.max(0, h)}px no-repeat`; v.background = [r(0, 0, innerWidth, y0), r(0, y1, innerWidth, innerHeight - y1), r(0, y0, x0, y1 - y0), r(x1, y0, innerWidth - x1, y1 - y0)].join(',');
}
function shut() { clearTimeout(tipTimer); hideTip(); $('veil').hidden = true; $('keys').inert = false; if (from) from.focus(); }
$('close').addEventListener('click', shut);
$('veil').addEventListener('click', e => { if (e.target === $('veil')) shut(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('veil').hidden) shut(); else hideTip(); } if (e.key === 'Tab' && !$('veil').hidden) { e.preventDefault(); const q = [$('close'), ...$('body').querySelectorAll('button')], k = q.indexOf(document.activeElement); q[(k + (e.shiftKey ? q.length - 1 : 1) + (k < 0 && e.shiftKey ? 1 : 0)) % q.length].focus(); } });

addEventListener('resize', () => { if (!opened) return; size(); if (!$('veil').hidden) place(); if (held !== null) render(held, 0); });
const names = 'room_L_off room_L_on room_L_map room_L_shut room_L_pod_off room_L_pod_on room_P_off room_P_on room_P_map room_P_shut room_P_pod_off room_P_pod_on wreck_small sky far1 far2 ground'.split(' ');
let opened = false;
window.room = {
  async load(data, numbers) { stats = data.stats; state = numbers; LOG = data.log; NAMES.food = stats.food.name; NAMES.water = stats.water.name; NAMES.aid = stats.first_aid.name; await Promise.all([GameData.art(names, A), GameData.font()]); },
  open() { opened = true; size(); t0 = performance.now(); requestAnimationFrame(tick); },
  refresh: labels, // call after changing a number; the displays read it by themselves
  // for the checks in tests/
  spots: () => spots, mon: () => [(monBox[0] + dx) * S, (monBox[1] + dy) * S, (monBox[2] + dx + 1) * S, (monBox[3] + dy + 1) * S], gaps: () => { let n = 0; for (const along of [R.w]) for (let a = 0; a < (along === 1 ? R.h : R.w); a++) { let first = -1, last = -1, c = 0; for (let b = 0; b < (along === 1 ? R.w : R.h); b++) { const i = along === 1 ? a * R.w + b : b * R.w + a; if (ids[i] === 16) { if (first < 0) first = b; last = b; c++; } } if (c) n += last - first + 1 - c; } return n; }, lid: v => { shutPod = !!v; },  hold(t, b, h) { held = t; hover = h || null; render(t, b); }, go() { held = null; }, flicks, light
};
})();
