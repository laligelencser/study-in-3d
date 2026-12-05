/* The heart with the model-first look (the default; #heart-classic is the earlier page). The model fills the window. What you can change sits on the model
   itself (tap a part, drag the cut, the pulse under the heart) and the only text on screen is one short caption tied to
   whatever is chosen. Same model and engine as the classic page: everything goes through window.heartLab (app.js). */
(function () {
'use strict';
const H = window.heartLab, LAB = window.LAB;
if (!H || !window.HG) return;
const P = window.HG.PART, S = H.S, B = H.B;
const $ = (s, r) => (r || document).querySelector(s);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const root = $('#heartApp'), stage = $('#stage');

// where the blood goes next from each part, so every caption can hand you on to the next one
const NEXT = {
  [P.SVC]: [[P.RA]], [P.IVC]: [[P.RA]], [P.RA]: [[P.TV]], [P.TV]: [[P.RV]], [P.RV]: [[P.PUV]], [P.PUV]: [[P.PA]],
  [P.PA]: [[P.PV], 'Through the lungs to'], [P.PV]: [[P.LA]], [P.LA]: [[P.MV]], [P.MV]: [[P.LV]], [P.LV]: [[P.AOV]], [P.AOV]: [[P.AO]],
  [P.AO]: [[P.SVC, P.IVC], 'Through the body to']
};
const Z_FRONT = 3.2, Z_BACK = -2.4;               // how far the cut can travel, front to back
const CUT_AT = { x: -5.2, y: 1.0 }, PULSE_AT = { x: 0.9, y: -5.7, z: 0.2 };

// ------------------------------------------------------------------ the overlay
const fx = document.createElement('div');
fx.className = 'fx'; fx.id = 'fx'; fx.hidden = true;
fx.innerHTML = `
  <svg class="fx-lead" id="fxLead" aria-hidden="true"><path></path><circle r="4.5"></circle></svg>
  <article class="fx-cap" id="fxCap" aria-live="polite" hidden></article>
  <button type="button" class="fx-cut" id="fxCut" aria-label="Drag to cut the heart open"><i aria-hidden="true"></i><span>Drag to cut open</span></button>
  <div class="fx-pulse" id="fxPulse" role="group" aria-label="Heartbeat">
    <button type="button" id="fxSlower" aria-label="Slower"><span data-noi18n aria-hidden="true">&minus;</span></button>
    <button type="button" id="fxBeat" aria-label="Pause"><i data-noi18n aria-hidden="true">&#9829;&#xFE0E;</i><b id="fxBpm" data-noi18n>70</b></button>
    <button type="button" id="fxFaster" aria-label="Faster"><span data-noi18n aria-hidden="true">+</span></button>
    <span class="fx-word" id="fxWord"></span>
  </div>
  <div class="fx-go" id="fxGo"><button type="button" class="btn" id="fxStory">Follow the blood</button><button type="button" class="btn primary" id="fxTasks">Tasks</button></div>
  <button type="button" class="fx-more" id="fxMore" aria-label="Settings" aria-expanded="false"><span data-noi18n aria-hidden="true">&#8943;</span></button>
  <div class="fx-menu" id="fxMenu" hidden></div>`;
stage.appendChild(fx);
const cap = $('#fxCap'), lead = $('#fxLead'), cutBtn = $('#fxCut'), pulse = $('#fxPulse'), menu = $('#fxMenu');

let on = false, cur = 0, story = false, baseView = 'glass';
const A = { x: 0, y: 0, ok: false }, Q = { x: 0, y: 0, ok: false };
const box = { x: 0, y: 0, w: 290, h: 120, side: 0, placed: false };

// ------------------------------------------------------------------ choosing a part
function select(part, turn) {
  cur = part || 0;
  H.setSel(cur);
  if (cur) {
    H.reveal(cur, !!turn);
    if (H.cam.tzoom > 1.0) H.cam.tzoom = 1.0;       // come a little closer to what is being explained
    capPart();
  } else hideCap();
}
function hideCap() { cap.hidden = true; lead.style.display = 'none'; box.placed = false; fx.classList.remove('busy'); }
function showCap() { cap.hidden = false; box.w = cap.offsetWidth; box.h = cap.offsetHeight; fx.classList.add('busy'); }
// the caption changes height after it is shown (translation, More / Less), so keep its measured size current
new ResizeObserver(() => { if (!cap.hidden) box.h = cap.offsetHeight; }).observe(cap);

function capPart() {
  const p = H.PARTS[cur], nx = NEXT[cur];
  const blood = p.blood ? `<span class="blood ${p.blood}">${p.blood === 'rich' ? 'Oxygen-rich blood' : 'Oxygen-poor blood'}</span>` : '';
  const chips = nx ? `<div class="fx-next"><span>${esc(nx[1] || 'The blood goes on to')}</span>${nx[0].map(id =>
    `<button type="button" class="chip ${H.PARTS[id].blood || ''}" data-part="${id}">${esc(H.PARTS[id].name)}</button>`).join('')}</div>` : '';
  cap.innerHTML = `<button type="button" class="fx-x" data-act="close" aria-label="Close"><span data-noi18n aria-hidden="true">&times;</span></button>
    <p class="kicker"><span>${esc(p.kind)}</span>${blood}</p><h2>${esc(p.name)}</h2><p class="does">${esc(p.does)}</p>
    <div class="fx-long" id="fxLong" hidden><p>${esc(p.text)}</p><p class="fact"><b>Did you know?</b> ${esc(p.fact)}</p></div>
    ${chips}<button type="button" class="fx-link" data-act="more" aria-expanded="false">More</button>`;
  showCap();
}
function capStory() {
  const st = H.TOUR[S.tour], n = H.TOUR.length, lastStop = S.tour === n - 1;
  cap.innerHTML = `<button type="button" class="fx-x" data-act="close" aria-label="Close"><span data-noi18n aria-hidden="true">&times;</span></button>
    <p class="kicker">Stop ${S.tour + 1} of ${n}</p><h2>${esc(st.title)}</h2><p>${esc(st.text)}</p>
    <ol class="dots" aria-hidden="true">${H.TOUR.map((_, k) => `<li class="${k < S.tour ? 'done' : k === S.tour ? 'now' : ''}"></li>`).join('')}</ol>
    <div class="row"><button type="button" class="btn" data-act="prev" ${S.tour ? '' : 'disabled'}>Back</button>
    <button type="button" class="btn primary" data-act="next">${lastStop ? 'Start again' : 'Next stop'}</button></div>`;
  cur = st.sel[0] || 0;
  box.placed = false;
  showCap();
}
cap.addEventListener('click', e => {
  const chip = e.target.closest('.chip'), b = e.target.closest('[data-act]');
  if (chip) { S.hover = 0; select(+chip.dataset.part, true); return; }
  if (!b) return;
  const act = b.dataset.act;
  if (act === 'close') { task ? endTasks() : story ? endStory() : select(0); }
  else if (act === 'tnext') taskNext();
  else if (act === 'tagain') { task = { i: 0, s: 0, marks: [] }; taskEnter(); }
  else if (act === 'more') {
    const long = $('#fxLong'), open = long.hidden;
    long.hidden = !open; b.textContent = open ? 'Less' : 'More'; b.setAttribute('aria-expanded', String(open));
    box.h = cap.offsetHeight;
  }
  else if (act === 'prev') { H.tourGo(S.tour - 1); capStory(); }
  else if (act === 'next') { H.tourGo(S.tour === H.TOUR.length - 1 ? 0 : S.tour + 1); capStory(); }
});
// pointing at a "next" chip lights that part up on the model before you go there
cap.addEventListener('pointerover', e => { const c = e.target.closest('.chip'); if (c) S.hover = +c.dataset.part; });
cap.addEventListener('pointerout', e => { if (e.target.closest('.chip')) S.hover = 0; });

function startStory() { closeMenu(); closeCut(); story = true; fx.classList.add('story'); H.setMode('tour'); capStory(); $('#fxGo').hidden = true; }
function endStory() { story = false; cur = 0; fx.classList.remove('story'); H.setMode('explore'); hideCap(); $('#fxGo').hidden = false; }
$('#fxStory').addEventListener('click', startStory);

// ------------------------------------------------------------------ tasks: find out how the heart works by trying things on the model
// Each task asks for something to be done on the model. A wrong try gets an answer that says why not; the right one says why.
const WALL = 'There is a solid wall between the two sides of the heart. The blood cannot cross it.';
const SHUT = 'That door only opens one way, and the squeeze has just pushed it shut.';
const HERE = 'It is already there. Where does it go from here?';
const LATER = 'Not yet. It has to go through the chamber below first.';
const ELSE = 'Not that way. Look for an open door.';
const pickMiss = (table, other) => p => { for (const [ids, text] of table) if (ids.includes(p)) return text; return other; };
const LEFT = [P.LA, P.LV, P.MV, P.AOV, P.AO, P.PV, P.SEPT], RIGHT = [P.RA, P.RV, P.TV, P.PUV, P.PA, P.SVC, P.IVC, P.SEPT];
const TASKS = [
  { title: 'Be the blood', route: true,
    done: 'You have just built the whole loop: body, right side, lungs, left side, body. The heart is two pumps side by side, and the valves let the blood go only one way.',
    steps: [
      { tour: 1, ok: [P.RV, P.TV],
        ask: 'This drop of blood has just come back from the body, with most of its oxygen used up. It is waiting in the right atrium. Tap where it goes next.',
        yes: 'Yes. The tricuspid valve opens downward and lets the blood into the right ventricle.',
        miss: pickMiss([[[P.SVC, P.IVC], 'It has just come in that way. Veins bring blood to the heart, they do not take it away.'], [[P.RA], HERE], [[P.PA, P.PUV], LATER], [LEFT, WALL]], ELSE) },
      { tour: 3, ok: [P.PA, P.PUV],
        ask: 'The right ventricle squeezes, and the valve the blood came through slams shut. Where can the blood go now?',
        yes: 'Right. Up through the pulmonary valve and off to the lungs.',
        miss: pickMiss([[[P.RA, P.TV, P.SVC, P.IVC], SHUT], [[P.RV], HERE], [LEFT, WALL]], ELSE) },
      { tour: 5, ok: [P.LA, P.PV],
        ask: 'In the lungs the blood lets go of carbon dioxide and picks up oxygen. It turns bright red. Where does it come back into the heart?',
        yes: 'Yes. The pulmonary veins bring it into the left atrium.',
        miss: pickMiss([[[P.RA, P.SVC, P.IVC], 'That is where blood from the body comes in. Blood from the lungs arrives on the other side.'], [[P.LV, P.MV], 'Close. It has to pass through the atrium above first.'],
          [[P.PA, P.PUV, P.RV], 'That is the way out to the lungs. Look for the way back.']], 'Not there. Look for the veins that come from the lungs.') },
      { tour: 6, ok: [P.LV, P.MV],
        ask: 'Now the blood is in the left atrium, full of oxygen. Which chamber will send it round the whole body?',
        yes: 'Yes. Down through the mitral valve into the left ventricle, the strongest chamber.',
        miss: pickMiss([[[P.LA, P.PV], HERE], [[P.AO, P.AOV], LATER], [RIGHT, WALL]], 'Not that way. Look for the door at the bottom of the atrium.') },
      { tour: 8, ok: [P.AO, P.AOV],
        ask: 'The left ventricle gives the hardest squeeze of all. Which way out?',
        yes: 'Out through the aortic valve into the aorta, and on to your head, arms, belly and legs.',
        miss: pickMiss([[[P.LA, P.MV, P.PV], SHUT], [[P.LV], HERE], [RIGHT, WALL]], ELSE) }
    ] },
  { title: 'One-way doors', slow: true, cam: [0.1, 0.05, 0.85],
    steps: [{ ok: [P.TV, P.MV],
      ask: 'The heart is beating in slow motion. Watch the four valves. While the two big chambers at the bottom squeeze, which valves are shut? Tap one of them.',
      yes: 'Yes. When the ventricles squeeze, this door slams shut, so the blood has only one way to go: out. That slam is the first sound of your heartbeat.',
      miss: pickMiss([[[P.PUV, P.AOV], 'This one is open while the ventricles squeeze: it is the way out. It shuts a moment later, so that blood cannot fall back in.']],
        'That is not a valve. The valves are the pale flaps inside the heart.') }] },
  { title: 'The thick wall', need: 'cut', cam: [-0.2, 0.08, 1.0],
    steps: [{ ok: [P.LV],
      ask: 'One ventricle pumps blood to the lungs, right next door. The other pumps it to the whole body. Cut the heart open with the grip, then tap the ventricle with the thicker wall.',
      gate: () => (S.view === 'cut' ? '' : 'Cut the heart open first. Drag the grip at the side of the heart.'),
      yes: 'Yes. Its wall is about three times thicker, because it has to push blood all the way to your toes and up to your brain. The right ventricle only has to reach the lungs.',
      miss: pickMiss([[[P.RV], 'Look at the cut again. This wall is the thin one: the lungs are close by, so it does not need much force.'], [[P.SEPT], 'That is the wall between the two ventricles. Tap one of the ventricles.']],
        'That is not a ventricle. The ventricles are the two big chambers at the bottom.') }] },
  { title: 'The blue artery', colours: true, cam: [-0.1, 0.12, 1.15],
    steps: [{ ok: [P.PA],
      ask: 'Arteries carry blood away from the heart. Veins bring it back. One artery carries oxygen-poor blood, shown in blue. Find it.',
      yes: 'Yes, the pulmonary artery. It leaves the heart, so it is an artery, even though its blood is low in oxygen. It is taking that blood to the lungs to fetch some.',
      miss: pickMiss([[[P.AO], 'An artery, yes, but its blood is full of oxygen.'], [[P.SVC, P.IVC], 'Blue, yes, but it brings blood back to the heart. That makes it a vein.'],
        [[P.PV], 'These bring blood to the heart, so they are veins. And their blood is rich in oxygen.']], 'That is part of the heart itself. Look at the vessels that leave it.') }] },
  { title: 'Run', need: 'pulse', cam: [-0.2, 0.08, 1.2],
    steps: [{ watch: () => S.bpm >= 170,
      ask: 'You start to run. Your muscles now need about 12 litres of blood a minute instead of 5. Use the pulse under the heart to deliver it.',
      yes: 'That is it. One beat pushes out about 70 millilitres, a small cup. The heart cannot make each beat much bigger, so it beats more often: 70 millilitres, 170 times a minute, is about 12 litres.' }] }
];
let task = null;                                  // { i: task, s: step, missed, solved, say, kind, marks, slowOn, t0, end }

function startTasks() {
  closeMenu(); if (story) endStory(); select(0);
  task = { i: 0, s: 0, marks: [] };
  fx.classList.add('task'); $('#fxGo').hidden = true;
  taskEnter();
}
function taskEnter() {
  const T = TASKS[task.i];
  Object.assign(task, { s: 0, missed: false, solved: false, say: '', kind: '', slowOn: false, t0: 0, end: false });
  fx.dataset.need = T.need || '';
  ui.dim = false; ui.hover = true;
  closeCut(); box.placed = false;
  H.setMode(T.route ? 'tour' : 'explore');
  if (T.cam) H.flyTo(T.cam[0], T.cam[1], T.cam[2]);
  if (T.slow && !S.slow) { $('#tSlow').click(); task.slowOn = true; }
  if (T.colours && !S.oxy) $('#tOxy').click();
  if (T.need === 'pulse') { if (!S.playing) { $('#tPlay').click(); showPlay(); } setBpm(70); }
  stepEnter();
}
function stepEnter() {
  const st = TASKS[task.i].steps[task.s];
  cur = 0;
  if (st.tour !== undefined) { H.tourGo(st.tour); if (H.cam.tzoom > 1.5) H.cam.tzoom = 1.5; cur = H.TOUR[st.tour].sel[0] || 0; }
  capTask();
}
function taskLeave() { if (task && task.slowOn && S.slow) $('#tSlow').click(); }
function endTasks() {
  taskLeave(); task = null;
  fx.classList.remove('task'); fx.dataset.need = ''; ui.dim = true; ui.hover = false;
  cur = 0; H.setMode('explore'); hideCap(); $('#fxGo').hidden = false;
}
const X_BTN = '<button type="button" class="fx-x" data-act="close" aria-label="Close"><span data-noi18n aria-hidden="true">&times;</span></button>';
const dotsHtml = () => `<ol class="dots" aria-hidden="true">${TASKS.map((_, k) => `<li class="${task.marks[k] || (k === task.i && !task.end ? 'now' : '')}"></li>`).join('')}</ol>`;
function capTask() {
  const T = TASKS[task.i], st = T.steps[task.s], n = TASKS.length;
  const say = task.say ? `<p class="verdict ${task.kind}">${esc(task.say)}</p>` : '';
  const body = task.solved ? say + (T.done ? `<p>${esc(T.done)}</p>` : '') : task.kind === 'good' ? say + `<p>${esc(st.ask)}</p>` : `<p>${esc(st.ask)}</p>` + say;
  cap.innerHTML = `${X_BTN}<p class="kicker">Task ${task.i + 1} of ${n}</p><h2>${esc(T.title)}</h2>${body}${dotsHtml()}
    ${task.solved ? `<div class="row"><button type="button" class="btn primary" data-act="tnext">${task.i === n - 1 ? 'Finish' : 'Next task'}</button></div>` : ''}`;
  showCap();
}
function capEnd() {
  const n = TASKS.length, first = task.marks.filter(m => m === 'good').length;
  cap.innerHTML = `${X_BTN}<p class="kicker">Tasks</p><h2>That is how the heart works</h2>
    <p>Two pumps side by side. Doors that open only one way. One loop through the lungs and one through the body. And a beat that speeds up when you need more.</p>
    <p class="note">Solved first time: ${first} of ${n}</p>${dotsHtml()}
    <div class="row"><button type="button" class="btn" data-act="tagain">Start again</button><button type="button" class="btn primary" data-act="close">Back to the heart</button></div>`;
  showCap();
}
function taskSolve(part) {
  const T = TASKS[task.i];
  task.solved = true; task.marks[task.i] = task.missed ? 'done' : 'good';
  if (T.route) { H.tourGo(H.TOUR.length - 1); cur = 0; box.placed = false; }
  else if (part) { cur = part; H.setSel(part); ui.dim = true; if (S.view !== 'cut') H.reveal(part, true); }
  capTask();
}
function taskPick(part) {
  if (!part || task.solved || task.end) return;
  const T = TASKS[task.i], st = T.steps[task.s];
  if (st.watch) return;
  const gate = st.gate && st.gate();
  if (gate) { task.say = gate; task.kind = ''; capTask(); return; }
  if (st.ok.includes(part)) {
    task.say = st.yes; task.kind = 'good';
    if (task.s < T.steps.length - 1) { task.s++; stepEnter(); } else taskSolve(part);
  } else {
    task.missed = true; task.say = st.miss(part); task.kind = 'bad';
    if (!T.route) cur = part;                                   // the answer appears next to what was tapped
    capTask();
  }
}
// tasks that are solved by setting something on the model (not by tapping a part) are checked as the model runs
function taskWatch(now) {
  if (!task || task.solved || task.end) return;
  const st = TASKS[task.i].steps[task.s];
  if (!st.watch) return;
  if (!st.watch()) { task.t0 = 0; return; }
  if (!task.t0) task.t0 = now;
  if (now - task.t0 > 700) { task.say = st.yes; task.kind = 'good'; taskSolve(0); }
}
function taskNext() {
  taskLeave();
  if (task.i === TASKS.length - 1) {
    task.end = true; fx.dataset.need = ''; ui.dim = true; cur = 0; box.placed = false;
    H.setMode('explore'); capEnd();
  } else { task.i++; taskEnter(); }
}

$('#fxTasks').addEventListener('click', startTasks);

const ui = {
  pick(part) {
    closeMenu();
    if (task) { taskPick(part); return; }
    if (story) return;
    if (!part || part === cur) select(0); else select(part, true);
  }
};

// ------------------------------------------------------------------ the cut: a grip that rides the cutting plane
let drag = null;
const closeCut = () => { if (S.view === 'cut') H.setView(baseView); };
cutBtn.addEventListener('pointerdown', e => {
  try { cutBtn.setPointerCapture(e.pointerId); } catch (err) {}
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, z: S.view === 'cut' ? S.cutZ : Z_FRONT, moved: 0, turned: false, th: H.cam.tth, ph: H.cam.tph };
  S.touched = true; $('#hint').classList.add('gone');
});
cutBtn.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.moved < 5) return;
  // turn the heart side-on, so the slice has somewhere to travel across the screen
  if (!drag.turned) { drag.turned = true; H.flyTo(-1.05, 0.12); }
  H.toScreen({ x: CUT_AT.x, y: CUT_AT.y, z: 0 }, A); H.toScreen({ x: CUT_AT.x, y: CUT_AT.y, z: 1 }, Q);
  const ux = Q.x - A.x, uy = Q.y - A.y;                         // one unit of depth, in screen pixels
  drag.z = clamp(drag.z + (dx * ux + dy * uy) / Math.max(ux * ux + uy * uy, 600), Z_BACK, Z_FRONT);
  S.cutZ = drag.z;
  if (S.view !== 'cut' && drag.z < Z_FRONT - 0.05) { baseView = S.view; H.setView('cut'); }
});
const cutUp = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (d.moved < 5) {                                             // a tap opens the heart half way, or closes it again
    if (S.view === 'cut') closeCut(); else { baseView = S.view; S.cutZ = 0.3; H.setView('cut'); }
  } else {
    if (d.z > Z_FRONT - 0.2) closeCut();
    H.flyTo(d.th, d.ph);                                         // back to where you were looking from, to see the cut face
  }
};
cutBtn.addEventListener('pointerup', cutUp); cutBtn.addEventListener('pointercancel', cutUp);

