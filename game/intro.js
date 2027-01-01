// The intro and main menu. Each scene is a set of pixel art layers in art/, drawn on a small canvas and scaled up.
(() => {
'use strict';
/* ---------- scenes: the text comes from data/intro.yaml and the timing from data/timing.csv ---------- */
// camera: seconds each pan takes; hatch: when the hatch starts and finishes closing
const CAMERA = { fall: () => land ? 6.4 : 5.7, planet: () => 5.3 }, HATCH = [3, 4.7];
let LINE_EVERY, LINE_FADE, HOLD, FADE, FAST, SCENES;
function setUp({ intro, timing }) {
  LINE_EVERY = timing.line_every; LINE_FADE = timing.line_fade; HOLD = timing.scene_hold; FADE = timing.fade_to_black; FAST = timing.fast_forward;
  const block = (items, place) => ({ text: items.map(i => i.text), starts: items.map(i => i.starts), ...place }); // several texts in one block follow each other on new lines
  SCENES = [
    { draw: fall, blocks: [block(intro.station, { wide: [.045, .13, .325], tall: [.07, .07, .86], move: [0, 14] })] },
    { draw: escape, blocks: [
        block([intro.pod[0]], { wide: [.12, .815, .76, 'center'], tall: [.07, .74, .86, 'center'], move: [0, 0], under: true }),
        block([intro.pod[1]], { wide: [.29, .29, .42, 'center'], tall: [.18, .28, .64, 'center'], move: [0, 3] })] },
    { draw: planet, blocks: [block(intro.planet, { wide: [.55, .10, .41], tall: [.07, .08, .86], move: [-12, 0] })] },
    { draw: menu, blocks: [], menu: true, fadeIn: timing.menu_fade_in, buttonsAt: timing.menu_buttons }
  ];
}
// Lines depend on how the text wraps on this screen, so the timing is worked out once the text is laid out.
function schedule(s, blocks) {
  if (s.menu) { s.end = s.len = Infinity; return; }
  let last = 0;
  s.blocks.forEach((b, k) => {
    let t = b.start = b.starts[0];
    b.times = blocks[k].map(line => { t = Math.max(t, b.starts[line[0].dataset.sentence]); last = t; t += LINE_EVERY; return last; });
  });
  s.end = last + LINE_FADE + HOLD;
  if (s.draw === fall) s.end = Math.max(s.end, CAMERA.fall() + 3.4); // time to look once the camera has settled
  if (s.draw === escape) s.end = Math.max(s.end, HATCH[1] + HOLD);
  s.len = s.end + FADE;
}

/* ---------- canvas set-up ---------- */
const $ = id => document.getElementById(id), cv = $('introCanvas'), g = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let title, W, H, S, land, heat, smoke, fimg, fcv, fg;
const A = {};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const rnd = (a, b) => { const s = Math.sin(a * 127.1 + (b || 0) * 311.7) * 43758.5453; return s - Math.floor(s); };
function size() {
  const d = window.devicePixelRatio || 1, vw = innerWidth, vh = innerHeight;
  const k = Math.max(1, Math.round(Math.sqrt(vw * vh * d * d / 74000))); // screen pixels per art pixel
  S = k / d; W = Math.ceil(vw / S); H = Math.ceil(vh / S); land = W >= H;
  cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px';
  g.imageSmoothingEnabled = false;
  heat = new Float32Array(W * H); smoke = new Float32Array(W * H);
  fcv = document.createElement('canvas'); fcv.width = W; fcv.height = H; fg = fcv.getContext('2d'); fimg = fg.createImageData(W, H);
  const fs = land ? clamp(Math.min(vw * .042, vh * .078), 20, 64) : clamp(Math.min(vw * .085, vh * .046), 22, 54);
  $('intro').style.setProperty('--fs', fs + 'px'); $('intro').style.setProperty('--px', Math.max(1, S / 2) + 'px'); $('intro').style.setProperty('--art', S + 'px');
  const m = $('menu').style; m.flexDirection = land ? 'row' : 'column'; m.left = (land ? .235 : .5) * innerWidth + 'px'; m.top = (land ? .375 : .235) * innerHeight + 'px'; m.transform = 'translateX(-50%)';
  title = makeTitle(); alarm = makeAlarms();
  if (cur >= 0) layText();
}
const put = (im, x, y) => g.drawImage(im, Math.round(x), Math.round(y));

/* ---------- fire and smoke: soft blobs turned into dithered pixels ---------- */
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
const FIRE = [[42, 10, 12], [90, 20, 16], [150, 40, 18], [211, 85, 22], [246, 146, 42], [255, 207, 92], [255, 242, 189]];
function blob(f, x, y, r, v) {
  const x0 = Math.max(0, x - r | 0), x1 = Math.min(W - 1, x + r | 0), y0 = Math.max(0, y - r | 0), y1 = Math.min(H - 1, y + r | 0);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const q = 1 - ((i - x) ** 2 + (j - y) ** 2) / (r * r); if (q > 0) f[j * W + i] += v * q * q; }
}
function flush(sm, min = 0) { // sm: smoke shades, dark to light
  const d = fimg.data; let any = false;
  for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const h = heat[i], s = smoke[i], o = i * 4, b = B4[(y & 3) * 4 + (x & 3)]; let c = null;
    if (h > .05) { const v = h * 6 + b * 1.1 - .5; if (v > min) c = FIRE[Math.min(6, v | 0)]; }
    if (!c && s > .06 && s + b * .8 > .42) c = sm[Math.min(sm.length - 1, Math.max(0, (s - .4) * sm.length * .9 + b | 0))];
    if (c) { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; any = true; } else d[o + 3] = 0;
    heat[i] = smoke[i] = 0;
  }
  if (any) { fg.putImageData(fimg, 0, 0); g.drawImage(fcv, 0, 0); }
}
// A steady plume, fully worked out from the clock so any moment can be redrawn exactly.
function plume(f, t, seed, n, life, x, y, vx, vy, spread, r0, r1, v, wob) {
  if (f === heat) t = beat; // fire keeps its normal speed
  for (let i = 0; i < n; i++) {
    const p = t / life + i / n, k = Math.floor(p), a = p - k, u = rnd(i + seed, k), w = rnd(i + seed + 50, k);
    const px = x + (u - .5) * spread * (1 + a) + vx * a + Math.sin(a * 5 + u * 6.3) * wob * a, py = y + (w - .5) * spread * .6 + vy * a * (.7 + .6 * w);
    blob(f, px, py, r0 + (r1 - r0) * a, v * (1 - a) * Math.min(1, a * 8 + .3));
  }
}
const shake = (off, a) => calm ? 0 : Math.round(a * (Math.sin((beat + off) * 31) * .6 + Math.sin((beat + off) * 47 + 1) * .6));

