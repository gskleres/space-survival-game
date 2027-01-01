// The rules: how time, oxygen, water, thirst and power work. Nothing here draws anything.
// The numbers come from data/rules.csv, data/difficulty.csv, data/thirst.csv and data/stats.csv.
(() => {
'use strict';
const tidy = n => Math.round(n * 1e9) / 1e9; // keeps fractions like 499.9 exact after thousands of small steps
const tenths = n => Math.round(n * 10);

window.Rules = {
  // A new game. s holds every number of the game being played.
  begin(data, level) {
    const d = data.difficulty[level], r = data.rules, s = { level, awake: false, recyclerOn: true, powerOut: false, airless: 0, dead: null };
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
    for (let i = 0; i < minutes && !s.dead; i++) {
      if (Rules.daylight(data, s.time)) s.power = Math.min(data.stats.power.max, tidy(s.power + r.solar_power / 60));
      const ran = s.recyclerOn && s.power >= cost, had = s.oxygen >= 1;
      if (ran) s.power = tidy(s.power - cost); else if (s.recyclerOn && !s.powerOut) { s.powerOut = true; note('power_out'); }
      if (s.power >= 1) s.powerOut = false; // near zero the solar panel keeps the recycler going on and off, which counts as out
      s.oxygen = Math.max(0, tidy(s.oxygen - used * (ran ? 1 - s.recycler / 100 : 1)));
      const before = Rules.thirstLabel(data, s); s.thirst++; s.time++;
      const after = Rules.thirstLabel(data, s); if (after !== before && after.name) note('thirst', { label: after.name });
      // only whole liters can be breathed, so the air is gone when the display reaches 0
      if (s.oxygen >= 1) s.airless = 0; else if (had) note('oxygen_out'); else s.airless++;
      if (s.airless >= r.oxygen_death) s.dead = 'oxygen'; else if (s.thirst > data.stats.thirst.max) s.dead = 'thirst';
    }
  },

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