// ------------------------------------------------------------------ the pulse, under the heart
let wordTimer = 0, holdTimer = 0;
const paceText = b => (b < 55 ? 'asleep' : b < 85 ? 'resting' : b < 115 ? 'walking' : b < 150 ? 'cycling' : b < 175 ? 'running' : 'sprinting') + ', about ' + (b * 0.07).toFixed(1) + ' litres a minute';
function showBpm(flash) {
  $('#fxBpm').textContent = S.bpm;
  if (!flash) return;
  const w = $('#fxWord'); w.textContent = paceText(S.bpm); w.classList.add('on');
  clearTimeout(wordTimer); wordTimer = setTimeout(() => w.classList.remove('on'), 2600);
}
function setBpm(v) {
  const el = $('#bpm'); el.value = clamp(v, 40, 190); el.dispatchEvent(new Event('input'));   // the classic slider owns the number
  showBpm(true);
}
function hold(id, step) {
  const b = $(id), stop = () => { clearTimeout(holdTimer); clearInterval(holdTimer); };
  b.addEventListener('pointerdown', () => {
    setBpm(S.bpm + step); stop();
    holdTimer = setTimeout(() => { holdTimer = setInterval(() => setBpm(S.bpm + step), 90); }, 380);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, stop);
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setBpm(S.bpm + step); } });
}
hold('#fxSlower', -5); hold('#fxFaster', 5);
function showPlay() { const b = $('#fxBeat'); b.classList.toggle('paused', !S.playing); b.setAttribute('aria-label', S.playing ? 'Pause' : 'Play'); }
$('#fxBeat').addEventListener('click', () => { $('#tPlay').click(); showPlay(); });

