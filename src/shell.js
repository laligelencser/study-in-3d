/* Subject switcher: shows one model at a time and keeps the choice in the address (#heart, #seasons, #matter, #plates).
   #heart2 is the heart again with the new-look interface (focus.js): same model and engine, so LAB.active stays 'heart'. */
(function () {
'use strict';
const apps = { heart: 'heartApp', heart2: 'heartApp', seasons: 'earthApp', matter: 'matterApp', plates: 'platesApp' };
const LAB = window.LAB = { active: 'heart', route: 'heart', focus: false, on: {}, off: {} };
function show(name) {
  if (!apps[name]) name = 'heart';
  const was = LAB.route;
  LAB.route = name; LAB.active = name === 'heart2' ? 'heart' : name; LAB.focus = name === 'heart2';
  for (const id of new Set(Object.values(apps))) document.getElementById(id).hidden = id !== apps[name];
  for (const b of document.querySelectorAll('#subjects button')) b.setAttribute('aria-pressed', String(b.dataset.subject === name));
  if (was !== name && LAB.off[was]) LAB.off[was]();
  if (LAB.on[name]) LAB.on[name]();
}
LAB.show = show;
for (const b of document.querySelectorAll('#subjects button')) b.addEventListener('click', () => {
  show(b.dataset.subject);
  try { if (location.hash.slice(1) !== b.dataset.subject) location.hash = b.dataset.subject; } catch (e) {}
});
const fromHash = () => { const h = location.hash.slice(1); if (apps[h] && h !== LAB.route) show(h); };
window.addEventListener('hashchange', fromHash);
fromHash();
})();