/* ---------- 1. the fall ---------- */
const SM1 = [[20, 14, 26], [37, 26, 44], [58, 42, 62]];
function fall(t) {
  const c = ease((t - .2) / CAMERA.fall()), P = H * 1.05, left = (1 - c) * P;
  put(A.stars, (W - 480) / 2, -30 - c * P * .3);
  put(A.planet, (W - 560) / 2 + (land ? -30 : 0), H * (land ? .60 : .70) + left * .55 - t * 1.2);
  // small far debris
  for (let i = 0; i < 16; i++) debris(i, t, left, .75, .5);
  const sx = Math.round(W * (land ? .73 : .5) + shake(0, 1)), sy = Math.round(H * (land ? .47 : .56) + left + t * 1.0 - 8 + shake(9, 1));
  if (sy < H + 160) {
    const q = land ? 1 : .8;
    plume(smoke, t, 11, 46, 2.6, sx + 14, sy - 30, 34, -190, 40, 9, 30, .5, 12);
    plume(heat, t, 1, 170, 1.3, sx + 16, sy - 18, 26, -150, 52, 10, 3, .42, 9);
    plume(heat, t, 2, 60, .9, sx - 40, sy + 30, 0, -100, 34, 7, 2, .36, 5);
    plume(heat, t, 3, 60, .9, sx + 48, sy + 28, 14, -110, 34, 7, 2, .36, 5);
    flush(SM1);
    put(A.station, sx - 125, sy - 125);
    // flames licking over the front of the hull
    plume(heat, t, 4, 60, .8, sx + 18, sy - 14, 14, -62, 38, 6, 2, .42, 6);
    plume(heat, t, 5, 16, .55, sx + 20, sy + 66, 0, -34, 34, 6, 2, .42, 4);
    plume(heat, t, 6, 14, .5, sx - 74, sy - 26, 4, -34, 10, 4, 2, .5, 3);
    flush(SM1, 2.6);
  }
  for (let i = 16; i < 30; i++) debris(i, t, left, 1.25, 1);
  for (let i = 30; i < 36; i++) debris(i, t, left, 2.1, 2);
  // sparks
  for (let i = 0; i < 40; i++) {
    const p = beat / 1.7 + rnd(i, 4), k = Math.floor(p), a = p - k; if (sy > H + 60) break;
    const x = sx + 10 + (rnd(i, k) - .5) * 90 + (rnd(i + 9, k) - .4) * 90 * a, y = sy - 10 - a * 170 * (.5 + rnd(i + 3, k));
    if (a < .8) { g.fillStyle = a < .3 ? '#fff2bd' : a < .55 ? '#f6922a' : '#962812'; g.fillRect(x | 0, y | 0, 1, a < .3 ? 2 : 1); }
  }
}
function debris(i, t, left, depth, sc) {
  const kind = Math.floor(rnd(i, 1) * 6), fr = Math.floor(t * (1.5 + 4 * rnd(i, 2)) + i) & 7, z = sc < 1 ? 13 : sc * 26;
  let ox = (rnd(i, 3) - .5) * W * 1.1, oy = (rnd(i, 5) - .62) * H * 1.15;
  if (sc === 2) ox = land ? W * (-.12 + .46 * rnd(i, 3)) : (i & 1 ? 1 : -1) * W * (.33 + .25 * rnd(i, 3));
  const x = W * (land ? .62 : .5) + ox + (rnd(i, 6) - .5) * 14 * t, y = H * .5 + oy + left * depth - t * (3 + 7 * depth * rnd(i, 7));
  if (y > -60 && y < H + 60) g.drawImage(A.debris, fr * 26, kind * 26, 26, 26, Math.round(x - z / 2), Math.round(y - z / 2), z, z);
}

