/* Moving plates with the model-first look (the default for #plates; #plates-classic is the earlier page). The block fills
   the window and everything that can be changed sits on it: tap a plate to switch it between ocean and continent, drag one
   of the two arrows to choose how the plates move, and scrub the time in the pill under the block. The only text is one
   caption, tied to the thing it talks about, which also lights up on the ground. Same model as the classic page: everything
   goes through window.platesLab (plates.js). Built on fxkit.js. */
(function () {
'use strict';
const P = window.platesLab, LAB = window.LAB, FX = window.FX;
if (!P || !FX || !LAB) return;
const root = document.getElementById('platesApp'), stage = document.getElementById('pStage'), canvas = document.getElementById('pGl');
const S = P.S, INFO = P.INFO, clamp = FX.clamp, esc = FX.esc;
const HW = 4, YB = -6.5, T_MAX = 30, TGT_Y = -1.9;                        // the block, as plates.js builds it
const AX = 6, AZ = 1.3;                                                  // where the arrows lie on the plates
const MOVES = ['together', 'apart', 'past'], MOVE_NAME = { together: 'Push together', apart: 'Pull apart', past: 'Slide past' };
const HINT = 'Tap a plate to change it · drag an arrow to move the plates', HINT_CLASSIC = 'Drag to turn · scroll or pinch to zoom';

const K = FX.create({ name: 'plates', root, stage, toScreen: P.toScreen, active: () => LAB.active === 'plates' && P.ready() });
const A = { x: 0, y: 0, ok: false }, B = { x: 0, y: 0, ok: false }, Q = { x: 0, y: 0, z: 0 };
const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html || ''; K.el.insertBefore(e, K.cap); return e; };
const NOI = s => `<span data-noi18n aria-hidden="true">${s}</span>`;

// ------------------------------------------------------------------ what the captions say
// what a thing is, in one line; why it forms here comes from the model's own texts (INFO), picked by `why`
const FEAT = {
  'fold mountains': { is: 'Mountains made of crust that was squeezed, folded and piled up.', why: st => (st === 'high' ? 'high' : 'crumple') },
  'root of the range': { is: 'The part of a mountain range that reaches down into the mantle, like the part of an iceberg under the water.', why: () => 'high' },
  'deep-sea trench': { is: 'A long, narrow valley in the sea floor. The deepest places of the oceans are trenches like this.', why: () => 'dive' },
  'volcanoes': { is: 'Mountains built by magma that comes up from deep below.', why: st => (st === 'isl' ? 'isl' : 'volc') },
  'magma': { is: 'Molten rock. It is lighter than the solid rock around it, so it rises.', why: () => 'volc' },
  'sinking plate': { is: 'The edge of the ocean plate on its way down into the mantle. It is denser than the plate above it.', why: () => 'dive' },
  'rift valley': { is: 'A long valley where a continent is being pulled apart.', why: st => (st === 'flood' ? 'flood' : 'rift') },
  'mid-ocean ridge': { is: 'An underwater mountain range where new sea floor is made.', why: () => 'ocean' },
  'new sea floor': { is: 'Crust that hardened from magma in the gap. The stripes show its age: the youngest strip is in the middle.', why: () => 'ocean' },
  'rising hot mantle': { is: 'Hot mantle rock that wells up where the plates part. Near the top, part of it melts into magma.', why: st => (st === 'rift' || st === 'flood' ? st : 'ocean') },
  'fault': { is: 'A break in the crust along which two plates move past each other.', why: () => 'slide' },
  'oceanic crust': { is: 'Thin, dark and dense: about 7 km of heavy rock. When plates are pushed together, this is the kind that dives.' },
  'continental crust': { is: 'Thick and light: 35 km or more of rock that floats high on the mantle, like cork on water. It is too light to sink.' },
  'solid mantle (part of the plate)': { is: 'The cold, stiff top of the mantle. It moves together with the crust above it: the two make up the plate, about 100 km thick.' },
  'soft, slowly flowing mantle': { is: 'Solid rock, but so hot that it creeps a few centimetres a year, like very thick honey. The plates ride on it.' }
};
// the model's opening lines tell you to press a button of the classic page; here time runs by itself
const START = {
  collide: 'Both plates carry thick, light continental crust. Watch what happens when they are pushed together.',
  subL: 'Oceanic crust is thin but heavy. Continental crust is thick but light. Watch which one goes down.',
  subO: INFO.subO.text.start,
  spreadO: 'Watch the gap between the two plates.', spreadM: 'Watch the gap between the two plates.',
  spreadL: 'Both plates are continents. Watch what happens when they are pulled apart.',
  slide: 'The yellow line runs straight across both plates. Watch what happens to it.'
};
const stageNow = () => { const M = P.M; return M.info === 'subO' && M.stage === 'volc' && S.peak > 0 ? 'isl' : M.stage; };

// ------------------------------------------------------------------ where things are on the model
const ground = (x, z) => Math.max(P.M.h(x, z), S.sea ? 0 : -9);
const hasLabel = key => P.M.labels.some(l => l.t === key);
function mainFeat() {                                                     // the thing that is forming at the boundary right now
  const M = P.M;
  if (M.kind === 'subduct') return hasLabel('volcanoes') ? 'volcanoes' : 'deep-sea trench';
  if (M.kind === 'slide') return 'fault';
  const l = M.labels.find(l => !l.face);
  return l ? l.t : '';
}
function featPoint(key) {
  for (const l of P.labels) if (l.t === key) { Q.x = l.x; Q.y = l.face ? l.y : P.M.h(l.x, l.z); Q.z = l.face ? HW : l.z; return Q; }
  return null;
}
// the layers run the whole length of the cut face; point at them away from the ends, so that the caption has room beside the spot
function layerPoint(key, x) {
  const top = P.M.h(x, HW), c = P.M.col(x), moho = Math.min(c.moho, top - 0.02), lith = Math.min(c.lith, moho - 0.02);
  Q.x = x; Q.z = HW; Q.y = key.includes('crust') ? (top + moho) / 2 : key.startsWith('solid') ? (moho + lith) / 2 : Math.min(lith - 0.9, -5.2);
  return Q;
}
function meetPoint() { const M = P.M, x = M.bounds.length === 1 ? M.bounds[0] : 0; Q.x = x; Q.y = ground(x, 0.6); Q.z = 0.6; return Q; }
// the strip of ground a thing takes up: [middle, half width], for lighting it up and for taps
function zone(key) {
  const M = P.M, l = M.labels.find(l => l.t === key && !l.face);
  switch (key) {
    case 'fold mountains': return l ? [l.x, 0.85 * (1.2 + 0.2 * S.d)] : null;
    case 'deep-sea trench': return M.kind === 'subduct' ? [M.bounds[0], 0.55] : null;
    case 'volcanoes': return l ? [l.x - 0.1 * Math.sign(l.x), 0.95] : null;
    case 'rift valley': return l ? [0, 1.2] : null;
    case 'mid-ocean ridge': return l ? [0, 0.45] : null;
    case 'new sea floor': return M.newFloor > 200 ? [0, M.newFloor / 400] : null;
    case 'fault': return M.kind === 'slide' ? [0, 0.32] : null;
  }
  return null;
}
const inZone = (key, x) => { const z = zone(key); return !!z && Math.abs(x - z[0]) < z[1]; };
function featTop(x, z) {
  const M = P.M;
  if (M.kind === 'subduct') { if (M.volcanoes && M.cone(x, z) > 0.1) return 'volcanoes'; return inZone('deep-sea trench', x) ? 'deep-sea trench' : ''; }
  for (const k of ['fold mountains', 'rift valley', 'mid-ocean ridge', 'new sea floor', 'fault']) if (inZone(k, x)) return k;
  return '';
}
function featFace(x, y) {
  const M = P.M, c = M.col(x), moho = c.moho, lith = c.lith, kind = c.t;
  for (const m of M.magma) if (m.rx && m.a > 0.3 && Math.pow((x - m.x) / m.rx, 2) + Math.pow((y - m.y) / m.ry, 2) < 1.4) return M.kind === 'spread' ? 'rising hot mantle' : 'magma';
  if (M.slab && y < lith) {                                               // under the upper plate: is this the plate that went down?
    let top = null;
    for (const p of M.slab.top) if (Math.abs(p[0] - x) < 0.06) { top = p[1]; break; }
    if (top !== null && y < top + 0.05 && y > top - 3) return 'sinking plate';
  }
  if (y > moho) return kind === 2 ? 'new sea floor' : kind === 0 ? 'oceanic crust' : M.kind === 'collide' && S.d > 1.2 && y < -2.5 ? 'root of the range' : 'continental crust';
  return y > lith ? 'solid mantle (part of the plate)' : 'soft, slowly flowing mantle';
}
const tagBox = document.getElementById('pLabels');
function tagAt(cx, cy) {                                                  // the name tags belong to plates.js; a tap on one counts as a tap on the thing
  if (!S.names) return '';
  for (const t of tagBox.children) {
    if (t.hidden) continue;
    const r = t.getBoundingClientRect();
    if (cx > r.left - 4 && cx < r.right + 4 && cy > r.top - 4 && cy < r.bottom + 4) return t._t || '';
  }
  return '';
}
function whatAt(cx, cy) {
  const tag = tagAt(cx, cy), hit = P.pick(cx, cy);
  if (!hit) return tag ? { tag, feat: tag } : null;
  return { x: hit.x, y: hit.y, z: hit.z, top: hit.top, side: hit.x < 0 ? 'L' : 'R', tag, feat: tag || (hit.top ? featTop(hit.x, hit.z) : featFace(hit.x, hit.y)) };
}

// ------------------------------------------------------------------ what lights up: a strip of the ground and the name tags
let hots = [], hotKey = '';
const ui = {
  arrows: false,                                                          // this look draws its own arrows, which can be dragged
  glow() {
    let z = null;
    for (const k of hots) if ((z = zone(k))) break;
    if (!z) return null;
    const c = z[0], w = z[1];
    return x => { const u = Math.abs(x - c) / w; return u < 1 ? 0.45 * (1 - u * u * u) : 0; };
  }
};
function setHot(list) {
  const key = list.join();
  if (key === hotKey) return;
  hots = list; hotKey = key; P.redraw();
}

// ------------------------------------------------------------------ the caption while exploring
let cur = null;                                                           // { feat, at } a thing that was tapped, or { now: true } what is forming
const moved = () => P.fmt(Math.round(S.d * 20) * 10) + ' km';
const years = () => { const t = Math.round(S.t); return t === 1 ? '1 million year' : t + ' million years'; };
const factsHtml = () => `<div class="fx-long" hidden><dl class="facts">
    <div><dt>Time</dt><dd data-f="time"></dd></div><div><dt>The plates have moved</dt><dd data-f="moved"></dd></div>
    <div><dt>Highest point</dt><dd data-f="high"></dd></div><div><dt>Deepest point</dt><dd data-f="low"></dd></div></dl>
    <p class="note" data-f="line"></p></div><button type="button" class="fx-link" data-act="more" aria-expanded="false">More</button>`;
const realHtml = () => `<p class="fact fp-real"><b>In the real world</b> <span>${esc(INFO[P.M.info].real)}</span></p>`;
function capSig() {
  if (!cur) return '';
  const st = stageNow(), F = cur.feat && FEAT[cur.feat];
  return cur.now ? P.M.info + '/' + st : cur.feat + '/' + (F && F.why ? P.M.info + '/' + F.why(st) : '');
}
function capDraw() {
  const I = INFO[P.M.info], st = stageNow(), open = !!K.cap.querySelector('.fx-long:not([hidden])');
  let html, at;
  if (cur.now) {
    html = `<p class="kicker">Happening now</p><h2>${esc(I.title)}</h2><p>${esc(st === 'start' ? START[P.M.info] : I.text[st] || '')}</p>${realHtml()}${factsHtml()}`;
    at = () => featPoint(mainFeat()) || meetPoint();
  } else {
    const key = cur.feat, F = FEAT[key], why = F.why ? I.text[F.why(st)] : '', p = cur.at;
    html = `<p class="kicker">${esc(F.why ? I.title : 'Inside the Earth')}</p><h2 class="fp-name">${esc(key)}</h2><p class="does">${esc(F.is)}</p>` +
      (why ? `<p>${esc(why)}</p>${realHtml()}${factsHtml()}` : '');
    const x = clamp(p ? p.x : (P.labels.find(l => l.t === key) || { x: 0 }).x, -6.2, 6.2);
    at = F.why ? () => featPoint(key) || p || meetPoint() : () => layerPoint(key, x);
  }
  cur.sig = capSig();
  K.show(html, at);
  if (open) more(true);
  facts();
}
function more(open) {
  const long = K.cap.querySelector('.fx-long'), b = K.cap.querySelector('[data-act="more"]');
  if (!long) return;
  long.hidden = !open; b.textContent = open ? 'Less' : 'More'; b.setAttribute('aria-expanded', String(open));
}
function facts() {                                                        // the numbers in an open caption keep up with the model
  if (K.cap.hidden) return;
  for (const e of K.cap.querySelectorAll('[data-f]')) {
    const k = e.dataset.f, t = k === 'time' ? years() : k === 'moved' ? moved() : k === 'high' ? P.fmt(S.peak) + ' m' : k === 'low' ? P.fmt(S.deep) + ' m' : P.peakLine(S.peak);
    if (e._t !== t) { e._t = t; e.textContent = t; }
  }
}
function showFeat(key, at) { if (!FEAT[key]) return; cur = { feat: key, at: at ? { x: at.x, y: at.y, z: at.z } : null }; K.unplace(); capDraw(); }
function showNow(side) {
  cur = { now: true };
  if (side) K.box.side = side;                                            // the caption goes to the far side of what was just touched
  K.unplace(); capDraw();
}
function closeCap() { cur = null; K.hide(); }

// ------------------------------------------------------------------ changing the model
const needs = what => { const t = R.state(); return !t ? !tour : !t.end && !t.solved && (' ' + K.el.dataset.need + ' ').includes(' ' + what + ' '); };
function hintGone() { if (!S.touched) { S.touched = true; document.getElementById('pHint').classList.add('gone'); } }
// plates or movement: time starts again and runs, as on the classic page; side is the plate that was touched
function change(cfg, side) {
  hintGone(); K.closeMenu();
  P.set(cfg, 0, true); P.refresh();
  if (R.state()) { base = 0; touched = true; hush(); }
  else if (!tour) showNow(side === 'L' ? 1 : side === 'R' ? -1 : 0);
}
const flip = side => change(side === 'L' ? { L: 1 - S.L } : { R: 1 - S.R }, side);
function setSpeed(v) {
  v = clamp(v, 2, 10); hintGone();
  if (v !== S.speed) { P.set({ speed: v }); touched = true; }
  word(speedWord, v <= 3 ? 'a slow plate' : v <= 6 ? 'about as fast as fingernails grow' : 'a fast plate');
}
const timers = new Map();
function word(node, text) {                                               // a word that shows for a moment next to a control
  node.textContent = text; node.classList.add('on');
  clearTimeout(timers.get(node)); timers.set(node, setTimeout(() => node.classList.remove('on'), 2600));
}
function restart() {                                                      // the menu: back to how the page opens
  if (R.state()) { setup(TASKS[R.state().i]); hush(); return; }
  if (tour) { tourGo(ti); return; }
  closeCap();
  P.set({ L: 0, R: 1, move: 'together', speed: 5 }, 0, true);
  Object.assign(P.cam, { tth: 0.5, tph: 0.4, tzoom: 1 });
}

// ------------------------------------------------------------------ on the model: the two plates
const chips = ['L', 'R'].map(side => {
  const b = el('button', 'chip fp-plate', `<span></span>${NOI('&#8644;')}`);
  b.type = 'button'; b.dataset.side = side;
  b.addEventListener('click', () => { if (needs('plates')) flip(side); });
  const sx = side === 'L' ? -1 : 1;
  K.place(b, () => { const z = Math.cos(P.cam.th) >= 0 ? -HW : HW; Q.x = sx * 6.4; Q.y = ground(Q.x, z); Q.z = z; return Q; }, { ay: -100, dy: -9, pad: 6, hw: 56, hh: -13 });   // hh below zero: it stands above its point, so the kit's overlap test looks at its middle
  return b;
});
function syncChips() {
  chips.forEach((b, i) => {
    const land = i ? S.R : S.L, t = land ? 'Continent' : 'Ocean';
    if (b._t !== t) { b._t = t; b.firstElementChild.textContent = t; b.classList.toggle('land', !!land); b.classList.toggle('sea', !land); }
  });
}

// ------------------------------------------------------------------ on the model: the arrows (movement) and their speed
// The arrows are drawn here, not in the 3D scene, so that they can be grabbed: each is the outline of a flat arrow lying on its plate.
const SHAPE = [[-0.9, -0.14], [0.25, -0.14], [0.25, -0.36], [0.9, 0], [0.25, 0.36], [0.25, 0.14], [-0.9, 0.14]];
const svg = el('div', 'fp-arrows', `<svg>${[0, 1].map(() => '<g class="fp-arrow" role="button" tabindex="0" aria-label="Movement"><circle class="hit" r="30"></circle><polygon></polygon></g>').join('')}</svg>`);
const moveWord = el('span', 'fx-word fp-word', '');
let drag = null, wordAt = -1;
const arrows = [...svg.querySelectorAll('g')].map((g, i) => {
  const a = { g, side: i ? 1 : -1, hit: g.firstElementChild, shape: g.lastElementChild, x: 0, y: 0 };
  g.addEventListener('pointerdown', e => {
    if (!needs('move')) return;
    e.preventDefault(); try { g.setPointerCapture(e.pointerId); } catch (err) {}
    drag = { id: e.pointerId, a, x: e.clientX, y: e.clientY, cand: S.move, far: false };
    hintGone(); K.closeMenu();
  });
  g.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const vx = e.clientX - drag.x, vy = e.clientY - drag.y;
    if (Math.hypot(vx, vy) < 12) { if (drag.far) drag.cand = S.move; return; }
    // which way on the ground is the drag closest to: across the boundary (x) or along it (z)?
    const c = centre(a);
    P.toScreen(c, A); P.toScreen({ x: c.x + 1, y: c.y, z: c.z }, B); const xx = B.x - A.x, xy = B.y - A.y, xl = Math.hypot(xx, xy) || 1;
    P.toScreen({ x: c.x, y: c.y, z: c.z + 1 }, B); const zx = B.x - A.x, zy = B.y - A.y, zl = Math.hypot(zx, zy) || 1;
    const ax = (vx * xx + vy * xy) / xl, az = (vx * zx + vy * zy) / zl;
    drag.far = true; drag.cand = Math.abs(ax) >= Math.abs(az) ? (ax * a.side < 0 ? 'together' : 'apart') : 'past';
    wordAt = i; word(moveWord, MOVE_NAME[drag.cand]);
  });
  const up = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag; drag = null;
    if (e.type === 'pointercancel') return;
    setMove(d.far ? d.cand : MOVES[(MOVES.indexOf(S.move) + 1) % 3], a);   // a tap goes on to the next kind of movement
  };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  g.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && needs('move')) { e.preventDefault(); setMove(MOVES[(MOVES.indexOf(S.move) + 1) % 3], a); } });
  return a;
});
function setMove(move, a) {
  wordAt = arrows.indexOf(a); word(moveWord, MOVE_NAME[move]);
  if (move !== S.move) change({ move }, a.side < 0 ? 'L' : 'R');
}
const C3 = { x: 0, y: 0, z: 0 };
function centre(a) {
  const M = P.M, x = a.side * AX;
  let y = 0;
  for (let k = -2; k <= 2; k++) y = Math.max(y, M.h(x + k * 0.45, AZ), M.h(x, AZ + k * 0.45));
  C3.x = x; C3.y = y + 0.4; C3.z = AZ; return C3;
}
function drawArrows(now) {
  const move = drag ? drag.cand : S.move, k = (K.narrow ? 1.6 : 1) * (0.8 + 0.045 * S.speed);
  const sl = S.run && !drag ? ((now * 0.0009) % 1) * 0.7 - 0.35 : 0;      // while time runs the arrows keep sliding their way
  const live = needs('move');
  for (const a of arrows) {
    const c = centre(a), cx = c.x, cy = c.y, cz = c.z;
    const dx = move === 'together' ? -a.side : move === 'apart' ? a.side : 0, dz = move === 'past' ? -a.side : 0;
    let pts = '';
    for (const [u, v] of SHAPE) {
      const s = u * k + sl, t = v * k;
      P.toScreen({ x: cx + s * dx - t * dz, y: cy, z: cz + s * dz + t * dx }, A);
      pts += A.x.toFixed(1) + ',' + A.y.toFixed(1) + ' ';
    }
    a.shape.setAttribute('points', pts);
    P.toScreen({ x: cx, y: cy, z: cz }, A); a.x = A.x; a.y = A.y;
    a.hit.setAttribute('cx', A.x.toFixed(1)); a.hit.setAttribute('cy', A.y.toFixed(1));
    // an arrow the caption has landed on steps aside, like everything else the kit keeps on the model
    const b = K.box, under = !K.cap.hidden && !K.narrow && A.x > b.x - 20 && A.x < b.x + b.w + 20 && A.y > b.y - 16 && A.y < b.y + b.h + 16;
    a.g.classList.toggle('under', under && !(drag && drag.a === a));
    a.g.classList.toggle('drag', !!drag && drag.a === a);
    a.g.classList.toggle('fixed', !live);
    if (a.g.tabIndex !== (live ? 0 : -1)) a.g.tabIndex = live ? 0 : -1;
  }
}
K.place(moveWord, () => { const a = arrows[wordAt]; return a ? centre(a) : null; }, { dy: -34, pad: 6, hw: 50 });