// ------------------------------------------------------------------ the few things that are about the whole model
const ITEMS = [
  ['See-through', () => (S.view === 'cut' ? baseView : S.view) === 'glass', v => { if (S.view === 'cut') baseView = v ? 'glass' : 'whole'; else H.setView(v ? 'glass' : 'whole'); }],
  ['Body', () => S.body, () => $('#tBody').click()],
  ['Textbook colours', () => S.oxy, () => $('#tOxy').click()],
  ['Slow motion', () => S.slow, () => $('#tSlow').click()],
  ['Sound', () => S.sound, () => $('#tSound').click()]
];
function renderMenu() {
  menu.innerHTML = ITEMS.map((it, i) => `<button type="button" class="tog" data-i="${i}" aria-pressed="${it[1]()}">${it[0]}</button>`).join('') +
    '<button type="button" class="fx-link" data-classic>Classic view</button>';
}
function closeMenu() { if (menu.hidden) return; menu.hidden = true; $('#fxMore').setAttribute('aria-expanded', 'false'); }
$('#fxMore').addEventListener('click', () => {
  if (!menu.hidden) { closeMenu(); return; }
  renderMenu(); menu.hidden = false; $('#fxMore').setAttribute('aria-expanded', 'true');
});
menu.addEventListener('click', e => {
  if (e.target.closest('[data-classic]')) { location.hash = 'heart-classic'; return; }
  const b = e.target.closest('[data-i]');
  if (!b) return;
  const it = ITEMS[+b.dataset.i]; it[2](!it[1]()); renderMenu();
});

