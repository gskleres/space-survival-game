// Reads the files in data/ and checks them. Every mistake is reported with its file and line.
(() => {
'use strict';
const FILES = ['stats.csv', 'timing.csv', 'intro.yaml', 'log.yaml'];
// what the code expects to find: the ids, and the largest number each display has room for
const STATS = { health: 999, oxygen: 999, hunger: 999, thirst: 999, energy: 999, exhaustion: 999, food: 99, water: 99, first_aid: 99, day: 999, fuel: 999, hull: 999 };
const TIMES = ['line_every', 'line_fade', 'scene_hold', 'fade_to_black', 'menu_fade_in', 'menu_buttons'];
const SCENES = { station: 'one or more texts', pod: 'exactly two texts', planet: 'one or more texts' };

let errors = [];
const fail = (file, line, what) => { errors.push({ file, line, what }); };

/* ---------- spreadsheets (CSV) ---------- */
function splitCsv(file, source) { // rows of cells, each with the line it starts on; quoted cells may hold commas and line breaks
  const s = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), rows = [];
  let row = [], cell = '', quoted = false, line = 1, start = 1, opened = 0;
  const endRow = () => { row.push(cell.trim()); if (row.some(c => c)) rows.push({ line: start, cells: row }); row = []; cell = ''; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\n') line++;
    if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"' && !cell.trim()) { quoted = true; opened = line; cell = ''; }
    else if (c === ',') { row.push(cell.trim()); cell = ''; }
    else if (c === '\n') { endRow(); start = line; }
    else cell += c;
  }
  if (quoted) { fail(file, opened, 'a quote mark (") is opened here but never closed.'); return null; }
  endRow(); return rows;
}
// Gives back { id: { line, column: text } }. extra: columns that may be left out or empty.
function table(file, source, columns, ids, extra = []) {
  const rows = splitCsv(file, source); if (!rows) return {};
  if (!rows.length) { fail(file, 1, 'the file is empty.'); return {}; }
  const head = rows[0].cells.map(c => c.toLowerCase()), missing = columns.filter(c => !head.includes(c) && !extra.includes(c)), out = {};
  if (missing.length) { fail(file, rows[0].line, head.length === 1 && head[0].includes(';') ? 'the columns are separated by semicolons. Save the file with commas instead.' : `the first line should name the columns ${columns.join(', ')}, but ${missing.join(' and ')} is missing.`); return {}; }
  for (const { line, cells } of rows.slice(1)) {
    const id = cells[head.indexOf('id')], before = errors.length;
    if (!id) { fail(file, line, 'the id is empty.'); continue; }
    if (!ids.includes(id)) { fail(file, line, `"${id}" is not an id the game knows. It knows ${ids.join(', ')}.`); continue; }
    if (out[id]) { fail(file, line, `"${id}" is already on line ${out[id].line}. Each id can only appear once.`); continue; }
    if (cells.slice(head.length).some(c => c)) fail(file, line, `there are more commas than columns. Text with a comma in it needs quotes around it.`);
    out[id] = { line };
    if (errors.length > before) { out[id].broken = true; continue; }
    for (const c of columns) { const v = cells[head.indexOf(c)] || ''; if (!v && !extra.includes(c)) { fail(file, line, `"${id}" has nothing in the ${c} column.`); out[id].broken = true; } out[id][c] = v; }
  }
  for (const id of ids) if (!out[id]) fail(file, rows[rows.length - 1].line, `the file ends without a line for "${id}".`);
  return out;
}
function number(file, line, name, text, lo, hi) {
  const n = /^-?(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : NaN;
  if (Number.isNaN(n)) fail(file, line, `${name} should be a number, but it says "${text}".`);
  else if (n < lo || n > hi) fail(file, line, `${name} is ${text}, but it has to be from ${lo} to ${hi}.`);
  else return n;
  return null;
}
function readStats(source) {
  const file = 'stats.csv', rows = table(file, source, ['id', 'name', 'start', 'max'], Object.keys(STATS)), out = {};
  for (const [id, r] of Object.entries(rows)) {
    if (r.broken) continue;
    const min = id === 'day' ? 1 : 0, max = number(file, r.line, `the max for "${id}"`, r.max, 1, STATS[id]);
    const start = number(file, r.line, `the start for "${id}"`, r.start, min, max === null ? STATS[id] : max);
    out[id] = { name: r.name, start, min, max };
  }
  return out;
}
function readTiming(source) {
  const file = 'timing.csv', rows = table(file, source, ['id', 'seconds', 'what it does'], TIMES, ['what it does']), out = {};
  for (const [id, r] of Object.entries(rows)) if (!r.broken) out[id] = number(file, r.line, `the seconds for "${id}"`, r.seconds, 0, 60);
  // the code divides by the fades, so they can't be zero
  for (const id of ['line_fade', 'fade_to_black', 'menu_fade_in']) if (out[id] === 0) fail(file, rows[id].line, `the seconds for "${id}" has to be more than 0.`);
  return out;
}

/* ---------- structured text (YAML) ---------- */
// Gives back the content, and a way to ask which line any part of it is on.
function yaml(file, source) {
  const open = [{ kids: [] }];
  try {
    const value = jsyaml.load(source, { listener(event, state) {
      if (event === 'open') open.push({ line: state.line + 1, kids: [] });
      else { const n = open.pop(); n.kind = state.kind; n.value = state.result; open[open.length - 1].kids.push(n); }
    } });
    const root = open[0].kids[0];
    const line = (...path) => { let n = root, at = n ? n.line : 1; for (const p of path) { if (!n) break; if (typeof p === 'number') { n = n.kids[p]; if (n) at = n.line; } else { const k = n.kids.findIndex((q, i) => i % 2 === 0 && String(q.value) === p); if (k < 0) break; at = n.kids[k].line; n = n.kids[k + 1]; } } return at; };
    return { value, line };
  } catch (e) {
    if (!e.mark) throw e;
    const row = (source.split('\n')[e.mark.line] || ''), hint = /^\s*\t/.test(row) ? ' The line starts with a tab. Use spaces instead.' : ' Check that it lines up with the lines around it, and that any text with a colon has quotes around it.';
    fail(file, e.mark.line + 1, `this line can't be read (${e.reason}).${hint}`); return null;
  }
}
const isMap = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const list = (file, line, name, v) => { if (Array.isArray(v) && v.length) return true; fail(file, line, `"${name}" should be followed by a list, with each item on its own line starting with a dash.`); return false; };
function words(file, line, name, v) {
  if (typeof v === 'string' && v.trim()) return v.trim();
  fail(file, line, v === null || v === undefined || v === '' ? `${name} is empty.` : `${name} should be text. If it has a colon in it, or is only a number, put quotes around it.`); return '';
}
function onlyKeys(file, y, v, known, ...path) { for (const k of Object.keys(v)) if (!known.includes(k)) fail(file, y.line(...path, k), `"${k}" is not a name the game knows here. It knows ${known.join(', ')}.`); }
function readIntro(source) {
  const file = 'intro.yaml', y = yaml(file, source), out = {}; if (!y) return out;
  if (!isMap(y.value)) { fail(file, 1, `the file should have the scenes ${Object.keys(SCENES).join(', ')}.`); return out; }
  onlyKeys(file, y, y.value, Object.keys(SCENES));
  for (const scene in SCENES) {
    if (!(scene in y.value)) { fail(file, 1, `the scene "${scene}" is missing.`); continue; }
    const v = y.value[scene]; if (!list(file, y.line(scene), scene, v)) continue;
    if (scene === 'pod' && v.length !== 2) fail(file, y.line(scene), `the scene "pod" needs ${SCENES.pod}, but it has ${v.length}.`);
    out[scene] = v.map((item, i) => {
      if (!isMap(item)) { fail(file, y.line(scene, i), 'each item needs a "text" and a "starts".'); return {}; }
      onlyKeys(file, y, item, ['text', 'starts'], scene, i);
      const at = y.line(scene, i, 'starts');
      const text = words(file, y.line(scene, i, 'text'), 'the text', item.text).replace(/~/g, '\u00a0').replace(/\s*\n\s*/g, ' ');
      if (!('starts' in item)) { fail(file, at, 'this text has no "starts".'); return { text }; }
      const starts = number(file, at, '"starts"', String(item.starts), 0, 60), prev = i && isMap(v[i - 1]) ? v[i - 1].starts : -1;
      if (starts !== null && typeof prev === 'number' && starts <= prev) fail(file, at, `"starts" is ${starts}, but it has to be later than the text before it (${prev}).`);
      return { text, starts };
    });
  }
  return out;
}
function readLog(source) {
  const file = 'log.yaml', y = yaml(file, source); if (!y) return [];
  if (!isMap(y.value) || !('messages' in y.value)) { fail(file, 1, 'the file should have a list called "messages".'); return []; }
  onlyKeys(file, y, y.value, ['messages']);
  return list(file, y.line('messages'), 'messages', y.value.messages) ? y.value.messages.map((m, i) => words(file, y.line('messages', i), 'this message', m)) : [];
}

/* ---------- loading ---------- */
const packed = window.PACKED; // set when the whole game is packed into one page
async function text(name) {
  if (packed) return packed.data[name];
  try { const r = await fetch('data/' + name, { cache: 'no-store' }); if (r.ok) return await r.text(); } catch (e) { /* reported below */ }
  fail(name, null, location.protocol === 'file:' ? 'the browser won\'t open data files this way. README.md says how to start the game.' : 'the file is missing or can\'t be opened.'); return null;
}
function parse(sources) { // sources: { file name: its text }
  errors = []; const read = (name, f) => typeof sources[name] === 'string' ? f(sources[name]) : null;
  const data = { stats: read('stats.csv', readStats), timing: read('timing.csv', readTiming), intro: read('intro.yaml', readIntro), log: read('log.yaml', readLog) };
  return { data, errors };
}
window.GameData = {
  parse,
  async load() {
    errors = []; const sources = {}; for (const f of FILES) sources[f] = await text(f);
    const missing = errors, r = parse(sources); r.errors.unshift(...missing); return r;
  },
  art(names, into) {
    return Promise.all(names.map(n => new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = () => no(new Error(`The picture art/${n}.png is missing or can't be opened.`)); i.src = packed ? packed.art[n] : 'art/' + n + '.png'; into[n] = i; })));
  },
  font: () => Promise.race([document.fonts.load('400 20px "Jersey 15"').catch(() => 0), new Promise(r => setTimeout(r, 2500))])
};
})();