const speed = el('div', 'fp-pill fp-speed', `<button type="button" aria-label="Slower">${NOI('&minus;')}</button><b></b><button type="button" aria-label="Faster">${NOI('+')}</button><span class="fx-word"></span>`);
speed.setAttribute('role', 'group'); speed.setAttribute('aria-label', 'Speed of the plates');
const speedNum = speed.querySelector('b'), speedWord = speed.querySelector('.fx-word');
speed.firstElementChild.addEventListener('click', () => setSpeed(S.speed - 1));
speed.children[2].addEventListener('click', () => setSpeed(S.speed + 1));
// above the far edge, in the middle, and above the highest ground so that no mountain stands in front of it
const speedAt = K.place(speed, () => { const z = Math.cos(P.cam.th) >= 0 ? -HW : HW; Q.x = 0; Q.y = Math.max(ground(0, z), S.peak / 4000); Q.z = z; return Q; }, { ay: -100, dy: -12, pad: 6, hw: 76, hh: -17 });

// ------------------------------------------------------------------ under the block: time
const time = el('div', 'fp-pill fp-time', `<button type="button" class="fp-play" aria-label="Pause"><i aria-hidden="true"></i></button>
  <input type="range" min="0" max="${T_MAX}" step="0.1" value="0" aria-label="Time"><span class="fp-clock"></span>
  <button type="button" class="fp-again" aria-label="Start again">${NOI('&#8634;')}</button>`);