/* ---------- 2. through the pod window ---------- */
const SM2 = [[18, 10, 14], [35, 20, 24], [58, 34, 32], [84, 48, 38]];
// Two alarm lights inside the pod. Each sweeps one beam around the wall, a little under one turn a second (kept slow on purpose: fast red flashing can cause seizures).
const ALARM_TURNS = .8, RED = [[70, 6, 6], [120, 14, 10], [176, 26, 16], [235, 48, 26]];
let alarm;
function makeAlarms() {
  const w = podWindow(), n = W * H, inside = new Uint8Array(n), mx = land ? Math.min(144, Math.floor(W / 2) - 8) : 50, my = land ? w.cy - 46 : Math.max(8, w.cy - w.y - 20);
  const lamps = [[w.cx - mx, my, 0], [w.cx + mx, my, 2.3]].map(([x, y, ph]) => ({ x, y, ph, c: new Float32Array(n), s: new Float32Array(n), f: new Float32Array(n) }));
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
    const ax = Math.abs(k - w.cx) - w.x + 26, ay = Math.abs(j - w.cy) - w.y + 26; // same rounded opening as the window frame
    inside[i] = Math.hypot(Math.max(ax, 0), Math.max(ay, 0)) + Math.min(Math.max(ax, ay), 0) - 26 < 0 ? 0 : 1;
    for (const l of lamps) { const dx = k - l.x, dy = j - l.y, d = Math.hypot(dx, dy) || 1; l.c[i] = dx / d; l.s[i] = dy / d; l.f[i] = 1 / (1 + (d / 95) ** 2) + .55 * Math.exp(-d / 9); }
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  return { inside, lamps, c, x, im: x.createImageData(W, H) };
}
function drawAlarms(t, edge) { // edge: how far down the hatch has come; it catches the light too
  const d = alarm.im.data, [a, b] = alarm.lamps, ang = l => calm ? 0 : t * ALARM_TURNS * 6.2832 + l.ph;
  const ac = Math.cos(ang(a)), as = Math.sin(ang(a)), bc = -Math.cos(ang(b)), bs = Math.sin(ang(b));
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i++) {
    let v = 0;
    if (alarm.inside[i] || j < edge) {
      const p = calm ? .55 : Math.max(0, a.c[i] * ac + a.s[i] * as), q = calm ? .55 : Math.max(0, b.c[i] * bc + b.s[i] * bs);
      v = (.10 + p * p * p * p) * a.f[i] + (.10 + q * q * q * q) * b.f[i];
    }
    const o = i * 4, z = Math.min(3, Math.floor(v * 4.4 + B4[(j & 3) * 4 + (k & 3)] * .9 - .45));
    if (z >= 0) { const c = RED[z]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } else d[o + 3] = 0;
  }
  alarm.x.putImageData(alarm.im, 0, 0);
  g.globalCompositeOperation = 'lighter'; g.drawImage(alarm.c, 0, 0); g.globalCompositeOperation = 'source-over';
  for (const [l, dir] of [[a, 1], [b, -1]]) { // the lamps themselves: dark base, red dome, bright reflector turning inside
    const x = Math.round(l.x), y = Math.round(l.y), th = ang(l) * 1, rx = Math.round(Math.cos(th) * dir * 3), face = calm ? .5 : (Math.sin(th) + 1) / 2;
    g.fillStyle = '#06060a'; g.fillRect(x - 7, y + 4, 15, 5); g.fillStyle = '#47444c'; g.fillRect(x - 6, y + 5, 13, 3); g.fillStyle = '#7c777a'; g.fillRect(x - 6, y + 5, 13, 1);
    g.fillStyle = '#06060a'; g.fillRect(x - 5, y - 5, 11, 10); g.fillRect(x - 4, y - 6, 9, 1); g.fillStyle = '#8c1712'; g.fillRect(x - 4, y - 4, 9, 9); g.fillRect(x - 3, y - 5, 7, 1);
    g.fillStyle = '#e02a1c'; g.fillRect(x - 3, y - 4, 7, 8); g.fillStyle = '#ff6a48'; g.fillRect(x + rx - 2, y - 3, 4, 6); g.fillStyle = face > .45 ? '#ffe9cf' : '#ffa27a'; g.fillRect(x + rx - 1, y - 2, 2, 4);
  }
}
const podWindow = () => land ? { x: 118, y: 64, cx: W / 2 | 0, cy: Math.round(H * .385) } : { x: 72, y: 112, cx: W / 2 | 0, cy: Math.round(H * .40) };
function escape(t) {
  const win = podWindow();
  const jolt = Math.max(0, 1 - Math.abs(t - 2.2) * 2.2) + Math.max(0, 1 - Math.abs(t - 5) * 2);
  const qx = shake(0, .8 + 2 * jolt), qy = shake(5, .8 + 2 * jolt);
  const fl = calm ? 1 : (Math.sin(beat * 5.2) > -.6 && rnd(Math.floor(beat * 2.5), 2) > .13) ? 1 : 0; // failing lights
  const cx = win.cx, cy = win.cy;
  g.save(); g.beginPath(); g.rect(cx - win.x - 2, cy - win.y - 2, win.x * 2 + 4, win.y * 2 + 4); g.clip();
  const ox = cx - 165 + qx, oy = cy - 150 - (land ? 14 : 8) + qy; // corridor view, floor in sight
  put(fl ? A.hall_on : A.hall_off, ox, oy);
  // far fire
  plume(heat, t, 21, 26, 1.0, ox + 165, oy + 163, 0, -24, 52, 7, 3, .5, 5); flush(SM2, 4);
  const f = 172, at = (x, y, z) => [ox + 165 + x * f / z, oy + 150 - (y - 1.55) * f / z];
  const run = (im, z, x0, v, off, k) => {
    const n = 8, w = im.width / n, h = im.height, x = x0 + v * (t - off); if (Math.abs(x) > 3.3) return;
    const [px, py] = at(x, 0, z), fr = Math.floor((t + k) * 11) & 7;
    g.save(); g.translate(Math.round(px), Math.round(py - h)); if (v < 0) g.scale(-1, 1); g.drawImage(im, fr * w, 0, w, h, -Math.round(w / 2), 0, w, h); g.restore();
  };
  run(A.run_far, 12.7, -3.2, 2.5, .3, 0); run(A.run_far, 12.7, 3.2, -2.7, 1.6, .3); run(A.run_far, 12.7, -3.2, 2.9, 3.4, .5); run(A.run_far, 12.7, 3.2, -2.4, 5, .2);
  run(A.run_mid, 8.6, 3.2, -2.7, .1, .1); run(A.run_mid, 8.6, -3.2, 2.9, 1.9, .6); run(A.run_mid, 8.6, 3.2, -3, 4.1, .4);
  plume(smoke, t, 31, 14, 5, ox + 165, oy + 128, 60, -26, 120, 12, 26, .30, 10); flush(SM2);
  const crew = fl ? A.crew_on : A.crew_off, kx = Math.round(ox + qx * .5), ky = Math.round(oy); put(crew, kx, ky);
  run(A.run_near, 5.55, -3.2, 2.7, .7, .2); run(A.run_near, 5.55, 3.2, -2.9, 3.0, .7);
  // the closest rubble and the workers on the floor go back over the nearest runners
  g.drawImage(crew, 0, 0, 150, 300, kx, ky, 150, 300); g.drawImage(crew, 150, 187, 180, 113, kx + 150, ky + 187, 180, 113);
  // fires on the rubble, falling dust, smoke rolling under the ceiling
  plume(heat, t, 24, 12, .8, ox + 86, oy + 150, 3, -22, 10, 5, 2, .5, 4); plume(heat, t, 25, 10, .7, ox + 214, oy + 163, 2, -16, 8, 4, 2, .5, 3);
  plume(smoke, t, 41, 18, 6, ox + 40, oy + 82, 230, 6, 60, 14, 32, .36, 10); plume(smoke, t, 43, 12, 5, ox + 90, oy + 138, 20, -80, 10, 5, 22, .5, 8);
  flush(SM2);
  g.fillStyle = '#f6922a'; for (let i = 0; i < 26; i++) { const p = beat / 2.4 + rnd(i, 8), k = Math.floor(p), a = p - k; g.fillRect(cx - win.x + rnd(i, k) * win.x * 2 + Math.sin(a * 7 + i) * 5 | 0, cy + win.y - a * win.y * 2 | 0, 1, 1); }
  // the hatch
  const close = clamp((t - HATCH[0]) / (HATCH[1] - HATCH[0])), door = land ? A.doorL : A.doorP;
  const steps = close <= 0 ? 0 : clamp(close * .92 + .08 * ease((close - .9) * 10)), dy = Math.round((steps - 1) * (win.y * 2 + 4));
  if (steps > 0) { put(door, cx - door.width / 2, cy - win.y - 2 + dy + (win.y * 2 + 4 - door.height)); const e = cy + win.y + 2 + dy; g.fillStyle = 'rgba(5,4,8,.55)'; if (steps < 1) g.fillRect(cx - win.x - 2, e, win.x * 2 + 4, 3); }
  g.restore();
  const jx = calm ? 0 : Math.round(qx * .35), jy = calm ? 0 : Math.round(qy * .35);
  const on = land ? A.frameL_on : A.frameP_on, off = land ? A.frameL_off : A.frameP_off, fx = land ? 240 : 170, fy = land ? 130 : 220;
    g.fillStyle = '#0d1016'; if (W > on.width) { g.fillRect(0, 0, cx - fx + 2, H); g.fillRect(cx + fx - 2, 0, W, H); }
  put(fl && steps < .8 ? on : off, cx - fx + jx, cy - fy + jy);
  drawAlarms(beat, steps > 0 ? cy + win.y + 2 + dy : -1);
}

