/* Be the Heart: the game. You run the heart by hand; pump.js decides what your actions really do,
   and the 3D heart (app.js) shows it. Needs window.HP (pump.js) and window.heartLab (app.js). */
(function () {
'use strict';
const HP = window.HP, root = document.getElementById('heartApp');
if (!HP || !root) return;
const $ = s => root.querySelector(s);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lab = () => window.heartLab;

// ------------------------------------------------------------------ words
const TEXT = [
  { intro: 'You are the ventricles, the heart’s two big pumps. Squeeze to push blood out to the lungs and the body. Let go so they can fill again.',
    keys: [['Space', 'hold to squeeze the ventricles']],
    tip: 'Watch the Ventricles gauge. Squeeze when it is full, let go when it is empty.',
    learned: 'A ventricle works in two strokes. Squeezing pushes blood out; relaxing lets new blood in. Squeeze again too early and there is almost nothing to push. In a real heart the squeeze lasts about a third of a second and the refill about half a second.' },
  { intro: 'Now you also work the atria, the two small chambers on top. Tap them just before each ventricle squeeze: da-DUM.',
    keys: [['A', 'tap to squeeze the atria'], ['Space', 'hold to squeeze the ventricles']],
    tip: 'This body is walking and needs more blood. Without the top-up from the atria you will not keep up.',
    learned: 'The atria are helper pumps. Most blood drops into the ventricles by itself. The atria squeeze just before the ventricles and add the last fifth. That is why every heartbeat has two parts: atria first, ventricles a moment later.' },
  { intro: 'This heart beats by itself, in slow motion, but its valves are stuck. You have to work the doors by hand.',
    keys: [['I', 'hold to open the inflow doors while the ventricles relax'], ['O', 'hold to open the outflow doors while they squeeze']],
    tip: 'Follow the moving bars: hold the key whose bar is crossing the line. Never hold both.',
    learned: 'Valves are one-way doors. The inflow doors (tricuspid and mitral) must be shut while the ventricles squeeze, or blood goes back into the atria. The outflow doors (pulmonary and aortic) must be shut while the ventricles relax, or blood falls back out of the arteries. In a healthy heart nobody works the valves: the blood pushes them open, and its backwash slams them shut. Those two slams are the lub and the dub you hear. A leaking valve makes a whoosh that doctors call a murmur.' },
  { intro: 'Now you are the pacemaker. Each tap is one signal: the atria squeeze, then the ventricles, all by themselves. Match your pace to what the body is doing.',
    keys: [['Space', 'tap once for every heartbeat']],
    tip: 'Too slow and the body runs out of oxygen. Too fast and the heart muscle runs out of energy, because it only refuels between beats.',
    learned: 'The pacemaker is a small patch of cells in the right atrium. Each signal from it makes the atria squeeze and, a moment later, the ventricles. Working muscles need more oxygen, so the pacemaker fires faster: about 70 beats a minute at rest and up to around 200 in a sprint at your age. Faster is not always better. The heart muscle gets its own blood between beats, so a racing heart at rest only wastes energy.' }
];
const PHASE_NOTE = { walking: 'The body is walking. It needs more oxygen.', running: 'Running now. The muscles take more oxygen from every cell. Speed up.', sprinting: 'Sprint! As fast as it will go.', 'resting again': 'Resting again. Slow down and let the heart recover.' };

// ------------------------------------------------------------------ saved stars (this browser only)
const KEY = 'beTheHeart.v1';
let save = { stars: [0, 0, 0, 0], best: [0, 0, 0, 0] };
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && Array.isArray(j.stars)) save = j; } catch (e) {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const unlocked = i => i === 0 || save.stars[i - 1] > 0;
const starsHtml = n => `<span class="stars" aria-label="${n} of 3 stars">${[0, 1, 2].map(k => `<i class="${k < n ? 'on' : ''}">★</i>`).join('')}</span>`;

// ------------------------------------------------------------------ panel screens
function panel(html) { $('#modePlay').innerHTML = html; }
function renderMenu() {
  const total = save.stars.reduce((a, b) => a + b, 0);
  panel(`<article class="card"><p class="kicker">Game</p><h2>Be the Heart</h2>
      <p>Run a heart by hand. In each level you take over one of its jobs and have to keep a body supplied with oxygen.</p>
      <p class="note">Stars so far: ${total} of ${HP.LEVELS.length * 3}</p></article>
    <div class="levels">${HP.LEVELS.map((L, i) => `<button type="button" class="level" id="lvl${i}" data-level="${i}" ${unlocked(i) ? '' : 'aria-disabled="true"'}>
      <span class="lnum">${i + 1}</span><span class="ltxt"><b>${esc(L.title)}</b><span>${esc(unlocked(i) ? L.goal : 'Earn a star in level ' + i + ' to open this one.')}</span></span>${starsHtml(save.stars[i])}</button>`).join('')}</div>`);
  for (const b of root.querySelectorAll('.level')) b.addEventListener('click', () => { const i = +b.dataset.level; if (unlocked(i)) renderIntro(i); });
}
function renderIntro(i) {
  const L = HP.LEVELS[i], T = TEXT[i];
  panel(`<article class="card"><p class="kicker">Level ${i + 1} of ${HP.LEVELS.length}</p><h2>${esc(L.title)}</h2><p>${esc(T.intro)}</p>
      <ul class="keys">${T.keys.map(k => `<li><kbd>${esc(k[0])}</kbd><span>${esc(k[1])}</span></li>`).join('')}</ul>
      <p class="note">${esc(T.tip)} On a touch screen, use the buttons under the heart.</p>
      <div class="row"><button type="button" class="btn primary" id="gStart">Start</button><button type="button" class="btn" id="gBack">All levels</button></div></article>
    <p class="note">You need oxygen in the green zone. ${L.seconds} seconds.</p>`);
  $('#gStart').addEventListener('click', () => start(i));
  $('#gBack').addEventListener('click', renderMenu);
}
function renderRun(i) {
  const L = HP.LEVELS[i], T = TEXT[i];
  panel(`<article class="card"><p class="kicker">Level ${i + 1} · playing</p><h2>${esc(L.title)}</h2>
      <ul class="keys">${T.keys.map(k => `<li><kbd>${esc(k[0])}</kbd><span>${esc(k[1])}</span></li>`).join('')}</ul>
      <p class="note">${esc(T.tip)}</p>
      <div class="row"><button type="button" class="btn" id="gQuit">Stop</button></div></article>`);
  $('#gQuit').addEventListener('click', () => { stop(); renderIntro(i); });
}
function renderResult(i, s) {
  const st = s.stats, n = s.stars(), T = TEXT[i], next = i + 1 < HP.LEVELS.length && unlocked(i + 1);
  const head = n === 3 ? 'A strong, steady heart' : n === 2 ? 'The body got through it' : n === 1 ? 'Just enough to keep going' : 'The body ran short of oxygen';
  const rows = [['Oxygen in the green zone', s.score() + '% of the time'], ['Blood delivered', s.litresPerMinute().toFixed(1) + ' litres a minute'], ['Full beats', st.full + ' of ' + st.beats]];
  if (i === 1) rows.push(['Atria top-ups that got through', st.kicks + ' of ' + (st.kicks + st.wasted)]);
  if (i === 2) rows.push(['Leaked backwards', (st.leak / 1000).toFixed(1) + ' litres']);
  if (i === 3) rows.push(['Signals sent too soon', String(st.early)]);
  panel(`<article class="card" aria-live="polite"><p class="kicker">Level ${i + 1} · result</p><h2>${head}</h2>${starsHtml(n).replace('class="stars"', 'class="stars big"')}
      <dl class="facts">${rows.map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>
      <div class="row"><button type="button" class="btn ${next && n ? '' : 'primary'}" id="gAgain">Play again</button>${next ? `<button type="button" class="btn ${n ? 'primary' : ''}" id="gNext">Next level</button>` : ''}<button type="button" class="btn" id="gBack">All levels</button></div></article>
    <article class="card"><p class="kicker">What you just did</p><p>${esc(T.learned)}</p></article>`);
  $('#gAgain').addEventListener('click', () => start(i));
  $('#gBack').addEventListener('click', renderMenu);
  if (next) $('#gNext').addEventListener('click', () => renderIntro(i + 1));
}

// ------------------------------------------------------------------ a run
let G = null;
const held = { v: false, i: false, o: false };
function start(i) {
  stop();
  const L = HP.LEVELS[i], api = lab();
  api.enableSound(); api.setView('cut'); api.flyTo(0, 0.06, 0.9);
  root.classList.add('playing');
  held.v = held.i = held.o = false;
  G = { i, L, sim: HP.create(i), state: 'count', count: 3, combo: 0, flow: L.D, taps: [], lane: null };
  buildHud(L);
  renderRun(i);
  api.setDriver(driver);
}
function stop() {
  if (!G) return;
  G = null; root.classList.remove('playing'); $('#hud').hidden = true;
  if (lab()) lab().setDriver(null);
}
function finish() {
  const s = G.sim, i = G.i;
  save.stars[i] = Math.max(save.stars[i] || 0, s.stars()); save.best[i] = Math.max(save.best[i] || 0, s.score()); persist();
  stop(); renderResult(i, s);
}

// what the 3D heart asks every frame while a run is on
const driver = {
  step(dt, B) {
    if (!G) return;
    const s = G.sim;
    if (G.state === 'count') {
      G.count -= dt;
      const c = $('#hudCount'), n = Math.ceil(G.count);
      if (c.textContent !== String(n)) c.textContent = String(n);
      if (G.count <= 0) { G.state = 'run'; c.hidden = true; }
      B.sV = 0; B.sA = 0; B.oAV = 1; B.oSL = 0; hud(s);
      return;
    }
    s.inV = G.L.controls === 'v' || G.L.controls === 'av' ? (held.v ? 1 : 0) : s.inV;
    s.cmdAV = held.i ? 1 : 0; s.cmdSL = held.o ? 1 : 0;
    const done = s.step(dt);
    for (const e of s.events) onEvent(e);
    s.events.length = 0;
    // chamber size follows the blood in it; a held squeeze with shut doors still shows a little
    B.sV = clamp(0.85 * clamp((150 - s.vV) / 100, 0, 1) + 0.15 * s.aV, 0, 1.1);
    B.sA = clamp((75 - s.vA) / 70, -1.2, 0.9) + 0.35 * s.aA;
    B.oAV = s.oAV; B.oSL = s.oSL;
    G.flow += (s.qBody - G.flow) * (1 - Math.exp(-dt / 1.2));
    hud(s);
    if (done) finish();
  },
  // how many of its four oxygen dots a cell still carries when it comes back from the body
  venous() { const p = G && G.sim.phase; return p === 'sprinting' ? 1 : p === 'running' ? 2 : 3; },
  // speed of a blood cell at position u on its path (mL/s turned into model speed), backwards when a door leaks
  flow(pa, u) {
    if (!G || G.state !== 'run') return 0;
    const s = G.sim, m = pa.mark, k = 1 / 90;
    let f;
    if (u < m.av) { const p = clamp(1 - (m.av - u) * pa.L / 2.2, 0, 1); f = (1 - p) * Math.max(s.qIn, 0) + p * s.qAV; }
    else if (u < m.sl) { const t = (u - m.av) / (m.sl - m.av); f = ((1 - t) * s.qAV + t * s.qSL) * 0.8; }
    else { const p = clamp(1 - (u - m.sl) * pa.L / 2.5, 0, 1); f = p * s.qSL + (1 - p) * s.qBody; }
    return clamp(f * k, -5, 6);
  }
};

function onEvent(e) {
  const api = lab(), paced = G.L.controls === 'p';
  if (e.type === 'lub') api.thump(false);
  else if (e.type === 'dub') api.thump(true);
  else if (e.type === 'beat') {
    const ml = Math.round(e.ml);
    if (ml >= HP.FULL_BEAT) { G.combo++; if (!paced) pop(ml + ' mL · full beat', 'good'); }
    else { G.combo = 0; if (ml < HP.WEAK_BEAT) pop(ml + ' mL · half empty' + (paced ? '' : ', let it fill'), 'bad'); else if (!paced) pop(ml + ' mL', ''); }
  }
  else if (e.type === 'kick') { if (G.L.controls === 'av') pop('top-up +' + Math.round(e.ml) + ' mL', 'good'); }
  else if (e.type === 'wasted') { if (G.L.controls === 'av') pop('atria squeezed against shut doors', 'bad'); }
  else if (e.type === 'leak' && e.ml > 20) pop('leak: ' + Math.round(e.ml) + ' mL back through the ' + (e.door === 'in' ? 'inflow' : 'outflow') + ' doors', 'bad');
  else if (e.type === 'early') pop('too soon: the muscle is still busy', 'bad');
  else if (e.type === 'phase') pop(PHASE_NOTE[e.name] || e.name, 'big');
}

// ------------------------------------------------------------------ HUD
function pop(text, kind) {
  const box = $('#hudPops'), d = document.createElement('div');
  d.className = 'pop ' + (kind || ''); d.textContent = text; box.appendChild(d);
  while (box.children.length > (kind === 'big' ? 5 : 4)) box.removeChild(box.firstChild);
  setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, kind === 'big' ? 3200 : 1700);
}
function buildHud(L) {
  $('#hud').hidden = false; $('#hudPops').innerHTML = '';
  $('#hudLevel').textContent = L.title;
  $('#hudCount').hidden = false; $('#hudCount').textContent = '3';
  $('#hudFuelBox').hidden = L.controls !== 'p';
  const lane = $('#hudLane'); lane.hidden = L.controls !== 'io';
  const B = (id, key, label, hold) => `<button type="button" class="pad" id="${id}" data-act="${key}" data-hold="${hold ? 1 : 0}"><b>${label}</b><kbd>${key === 'v' || key === 'p' ? 'Space' : key.toUpperCase()}</kbd></button>`;
  $('#hudCtl').innerHTML = L.controls === 'v' ? B('padV', 'v', 'Squeeze', true)
    : L.controls === 'av' ? B('padA', 'a', 'Atria', false) + B('padV', 'v', 'Ventricles', true)
    : L.controls === 'io' ? B('padI', 'i', 'Inflow doors', true) + B('padO', 'o', 'Outflow doors', true)
    : B('padP', 'p', 'Beat', false);
  for (const b of root.querySelectorAll('#hudCtl .pad')) {
    const act = b.dataset.act, hold = b.dataset.hold === '1';
    b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} press(act, true); });
    if (hold) for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => press(act, false));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  if (L.controls === 'io') {
    lane.innerHTML = '<div class="lrow"><span>I · inflow</span><div class="ltrack" id="laneIn"></div></div><div class="lrow"><span>O · outflow</span><div class="ltrack" id="laneOut"></div></div>';
    G.lane = { inn: [], out: [] };
    for (let k = 0; k < 5; k++) for (const [arr, id] of [[G.lane.inn, '#laneIn'], [G.lane.out, '#laneOut']]) { const d = document.createElement('i'); $(id).appendChild(d); arr.push(d); }
  }
}
function press(act, down) {
  if (!G) return;
  const pad = root.querySelector('#hudCtl .pad[data-act="' + act + '"]');
  if (pad) pad.classList.toggle('down', down && pad.dataset.hold === '1');
  if (act === 'v') held.v = down; else if (act === 'i') held.i = down; else if (act === 'o') held.o = down;
  if (!down || G.state !== 'run') return;
  if (act === 'a') { G.sim.squeezeAtria(); flash(pad); }
  if (act === 'p') { const t = G.sim.t; if (G.sim.fire()) { G.taps.push(t); if (G.taps.length > 5) G.taps.shift(); } flash(pad); }
}
function flash(pad) { if (!pad) return; pad.classList.add('down'); setTimeout(() => pad.classList.remove('down'), 90); }

