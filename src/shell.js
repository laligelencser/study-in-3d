/* Subject switcher: shows one model at a time and keeps the choice in the address (#heart, #seasons, #matter, #plates).
   Every subject opens with the model-first look (fxkit.js and its focus-*.js). Adding -classic to the address (#heart-classic)
   gives the earlier page with the dock and the side panel. LAB.look.<name>(on) switches a subject's look on or off. */
(function () {
'use strict';
const apps = { heart: 'heartApp', seasons: 'earthApp', matter: 'matterApp', plates: 'platesApp' };
const LAB = window.LAB = { active: 'heart', route: 'heart', focus: true, on: {}, look: {} };
const back = document.getElementById('lookBack');
function show(route) {
  let name = String(route).replace(/-classic$/, '');
  const classic = /-classic$/.test(route) && !!apps[name];
  if (!apps[name]) name = 'heart';
  LAB.active = name; LAB.focus = !classic; LAB.route = name + (classic ? '-classic' : '');
  for (const k in apps) document.getElementById(apps[k]).hidden = k !== name;
  for (const b of document.querySelectorAll('#subjects button')) b.setAttribute('aria-pressed', String(b.dataset.subject === name));
  back.hidden = !classic;
  if (LAB.on[name]) LAB.on[name]();
  if (LAB.look[name]) LAB.look[name](LAB.focus);
}
LAB.show = show;
const go = route => { show(route); try { if (location.hash.slice(1) !== LAB.route) location.hash = LAB.route; } catch (e) {} };
for (const b of document.querySelectorAll('#subjects button')) b.addEventListener('click', () => go(b.dataset.subject));
back.addEventListener('click', () => go(LAB.active));
const fromHash = () => { const h = location.hash.slice(1); if (h && h !== LAB.route) show(h); };
window.addEventListener('hashchange', fromHash);
fromHash();
})();