/* ---------- 3. the planet ---------- */
const SM3 = [[126, 84, 122], [99, 64, 104], [76, 49, 84], [52, 35, 62]];
function planet(t) {
  const c = ease((t - .3) / CAMERA.planet()), P = 300, cam = c * P, hy = Math.round(H * (land ? .57 : .56)), mid = W / 2;
  const sk = A.sky; put(sk, mid - 270 - (c - .5) * 24 + (land ? -52 : 20), hy - 250);
  put(A.far1, mid - 320 + 30 - cam * .16, hy - 122);
  const wx = Math.round(mid - (land ? 70 : 6) - cam * .55), wy = hy + 18;
  put(A.far2, mid - 300 - cam * .32, hy - 98);
  if (wx > -260) {
    plume(smoke, t * .8, 61, 60, 9, wx + 2, wy - 68, 150, -190, 16, 7, 42, .50, 14);
    plume(heat, t, 62, 22, 1.1, wx + 2, wy - 62, 7, -30, 26, 6, 2, .5, 4); flush(SM3);
    put(A.wreck, wx - 135, wy - 158);
    plume(heat, t, 63, 14, .9, wx, wy - 54, 5, -24, 22, 5, 2, .5, 4); plume(heat, t, 64, 8, .8, wx + 40, wy - 6, 2, -16, 12, 4, 2, .5, 3);
    plume(smoke, t, 65, 16, 6, wx + 40, wy - 8, 60, -60, 10, 4, 18, .5, 8); flush(SM3, 2.6);
  }
  haze(t * 5 + cam * .5, hy - 66);
  // ground: the pod sits at x=713 in this layer
  const podX = Math.round(mid + W * (land ? .24 : .16)), gx = podX - 713 + (P - cam);
  put(A.ground, gx, hy - 60);
  // blowing dust
  for (let i = 0; i < 70; i++) { const d = .5 + rnd(i, 1), x = ((rnd(i, 2) * (W + 80) + t * 46 * d - cam * d) % (W + 80) + W + 80) % (W + 80) - 40, y = hy - 40 + rnd(i, 3) * (H - hy + 40) + Math.sin(t * 1.5 + i) * 3; g.fillStyle = i % 3 ? '#b68095' : '#e2b19f'; g.fillRect(x | 0, y | 0, d > 1 ? 3 : 2, 1); }
  put(A.front, mid - 250 - cam * 1.7, H - (land ? 104 : 128));
}
function haze(x, y) { x = ((x % 512) + 512) % 512; for (let i = -1; i < 2; i++) put(A.haze, x + i * 512, y); }