time.setAttribute('role', 'group'); time.setAttribute('aria-label', 'Time');
const play = time.querySelector('.fp-play'), scrub = time.querySelector('input'), clock = time.querySelector('.fp-clock');
play.addEventListener('click', () => { hintGone(); if (!S.run && S.t >= T_MAX) P.set({}, 0, true); else P.set({}, undefined, !S.run); });
scrub.addEventListener('input', () => { hintGone(); P.set({}, +scrub.value, false); });
time.querySelector('.fp-again').addEventListener('click', () => { hintGone(); P.set({}, 0, true); });
const timeAt = K.place(time, () => { Q.x = 0; Q.y = YB; Q.z = 0; return Q; }, { ay: -100, dy: 54, pad: 6, hw: 150, hh: -21 });
function syncTime(w) {
  if (play._on !== S.run) { play._on = S.run; play.classList.toggle('on', S.run); play.setAttribute('aria-label', S.run ? 'Pause' : 'Play'); }
  if (+scrub.value !== S.t) scrub.value = S.t;
  const t = years(); if (clock._t !== t) { clock._t = t; clock.textContent = t; }
  if (speedNum._v !== S.speed) { speedNum._v = S.speed; speedNum.textContent = S.speed + ' cm a year'; }
  speedAt.dy = K.narrow ? -50 : -12;                                      // on a phone there is no room between the two chips: one row up
  // just under the lowest corner of the block that is near the middle of the window
  P.toScreen({ x: 0, y: YB, z: 0 }, A);
  let low = A.y; const y0 = A.y;
  for (const x of [-3.4, 3.4]) for (const z of [-HW, HW]) { P.toScreen({ x, y: YB, z }, A); low = Math.max(low, A.y); }
  timeAt.dy = low - y0 + 10 + (time.offsetHeight || 42); timeAt.hw = Math.min(time.offsetWidth / 2 || 150, w / 2 - 8);   // dy to its lower edge, which the kit keeps inside the window
}

