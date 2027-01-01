// The game being played: its numbers, its log, and each thing the player can do. The rules themselves are in rules.js.
(() => {
'use strict';
let data, changed = () => {};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (all, k) => k in v ? v[k] : all);
const liters = n => (n / 10).toFixed(1);
// Writes a line in the log. What the Pod AI says is also shown to the player, one message at a time.
function log(id, v = {}) {
  v = { ...v }; for (const k of ['time', 'delay']) if (typeof v[k] === 'number') v[k] = Rules.span(v[k]);
  const ai = data.text.pod_ai[id], text = fill(ai || data.text.log[id], v), m = { time: Play.state.time, text }; if (ai) { m.speaker = data.text.wake.speaker; Play.says.push(text); }
  Play.log.push(m); Play.unread = true; if (id.startsWith('found_')) Play.found = text;
}
const act = f => { if (!Play.state.awake || Play.state.dead || Play.state.won) return; f(Play.state); changed(); };

window.Play = {
  state: null, log: [], unread: false, says: [], found: '', // found: what the last flight brought back
  setUp(d, onChange) { data = d; changed = onChange; },
  begin(level) { Play.state = Rules.begin(data, level); Play.log = []; Play.unread = false; Play.says = []; Play.found = ''; },
  wake() { const s = Play.state; if (s.awake) return; s.awake = true; Play.log.push({ time: s.time, speaker: data.text.wake.speaker, text: data.text.wake.message }); Play.unread = true; changed(); },
  sleep: m => act(s => { const t = s.time; Rules.pass(data, s, m, true, log); if (!s.dead) log('slept', { time: Rules.span(s.time - t) }); }),
  rest: m => act(s => { const t = s.time; Rules.pass(data, s, m, false, log); if (!s.dead) log('rested', { time: Rules.span(s.time - t) }); }),
  drink: n => act(s => { log('drank', { amount: liters(n) }); Rules.drink(data, s, n, log); }),
  addWater: n => act(s => { log('added_water', { amount: liters(n), oxygen: n * data.rules.water_to_oxygen }); Rules.addWater(data, s, n, log); }),
  flip: () => act(s => { log(s.recyclerOn ? 'recycler_off' : 'recycler_on'); Rules.flipRecycler(data, s, log); }),
  launch: what => act(s => { if (!Rules.canFly(data, s)) return; log('launched_' + what); Rules.launch(data, s, what, log); }),
  pilot: (what, m) => act(s => { if (!Rules.canFly(data, s)) return; log('piloted_' + what, { time: m }); Rules.pilot(data, s, what, m, log); }),
  repair: () => act(s => { if (!(s.scrap >= Rules.repairCost(data, s))) return; log(s.panel ? 'repaired' : 'patched'); Rules.repair(data, s, log); }),
  charge: () => act(s => { log(s.charging ? 'charging_off' : 'charging_on'); Rules.flipCharging(data, s, log); }),
  send: () => act(s => { if (Rules.canSend(data, s)) Rules.send(data, s, log); }),
  confirm: () => act(s => { if (Rules.canConfirm(data, s)) Rules.confirm(data, s, log); }),
  fill, liters
};
})();