/* ---------- 4. main menu ---------- */
const GLYPHS = { // 8 x 12 blocks per letter
  V: '##....## ##....## ##....## ##....## ##....## ##....## ##....## .##..##. .##..##. ..####.. ..####.. ...##...',
  O: '.######. ######## ###..### ##....## ##....## ##....## ##....## ##....## ##....## ###..### ######## .######.',
  I: '#### #### .##. .##. .##. .##. .##. .##. .##. .##. #### ####',
  D: '######.. #######. ##..#### ##...### ##....## ##....## ##....## ##....## ##...### ##..#### #######. ######..',
  F: '######## ######## ##...... ##...... ##...... ######.. ######.. ##...... ##...... ##...... ##...... ##......',
  L: '##...... ##...... ##...... ##...... ##...... ##...... ##...... ##...... ##...... ##...... ######## ########',
  G: '.######. ######## ###..### ##...... ##...... ##..#### ##..#### ##....## ##....## ###..### ######## .######.',
  H: '##....## ##....## ##....## ##....## ##....## ######## ######## ##....## ##....## ##....## ##....## ##....##',
  T: '######## ######## ...##... ...##... ...##... ...##... ...##... ...##... ...##... ...##... ...##... ...##...' };
function makeTitle() {
  const word = [...'VOIDFLIGHT'].map(c => GLYPHS[c].split(' ')), cells = word.reduce((n, l) => n + l[0].length + 1, -1);
  const k = Math.max(1, Math.min(Math.floor((W - 12) / cells), Math.floor(H * .24 / 12))), pad = 16, w = cells * k + pad * 2, h = 12 * k + pad * 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), m = new Uint8Array(w * h);
  let cx = pad;
  for (const l of word) { l.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) m[(pad + j * k + b) * w + cx + i * k + a] = 1; })); cx += (l[0].length + 1) * k; }
  // soft glow: the letters blurred, then dithered
  let g1 = Float32Array.from(m); const R = 4;
  for (let pass = 0; pass < 3; pass++) for (const [st, len, ot, ol] of [[1, w, w, h], [w, h, 1, w]]) { const o = new Float32Array(w * h); for (let q = 0; q < ol; q++) for (let p = 0; p < len; p++) { let s = 0; for (let d = -R; d <= R; d++) { const z = p + d; if (z >= 0 && z < len) s += g1[q * ot + z * st]; } o[q * ot + p * st] = s / (2 * R + 1); } g1 = o; }
  const RAMP = [[250, 226, 255], [236, 176, 255], [214, 122, 255], [190, 80, 255], [160, 52, 240], [124, 34, 204]];
  const at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && m[j * w + i];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = (j * w + i) * 4, b = B4[(j & 3) * 4 + (i & 3)]; let p = null;
    if (at(i, j)) { const v = (j - pad) / (12 * k); p = !at(i, j - 1) ? [255, 246, 255] : !at(i - 1, j) ? RAMP[1] : !at(i, j + 1) || !at(i + 1, j) ? RAMP[5] : RAMP[Math.max(1, Math.min(5, Math.round(1 + v * 3.6 + b * .9)))]; }
    else if (at(i, j - 1) || at(i, j - 2)) p = [66, 16, 124];                                    // depth under each letter
    else if (at(i - 1, j) || at(i + 1, j) || at(i, j + 1) || at(i, j - 3) || at(i + 1, j - 2) || at(i - 1, j - 2)) p = [18, 6, 36]; // dark edge
    else { const v = g1[j * w + i]; if (v + b * .22 > .30) p = [112, 38, 190]; else if (v + b * .22 > .15) p = [70, 26, 128]; }
    if (p) { im.data[o] = p[0]; im.data[o + 1] = p[1]; im.data[o + 2] = p[2]; im.data[o + 3] = 255; }
  }
  x.putImageData(im, 0, 0); return c;
}
const SM4 = [[58, 34, 82], [43, 26, 69], [31, 20, 53], [18, 12, 32]];
const LAMP = [166, 95], BAY = [163, 144]; // antenna light and torn panel, measured on menu_pod.png
function menu(t) {
  const hy = Math.round(H * (land ? .80 : .625)), wx = Math.round(W * (land ? .21 : .78)), wy = hy + 6;
  put(A.dusk, wx - 280, hy - 340);
  for (let i = 0; i < 14; i++) if (Math.sin(t * (1 + rnd(i, 3)) + i * 2) > .2) { g.fillStyle = '#ffeaa8'; g.fillRect(rnd(i, 1) * W | 0, rnd(i, 2) * hy * .55 | 0, 1, 1); } // twinkling stars
  put(A.dusk_far, wx - 380, hy - 88);
  plume(smoke, t * .7, 71, 60, 10, wx + 1, wy - 38, 80, -165, 12, 6, 32, .5, 12);
  plume(heat, t, 72, 80, 1.2, wx + 1, wy - 32, 9, -52, 24, 6, 2, .42, 4); flush(SM4);
  put(A.dusk_wreck, wx - 135, wy - 122);
  plume(heat, t, 73, 40, .9, wx + 1, wy - 28, 5, -28, 16, 5, 2, .42, 3); plume(heat, t, 74, 16, .8, wx + 24, wy - 4, 2, -20, 9, 4, 2, .45, 3); plume(heat, t, 75, 16, .7, wx - 28, wy - 4, 2, -17, 9, 4, 2, .45, 3); flush(SM4, 1.2);
  put(A.dusk_ground, (W - 760) / 2, hy - 58); g.fillStyle = '#07050f'; if (hy + 122 < H) g.fillRect(0, hy + 122, W, H);
  put(title, (W - title.width) / 2, H * (land ? .055 : .10) - 16);
  // the pod, close up
  const px = Math.round(land ? W * .43 - 22 : -30), py = Math.round(land ? H - 213 : H - 268);
  put(A.menu_pod, px, py);
  if (Math.sin(t * 2.6) < -.3) { g.fillStyle = '#7a3a1c'; g.fillRect(px + LAMP[0] - 3, py + LAMP[1] - 4, 7, 8); g.fillRect(px + LAMP[0] - 4, py + LAMP[1] - 3, 9, 6); } // blinking antenna light
  // now and then the torn panel spits a few sparks
  for (let n = 0; n < 2; n++) {
    const p = t / 1.9 + n * .43, k = Math.floor(p), a = (p - k) * 1.9, x0 = px + BAY[0], y0 = py + BAY[1]; if (rnd(k, n + 31) < .3) continue;
    if (a < .12) { g.fillStyle = '#ffeaa8'; g.fillRect(x0 - 1, y0 - 1, 3, 3); g.fillStyle = '#fffdf0'; g.fillRect(x0, y0, 1, 1); }
    for (let i = 0; i < 8; i++) { const life = .35 + .5 * rnd(i, k + n * 50); if (a > life) continue; const vx = (rnd(i + 11, k + n * 9) - .55) * 62, vy = -18 - 44 * rnd(i + 23, k + n * 7);
      g.fillStyle = a < life * .35 ? '#fff0a0' : a < life * .7 ? '#f6a24c' : '#c8605a'; g.fillRect(x0 + vx * a | 0, y0 + vy * a + 85 * a * a | 0, 1, a < life * .5 ? 2 : 1); }
  }
  put(A.menu_front, land ? W - 560 : -40, H - (land ? 24 : 40));
  for (let i = 0; i < 46; i++) { const d = .5 + rnd(i, 1), x = ((rnd(i, 2) * (W + 80) + t * 30 * d) % (W + 80)) - 40, y = hy - 30 + rnd(i, 3) * (H - hy + 30) + Math.sin(t * 1.3 + i) * 3; g.fillStyle = i % 3 ? '#64366c' : '#a34c64'; g.fillRect(x | 0, y | 0, d > 1 ? 3 : 2, 1); }
}

