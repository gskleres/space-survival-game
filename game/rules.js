// The rules: how time, oxygen, water, thirst, power, drones, repairs and the Distress Beacon work. Nothing here draws anything.
// The numbers come from data/rules.csv, data/difficulty.csv, data/thirst.csv and data/stats.csv.
(() => {
'use strict';
const tidy = n => Math.round(n * 1e9) / 1e9; // keeps fractions like 499.9 exact after thousands of small steps
const enough = (have, need) => have >= need - 1e-6; // charging in thirtieths leaves tiny gaps
const tenths = n => Math.round(n * 10);

window.Rules = {
  // A new game. s holds every number of the game being played.
  begin(data, level) {
    const d = data.difficulty[level], r = data.rules, s = { level, awake: false, recyclerOn: true, powerOut: false, airless: 0, dead: null, won: false,
      panel: 0, flights: [], beacon: 0, charging: false, signal: 'none', due: 0, fleet: 0 }; // panel: 0 damaged, 1 patched, 2 fully repaired
    for (const id in data.stats) s[id] = d[id];
    s.time = r.start_hour * 60 + r.start_minute; s.woke = s.time; // minutes since day 1 began
    return s;
  },
  clock(data, t) { const h = data.rules.day_hours, m = Math.floor(t); return { day: Math.floor(m / (h * 60)) + 1, hour: Math.floor(m / 60) % h, minute: m % 60 }; },
  clockText(data, t) { const c = Rules.clock(data, t); return [c.day, c.hour, c.minute].map(n => String(n).padStart(2, '0')).join(':'); },
  span(t) { const h = Math.floor(t / 60), m = t % 60, n = (k, w) => k + ' ' + w + (k === 1 ? '' : 's'); return [h ? n(h, 'hour') : '', m || !h ? n(m, 'minute') : ''].filter(Boolean).join(' '); },
  daylight(data, t) { const h = Rules.clock(data, t).hour; return h >= data.rules.daylight_starts && h < data.rules.daylight_ends; },
  thirstLabel(data, s) { return data.thirst.filter(l => s.thirst >= l.from).pop(); },

  // Time only moves here. Plays the given number of minutes one at a time and stops if the player dies.
  // note(id, words) is called when something worth a line in the log happens.
  pass(data, s, minutes, asleep, note = () => {}) {
    const r = data.rules, used = 1 / (asleep ? r.oxygen_asleep : r.oxygen_awake), cost = used / 100 * r.recycler_power;
    for (let i = 0; i < minutes && !s.dead && !s.won; i++) {
      if (Rules.daylight(data, s.time)) s.power = Math.min(data.stats.power.max, tidy(s.power + Rules.solar(data, s) / 60));
      const ran = s.recyclerOn && s.power >= cost, had = s.oxygen >= 1;
      if (ran) s.power = tidy(s.power - cost); else if (s.recyclerOn && !s.powerOut) { s.powerOut = true; note('power_out'); }
      if (s.charging) { const n = Math.min(r.beacon_charging / 60, s.power, Rules.beacon(data).holds - s.beacon); if (n > 0) { s.power = tidy(s.power - n); s.beacon = tidy(s.beacon + n); } }
      if (s.power >= 1) s.powerOut = false; // near zero the solar panel keeps the recycler going on and off, which counts as out
      s.oxygen = Math.max(0, tidy(s.oxygen - used * (ran ? 1 - s.recycler / 100 : 1)));
      const before = Rules.thirstLabel(data, s); s.thirst++; s.time++;
      const after = Rules.thirstLabel(data, s); if (after !== before && after.name) note('thirst', { label: after.name });
      // only whole liters can be breathed, so the air is gone when the display reaches 0
      if (s.oxygen >= 1) s.airless = 0; else if (had) note('oxygen_out'); else s.airless++;
      if (s.airless >= r.oxygen_death) s.dead = 'oxygen'; else if (s.thirst > data.stats.thirst.max) s.dead = 'thirst';
      if (!s.dead) { Rules.land(data, s, note); Rules.listen(data, s, note); }
    }
  },

  /* ---------- drones ---------- */
  random: () => Math.random(),
  ready: s => Math.max(0, s.drones - s.flights.length),
  canFly: (data, s) => Rules.ready(s) > 0 && enough(s.power, data.rules.drone_power),
  // What one flight finds. times: how many times better the chances are than for a drone flying alone.
  find(data, times) {
    const r = data.rules; let roll = Rules.random() * 100;
    for (const k of ['critical', 'moderate', 'minor']) { const chance = r['drone_' + k] * times; if (roll < chance) return r['find_' + k]; roll -= chance; }
    return 0;
  },
  bring(data, s, what, n, note) { // what: water or scrap
    s[what] = Math.min(data.stats[what].max, tidy(s[what] + n)); note(n ? 'found_' + what : 'found_nothing', { amount: n });
  },
  land(data, s, note) { // the drones that are back by now
    const back = s.flights.filter(f => f.back <= s.time); if (!back.length) return;
    s.flights = s.flights.filter(f => f.back > s.time); for (const f of back) Rules.bring(data, s, f.what, Rules.find(data, 1), note);
  },
  launch(data, s, what, note) { s.power = Math.max(0, tidy(s.power - data.rules.drone_power)); s.flights.push({ what, back: s.time + data.rules.drone_hours * 60 }); Rules.pass(data, s, data.rules.action_minutes, false, note); },
  pilot(data, s, what, minutes, note) {
    s.power = Math.max(0, tidy(s.power - data.rules.drone_power)); Rules.pass(data, s, minutes, false, note);
    if (!s.dead && !s.won) Rules.bring(data, s, what, Rules.find(data, data.rules.pilot_effect * minutes / (data.rules.drone_hours * 60)), note);
  },

  /* ---------- the solar panel ---------- */
  solar: (data, s) => data.rules[['solar_power', 'solar_patched', 'solar_repaired'][s.panel]],
  repairCost: (data, s) => [data.rules.patch_scrap, data.rules.repair_scrap][s.panel],
  repair(data, s, note) { s.scrap -= Rules.repairCost(data, s); s.panel++; Rules.pass(data, s, data.rules.action_minutes, false, note); },

  /* ---------- the Distress Beacon ---------- */
  // Its numbers at the length the game is set to: kWh, and minutes.
  beacon(data) {
    const r = data.rules, k = r.game_length, m = h => Math.round(h * 60 * k);
    return { holds: tidy(r.beacon_holds * k), signal: tidy(r.signal_power * k), back: tidy(r.return_power * k), reply: m(r.reply_hours), wait: m(r.return_hours), fleet: m(r.fleet_hours) };
  },
  // s.signal: none, sent (waiting for the reply), reply (waiting for the return signal), returned (has to confirm), confirmed (waiting for the fleet).
  // s.due is when the next signal arrives, and s.fleet is when the fleet does.
  listen(data, s, note) {
    const b = Rules.beacon(data), take = n => enough(s.beacon, n) && (s.beacon = Math.max(0, tidy(s.beacon - n)), true);
    if (s.signal === 'sent' && s.time >= s.due) {
      if (take(b.signal)) { s.signal = 'reply'; s.due = s.time + b.wait; s.fleet = s.time + b.fleet; note('reply', { power: b.back, time: b.wait, delay: b.fleet }); } else { s.signal = 'none'; note('missed_reply', { power: b.signal }); }
    } else if (s.signal === 'reply' && s.time >= s.due) {
      if (take(b.back)) { s.signal = 'returned'; note('returned', { power: b.back, time: Math.max(0, s.fleet - s.time) }); } else { s.signal = 'none'; note('missed_return', { power: b.back }); }
    } else if (s.signal === 'returned' && s.time >= s.fleet) { s.signal = 'none'; note('late'); } else if (s.signal === 'confirmed' && s.time >= s.fleet) s.won = true;
  },
  canSend: (data, s) => s.signal === 'none' && enough(s.beacon, Rules.beacon(data).signal),
  canConfirm: (data, s) => s.signal === 'returned' && enough(s.beacon, Rules.beacon(data).back),
  send(data, s, note) { const b = Rules.beacon(data); s.beacon = Math.max(0, tidy(s.beacon - b.signal)); s.signal = 'sent'; s.due = s.time + b.reply; note('sent', { power: b.signal, time: b.reply }); Rules.pass(data, s, data.rules.action_minutes, false, note); },
  confirm(data, s, note) { const b = Rules.beacon(data); s.beacon = Math.max(0, tidy(s.beacon - b.back)); s.signal = 'confirmed'; note('confirmed', { time: s.fleet - s.time }); Rules.pass(data, s, data.rules.action_minutes, false, note); },
  flipCharging(data, s, note) { s.charging = !s.charging; Rules.pass(data, s, data.rules.action_minutes, false, note); },

  /* ---------- what the player can do ---------- */
  mostDrink: s => tenths(s.water),
  drink(data, s, n, note) { // n: tenths of a liter
    s.water = (tenths(s.water) - n) / 10; s.thirst = Math.max(0, s.thirst - n * data.rules.drink_lowers); // the excess is lost
    Rules.pass(data, s, data.rules.action_minutes, false, note);
  },
  mostAdd: (data, s) => Math.min(tenths(s.water), Math.floor((data.stats.oxygen.max - s.oxygen) / data.rules.water_to_oxygen)),
  addWater(data, s, n, note) {
    s.water = (tenths(s.water) - n) / 10; s.oxygen = tidy(s.oxygen + n * data.rules.water_to_oxygen); s.airless = 0;
    Rules.pass(data, s, data.rules.action_minutes, false, note);
  },
  flipRecycler(data, s, note) { s.recyclerOn = !s.recyclerOn; Rules.pass(data, s, data.rules.action_minutes, false, note); }
};
})();
