// The next action bar: the list of everything the player can do, the one they picked, and the arrow that does it.
// What each action does to the game is in play.js, and the words are in data/text.yaml.
(() => {
'use strict';
const $ = id => document.getElementById(id), fill = (s, v) => Play.fill(s, v);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const make = (tag, cls, words) => { const e = document.createElement(tag); if (cls) e.className = cls; if (words !== undefined) e.textContent = words; if (tag === 'button') e.type = 'button'; return e; };
const LIST_REPEAT = 750, AMOUNT_WAIT = 400, AMOUNT_REPEAT = 90; // milliseconds between steps while a button is held
let data, W, N, next = null, group = null, pages = [], amounts = {}, setting = null; // next: the action that is ready to go

/* ---------- the actions ---------- */
// Each one: name(), full() if its name says the amount once that is picked, need() says what is missing or '' if it can be done, run(), and for some info(), or an amount the player sets.
// amount: where it starts, the most it can be, and its two columns (each with its caption, its size and how its number reads).
const span = m => Rules.span(m).replace(/ minutes?$/, ' min');
const TIME = [{ cap: 'hours', size: 60, read: n => Math.floor(n / 60) }, { cap: 'minutes', size: 1, read: n => String(n % 60).padStart(2, '0') }];
const WATER = [{ cap: 'liters', size: 10, read: n => Math.floor(n / 10) }, { cap: 'tenths', size: 1, read: n => '.' + n % 10 }];
const s = () => Play.state, quick = f => () => room.quick(f), r = () => data.rules;
const flight = () => !Rules.ready(s()) ? N.drone : !Rules.canFly(data, s()) ? fill(N.power, { power: r().drone_power }) : '';
const charge = (ok, power) => ok ? '' : fill(N.beacon_power, { power });
const long = (id, first, most, need, run) => ({ id, name: () => W[id], need, amount: { first, most, columns: TIME }, minutes: n => n, run });
const send = what => ({ id: 'send_' + what, name: () => W['send_' + what], need: flight, info: () => fill(W.back_in, { time: span(r().drone_hours * 60) }), run: quick(() => Play.launch(what)) });
const pilot = what => long('pilot_' + what, () => r().pilot_hours * 60, () => r().pilot_hours * 60, flight, n => room.skip(n, false, () => Play.pilot(what, n)));
const GROUPS = {
  rest: { icon: 'sleep', actions: [long('sleep', () => r().sleep_minutes, () => 2400, () => '', n => room.skip(n, true)), long('rest', () => r().rest_minutes, () => 2400, () => '', n => room.skip(n, false))] },
  water: { icon: 'drop', actions: [
    { id: 'drink', name: () => W.drink, full: n => fill(W.drink_amount, { amount: Play.liters(n) }), need: () => Rules.mostDrink(s()) ? '' : N.water, amount: { first: () => 5, most: () => Rules.mostDrink(s()), columns: WATER }, run: n => room.quick(() => Play.drink(n)) },
    { id: 'make_oxygen', name: () => W.make_oxygen, full: n => fill(W.make_oxygen_amount, { oxygen: n * r().water_to_oxygen, amount: Play.liters(n) }), need: () => !Rules.mostDrink(s()) ? N.water : Rules.mostAdd(data, s()) < 1 ? N.oxygen_full : '', amount: { first: () => 1, most: () => Rules.mostAdd(data, s()), columns: WATER }, run: n => room.quick(() => Play.addWater(n)) },
    { id: 'recycler', name: () => s().recyclerOn ? W.recycler_off : W.recycler_on, need: () => '', run: quick(() => Play.flip()) }] },
  drones: { icon: 'drone', actions: [send('water'), send('scrap'), pilot('water'), pilot('scrap')] },
  repairs: { icon: 'wrench', actions: [{ id: 'panel', name: () => s().panel ? W.repair_panel : W.patch_panel, need: () => s().panel > 1 ? N.repaired : s().scrap < Rules.repairCost(data, s()) ? fill(N.scrap, { amount: Rules.repairCost(data, s()) }) : '', run: quick(() => Play.repair()) }] },
  beacon: { icon: 'beacon', actions: [
    { id: 'charge', name: () => s().charging ? W.stop_charging : W.charge, need: () => '', run: quick(() => Play.charge()) },
    { id: 'send_signal', name: () => W.send_signal, need: () => s().signal !== 'none' ? N.signal_sent : charge(Rules.canSend(data, s()), Rules.beacon(data).signal), run: quick(() => Play.send()) },
    { id: 'send_confirmation', name: () => W.send_confirmation, need: () => s().signal === 'confirmed' ? N.confirmed : s().signal !== 'returned' ? N.return_signal : charge(Rules.canConfirm(data, s()), Rules.beacon(data).back), run: quick(() => Play.confirm()) }] }
};
const amountOf = a => a.amount ? clamp(amounts[a.id] ?? a.amount.first(), 1, Math.max(1, a.amount.most())) : 0;
const named = (a, n) => a.full ? a.full(n) : a.name();
const listed = a => a.amount ? a.name() : label(a); // in the list, what the player sets is left out
const label = a => { const n = amountOf(a); return `${named(a, n)} (${span(a.minutes ? a.minutes(n) : r().action_minutes)})`; };

/* ---------- a button that repeats while it is held ---------- */
function repeats(q, step, wait, every) {
  let timer = 0; const stop = () => { clearTimeout(timer); timer = 0; }, go = () => { if (q.disabled || !q.isConnected || q.style.visibility === 'hidden') return stop(); step(); timer = setTimeout(go, every); };
  q.addEventListener('pointerdown', e => { if (e.button) return; stop(); if (q.disabled) return; if (e.pointerType === 'touch') q.setPointerCapture(e.pointerId); step(); timer = setTimeout(go, wait); });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) q.addEventListener(k, stop);
  q.addEventListener('click', e => { if (!e.detail) step(); }); // the keyboard; a pointer has already done it
}

/* ---------- a list that moves one item at a time when it's too long ---------- */
function paged(box, rows, first = 0) {
  const arrow = (dir, by) => { const q = make('button', 'move ' + dir); q.setAttribute('aria-label', W[dir]); repeats(q, () => { p.first += by; p.fit(); }, LIST_REPEAT, LIST_REPEAT); return q; };
  const p = { first, box, fit() {
    const gap = 6, n = rows.length; for (const q of rows) { q.hidden = false; q.style.height = ''; } up.hidden = down.hidden = true;
    const h = Math.max(...rows.map(q => q.offsetHeight)), room = box.clientHeight; for (const q of rows) q.style.height = h + 'px'; // all as tall as the tallest, so every step shows a new one
    if (n * (h + gap) - gap <= room) { p.first = 0; return; }
    up.hidden = down.hidden = false; const fits = Math.max(1, Math.floor((room - 2 * (up.offsetHeight + gap) + gap) / (h + gap))); p.first = clamp(p.first, 0, Math.max(0, n - fits)); // both arrows keep their place, so nothing jumps under a finger
    rows.forEach((q, i) => { q.hidden = i < p.first || i >= p.first + fits; }); up.style.visibility = p.first ? '' : 'hidden'; down.style.visibility = p.first + fits < n ? '' : 'hidden';
  } };
  const up = arrow('up', -1), down = arrow('down', 1); box.textContent = ''; box.append(up, ...rows, down); return p;
}

/* ---------- the pop-up with the groups and their actions ---------- */
const isOpen = () => !$('choices').hidden;
function show() {
  const icons = Object.entries(GROUPS).map(([id, g]) => { const q = make('button', 'group'); q.dataset.group = id; q.setAttribute('aria-label', W[id + '_group']); q.title = W[id + '_group']; q.append(room.icon(g.icon, '#f5d36a')); q.onclick = () => { group = id; pages[1] = null; actions(); }; return q; });
  $('choices').hidden = false; $('next').setAttribute('aria-expanded', true); place(); pages = [paged($('groups'), icons, pages[0] ? pages[0].first : 0), null]; pages[0].fit(); actions();
}
function actions() {
  for (const q of $('groups').querySelectorAll('.group')) q.setAttribute('aria-pressed', q.dataset.group === group);
  if (!group) { $('actions').textContent = ''; return; }
  const rows = GROUPS[group].actions.map(a => {
    const q = make('button', 'action'), need = a.need(); q.dataset.action = a.id; q.append(make('span', 'what', listed(a))); q.disabled = !!need;
    if (a.info) q.append(make('span', 'info', a.info())); if (need) q.append(make('b', 'need', need)); q.onclick = () => a.amount ? choose(a) : pick(a, 0); return q;
  });
  pages[1] = paged($('actions'), rows, pages[1] ? pages[1].first : 0); pages[1].fit();
}
function hide() { setting = null; $('amount').hidden = true; $('choices').hidden = true; $('next').setAttribute('aria-expanded', false); }
function pick(a, n) { if (a.amount) amounts[a.id] = n; next = a; hide(); draw(); $('go').focus({ preventScroll: true }); }

/* ---------- the smaller pop-up that sets how long, or how much ---------- */
function choose(a) {
  const box = $('amount'), most = a.amount.most(); let n = amountOf(a); setting = a; box.textContent = ''; const keys = [], title = make('p', 'title'), columns = make('div', 'columns');
  const redraw = () => { title.textContent = named(a, n); for (const [q, by] of keys) q.disabled = by < 0 ? n <= 1 : n >= most; for (const [o, c] of reads) o.textContent = c.read(n); }, reads = [];
  for (const c of a.amount.columns) {
    const col = make('div', 'column'), value = make('output', 'much'), key = (sign, by) => { const q = make('button', 'step', sign); q.setAttribute('aria-label', `${sign} ${W[c.cap]}`); q.dataset.step = c.cap + sign; repeats(q, () => { n = clamp(n + by, 1, most); redraw(); }, AMOUNT_WAIT, AMOUNT_REPEAT); keys.push([q, by]); return q; };
    reads.push([value, c]); col.append(make('span', 'cap', W[c.cap]), key('+', c.size), value, key('-', -c.size)); columns.append(col);
  }
  const set = make('button', 'set', W.set), back = make('button', 'back', W.cancel); set.onclick = () => pick(a, n); back.onclick = () => { setting = null; box.hidden = true; }; const foot = make('div', 'foot'); foot.append(back, set);
  box.append(title, columns, foot); redraw(); box.hidden = false; set.focus({ preventScroll: true });
}

/* ---------- the bar ---------- */
function draw() {
  if (next && next.need()) next = null; // only the test panel can take away what it needs
  const q = $('next'), was = q.textContent; q.textContent = ''; q.classList.toggle('empty', !next);
  if (next) q.append(make('span', 'top', W.next), make('span', 'what', label(next))); else q.append(make('span', 'what', W.empty));
  $('go').disabled = !next; $('go').setAttribute('aria-label', next ? `${W.go}: ${label(next)}` : W.go);
  if (was !== q.textContent || !q.style.fontSize) fitWords();
}
function fitWords() { const q = $('next'), w = q.lastChild; if (!w) return; w.style.fontSize = ''; const size = parseFloat(getComputedStyle(w).fontSize), room = q.clientWidth - 24; if (w.scrollWidth > room && room > 0) w.style.fontSize = Math.max(14, Math.floor(size * room / w.scrollWidth * 2) / 2) + 'px'; } // long names get smaller letters, to stay on one line
function place() { // above the bar. On an upright screen it leaves the monitor alone; a wide one doesn't have the height for that
  const bar = $('bar').getBoundingClientRect(), under = bar.top - room.mon()[3] - 16, most = bar.top - 16, c = $('choices').style;
  c.height = Math.min(most, 380, $('room').classList.contains('wide') ? Math.max(under, 320) : Math.max(under, 280)) + 'px';
}
function go() { if (!next || $('go').disabled) return; const a = next, n = amountOf(a); next = null; hide(); draw(); a.run(n); }

window.Bar = {
  setUp(d) {
    data = d; W = d.text.bar; N = d.text.needs; $('go').onclick = go; $('go').append(room.icon('go', '#140f0a')); $('next').onclick = () => isOpen() ? hide() : show();
    $('choicesBack').onclick = () => hide();
    addEventListener('keydown', e => { if (e.key !== 'Escape' || !isOpen()) return; if (setting) { setting = null; $('amount').hidden = true; } else { hide(); $('next').focus(); } });
  },
  reset() { next = null; group = null; pages = []; amounts = {}; hide(); Bar.refresh(); },
  refresh() { $('bar').hidden = !Play.state.awake; draw(); if (isOpen() && !setting) actions(); },
  resize() { fitWords(); if (isOpen()) { place(); for (const p of pages) if (p) p.fit(); } },
  hide
};
})();