/* ---------- text ---------- */
let cur = -1, els = [], lines = [];
function layText() {
  const box = $('text'); box.textContent = '';
  els = SCENES[cur].blocks.map(b => {
    const p = document.createElement('p'), r = land ? b.wide : b.tall, w = podWindow(); p.className = 't';
    p.style.left = r[0] * innerWidth + 'px'; p.style.top = (b.under ? (w.cy + w.y + (land ? 17 : 22)) * S : r[1] * innerHeight) + 'px';
    p.style.width = r[2] * innerWidth + 'px'; p.style.textAlign = r[3] || 'left';
    b.text.forEach((sentence, n) => { if (n) p.append(document.createElement('br')); sentence.split(' ').forEach((w, i, a) => { const s = document.createElement('span'); s.textContent = w; s.dataset.sentence = n; p.append(s, i < a.length - 1 ? ' ' : ''); }); });
    if (b.under && land) p.style.fontSize = 'calc(var(--fs) * .88)';
    if (b.under) { const pw = Math.min(r[2] * innerWidth, (w.x + 10) * 2 * S); p.style.width = pw + 'px'; p.style.left = w.cx * S - pw / 2 + 'px'; } // stay on the panel
    box.append(p);
    p.style.top = Math.min(parseFloat(p.style.top), innerHeight - p.offsetHeight - 6) + 'px'; // never off the bottom
    return p;
  });
  // group the words into the lines they landed on
  lines = els.map(p => { const out = []; let top = null; for (const s of p.querySelectorAll('span')) { if (s.offsetTop !== top) { top = s.offsetTop; out.push([]); } out[out.length - 1].push(s); } return out; });
  schedule(SCENES[cur], lines);
}
function showText(t) {
  const s = SCENES[cur];
  s.blocks.forEach((b, k) => {
    lines[k].forEach((words, i) => { const o = clamp((t - b.times[i]) / LINE_FADE).toFixed(3); for (const w of words) w.style.opacity = o; });
    const a = calm ? 0 : clamp((t - b.start) / (s.end - b.start));
    els[k].style.transform = `translate(${Math.round(b.move[0] * a) * S}px,${Math.round(b.move[1] * a) * S}px)`;
  });
}