// ------------------------------------------------------------------ taps on the model itself
let down = null;
canvas.addEventListener('pointerdown', e => { down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', e => {
  const d = down; down = null;
  if (!K.on || !d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || performance.now() - d.t > 600) return;
  tap(e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', e => {
  if (!K.on || e.buttons || e.pointerType !== 'mouse') return;
  const h = whatAt(e.clientX, e.clientY), t = R.state();
  canvas.classList.toggle('pointing', !!h && (t ? !t.solved && !t.end && !!h.side && (!!TASKS[t.i].tap || (needs('plates') && h.top)) : !tour && (!!h.feat || h.top)));
});
function tap(cx, cy) {
  K.closeMenu();
  const h = whatAt(cx, cy), t = R.state();
  if (t) {
    if (!h || !h.side || t.solved || t.end) return;                       // in a task a name tag is not in the way: the tap goes to the ground behind it
    if (TASKS[t.i].tap) R.pick(h); else if (h.top && needs('plates')) flip(h.side);
    return;
  }
  if (tour) return;
  if (!h) { closeCap(); return; }
  if (h.feat) { if (cur && cur.feat === h.feat) closeCap(); else showFeat(h.feat, h.tag || !h.side ? null : h); return; }
  if (h.top) flip(h.side);
}

// ------------------------------------------------------------------ How? the model's own tour, one step at a time in the caption
let tour = false, ti = 0;
const STEP = [                                                            // what each step is about: the tags to light, and where the caption points
  { hot: ['solid mantle (part of the plate)'], at: () => layerPoint('solid mantle', -5.6) },
  { hot: ['oceanic crust', 'continental crust'], at: () => layerPoint('oceanic crust', -5.6) },
  { hot: [], at: () => { const f = P.M.flags[0]; Q.x = f.x; Q.y = ground(f.x, f.z) + 1; Q.z = f.z; return Q; } },
  { hot: ['volcanoes', 'deep-sea trench', 'magma'], at: () => featPoint('volcanoes') || featPoint('deep-sea trench') },
  { hot: ['fold mountains'] }, { hot: ['root of the range', 'fold mountains'] }, { hot: ['mid-ocean ridge', 'new sea floor'] }, { hot: ['fault'] }
];
function tourGo(i) {
  ti = clamp(i, 0, P.TOUR.length - 1);
  const t = P.TOUR[ti], n = P.TOUR.length, st = STEP[ti];
  P.set({ L: t.L, R: t.R, move: t.move, speed: 5, names: true, sea: true }, t.t, t.run); P.refresh();
  K.unplace();
  K.show(`<p class="kicker">Step ${ti + 1} of ${n}</p><h2>${esc(t.title)}</h2><p>${esc(t.text)}</p>
    <ol class="dots" aria-hidden="true">${P.TOUR.map((_, k) => `<li class="${k < ti ? 'done' : k === ti ? 'now' : ''}"></li>`).join('')}</ol>
    <div class="row"><button type="button" class="btn" data-act="prev" ${ti ? '' : 'disabled'}>Back</button>
    <button type="button" class="btn primary" data-act="${ti === n - 1 ? 'done' : 'next'}">${ti === n - 1 ? 'Finish' : 'Next step'}</button></div>`,
    st.at || (() => featPoint(st.hot[0]) || meetPoint()));
}
function startTour() { hintGone(); cur = null; tour = true; K.el.classList.add('fp-tour'); K.setThread(true); tourGo(0); }
function endTour() { if (!tour) return; tour = false; K.el.classList.remove('fp-tour'); K.setThread(false); K.hide(); }
K.onAct(act => {
  if (act === 'close') { if (tour) { endTour(); return true; } cur = null; return false; }
  if (act === 'more') { more(K.cap.querySelector('.fx-long').hidden); return true; }
  if (act === 'prev') { tourGo(ti - 1); return true; }
  if (act === 'next') { tourGo(ti + 1); return true; }
  if (act === 'done') { endTour(); return true; }
  return false;
});
K.escape = () => { if (!tour) return false; endTour(); return true; };

// ------------------------------------------------------------------ tasks: find out how it works by building it on the model
// A task starts from a scene that stands still. The learner changes the model; time then shows what that does, and the caption says why
// it is not there yet (bad: this can not work, wait: right idea, not finished) or why it worked. tap: tasks are answered by tapping the ground.
const DIVE = 'Find two plates that both refuse to dive.';
const TASKS = [
  { title: 'Which one dives?', tap: true, need: '', start: { L: 0, R: 1, move: 'together' }, t0: 0,
    solved: () => { P.set({}, undefined, true); R.setAnchor(() => featPoint('volcanoes') || featPoint('deep-sea trench')); },
    steps: [
      { ask: 'An ocean plate and a continent are pushed together. One of them has to go under the other. Tap the plate that will dive.',
        ok: h => h.side === 'L',
        yes: 'Yes. Ocean crust is thin but dense: heavy for its size. Continental crust is thick but light, like cork on water, so it stays on top.',
        miss: () => 'Not this one. Continental crust is thick but light, like cork on water. It cannot sink into the heavier mantle.' },
      { ask: 'Watch it dive. Deep down, the plate will make the mantle above it melt, and volcanoes will break through. Tap the ground where they will come up.',
        enter: () => { P.set({}, 0, true); until = 9; },
        ok: h => h.top && h.x > 0 && h.x < 2.5,
        yes: 'Yes. About 100 km down, water from the sinking plate makes the mantle above it melt. The magma rises straight up, so the volcanoes stand in a row a few hundred km behind the trench.',
        miss: h => (!h.top ? 'Tap the ground on top of the block, where the volcanoes will stand.'
          : h.x < -1.1 ? 'Not on the ocean plate. It is the one going down. The melting happens above it, under the other plate.'
          : h.x <= 0 ? 'Too close to the trench. Here the plate has only just started down. It has to get about 100 km deep first.'
          : 'Too far inland. The plate is 100 km deep quite close to the edge, and the magma rises straight up from there.') }
    ] },
  { title: 'A chain of volcanoes', need: 'plates time', start: { L: 1, R: 1, move: 'together' }, t0: 14,
    ask: 'This range has no volcanoes. Change the plates so that a chain of volcanoes grows on the edge of a continent.',
    yes: P.TASKS[1].yes,
    judge(M) {
      if (M.kind === 'subduct' && M.over) return M.volcanoes >= 2 ? OK : stopped() ? { wait: 'The ocean plate is diving. It has to get about 100 km deep before the mantle above it melts. Let time run.' } : null;
      if (M.kind === 'collide') return since() >= 6 ? { bad: 'Two continents pushed together do not make volcanoes: neither plate dives, so nothing melts.' } : null;
      return since() >= 8 ? { bad: 'Volcanoes do grow here, but out in the ocean. For volcanoes on the edge of a continent, the ocean plate has to dive under a continent.' } : null;
    } },
  { title: 'As high as Everest', need: 'plates speed time', start: { L: 0, R: 1, move: 'together' }, t0: 16,
    ask: 'These are high mountains, but the highest range on Earth was built another way. Build a range as high as Mount Everest (8,849 m).',
    yes: 'Neither continent can dive: both are too light. The crust between them has nowhere to go but up, and down into a deep root. The Himalayas, with Mount Everest, grew like this.',
    judge(M) {
      if (M.kind === 'collide') return S.peak >= 8849 ? OK : S.t >= T_MAX ? { wait: 'Time is up and the range is not quite as high as Everest. How far the plates get is speed times time. So make the plates faster.' } : null;
      if (since() < 8) return null;
      return { bad: (M.over ? 'The ocean plate dives and is gone. Only the edge of the continent is squeezed, so the range stays lower. '
        : 'One ocean plate dives under the other. Volcanoes grow from the sea floor, but no crust piles up. ') + DIVE };
    } },
  { title: 'A new ocean', need: 'move time', start: { L: 1, R: 1, move: 'together' }, t0: 10,
    ask: 'This is one continent, squeezed from both sides. Tear it in two and open an ocean at least 500 km wide between the halves. Drag an arrow.',
    yes: 'The continent was stretched thin, a rift valley sank in and the sea flooded it. Then magma filled the gap with new sea floor. The Atlantic Ocean opened like this, and it still grows a few centimetres wider every year.',
    judge(M) {
      if (M.kind === 'spread') return M.newFloor >= 500 ? OK : !stopped() ? null
        : { wait: M.newFloor > 0 ? 'The continent has split and new sea floor is forming. Let time run until the ocean is 500 km wide.' : 'The crust is stretching and a rift valley is sinking in, but it has not torn through yet. Let time run.' };
      if (since() < 5) return null;
      return { bad: M.kind === 'slide' ? 'The two halves slide past each other, but no gap opens between them. An ocean needs a gap.'
        : 'Pushed together, a continent only gets shorter and thicker. An ocean needs a gap: the crust has to be pulled apart.' };
    } },
  { title: 'Earthquakes without mountains', need: 'move time', start: { L: 0, R: 1, move: 'together' }, t0: 18,
    ask: 'Wherever plates grind against each other, the ground shakes. Find the movement that shakes the ground but builds no mountains and no volcanoes.',
    yes: 'Here crust is neither made nor destroyed, so nothing rises. The plates stick together, strain builds up, then they slip with a jolt. That jolt is an earthquake. The San Andreas Fault in California is like this.',
    judge(M) {
      if (M.kind === 'slide') return since() >= 6 ? OK : null;
      if (since() < 5) return null;
      return { bad: M.kind === 'spread' ? 'Pulled apart, hot mantle rises into the gap and builds a ridge. There is one more way for two plates to move.'
        : 'Pushed together, one plate dives or the crust piles up. The ground shakes, but mountains grow as well.' };
    } }
];
const OK = { ok: true };
// a building task is one step for the kit: told what the model shows (ok, bad, wait) whenever that changes
let said = '', gateText = '', base = 0, until = 0, touched = false;
const since = () => S.t - base;                                           // million years since the task began or the model was last changed
const stopped = () => !S.run && since() > 0;
for (const T of TASKS) if (!T.tap) {
  T.steps = [{ ask: T.ask, gate: () => gateText, ok: j => !!j && j.ok === true, yes: T.yes, miss: j => j.bad }];
  T.solved = () => R.setAnchor(() => featPoint(mainFeat()) || meetPoint());
}
function setup(T) {
  said = ''; base = T.t0; until = 0; touched = false; cur = null;
  P.set(Object.assign({ speed: 5, names: true, sea: true, quakes: true }, T.start), T.t0, false); P.refresh();
}
const R = K.tasks({
  list: TASKS, endTitle: 'That is how plates shape the Earth', backLabel: 'Back to the plates',
  endText: 'Dense ocean plates dive and feed volcanoes. Light continents collide and pile up. Where plates part, new sea floor is made. Where they slide past, the ground only shakes.',
  enter: setup, end: () => { cur = null; until = 0; }
});
// The kit has no way to take a verdict back, so an empty one is sent through the gate and its paragraph removed.
function hush() {
  const t = R.state();
  said = '';
  if (!t || t.solved || t.end || !t.say || TASKS[t.i].tap) return;
  gateText = '​'; R.pick(null); gateText = '';
  const v = K.cap.querySelector('.verdict'); if (v) v.remove();
}
function watchTask() {
  const t = R.state();
  if (!t || t.solved || t.end) return;
  const T = TASKS[t.i];
  if (S.t < base) base = S.t;
  if (until && S.t >= until) { if (S.run) P.set({}, until, false); until = 0; }
  if (!T.judge) return;
  const j = T.judge(P.M), key = !j ? '' : j.ok ? 'ok' : j.bad || j.wait;
  if (key === said) return;
  said = key;
  if (!j) return;
  // watching what the opening scene does is not a wrong try: the same words, but not held against the learner
  const soft = j.wait || (!touched && j.bad);
  if (soft) { gateText = soft; R.pick(j); gateText = ''; } else R.pick(j);
}

// ------------------------------------------------------------------ menu and corner buttons
K.menu([
  ['Names', () => S.names, v => P.set({ names: v })],
  ['Sea', () => S.sea, v => P.set({ sea: v })],
  ['Earthquakes', () => S.quakes, v => P.set({ quakes: v })],
  ['Start again', () => false, () => { restart(); K.closeMenu(); }]
]);
K.go([{ label: 'How?', click: startTour }, { label: 'Tasks', primary: true, click: () => { hintGone(); closeCap(); R.start(); } }]);

// ------------------------------------------------------------------ every frame
K.frame((now, w, h) => {
  syncChips(); syncTime(w); drawArrows(now); watchTask(); facts();
  // an open caption follows the model: its text moves on with what is forming
  const t = R.state();
  if (!t && !tour && cur && capSig() !== cur.sig) capDraw();
  // what the caption is about lights up
  setHot(tour ? STEP[ti].hot : t ? (!t.end && (t.solved || (t.say && t.say !== '​' && !TASKS[t.i].tap)) ? [mainFeat()] : []) : cur ? [cur.now ? mainFeat() : cur.feat] : []);
  for (const e of tagBox.children) { const on = !e.hidden && hots.includes(e._t); if (e._on !== on) { e._on = on; e.classList.toggle('fp-on', on); } }
  // the block sits a little high to leave room for the time pill; on a phone the caption takes the bottom of the window as well
  const lift = 46 + (K.narrow && !K.cap.hidden ? (K.box.h + 16) / 2 : 0), ppu = h / (2 * P.cam.dist * P.cam.zoom * Math.tan(Math.PI / 12));
  P.tgt.y += (TGT_Y - lift / ppu - P.tgt.y) * 0.2;
});

// ------------------------------------------------------------------ switching the look on and off
let hinted = false;
function enter() {
  if (!P.ready()) { setTimeout(() => { if (LAB.focus && LAB.active === 'plates') enter(); }, 120); return; }
  if (K.on) return;
  K.enter(); P.setUi(ui);
  if (S.mode !== 'explore') P.setMode('explore');
  const hint = document.getElementById('pHint'); hint.textContent = HINT;
  if (!hinted) { hinted = true; hint.classList.remove('gone'); S.touched = false; }   // the new hint is shown once, even if the classic page was used first
}
function leave() {
  if (!K.on) return;
  endTour(); K.leave(); P.setUi(null);
  cur = null; hots = []; hotKey = ''; drag = null; P.tgt.y = TGT_Y;
  for (const e of tagBox.children) { e._on = false; e.classList.remove('fp-on'); }
  canvas.classList.remove('pointing');
  document.getElementById('pHint').textContent = HINT_CLASSIC;
}
LAB.look.plates = v => (v ? enter() : leave());

// ------------------------------------------------------------------ Hungarian
window.LANG && window.LANG.add({
  [HINT]: 'Koppints egy lemezre, hogy megváltoztasd · húzd el a nyilat, hogy mozgasd a lemezeket',
  'Speed of the plates': 'A lemezek sebessége',
  'Inside the Earth': 'A Föld belsejében',
  'Mountains made of crust that was squeezed, folded and piled up.': 'Összepréselt, meggyűrt és feltorlódott kéregből álló hegység.',
  'The part of a mountain range that reaches down into the mantle, like the part of an iceberg under the water.': 'A hegységnek az a része, amely lefelé a köpenybe nyúlik, mint a jéghegy víz alatti része.',
  'A long, narrow valley in the sea floor. The deepest places of the oceans are trenches like this.': 'Hosszú, keskeny völgy a tengerfenéken. Az óceánok legmélyebb pontjai ilyen árkokban vannak.',
  'Mountains built by magma that comes up from deep below.': 'A mélyből feltörő magmából épült hegyek.',
  'Molten rock. It is lighter than the solid rock around it, so it rises.': 'Olvadt kőzet. Könnyebb, mint a körülötte lévő szilárd kőzet, ezért felfelé emelkedik.',
  'The edge of the ocean plate on its way down into the mantle. It is denser than the plate above it.': 'Az óceáni lemez pereme, amint a köpenybe süllyed. Sűrűbb, mint a fölötte lévő lemez.',
  'A long valley where a continent is being pulled apart.': 'Hosszú völgy ott, ahol egy szárazföld éppen kettészakad.',
  'An underwater mountain range where new sea floor is made.': 'Víz alatti hegység, ahol új óceáni kéreg születik.',
  'Crust that hardened from magma in the gap. The stripes show its age: the youngest strip is in the middle.': 'A résben megszilárdult magmából lett kéreg. A csíkok a korát mutatják: a legfiatalabb sáv középen van.',
  'Hot mantle rock that wells up where the plates part. Near the top, part of it melts into magma.': 'Forró köpenyanyag, amely ott áramlik fel, ahol a lemezek szétválnak. Fent egy része magmává olvad.',
  'A break in the crust along which two plates move past each other.': 'Törés a kéregben, amely mentén két lemez elmozdul egymás mellett.',
  'Thin, dark and dense: about 7 km of heavy rock. When plates are pushed together, this is the kind that dives.': 'Vékony, sötét és sűrű: nagyjából 7 km vastag, nehéz kőzet. Ha a lemezek egymásnak nyomódnak, ez a fajta bukik alá.',
  'Thick and light: 35 km or more of rock that floats high on the mantle, like cork on water. It is too light to sink.': 'Vastag és könnyű: 35 km-es vagy még vastagabb kőzet, amely magasan úszik a köpenyen, mint a parafa a vízen. Túl könnyű ahhoz, hogy lesüllyedjen.',
  'The cold, stiff top of the mantle. It moves together with the crust above it: the two make up the plate, about 100 km thick.': 'A köpeny hideg, merev teteje. Együtt mozog a fölötte lévő kéreggel: a kettő együtt alkotja a nagyjából 100 km vastag kőzetlemezt.',
  'Solid rock, but so hot that it creeps a few centimetres a year, like very thick honey. The plates ride on it.': 'Szilárd kőzet, de annyira forró, hogy évente néhány centimétert kúszik, mint a nagyon sűrű méz. A lemezek ezen úsznak.',
  'Both plates carry thick, light continental crust. Watch what happens when they are pushed together.': 'Mindkét lemezen vastag, könnyű szárazföldi kéreg van. Figyeld, mi történik, amikor egymásnak nyomódnak.',
  'Oceanic crust is thin but heavy. Continental crust is thick but light. Watch which one goes down.': 'Az óceáni kéreg vékony, de nehéz. A szárazföldi kéreg vastag, de könnyű. Figyeld, melyik kerül alulra.',
  'Watch the gap between the two plates.': 'Figyeld a két lemez közötti rést.',
  'Both plates are continents. Watch what happens when they are pulled apart.': 'Mindkét lemez szárazföld. Figyeld, mi történik, amikor széthúzódnak.',
  'The yellow line runs straight across both plates. Watch what happens to it.': 'A sárga vonal egyenesen fut át a két lemezen. Figyeld, mi történik vele.',
  // tasks
  'Back to the plates': 'Vissza a lemezekhez',
  'That is how plates shape the Earth': 'Így formálják a kőzetlemezek a Földet',
  'Dense ocean plates dive and feed volcanoes. Light continents collide and pile up. Where plates part, new sea floor is made. Where they slide past, the ground only shakes.': 'A sűrű óceáni lemezek alábuknak, és vulkánokat táplálnak. A könnyű szárazföldek összeütköznek és feltorlódnak. Ahol a lemezek távolodnak, új óceáni kéreg születik. Ahol elcsúsznak egymás mellett, ott csak a föld reng.',
  'Which one dives?': 'Melyik bukik alá?',
  'An ocean plate and a continent are pushed together. One of them has to go under the other. Tap the plate that will dive.': 'Egy óceáni lemez és egy szárazföld egymásnak nyomódik. Az egyiknek a másik alá kell kerülnie. Koppints arra a lemezre, amelyik alá fog bukni!',
  'Yes. Ocean crust is thin but dense: heavy for its size. Continental crust is thick but light, like cork on water, so it stays on top.': 'Igen. Az óceáni kéreg vékony, de sűrű: a méretéhez képest nehéz. A szárazföldi kéreg vastag, de könnyű, mint a parafa a vízen, ezért felül marad.',
  'Not this one. Continental crust is thick but light, like cork on water. It cannot sink into the heavier mantle.': 'Nem ez. A szárazföldi kéreg vastag, de könnyű, mint a parafa a vízen. Nem tud a nála nehezebb köpenybe süllyedni.',
  'Watch it dive. Deep down, the plate will make the mantle above it melt, and volcanoes will break through. Tap the ground where they will come up.': 'Figyeld, ahogy alábukik! A mélyben megolvasztja majd a fölötte lévő köpenyt, és vulkánok törnek a felszínre. Koppints oda a felszínen, ahol fel fognak törni!',
  'Yes. About 100 km down, water from the sinking plate makes the mantle above it melt. The magma rises straight up, so the volcanoes stand in a row a few hundred km behind the trench.': 'Igen. Nagyjából 100 km mélyen az alábukó lemezből kilépő víz megolvasztja a fölötte lévő köpenyt. A magma egyenesen felfelé emelkedik, ezért a vulkánok az ároktól néhány száz km-re sorakoznak.',
  'Tap the ground on top of the block, where the volcanoes will stand.': 'A tömb tetején, a felszínre koppints, ahol a vulkánok állni fognak!',
  'Not on the ocean plate. It is the one going down. The melting happens above it, under the other plate.': 'Nem az óceáni lemezen. Az bukik alá. Az olvadás fölötte történik, a másik lemez alatt.',
  'Too close to the trench. Here the plate has only just started down. It has to get about 100 km deep first.': 'Túl közel van az árokhoz. Itt a lemez még csak most indult lefelé. Előbb nagyjából 100 km mélyre kell jutnia.',
  'Too far inland. The plate is 100 km deep quite close to the edge, and the magma rises straight up from there.': 'Túl messze van a parttól. A lemez már a perem közelében eléri a 100 km-es mélységet, és a magma onnan egyenesen felfelé emelkedik.',
  'A chain of volcanoes': 'Vulkánok sora',
  'This range has no volcanoes. Change the plates so that a chain of volcanoes grows on the edge of a continent.': 'Ebben a hegységben nincsenek vulkánok. Változtasd meg a lemezeket úgy, hogy egy szárazföld peremén vulkánsor nőjön!',
  'The ocean plate is diving. It has to get about 100 km deep before the mantle above it melts. Let time run.': 'Az óceáni lemez alábukik. Nagyjából 100 km mélyre kell jutnia, mire a fölötte lévő köpeny megolvad. Hagyd futni az időt!',
  'Two continents pushed together do not make volcanoes: neither plate dives, so nothing melts.': 'Két egymásnak nyomódó szárazföldből nem lesz vulkán: egyik lemez sem bukik alá, így semmi sem olvad meg.',
  'Volcanoes do grow here, but out in the ocean. For volcanoes on the edge of a continent, the ocean plate has to dive under a continent.': 'Itt nőnek vulkánok, de kint az óceánban. Ahhoz, hogy egy szárazföld peremén legyenek, az óceáni lemeznek egy szárazföld alá kell buknia.',
  'As high as Everest': 'Olyan magas, mint az Everest',
  'These are high mountains, but the highest range on Earth was built another way. Build a range as high as Mount Everest (8,849 m).': 'Ezek magas hegyek, de a Föld legmagasabb hegysége másképp épült. Építs olyan magas hegységet, mint a Mount Everest (8849 m)!',
  'Neither continent can dive: both are too light. The crust between them has nowhere to go but up, and down into a deep root. The Himalayas, with Mount Everest, grew like this.': 'Egyik szárazföld sem tud alábukni: mindkettő túl könnyű. A köztük lévő kéreg csak felfelé torlódhat, lefelé pedig mély gyökeret növeszt. Így nőtt meg a Himalája a Mount Everesttel.',
  'Time is up and the range is not quite as high as Everest. How far the plates get is speed times time. So make the plates faster.': 'Lejárt az idő, és a hegység még nem egészen olyan magas, mint az Everest. A lemezek által megtett út: sebesség szorozva idővel. Gyorsítsd fel a lemezeket!',
  'The ocean plate dives and is gone. Only the edge of the continent is squeezed, so the range stays lower. Find two plates that both refuse to dive.': 'Az óceáni lemez alábukik és eltűnik. Csak a szárazföld pereme préselődik össze, ezért a hegység alacsonyabb marad. Keress két olyan lemezt, amelyek közül egyik sem bukik alá!',
  'One ocean plate dives under the other. Volcanoes grow from the sea floor, but no crust piles up. Find two plates that both refuse to dive.': 'Az egyik óceáni lemez a másik alá bukik. A tengerfenékről vulkánok nőnek, de a kéreg nem torlódik fel. Keress két olyan lemezt, amelyek közül egyik sem bukik alá!',
  'A new ocean': 'Új óceán',
  'This is one continent, squeezed from both sides. Tear it in two and open an ocean at least 500 km wide between the halves. Drag an arrow.': 'Ez egyetlen szárazföld, amelyet két oldalról összenyomnak. Szakítsd ketté, és nyiss a két fele között legalább 500 km széles óceánt! Húzd el az egyik nyilat!',
  'The continent was stretched thin, a rift valley sank in and the sea flooded it. Then magma filled the gap with new sea floor. The Atlantic Ocean opened like this, and it still grows a few centimetres wider every year.': 'A szárazföld megnyúlt és elvékonyodott, hasadékvölgy süllyedt be, majd elöntötte a tenger. Ezután a rést a magma új óceáni kéreggel töltötte ki. Így nyílt meg az Atlanti-óceán, amely ma is évente néhány centiméterrel szélesedik.',
  'The continent has split and new sea floor is forming. Let time run until the ocean is 500 km wide.': 'A szárazföld kettészakadt, és új óceáni kéreg képződik. Hagyd futni az időt, amíg az óceán 500 km széles nem lesz!',
  'The crust is stretching and a rift valley is sinking in, but it has not torn through yet. Let time run.': 'A kéreg nyúlik, és hasadékvölgy süllyed be, de még nem szakadt át. Hagyd futni az időt!',
  'The two halves slide past each other, but no gap opens between them. An ocean needs a gap.': 'A két fél elcsúszik egymás mellett, de nem nyílik köztük rés. Az óceánhoz rés kell.',
  'Pushed together, a continent only gets shorter and thicker. An ocean needs a gap: the crust has to be pulled apart.': 'Összenyomva a szárazföld csak rövidebb és vastagabb lesz. Az óceánhoz rés kell: a kérget szét kell húzni.',
  'Earthquakes without mountains': 'Földrengés hegyek nélkül',
  'Wherever plates grind against each other, the ground shakes. Find the movement that shakes the ground but builds no mountains and no volcanoes.': 'Ahol a lemezek egymáshoz súrlódnak, ott reng a föld. Találd meg azt a mozgást, amelytől reng a föld, de nem épül sem hegység, sem vulkán!',
  'Here crust is neither made nor destroyed, so nothing rises. The plates stick together, strain builds up, then they slip with a jolt. That jolt is an earthquake. The San Andreas Fault in California is like this.': 'Itt kéreg nem keletkezik, és nem is semmisül meg, ezért semmi sem emelkedik ki. A lemezek összeakadnak, nő a feszültség, aztán hirtelen elmozdulnak. Ez a rándulás a földrengés. Ilyen a kaliforniai Szent András-törésvonal.',
  'Pulled apart, hot mantle rises into the gap and builds a ridge. There is one more way for two plates to move.': 'Ha távolodnak, forró köpenyanyag emelkedik a résbe, és hátságot épít. Két lemez még egyféleképpen mozoghat.',
  'Pushed together, one plate dives or the crust piles up. The ground shakes, but mountains grow as well.': 'Ha egymásnak nyomódnak, az egyik lemez alábukik, vagy a kéreg feltorlódik. Reng a föld, de hegyek is nőnek.'
}, [[/^(\d+) cm a year$/, m => m[1] + ' cm évente']]);

if (LAB.active === 'plates') LAB.look.plates(LAB.focus);

// test hooks
window.platesFocus = { K, R, TASKS, tap, whatAt, flip, setMove: m => setMove(m, arrows[0]), setSpeed, startTour, endTour, tourGo, showFeat, showNow, restart, arrows, featPoint,
  state: () => ({ on: K.on, cur, tour, ti, hots, said, base, need: K.el.dataset.need, task: R.state() }) };
})();