const setText = (id, t) => { const e = $(id); if (e._t !== t) { e._t = t; e.textContent = t; } };
function hud(s) {
  const L = G.L, left = Math.max(0, L.seconds - s.t);
  const ox = $('#hudOxyBar'); ox.style.width = s.oxy.toFixed(1) + '%'; ox.className = s.oxy >= 60 ? 'good' : s.oxy >= 35 ? 'warn' : 'bad';
  setText('#hudFlow', 'needs ' + (s.D * 0.06).toFixed(1) + ' · gets ' + (Math.max(0, G.flow) * 0.06).toFixed(1) + ' litres a minute');
  setText('#hudTime', Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0'));
  setText('#hudCombo', s.phase ? 'body is ' + s.phase : G.combo > 1 ? G.combo + ' full beats in a row' : '');
  $('#hudA').style.height = clamp(s.vA / 140, 0.03, 1) * 100 + '%';
  $('#hudV').style.height = clamp(s.vV / 165, 0.03, 1) * 100 + '%';
  if (L.controls === 'p') {
    const fu = $('#hudFuelBar'); fu.style.width = s.fuel.toFixed(1) + '%'; fu.className = s.fuel >= 50 ? 'good' : s.fuel >= 35 ? 'warn' : 'bad';
    let bpm = 0;
    if (G.taps.length > 1 && s.t - G.taps[G.taps.length - 1] < 2) bpm = Math.round(60 * (G.taps.length - 1) / (G.taps[G.taps.length - 1] - G.taps[0]));
    setText('#hudPace', bpm ? 'your pace: ' + bpm + ' a minute' : 'tap to start the heart');
  }
  if (G.lane) {
    // upcoming squeezes scroll toward the line; they are known because this heart beats on its own clock
    const w = $('#laneOut').clientWidth, pps = w / 3.2, nowX = w * 0.25, period = 60 / L.autoBeat, sys = L.sys, t = Math.max(0, s.t);
    const k0 = Math.floor((t - 1.2 - 0.74) / period);
    for (let k = 0; k < 5; k++) {
      const a = 0.6 + 0.14 + (k0 + k) * period, b = a + sys, prevEnd = a - period + sys;
      place(G.lane.out[k], nowX + (a - t) * pps, nowX + (b - t) * pps, w);
      place(G.lane.inn[k], nowX + (prevEnd - t) * pps, nowX + (a - t) * pps, w);
    }
  }
}
function place(el, x0, x1, w) {
  const a = clamp(x0, 0, w), b = clamp(x1, 0, w);
  el.style.left = a.toFixed(1) + 'px'; el.style.width = Math.max(0, b - a).toFixed(1) + 'px';
}

// ------------------------------------------------------------------ keyboard
const KEYMAP = { Space: 'space', KeyV: 'v', KeyA: 'a', KeyI: 'i', ArrowLeft: 'i', KeyO: 'o', ArrowRight: 'o' };
function onKey(e, down) {
  if (!G || (window.LAB && window.LAB.active !== 'heart')) return;
  if (e.code === 'Escape' && down) { const i = G.i; stop(); renderIntro(i); return; }
  let act = KEYMAP[e.code];
  if (!act) return;
  if (act === 'space') act = G.L.controls === 'p' ? 'p' : 'v';
  if (!root.querySelector('#hudCtl .pad[data-act="' + act + '"]')) return;
  e.preventDefault();
  if (e.repeat) return;
  press(act, down);
}
window.addEventListener('keydown', e => onKey(e, true));
window.addEventListener('keyup', e => onKey(e, false));
window.addEventListener('blur', () => { held.v = held.i = held.o = false; });

window.heartGame = { enter: renderMenu, leave: stop, start, press, get G() { return G; }, get save() { return save; }, renderIntro };
})();
