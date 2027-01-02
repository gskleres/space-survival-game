// Reads the files in data/ and checks them. Every mistake is reported with its file and line.
(() => {
'use strict';
const FILES = ['stats.csv', 'difficulty.csv', 'thirst.csv', 'rules.csv', 'timing.csv', 'intro.yaml', 'text.yaml'];
// what the code expects to find: the ids, and the largest number each display has room for
const STATS = { oxygen: 999, thirst: 99999, water: 99.9, power: 999, recycler: 100, scrap: 999, drones: 9 };
const LEVELS = ['easy', 'medium', 'hard', 'brutal'];
const THIRST = ['well_hydrated', 'no_label', 'thirsty', 'very_thirsty', 'dehydrated', 'severely_dehydrated', 'critically_dehydrated'];
// each rule: the lowest and highest it can be, and whether it has to be a whole number
const RULES = { day_hours: [1, 99, 1], start_hour: [0, 98, 1], start_minute: [0, 59, 1], oxygen_awake: [.1, 999], oxygen_asleep: [.1, 999], oxygen_death: [1, 999, 1], water_to_oxygen: [1, 999], drink_lowers: [1, 9999, 1],
  recycler_power: [0, 999], solar_power: [0, 999], daylight_starts: [0, 99, 1], daylight_ends: [0, 99, 1], action_minutes: [0, 999, 1], sleep_minutes: [1, 2400, 1], rest_minutes: [1, 2400, 1],
  solar_patched: [0, 999], solar_repaired: [0, 999], patch_scrap: [0, 999, 1], repair_scrap: [0, 999, 1], drone_power: [0, 999], drone_hours: [1, 40, 1], drone_critical: [0, 100], drone_moderate: [0, 100], drone_minor: [0, 100],
  find_critical: [0, 99, 1], find_moderate: [0, 99, 1], find_minor: [0, 99, 1], pilot_effect: [0, 99], pilot_hours: [1, 40, 1],
  beacon_charging: [0, 999], game_length: [.01, 10], beacon_holds: [1, 9999], signal_power: [0, 9999], return_power: [0, 9999], reply_hours: [0, 9999], return_hours: [0, 9999], fleet_hours: [0, 9999] };
// the words on the main screen, and what the game fills in for each
const TEXT = {
  wake: { speaker: [], message: [] },
  log: { slept: ['time'], rested: ['time'], drank: ['amount'], added_water: ['oxygen', 'amount'], recycler_on: [], recycler_off: [], thirst: ['label'], oxygen_out: [], power_out: [], launched_water: [], launched_scrap: [], piloted_water: ['time'], piloted_scrap: ['time'], found_water: ['amount'], found_scrap: ['amount'], found_nothing: [], patched: [], repaired: [], charging_on: [], charging_off: [] },
  pod_ai: { sent: ['time', 'power'], reply: ['delay', 'time', 'power'], missed_reply: ['power'], returned: ['time', 'power'], missed_return: ['power'], late: [], confirmed: ['time'] },
  parts: { life: [], food: [], water: [], aid: [], pod: [], log: [], ship: [], monitor: [] },
  screen: { time: [], in_tank: ['amount'], recycler: ['percent'], on: [], off: [], no_power: [], no_water: [], solar_day: ['amount'], solar_night: [], nothing_yet: [], pod_info: ['asleep', 'awake'], log_empty: [],
    drones_ready: ['ready', 'all'], scrap: ['amount'], flight_cost: ['power'], back_water: ['time'], back_scrap: ['time'],
    panel_damaged: [], panel_patched: [], panel_repaired: [], 
    charging: [], beacon: ['amount', 'most'], reply_in: ['time', 'power'], return_in: ['time', 'power'], confirm_in: ['time'], fleet_in: ['time'] },
  bar: { next: [], empty: [], sleep: [], rest: [], drink: [], drink_amount: ['amount'], make_oxygen: [], make_oxygen_amount: ['oxygen', 'amount'], recycler_on: [], recycler_off: [], send_water: [], send_scrap: [], back_in: ['time'], pilot_water: [], pilot_scrap: [], patch_panel: [], repair_panel: [],
    charge: [], stop_charging: [], send_signal: [], send_confirmation: [], hours: [], minutes: [], liters: [], tenths: [], set: [], cancel: [], rest_group: [], water_group: [], drones_group: [], repairs_group: [], beacon_group: [], go: [], up: [], down: [] },
  needs: { scrap: ['amount'], power: ['power'], drone: [], water: [], oxygen_full: [], repaired: [], beacon_power: ['power'], signal_sent: [], return_signal: [], confirmed: [] },
  game_over: { title: [], oxygen: [], thirst: [], survived: ['time'], won_title: [], won: [], menu: [] }
};
const TIMES = ['line_every', 'line_fade', 'scene_hold', 'fade_to_black', 'menu_fade_in', 'menu_buttons', 'fast_forward', 'glow_in', 'glow_out', 'glow_wait', 'glow_gap_min', 'glow_gap_max'];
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
  const file = 'stats.csv', rows = table(file, source, ['id', 'name', 'max', 'what it is'], Object.keys(STATS), ['what it is']), out = {};
  for (const [id, r] of Object.entries(rows)) if (!r.broken) out[id] = { name: r.name, min: 0, max: number(file, r.line, `the max for "${id}"`, r.max, 1, STATS[id]) };
  return out;
}
function readDifficulty(source, stats) {
  const file = 'difficulty.csv', ids = Object.keys(STATS), rows = table(file, source, ['id', 'name', ...ids], LEVELS), out = {};
  for (const level of LEVELS) { const r = rows[level]; if (!r || r.broken) continue; out[level] = { name: r.name }; for (const id of ids) out[level][id] = number(file, r.line, `the ${id} for "${level}"`, r[id], 0, stats && stats[id] && stats[id].max || STATS[id]); }
  return out;
}
function readThirst(source) { // the labels in order, each with the thirst it starts at; a label without a name isn't shown
  const file = 'thirst.csv', rows = table(file, source, ['id', 'name', 'from'], THIRST, ['name']), out = []; let last = -1;
  for (const id of THIRST) { const r = rows[id]; if (!r || r.broken) continue; const from = number(file, r.line, `the from for "${id}"`, r.from, 0, STATS.thirst); if (from === null) continue;
    if (!out.length && from !== 0) fail(file, r.line, `the first label has to start from 0, but it says ${from}.`); else if (from <= last) fail(file, r.line, `"${id}" starts from ${from}, but it has to be more than the label before it (${last}).`); last = from; out.push({ id, name: r.name, from }); }
  return out;
}
function readRules(source) {
  const file = 'rules.csv', rows = table(file, source, ['id', 'value', 'what it does'], Object.keys(RULES), ['what it does']), out = {};
  for (const [id, r] of Object.entries(rows)) { if (r.broken) continue; const [lo, hi, whole] = RULES[id], n = out[id] = number(file, r.line, `the value for "${id}"`, r.value, lo, hi); if (whole && n !== null && n % 1) fail(file, r.line, `the value for "${id}" has to be a whole number, but it says ${r.value}.`); }
  if (out.start_hour >= out.day_hours) fail(file, rows.start_hour.line, `"start_hour" is ${out.start_hour}, but the day only has ${out.day_hours} hours, counted from 0.`);
  // the signals have to fit in the beacon, and the return signal has to come before the fleet
  for (const id of ['signal_power', 'return_power']) if (out[id] > out.beacon_holds) fail(file, rows[id].line, `"${id}" is ${out[id]}, but the beacon only holds ${out.beacon_holds}.`);
  if (out.return_hours >= out.fleet_hours) fail(file, rows.return_hours.line, `"return_hours" is ${out.return_hours}, but it has to be less than "fleet_hours", which is ${out.fleet_hours}.`);
  return out;
}
function readTiming(source) {
  const file = 'timing.csv', rows = table(file, source, ['id', 'number', 'what it does'], TIMES, ['what it does']), out = {};
  for (const [id, r] of Object.entries(rows)) if (!r.broken) out[id] = number(file, r.line, `the number for "${id}"`, r.number, id === 'fast_forward' ? 1 : 0, 60);
  // the code divides by the fades, so they can't be zero
  for (const id of ['line_fade', 'fade_to_black', 'menu_fade_in', 'glow_in', 'glow_out']) if (out[id] === 0) fail(file, rows[id].line, `the number for "${id}" has to be more than 0.`);
  if (out.glow_gap_max < out.glow_gap_min) fail(file, rows.glow_gap_max.line, `"glow_gap_max" is ${out.glow_gap_max}, but it can't be less than "glow_gap_min", which is ${out.glow_gap_min}.`);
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
function readText(source) {
  const file = 'text.yaml', y = yaml(file, source), out = {}; if (!y) return out;
  if (!isMap(y.value)) { fail(file, 1, `the file should have the parts ${Object.keys(TEXT).join(', ')}.`); return out; }
  onlyKeys(file, y, y.value, Object.keys(TEXT));
  for (const part in TEXT) {
    const v = y.value[part], known = TEXT[part]; out[part] = {};
    if (!isMap(v)) { fail(file, y.line(part), `"${part}" should be followed by ${Object.keys(known).join(', ')}, each on its own line.`); continue; }
    onlyKeys(file, y, v, Object.keys(known), part);
    for (const id in known) {
      if (!(id in v)) { fail(file, y.line(part), `"${part}" has no "${id}".`); continue; }
      const line = y.line(part, id), s = out[part][id] = words(file, line, `"${id}"`, v[id]).replace(/\s*\n\s*/g, ' ');
      for (const [all, name] of s.matchAll(/\{([^}]*)\}/g)) if (!known[id].includes(name)) fail(file, line, `the game can't fill in ${all} here. ${known[id].length ? 'It can fill in ' + known[id].map(n => '{' + n + '}').join(' and ') + '.' : 'Nothing is filled in for this text.'}`);
    }
  }
  return out;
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
  const stats = read('stats.csv', readStats);
  const data = { stats, difficulty: read('difficulty.csv', t => readDifficulty(t, stats)), thirst: read('thirst.csv', readThirst), rules: read('rules.csv', readRules), timing: read('timing.csv', readTiming), intro: read('intro.yaml', readIntro), text: read('text.yaml', readText) };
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
