// The test panel: a tool for changing any number while playing. Not part of the finished game.
// To take it out, delete this file, its lines in index.html and style.css, and the two TestPanel calls in main.js.
(() => {
'use strict';
const $ = id => document.getElementById(id);
let data, rows = [], built = false;
const clock = k => () => Rules.clock(data, Play.state.time)[k];
const moveTo = (k, size) => v => { const s = Play.state, by = (v - Rules.clock(data, s.time)[k]) * size; s.time += by; s.woke += by; }; // moving the clock doesn't count as time survived
function build() { // each row: its id and name, the lowest and highest number, and how to read and change it
  const hours = data.rules.day_hours, list = [['day', 'Day', 1, 999, clock('day'), moveTo('day', hours * 60)], ['hour', 'Hour', 0, hours - 1, clock('hour'), moveTo('hour', 60)], ['minute', 'Minute', 0, 59, clock('minute'), moveTo('minute', 1)],
    ...Object.entries(data.stats).map(([id, s]) => [id, s.name, s.min, s.max, () => Play.state[id], v => { Play.state[id] = id === 'water' ? Math.round(v * 10) / 10 : ['thirst', 'scrap', 'drones'].includes(id) ? Math.floor(v) : v; }]),
    ['panel', 'Solar panel', 0, 2, () => Play.state.panel, v => { Play.state.panel = Math.floor(v); }], ['beacon', 'Beacon', 0, Rules.beacon(data).holds, () => Play.state.beacon, v => { Play.state.beacon = v; }]];
  for (const [id, name, min, max, read, write] of list) {
    const row = document.createElement('div'), label = document.createElement('label'), input = document.createElement('input');
    const show = () => { if (document.activeElement !== input) input.value = read(); }, set = v => { write(Math.min(max, Math.max(min, ['day', 'hour', 'minute'].includes(id) ? Math.floor(v) : v))); room.refresh(); TestPanel.update(); };
    const step = (text, by) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.setAttribute('aria-label', (by < 0 ? 'Lower ' : 'Raise ') + name); b.onclick = () => set(read() + by); return b; };
    Object.assign(input, { id: 'test_' + id, type: 'number', inputMode: 'decimal', min, max, step: 'any' });
    input.oninput = () => { if (input.value !== '' && Number.isFinite(input.valueAsNumber)) set(input.valueAsNumber); };
    input.onchange = input.onblur = () => { input.value = read(); }; // shows the number that was kept, if the typed one was out of range
    label.htmlFor = input.id; label.textContent = name; row.append(label, step('-', -1), input, step('+', 1)); $('testRows').append(row); rows.push(show);
  }
  const toggle = on => { $('test').hidden = !on; $('testOpen').hidden = on; (on ? $('testClose') : $('testOpen')).focus({ preventScroll: true }); };
  $('testOpen').onclick = () => toggle(true); $('testClose').onclick = () => toggle(false);
  $('testReset').onclick = () => { const s = Play.state; Object.assign(s, Rules.begin(data, s.level), { awake: s.awake }); room.refresh(); TestPanel.update(); };
}
window.TestPanel = {
  start(d) { data = d; if (!built) { built = true; build(); } $('test').hidden = true; $('testOpen').hidden = false; TestPanel.update(); },
  update() { rows.forEach(show => show()); }
};
})();
