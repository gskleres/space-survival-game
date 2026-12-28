// Starts the game: reads the data, plays the intro and menu, then opens the main screen.
(() => {
'use strict';
const VERSION = '0.1';
const $ = id => document.getElementById(id);

function showErrors(errors) {
  const box = $('errors'), add = (tag, text, into = box) => { const e = document.createElement(tag); e.textContent = text; into.append(e); return e; };
  box.textContent = ''; $('intro').hidden = $('room').hidden = true; box.hidden = false; document.body.dataset.errors = errors.length;
  add('h2', errors.length === 1 ? 'There is a mistake in the game\'s files' : `There are ${errors.length} mistakes in the game's files`);
  for (const e of errors) { const p = add('p', ''); if (e.file) add('b', 'data/' + e.file + (e.line ? ', line ' + e.line : ''), p); add('span', e.what[0].toUpperCase() + e.what.slice(1), p); }
  add('p', 'Fix the file, then load the game again.');
}

const wait = s => new Promise(r => setTimeout(r, s * 1000));
async function start() {
  const { data, errors } = await GameData.load(); if (errors.length) return showErrors(errors);
  $('version').textContent = VERSION;
  const state = {}; for (const id in data.stats) state[id] = data.stats[id].start; // the numbers of the current game
  const curtain = $('curtain'), fade = data.timing.fade_to_black; curtain.style.transitionDuration = fade + 's';
  let roomReady, opening = false;
  async function openRoom() { // the menu fades to black like the intro's scenes, and the main screen fades in
    if (opening) return; opening = true;
    curtain.classList.add('down'); await Promise.all([wait(fade), roomReady]);
    intro.stop(); $('intro').hidden = true; $('room').hidden = false; room.open(); TestPanel.start(data.stats, state, room.refresh);
    curtain.classList.remove('down');
  }
  await intro.start(data, openRoom);
  roomReady = room.load(data, state); await roomReady;
  document.body.dataset.ready = 1;
}
start().catch(e => showErrors([{ what: e.message }]));
})();
