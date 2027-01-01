// The game being played: its numbers, its log, and each thing the player can do. The rules themselves are in rules.js.
(() => {
'use strict';
let data, changed = () => {};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (all, k) => k in v ? v[k] : all);
const liters = n => (n / 10).toFixed(1);
const log = (id, v = {}) => { Play.log.push({ time: Play.state.time, text: fill(data.text.log[id], v) }); Play.unread = true; };
const act = f => { if (!Play.state.awake || Play.state.dead) return; f(Play.state); changed(); };

window.Play = {
  state: null, log: [], unread: false,
  setUp(d, onChange) { data = d; changed = onChange; },
  begin(level) { Play.state = Rules.begin(data, level); Play.log = []; Play.unread = false; },
  wake() { const s = Play.state; if (s.awake) return; s.awake = true; Play.log.push({ time: s.time, speaker: data.text.wake.speaker, text: data.text.wake.message }); Play.unread = true; changed(); },
  sleep: m => act(s => { const t = s.time; Rules.pass(data, s, m, true, log); if (!s.dead) log('slept', { time: Rules.span(s.time - t) }); }),
  rest: m => act(s => { const t = s.time; Rules.pass(data, s, m, false, log); if (!s.dead) log('rested', { time: Rules.span(s.time - t) }); }),
  drink: n => act(s => { log('drank', { amount: liters(n) }); Rules.drink(data, s, n, log); }),
  addWater: n => act(s => { log('added_water', { amount: liters(n), oxygen: n * data.rules.water_to_oxygen }); Rules.addWater(data, s, n, log); }),
  flip: () => act(s => { log(s.recyclerOn ? 'recycler_off' : 'recycler_on'); Rules.flipRecycler(data, s, log); }),
  fill, liters
};
})();