/* ---------- clock ---------- */
// A tap fast forwards the scene until it ends. beat is the same clock without the fast forward: the alarm lights, failing lights,
// fire and shaking follow it, because fast flashing can cause seizures.
let time = 0, beat = 0, fast = false, last = 0, held = false, stopped = false;
function render() {
  const s = SCENES[cur]; s.draw(time); showText(time);
  const f = Math.max(1 - time / (s.fadeIn || .9), (time - s.end) / FADE); $('fade').style.opacity = s.menu ? clamp(f).toFixed(3) : Math.round(clamp(f) * 8) / 8; // stepped, like the art
  const o = s.menu ? clamp((time - s.buttonsAt) / .4) : 0, m = $('menu'); m.style.opacity = $('version').style.opacity = o.toFixed(3); m.inert = o < 1; // no button can be pressed before it is fully there, so a late tap on the intro can't hit one
  m.style.visibility = o ? 'visible' : 'hidden';
}
function go(i) { cur = i; time = beat = 0; fast = false; layText(); }
function tick(now) {
  if (stopped) return; requestAnimationFrame(tick);
  const dt = now - last; if (dt < 30) return; last = now; if (held) return;
  const step = Math.min(dt, 100) / 1000; beat += step; time += step * (fast ? FAST : 1);
  if (time > SCENES[cur].len + .35) go(cur + 1);
  render();
}
function levels(on) { $('levels').hidden = $('back').hidden = !on; $('survive').hidden = $('replay').hidden = on; $('menu').classList.toggle('choosing', on); }
$('replay').addEventListener('click', () => { $('replay').blur(); go(0); render(); });
addEventListener('pointerdown', e => { if (cur >= 0 && !stopped && e.button === 0 && !SCENES[cur].menu) fast = true; });
addEventListener('resize', () => { if (cur < 0 || stopped) return; size(); render(); });
const names = 'stars planet station debris hall_on hall_off crew_on crew_off run_near run_mid run_far frameL_on frameL_off frameP_on frameP_off doorL doorP sky far1 far2 wreck ground front haze dusk dusk_far dusk_ground dusk_wreck menu_pod menu_front'.split(' ');
window.intro = {
  async start(data, onLevel) { // Survive shows the difficulty levels, and choosing one starts the game
    setUp(data); levels(false); $('survive').addEventListener('click', () => { levels(true); $('levels').firstChild.focus({ preventScroll: true }); }); $('back').addEventListener('click', () => { levels(false); $('survive').focus({ preventScroll: true }); });
    for (const [id, l] of Object.entries(data.difficulty)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = l.name; b.dataset.level = id; b.addEventListener('click', () => onLevel(id)); $('levels').append(b); }
    await Promise.all([GameData.art(names, A), GameData.font()]);
    size(); go(0); last = performance.now(); requestAnimationFrame(tick);
  },
  stop() { stopped = true; },
  menu() { levels(false); stopped = false; size(); go(SCENES.length - 1); last = performance.now(); requestAnimationFrame(tick); }, // straight to the menu, after a game
  // for the checks in tests/
  scenes: () => SCENES, seek(i, t) { held = true; go(i); time = beat = t; render(); }, play() { held = false; }, state: () => [cur, time, beat, fast]
};
})();
