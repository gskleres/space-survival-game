// The test panel: a tool for changing any number while playing. Not part of the finished game.
// To take it out, delete this file, its lines in index.html and style.css, and the TestPanel line in main.js.
(() => {
'use strict';
const $ = id => document.getElementById(id);
window.TestPanel = {
  start(stats, state, changed) {
    const panel = $('test'), button = $('testOpen'), rows = $('testRows'), fields = {};
    const set = (id, v) => { const s = stats[id]; state[id] = Math.min(s.max, Math.max(s.min, v)); changed(); };
    const show = id => { fields[id].value = state[id]; };
    for (const [id, s] of Object.entries(stats)) {
      const row = document.createElement('div'), label = document.createElement('label'), input = document.createElement('input');
      const step = (text, by) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.setAttribute('aria-label', (by < 0 ? 'Lower ' : 'Raise ') + s.name); b.onclick = () => { set(id, state[id] + by); show(id); }; return b; };
      Object.assign(input, { id: 'test_' + id, type: 'number', inputMode: 'decimal', min: s.min, max: s.max, step: 'any' });
      input.oninput = () => { if (input.value !== '' && Number.isFinite(input.valueAsNumber)) set(id, input.valueAsNumber); };
      input.onchange = () => show(id); // shows the number that was kept, if the typed one was out of range
      label.htmlFor = input.id; label.textContent = s.name; fields[id] = input;
      row.append(label, step('-', -1), input, step('+', 1)); rows.append(row); show(id);
    }
    const toggle = on => { panel.hidden = !on; button.hidden = on; (on ? $('testClose') : button).focus({ preventScroll: true }); };
    button.onclick = () => toggle(true); $('testClose').onclick = () => toggle(false);
    $('testReset').onclick = () => { for (const id in stats) { set(id, stats[id].start); show(id); } };
  }
};
})();