// Escape closes whatever is open: the menu first, then the caption
document.addEventListener('keydown', e => {
  if (!on || e.key !== 'Escape') return;
  if (!menu.hidden) closeMenu(); else if (task) endTasks(); else if (story) endStory(); else if (cur) select(0);
});

// ------------------------------------------------------------------ keeping everything on the model, every frame
const cutAt = { x: 0, y: 0 }, pulseAt = { x: 0, y: 0 };
// a control the caption has landed on steps aside until the caption moves or closes
const under = (el, c, hw, hh) => el.classList.toggle('under', !drag && c.x + hw > box.x && c.x - hw < box.x + box.w && c.y + hh > box.y && c.y - hh < box.y + box.h);
const put = (el, x, y, how) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` + (how || ''); };
function layout() {
  const w = stage.clientWidth, h = stage.clientHeight, narrow = w < 700;
  fx.classList.toggle('narrow', narrow);

  // the cut grip sits on the cutting plane, at the side of the heart that faces you
  const z = S.view === 'cut' ? clamp(S.cutNow, Z_BACK, Z_FRONT) : Z_FRONT;
  H.toScreen({ x: CUT_AT.x, y: CUT_AT.y, z }, A);
  cutAt.x = clamp(A.x, 60, w - 60); cutAt.y = clamp(A.y, 60, h - 60);
  put(cutBtn, cutAt.x, cutAt.y, ' translate(-50%, -50%)');
  cutBtn.classList.toggle('open', S.view === 'cut');

  // the pulse hangs under the tip of the heart and its little heart beats in time
  H.toScreen(PULSE_AT, A);
  // on a phone the caption is docked at the bottom, so the pulse stays above it
  const floor = narrow && !cap.hidden && box.placed ? box.y - 30 : h;
  pulseAt.x = clamp(A.x, 80, w - 80); pulseAt.y = clamp(A.y + 10, 50, Math.min(h, floor) - 84) + 21;
  put(pulse, pulseAt.x, pulseAt.y - 21, ' translate(-50%, 0)');
  $('#fxBeat').firstElementChild.style.transform = `scale(${(1 + 0.3 * B.sV).toFixed(3)})`;
  if (+$('#fxBpm').textContent !== S.bpm) showBpm(false);

  if (cap.hidden) { cutBtn.classList.remove('under'); pulse.classList.remove('under'); return; }
  const cw = narrow ? w - 16 : 290;
  if (box.w !== cw) { cap.style.width = cw + 'px'; box.w = cw; box.h = cap.offsetHeight; }
  const a = cur ? H.anchorFor(cur) : null;
  let seen = false;
  if (a) { H.toScreen(a, A); seen = A.ok && A.x > 0 && A.x < w && A.y > 0 && A.y < h; }
  let tx, ty;
  if (narrow) { tx = 8; ty = h - box.h - 8; }
  else if (seen) {
    // the caption goes on the outer side of the part, and only swaps sides once the part is well past the middle
    if (!box.side || (box.side < 0 ? A.x > w / 2 + 70 : A.x < w / 2 - 70)) box.side = A.x < w / 2 ? -1 : 1;
    tx = box.side < 0 ? Math.max(12, A.x - 110 - box.w) : Math.min(w - 12 - box.w, A.x + 110);
    ty = clamp(A.y - 54, 56, Math.max(56, h - box.h - 70));
  } else if (box.placed) { tx = box.x; ty = box.y; }
  else { tx = 16; ty = Math.max(56, h - box.h - 70); }
  if (!box.placed) { box.x = tx; box.y = ty; box.placed = true; }
  box.x += (tx - box.x) * 0.25; box.y += (ty - box.y) * 0.25;
  put(cap, box.x, box.y);
  const need = fx.dataset.need;
  if (need === 'cut') cutBtn.classList.remove('under'); else under(cutBtn, cutAt, 90, 20);
  if (need === 'pulse') pulse.classList.remove('under'); else under(pulse, pulseAt, 70, 24);
  if (!seen) { lead.style.display = 'none'; return; }
  let ex, ey;
  if (narrow) { ex = clamp(A.x, box.x + 24, box.x + box.w - 24); ey = box.y; }
  else { ex = A.x < box.x ? box.x : box.x + box.w; ey = clamp(A.y, box.y + 22, box.y + box.h - 22); }
  lead.style.display = '';
  lead.firstElementChild.setAttribute('d', `M${A.x.toFixed(1)} ${A.y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`);
  lead.lastElementChild.setAttribute('cx', A.x.toFixed(1)); lead.lastElementChild.setAttribute('cy', A.y.toFixed(1));
}
function frame(now) {
  requestAnimationFrame(frame);
  if (on && LAB.active === 'heart') { taskWatch(now); layout(); }
}
requestAnimationFrame(frame);

// ------------------------------------------------------------------ switching the new look on and off
function enter() {
  if (!H.ready()) { setTimeout(() => { if (LAB.focus && LAB.active === 'heart') enter(); }, 120); return; }
  if (on) return;
  on = true; root.classList.add('focus'); fx.hidden = false; H.setUi(ui);
  story = false; task = null; cur = 0; fx.classList.remove('story', 'task'); fx.dataset.need = ''; hideCap(); $('#fxGo').hidden = false;
  if (S.mode !== 'explore') H.setMode('explore');
  H.setSel(0); showBpm(false); showPlay();
}
function leave() {
  if (!on) return;
  on = false; root.classList.remove('focus'); fx.hidden = true; closeMenu(); H.setUi(null);
  taskLeave(); story = false; task = null; cur = 0; fx.classList.remove('story', 'task'); fx.dataset.need = ''; ui.dim = true; ui.hover = false; closeCut();
  H.setMode('explore');
}
LAB.look.heart = v => (v ? enter() : leave());
if (LAB.active === 'heart') LAB.look.heart(LAB.focus);

window.heartFocus = { select, startStory, endStory, startTasks, endTasks, taskWatch, TASKS, layout, state: () => ({ on, cur, story, baseView, box, task }) };
})();
