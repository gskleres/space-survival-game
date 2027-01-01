// The main screen, inside the pod. The room is drawn art; the numbers, monitor picture, highlights and pop-ups are live.
(() => {
'use strict';
/* ---------- what the displays show: the numbers of the game being played are in Play.state ---------- */
let data, say, stats, NAMES = {};
const now = () => Play.state, shown = id => Math.floor(now()[id]); // numbers are kept with their fractions and shown rounded down
const thirst = () => Rules.thirstLabel(data, now()).name;
const NUM = '#9ad6ee';

/* ---------- where things sit in each version of the room (art pixels) ---------- */
const ROOMS = {
  L: { w: 470, h: 260, ox: 75, oy: 40, sw: 320, sh: 180, mon: [268, 66], lsS: [7, 5, 123, 28], stS: [[161, 7, 187, 26], [224, 7, 250, 26], [288, 7, 314, 26]], shpS: [237, 116, 313, 128], pod: [61, 158, 152, 78] },
  P: { w: 350, h: 500, ox: 85, oy: 55, sw: 180, sh: 360, mon: [168, 106], lsS: [5, 5, 69, 44], stS: [[77, 5, 106, 24], [113, 5, 142, 24], [149, 5, 177, 24]], shpS: [120, 172, 176, 195], pod: [71, 287, 190, 128], tall: true }
};
// ids in the map picture (red channel / 10) -> the part they belong to
const PART = { 1: 'life', 2: 'life', 3: 'food', 4: 'food', 5: 'water', 6: 'water', 7: 'aid', 8: 'aid', 9: 'ship', 10: 'ship', 11: 'log', 12: 'log', 17: 'log', 13: 'pod', 16: 'monitor' };


/* ---------- small pixel lettering ---------- */
const F = {}; // each letter: rows from the top of a capital down to the tail of a g
`L #... #... #... #... #... #... ####|S .### #... #... .##. ...# ...# ###.|F #### #... #... ###. #... #... #...|W #...# #...# #...# #.#.# #.#.# ##.## #...#|A .##. #..# #..# #### #..# #..# #..#|C .### #... #... #... #... #... .###|D ###. #..# #..# #..# #..# #..# ###.
i # . # # # # #|f .## .#. ### .#. .#. .#. .#.|e .... .... .##. #..# #### #... .###|u .... .... #..# #..# #..# #..# .###|p .... .... ###. #..# #..# #..# ###. #... #...|o .... .... .##. #..# #..# #..# .##.|r ... ... #.# ##. #.. #.. #..|t .#. .#. ### .#. .#. .#. .##|d ...# ...# .### #..# #..# #..# .###|a .... .... .##. ...# .### #..# .###|m ..... ..... ####. #.#.# #.#.# #.#.# #.#.#|n .... .... ###. #..# #..# #..# #..#|c .... .... .### #... #... #... .###|s .... .... .### #... .##. ...# ###.|h #... #... ###. #..# #..# #..# #..#|y .... .... #..# #..# #..# .### ...# ...# .##.|g .... .... .### #..# #..# .### ...# ...# .##.
H #..# #..# #..# #### #..# #..# #..#|T ##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..|V #...# #...# #...# #...# .#.#. .#.#. ..#..|l #. #. #. #. #. #. .#|v ... ... #.# #.# #.# #.# .#.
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
  // the Sleep Pod's control panel counts as part of the pod
  { const b = box.pod; for (let Y = Math.round(b[1] + (b[3] - b[1]) * .45); Y <= b[3]; Y++) { let f = -1, l = -1; for (let X = b[0]; X <= b[2]; X++) if (ids[Y * R.w + X] === 13) { if (f < 0) f = X; l = X; } for (let X = f; f >= 0 && X <= l; X++) ids[Y * R.w + X] = 13; } }
  // a highlight for each part: a light wash and a bright edge
  glow = {}; shutIds = new Uint8Array(R.w * R.h);
  { x.drawImage(A['room_' + K + '_shut'], 0, 0); const q2 = x.getImageData(0, 0, R.w, R.h).data; for (let i = 0; i < shutIds.length; i++) shutIds[i] = q2[i * 4] > 60 || ids[i] === 13 && i / R.w > box.pod[1] + (box.pod[3] - box.pod[1]) * .45 ? 13 : ids[i] === 13 ? 0 : ids[i]; }
  for (const p of [...Object.keys(NAMES), 'shut']) {
    const c = canvas(R.w, R.h), x = c.getContext('2d'), im = x.createImageData(R.w, R.h), own = p === 'shut' ? i => shutIds[i] === 13 : i => PART[ids[i]] === p;
    for (let y = 2; y < R.h - 2; y++) for (let X = 2; X < R.w - 2; X++) { const i = y * R.w + X, o = i * 4; if (own(i)) { if (p !== 'monitor') im.data.set([255, 214, 110, 34], o); } else if (own(i - 1) || own(i + 1) || own(i - R.w) || own(i + R.w)) im.data.set([255, 233, 150, 255], o); }
    x.putImageData(im, 0, 0); glow[p] = c;
  }
  const keys = $('keys'); keys.textContent = '';
  for (const p of ['life', 'food', 'water', 'aid', 'monitor', 'log', 'pod', 'ship']) {
    const b = document.createElement('button'), r = box[p]; b.type = 'button'; b.dataset.part = p;
    Object.assign(b.style, { left: (r[0] + dx) * S + 'px', top: (r[1] + dy) * S + 'px', width: (r[2] - r[0]) * S + 'px', height: (r[3] - r[1]) * S + 'px' });
    b.onclick = () => open(p, b); b.onfocus = () => { if (b.matches(':focus-visible')) { focus = p; showTip(NAMES[p], partBox(p)); } }; b.onblur = () => { focus = null; hideTip(); }; keys.append(b);
  }
  labels();
  pic = canvas(...R.mon); px = pic.getContext('2d', { willReadFrequently: true }); heat = new Float32Array(R.mon[0] * R.mon[1]); smoke = new Float32Array(heat.length);
}

function labels() { // what a screen reader says for each part
  const s = now(), more = { water: `: ${s.water.toFixed(1)}`, life: `: ${stats.oxygen.name} ${shown('oxygen')}${thirst() ? ', ' + thirst() : ''}`, ship: `: ${say.screen.time} ${Rules.clockText(data, s.time)}, ${stats.power.name} ${shown('power')}` };
  for (const b of $('keys').children) b.setAttribute('aria-label', NAMES[b.dataset.part] + (more[b.dataset.part] || ''));
}

/* ---------- drawing helpers ---------- */
const text = (s, x, y, col) => { g.fillStyle = col; for (const ch of s) { if (ch === ' ') { x += 3; continue; } const l = F[ch]; l.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') g.fillRect(x + i, y + j, 1, 1); }); x += l[0].length + 1; } return x; };
const bold = (n, x, y, col) => { g.fillStyle = col; for (const ch of String(n)) { BOLD[ch].forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '#') g.fillRect(x + i, y + j, 1, 1); }); x += 6; } return x; };
const width = s => [...s].reduce((n, ch) => n + (ch === ' ' ? 3 : F[ch][0].length + 1), -1);
const icon = (n, x, y, col) => { g.fillStyle = col; ICON[n].split(' ').forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') g.fillRect(x + i, y + j, 1, 1); }); };
function seg(n, x, y, w = 8) { // one large display digit, 13 tall, with its unlit bars faintly visible
  const bars = { a: [1, 0, w - 2, 2], b: [w - 2, 1, 2, 5], c: [w - 2, 7, 2, 5], d: [1, 11, w - 2, 2], e: [0, 7, 2, 5], f: [0, 1, 2, 5], g: [1, 5, w - 2, 2] };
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

/* ---------- the numbers on each display, and where they are for tooltips ---------- */
let spots = [];
function clock(x, y) { // DD:HH:MM; gives back where it ends
  for (const [i, n] of Rules.clockText(data, now().time).split(':').entries()) { if (i) { g.fillStyle = NUM; g.fillRect(x, y + 1, 1, 2); g.fillRect(x, y + 4, 1, 2); x += 2; } x = bold(n, x, y, NUM); }
  return x - 1;
}
const clockWidth = () => Rules.clockText(data, now().time).replace(/:/g, '').length * 6 + 3;
function displays(t) {
  spots = [];
  // life support: liters of oxygen, and how thirsty the player feels
  const L = R.lsS, words = thirst().split(' '), rows = words.length > 1 ? [words.slice(0, -1).join(' '), words[words.length - 1]] : words[0] ? [words[0]] : [];
  const [ox, oy, tx, ty] = R.tall ? [4, 4, 4, 21] : [5, 8, 46, 8];
  icon('air', X(L[0] + ox), Y(L[1] + oy), NUM); bold(shown('oxygen'), X(L[0] + ox + 11), Y(L[1] + oy), NUM);
  icon('drop', X(L[0] + tx), Y(L[1] + ty), NUM); rows.forEach((w, i) => text(w, X(L[0] + tx + 11), Y(L[1] + ty - (rows.length > 1 ? 5 : 0) + i * 10), NUM));
  // the stores: food and first aid aren't in the game yet, so their displays stay dark
  R.stS.forEach((d, i) => { const x = X((d[0] + d[2]) / 2), y = Y((d[1] + d[3]) / 2) - 6;
    if (i !== 1) { seg(null, x - 9, y); seg(null, x + 1, y); return; }
    const [whole, part] = now().water.toFixed(1).split('.'); [...whole.padStart(2, '0')].forEach((n, k) => seg(+n, x - 11 + k * 7, y, 6)); g.fillStyle = NUM; g.fillRect(x + 3, y + 11, 2, 2); seg(+part, x + 6, y, 6); });
  // ship status: the clock and the power
  const h = R.shpS, cw = clockWidth(), p = String(shown('power')), spot = (name, ic, x0, y0, x1) => spots.push({ name, icon: ic, x0: x0 - 2, y0: y0 - 2, x1: x1 + 1, y1: y0 + 9 });
  const power = (x, y, thin) => { icon('bolt', x, y, NUM); spot(stats.power.name, 'bolt', x, y, (thin ? text(p, x + 10, y, NUM) : bold(p, x + 10, y, NUM)) - 1); };
  if (R.tall) { const mid = X((h[0] + h[2]) / 2), x = mid - (cw >> 1); spot(say.screen.time, null, x, Y(h[1] + 2), clock(x, Y(h[1] + 2))); power(mid - (10 + p.length * 6 >> 1), Y(h[1] + 13)); }
  else { const x = X(h[0] + 1), y = Y(h[1] + 3), thin = cw > 40 && p.length > 2; spot(say.screen.time, null, x, y, clock(x, y)); power(X(h[2] - 1) - 10 - p.length * (thin ? 4 : 6), y, thin); }
  // the comms set: a voice trace on its little screen, and a light that blinks when there are new messages
  const b = logBox; if (b) { const x0 = b[0] + dx, x1 = b[2] + dx, my = Math.round((b[1] + b[3]) / 2) + dy, hh = Math.max(1, (b[3] - b[1] >> 1) - 1); for (let x = x0 + 1; x < x1; x += 2) { const k = calm ? .4 : Math.abs(Math.sin(x * .7 + t * 1.3) * Math.sin(x * .23 - t * .6)), a = Math.round(k * hh); g.fillStyle = k > .5 ? NUM : '#3d6c74'; g.fillRect(x, my - a, 1, a * 2 + 1); } }
  if (lampBox && Play.unread && (calm || t % 2.4 < .5)) { g.fillStyle = '#ff5a3a'; g.fillRect(lampBox[0] + dx, lampBox[1] + dy, lampBox[2] - lampBox[0] + 1, lampBox[3] - lampBox[1] + 1); }
}

/* ---------- the Sleep Pod: open and empty, or shut with someone inside ---------- */
let shutPod = false;
function pod(b) { // the room picture has it open; the shut one is laid over it
  if (!shutPod) return; const [x, y] = R.pod; g.drawImage(A['room_' + K + '_pod_off'], x + dx, y + dy);
  if (b > 0) { g.globalAlpha = b; g.drawImage(A['room_' + K + '_pod_on'], x + dx, y + dy); g.globalAlpha = 1; }
}

/* ---------- what can be tapped ---------- */
// On a touch screen every part that can be tapped glows in turn, in an order picked once per game. With a mouse they light up on hover instead.
const touchy = matchMedia('(pointer:coarse)'); let starts = {};
function pickGlows() {
  const T = data.timing, order = Object.keys(NAMES); let at = T.fade_to_black; // the first one starts when the screen has finished fading in
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  starts = {}; for (const p of order) { starts[p] = at; at += T.glow_gap_min + Math.random() * (T.glow_gap_max - T.glow_gap_min); }
}
function glowOf(p, t) { // 0 to 1
  if (calm) return .35; // steady when the device asks for less motion
  const T = data.timing, out = x => 1 - (1 - x) ** 2; let a = t - starts[p]; if (!(a >= 0)) return 0;
  a %= T.glow_in + T.glow_out + T.glow_wait;
  return a < T.glow_in ? out(a / T.glow_in) : a < T.glow_in + T.glow_out ? 1 - out((a - T.glow_in) / T.glow_out) : 0;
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
  if (!$('veil').hidden || !$('over').hidden) return;
  const lit = hover || focus, wash = p => g.drawImage(glow[p === 'pod' && shutPod ? 'shut' : p], dx, dy);
  if (touchy.matches) for (const p in starts) { const a = p === lit ? 0 : glowOf(p, t); if (a > 0) { g.globalAlpha = a; wash(p); } } g.globalAlpha = 1;
  if (lit) wash(lit);
}
let last = 0; function tick(ms) { requestAnimationFrame(tick); if (ms - last < 32) return; last = ms; if (held === null && !$('room').hidden) render((ms - t0) / 1000); }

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
/* ---------- pop-ups ---------- */
const make = (tag, cls, words) => { const e = document.createElement(tag); if (cls) e.className = cls; if (words !== undefined) e.textContent = words; if (tag === 'button') e.type = 'button'; return e; };
let part = null, amounts = {}, busy = false, saying = '', lookFor = 'water'; // the pop-up that is open, the amounts chosen in it, what the Pod AI is saying, and what drones look for
function open(p, by) {
  if (busy) return; const s = now();
  if (p === 'pod' && !s.awake) { Play.wake(); shutPod = false; saying = say.wake.message; p = 'wake'; }
  from = by || document.querySelector('#keys [data-part=' + (p === 'wake' ? 'pod' : p) + ']'); hover = null; hideTip(); part = p; amounts = {}; $('name').textContent = p === 'wake' ? say.wake.speaker : NAMES[p];
  $('pop').classList.toggle('big', p === 'life'); $('pop').classList.toggle('said', p === 'wake');
  $('veil').hidden = false; $('keys').inert = true; $('pop').scrollTop = 0; fillPop(); place(); (by && p !== 'wake' ? $('close') : $('pop')).focus({ preventScroll: true });
  }
function fillPop() {
  const b = $('body'), top = $('pop').scrollTop, had = b.contains(document.activeElement) ? document.activeElement.dataset.k : null; b.textContent = ''; FILL[part](b, now()); $('pop').scrollTop = top; if (part === 'log') { Play.unread = false; $('pop').scrollTop = 1e6; }
  if (had) { const q = [...b.querySelectorAll('button:not(:disabled)')]; (q.find(e => e.dataset.k === had) || $('close')).focus({ preventScroll: true }); }
}
const line = (b, words) => b.append(make('p', '', words));
const button = (words, k, f) => { const q = make('button', 'do', words); q.dataset.k = k; q.onclick = f; return q; };
// Lets the player choose an amount with step buttons, then do something with it.
function chooser(b, { id, first, most, steps, unit, show, note, go, act }) {
  const box = make('div', 'choose'), value = make('output', 'much'), says = note && make('p', 'note'), at = () => amounts[id] = clamp(amounts[id] ?? first, 1, most), keys = [];
  const draw = () => { value.textContent = show(at()); if (says) says.textContent = note(at()); for (const [q, n] of keys) q.disabled = n < 0 ? at() <= 1 : at() >= most; };
  const add = n => { const q = button((n < 0 ? '-' : '+') + unit(Math.abs(n)), id + n, () => { amounts[id] = at() + n; draw(); if (q.disabled) $('pop').focus({ preventScroll: true }); }); q.classList.add('step'); keys.push([q, n]); box.append(q); };
  steps.slice().reverse().forEach(n => add(-n)); box.append(value); steps.forEach(add); const q = button(go, id, () => act(at())); q.classList.add('go'); box.append(q); if (says) b.append(says); b.append(box); draw();
}
const TIME = { most: 2400, steps: [1, 10, 60], unit: n => n < 60 ? n + 'm' : n / 60 + 'h', show: n => (n / 60 | 0) + 'h ' + String(n % 60).padStart(2, '0') + 'm' };
const WATER = { first: 5, steps: [1, 10], unit: n => n / 10 + 'L', show: n => Play.liters(n) + 'L' };
const ended = () => now().dead || now().won;
const listen = () => { if (!Play.says.length) return false; saying = Play.says.shift(); open('wake'); return true; }; // shows what the Pod AI says next
function did() { if (ended()) { shut(); gameOver(); } else listen(); } // after something quick, the pop-up stays open and shows the new numbers
const FILL = {
  wake(b) {
    b.append(make('p', '', '')); b.lastChild.append(make('i', '', say.wake.speaker), ' ' + saying);
    const q = button('', 'next', () => {}); q.className = 'next'; q.setAttribute('aria-label', 'Continue'); const c = canvas(7, 9), x = c.getContext('2d'); x.fillStyle = '#f5d36a'; for (let i = 0; i < 5; i++) x.fillRect(i, i, 2, 9 - i * 2); q.append(c); b.append(q);
  },
  life: lifeOverlay,
  food: b => line(b, say.screen.nothing_yet), aid: b => line(b, say.screen.nothing_yet),
  water(b, s) {
    line(b, Play.fill(say.screen.in_tank, { amount: s.water.toFixed(1) })); if (!s.awake) return; const most = Rules.mostDrink(s);
    if (most) chooser(b, { ...WATER, id: 'drink', most, go: say.screen.drink, act: n => { Play.drink(n); did(); } }); else line(b, say.screen.no_water);
  },
  ship(b, s) {
    const f = make('div', 'facts'); b.append(f); line(f, `${say.screen.time} ${Rules.clockText(data, s.time)}`); line(f, `${stats.power.name} ${(Math.floor(s.power * 10) / 10).toFixed(1)} kWh`);
    line(f, Rules.daylight(data, s.time) ? Play.fill(say.screen.solar_day, { amount: Rules.solar(data, s) }) : say.screen.solar_night);
    const run = make('div', 'run'), W = say.screen, cost = Rules.repairCost(data, s); b.append(run); line(run, W[['panel_damaged', 'panel_patched', 'panel_repaired'][s.panel]]); line(run, Play.fill(W.scrap, { amount: s.scrap }));
    if (s.awake && s.panel < 2) { const q = button(Play.fill(s.panel ? W.repair : W.patch, { amount: cost }), 'repair', () => { Play.repair(); did(); }); q.disabled = s.scrap < cost; run.append(q); }
    if (s.awake) chooser(b, { ...TIME, id: 'rest', first: data.rules.rest_minutes, go: say.screen.rest, act: n => skip(n, false) });
  },
  pod(b) { chooser(b, { ...TIME, id: 'sleep', first: data.rules.sleep_minutes, go: say.screen.sleep, act: n => skip(n, true) }); },
  monitor(b, s) {
    const W = say.screen, f = make('div', 'facts row'), power = data.rules.drone_power; b.append(f); line(f, Play.fill(W.drones_ready, { ready: Rules.ready(s), all: s.drones })); line(f, Play.fill(W.scrap, { amount: s.scrap })); line(f, Play.fill(W.flight_cost, { power }));
    if (Play.found) line(b, Play.found);
    if (s.awake) fly(b, s);
    for (const q of s.flights) line(b, Play.fill(W['back_' + q.what], { time: Rules.span(Math.max(0, q.back - s.time)) })); // under the buttons, so those stay in place
  },
  log(b, s) {
    if (!Play.log.length) line(b, say.screen.log_empty);
    for (const m of Play.log) { const q = make('p', 'entry'); q.append(make('span', 'when', Rules.clockText(data, m.time)), ' '); if (m.speaker) q.append(make('i', '', m.speaker), ' '); q.append(m.text); b.append(q); }
    beacon(b, s);
  }
};
function fly(b, s) { // sending out a drone, alone or piloted
  const W = say.screen, power = data.rules.drone_power;
  if (!Rules.ready(s)) return line(b, W.no_drone); if (!Rules.canFly(data, s)) return line(b, Play.fill(W.low_power, { power }));
  const pick = make('div', 'pick'); for (const k of ['water', 'scrap']) { const q = button(W['look_' + k], 'look_' + k, () => { lookFor = k; fillPop(); }); q.setAttribute('aria-pressed', lookFor === k); pick.append(q); } b.append(pick);
  const alone = button(Play.fill(W.launch, { time: Rules.span(data.rules.drone_hours * 60) }), 'launch', () => { Play.launch(lookFor); did(); }); alone.classList.add('alone'); pick.append(alone);
  const most = data.rules.pilot_hours * 60; chooser(b, { ...TIME, id: 'pilot', first: most, most, go: W.pilot, act: n => skip(n, false, () => Play.pilot(lookFor, n)) });
}
function beacon(b, s) { // the Distress Beacon, under the messages
  const W = say.screen, B = Rules.beacon(data), box = make('section', 'beacon'), run = make('div', 'run'), left = t => Rules.span(Math.max(0, t - s.time)); b.append(box); box.append(run);
  line(run, Play.fill(W.beacon, { amount: +(Math.floor((s.beacon + 1e-6) * 10) / 10).toFixed(1), most: B.holds }));
  const words = { sent: ['reply_in', s.due, B.signal], reply: ['return_in', s.due, B.back], returned: ['confirm_in', s.fleet], confirmed: ['fleet_in', s.fleet] }[s.signal]; if (words) line(box, Play.fill(W[words[0]], { time: left(words[1]), power: words[2] }));
  if (!s.awake) return; run.append(button(s.charging ? W.stop_charging : W.charge, 'charge', () => { Play.charge(); did(); }));
  const go = (k, power, can, f) => { const q = button(Play.fill(W[k], { power }), k, () => { f(); did(); }); q.disabled = !can; q.classList.add('wide'); box.append(q); };
  if (s.signal === 'none') go('send_signal', B.signal, Rules.canSend(data, s), Play.send); if (s.signal === 'returned') go('send_confirmation', B.back, Rules.canConfirm(data, s), Play.confirm);
}
const wait = s => new Promise(r => setTimeout(r, s * 1000));
async function skip(minutes, asleep, flight) { // sleeping, resting and piloting a drone: the screen goes dark while the time passes, unless it's only a few minutes
  if (busy) return; busy = true; shut(); const c = $('curtain'), dark = asleep || minutes >= 10; if (asleep) shutPod = true;
  if (dark) { c.style.transitionDuration = '.5s'; if (asleep) await wait(.5); c.classList.add('down'); await wait(.7); }
  flight ? flight() : Play[asleep ? 'sleep' : 'rest'](minutes); if (!now().dead) shutPod = false; if (dark) c.classList.remove('down'); busy = false;
  if (ended()) gameOver(); else if (!listen() && flight) open('monitor'); // back to the drones, to see what it found
}
function gameOver() {
  const s = now(), o = say.game_over; $('over').classList.toggle('won', s.won); $('overTitle').textContent = s.won ? o.won_title : o.title; $('overWhy').textContent = s.won ? o.won : o[s.dead]; $('overTime').textContent = Play.fill(o.survived, { time: Rules.span(s.time - s.woke) });
  $('overMenu').textContent = o.menu; $('over').hidden = false; $('keys').inert = true; $('overMenu').focus({ preventScroll: true });
}
// Life support up close: the same screen, large. Oxygen and its recycler, and how thirsty the player feels.
let tipTimer = 0; const lit = q => { for (const x of document.querySelectorAll('.stat.on')) x.classList.remove('on'); if (q) q.classList.add('on'); };
function tile(name, ic, big) { // an icon and its reading; the name shows on hover, or while it's touched
  const q = make('button', 'stat'), c = iconCanvas(ic, NUM); q.dataset.k = ic; c.className = 'i'; q.setAttribute('aria-label', name + ' ' + (big.dataset.says || big.textContent)); q.append(c, big);
  const beside = () => { const T = fillTip(name), t = q.getBoundingClientRect(), w = T.offsetWidth, h = T.offsetHeight; T.style.left = clamp(big.getBoundingClientRect().right + 14, 8, innerWidth - w - 8) + 'px'; T.style.top = (t.top + t.bottom - h) / 2 + 'px'; }; // beside the reading, clear of the buttons
  q.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') beside(); });
  q.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hideTip(); });
  q.addEventListener('focus', () => { if (q.matches(':focus-visible')) beside(); }); q.addEventListener('blur', () => { if (tipAt === name) hideTip(); });
  q.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; clearTimeout(tipTimer); q.dataset.at = performance.now(); lit(q); showTouchTip(name, null, e.clientX, e.clientY); });
  const lift = e => { if (e.pointerType !== 'touch') return; e.stopPropagation(); clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, performance.now() - q.dataset.at < 380 ? 1500 : 0); }; // a quick tap leaves the name up for a moment
  q.addEventListener('pointerup', lift); q.addEventListener('pointercancel', lift); return q;
}
function lifeOverlay(b, s) {
  const v = String(shown('oxygen')), n = canvas(v.length * 6 - 1, 7), x = n.getContext('2d'); x.fillStyle = NUM; [...v].forEach((ch, k) => BOLD[ch].forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '#') x.fillRect(k * 6 + i, j, 1, 1); })); n.className = 'n'; n.dataset.says = v;
  const air = make('section'), body = make('section'), run = make('div', 'run'), W = say.screen; b.append(air, body);
  air.append(tile(stats.oxygen.name, 'air', n), run); run.append(make('p', '', `${Play.fill(W.recycler, { percent: s.recycler })} ${s.recyclerOn ? s.powerOut ? W.no_power : W.on : W.off}`));
  if (s.awake) {
    run.append(button(s.recyclerOn ? W.turn_off : W.turn_on, 'flip', () => { Play.flip(); did(); })); const most = Rules.mostAdd(data, s);
    if (most >= 1) chooser(air, { ...WATER, first: 1, id: 'add', most, note: n => Play.fill(W.makes_oxygen, { oxygen: n * data.rules.water_to_oxygen }), go: W.add_water, act: n => { Play.addWater(n); did(); } });
    else line(air, Rules.mostDrink(s) ? W.oxygen_full : W.no_water);
  }
  body.append(tile(stats.thirst.name, 'drop', make('span', 'feel', thirst())));
}
function place() { // pop-ups open under the monitor, and the dimming leaves it alone
  $('room').classList.toggle('low', innerHeight < 500);
  if ($('pop').classList.contains('big')) { // sized so icons and numbers land on whole pixels
    const u = clamp(Math.floor(Math.min(innerWidth, innerHeight) * .0125), 4, 9), st = $('pop').style; st.setProperty('--u', u + 'px'); $('veil').style.background = 'rgba(5,4,9,.72)'; $('veil').style.paddingTop = 10 + 'px'; $('veil').style.paddingTop = Math.max(10, (innerHeight - $('pop').offsetHeight) / 2) + 'px'; return;
  }
  const v = $('veil').style, y0 = (monBox[1] + dy - 3) * S, y1 = (monBox[3] + dy + 4) * S, x0 = (monBox[0] + dx - 4) * S, x1 = (monBox[2] + dx + 5) * S; v.paddingTop = y1 + 8 + 'px';
  v.background = 'none'; const D = 'rgba(5,4,9,.66)', r = (x, y, w, h) => `linear-gradient(${D},${D}) ${x}px ${y}px/${Math.max(0, w)}px ${Math.max(0, h)}px no-repeat`; v.background = [r(0, 0, innerWidth, y0), r(0, y1, innerWidth, innerHeight - y1), r(0, y0, x0, y1 - y0), r(x1, y0, innerWidth - x1, y1 - y0)].join(',');
}
function shut() { clearTimeout(tipTimer); hideTip(); $('veil').hidden = true; $('keys').inert = false; if (from) from.focus(); if (part === 'wake' && !busy && !ended()) listen(); }
$('close').addEventListener('click', shut); $('pop').addEventListener('click', e => { if (part === 'wake' && e.target.isConnected) shut(); }); // a tap anywhere on the message continues, but not the tap on the button that brought it up
$('veil').addEventListener('click', e => { if (e.target === $('veil') && part !== 'wake') shut(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('veil').hidden) shut(); else hideTip(); } if (e.key === 'Tab' && !$('veil').hidden) { e.preventDefault(); const q = [...(part === 'wake' ? [] : [$('close')]), ...$('body').querySelectorAll('button:not(:disabled)')], k = q.indexOf(document.activeElement); q[(k + (e.shiftKey ? q.length - 1 : 1) + (k < 0 && e.shiftKey ? 1 : 0)) % q.length].focus(); } });

addEventListener('resize', () => { if (!opened || $('room').hidden) return; size(); if (!$('veil').hidden) place(); if (held !== null) render(held, 0); });
const names = 'room_L_off room_L_on room_L_map room_L_shut room_L_pod_off room_L_pod_on room_P_off room_P_on room_P_map room_P_shut room_P_pod_off room_P_pod_on wreck_small sky far1 far2 ground'.split(' ');
let opened = false;
window.room = {
  async load(d) { data = d; stats = d.stats; say = d.text; NAMES = say.parts; await Promise.all([GameData.art(names, A), GameData.font()]); },
  open() { // shows the room for a new game, with the player still asleep
    shutPod = true; busy = false; hover = focus = null; $('over').hidden = true; $('veil').hidden = true; $('keys').inert = false; size(); pickGlows(); t0 = performance.now(); if (!opened) { opened = true; requestAnimationFrame(tick); }
  },
  refresh() { labels(); if (!$('veil').hidden && part !== 'wake') fillPop(); }, // call after changing a number; the displays read it by themselves
  // for the checks in tests/
  where: p => { const m = shutPod ? shutIds : ids, all = []; for (let i = 0; i < m.length; i++) if (PART[m[i]] === p) { const x = i % R.w + dx, y = (i / R.w | 0) + dy; if (x > 1 && y > 1 && x < W - 2 && y < H - 2) all.push([x, y]); } const q = all[all.length >> 1]; return [(q[0] + .5) * S, (q[1] + .5) * S]; }, // a point on a part
  glows: () => starts, glowOf,
  spots: () => spots, mon: () => [(monBox[0] + dx) * S, (monBox[1] + dy) * S, (monBox[2] + dx + 1) * S, (monBox[3] + dy + 1) * S], gaps: () => { let n = 0; for (const along of [R.w]) for (let a = 0; a < (along === 1 ? R.h : R.w); a++) { let first = -1, last = -1, c = 0; for (let b = 0; b < (along === 1 ? R.w : R.h); b++) { const i = along === 1 ? a * R.w + b : b * R.w + a; if (ids[i] === 16) { if (first < 0) first = b; last = b; c++; } } if (c) n += last - first + 1 - c; } return n; }, lid: v => { shutPod = !!v; },  hold(t, b, h) { held = t; hover = h || null; render(t, b); }, go() { held = null; }, flicks, light
};
})();
