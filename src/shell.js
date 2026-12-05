/* Subject switcher: shows one model at a time and keeps the choice in the address (#heart, #seasons, #matter, #plates). */
(function () {
'use strict';
const apps = { heart: 'heartApp', seasons: 'earthApp', matter: 'matterApp', plates: 'platesApp' };
const LAB = window.LAB = { active: 'heart', on: {} };
function show(name) {
  if (!apps[name]) name = 'heart';
  LAB.active = name;
  for (const k in apps) document.getElementById(apps[k]).hidden = k !== name;
  for (const b of document.querySelectorAll('#subjects button')) b.setAttribute('aria-pressed', String(b.dataset.subject === name));
  if (LAB.on[name]) LAB.on[name]();
}
LAB.show = show;
for (const b of document.querySelectorAll('#subjects button')) b.addEventListener('click', () => {
  show(b.dataset.subject);
  try { if (location.hash.slice(1) !== b.dataset.subject) location.hash = b.dataset.subject; } catch (e) {}
});
const fromHash = () => { const h = location.hash.slice(1); if (apps[h] && h !== LAB.active) show(h); };
window.addEventListener('hashchange', fromHash);
fromHash();
})();
