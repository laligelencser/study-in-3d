/* The immune system with the model-first look (#immune; this subject has no other page). The picture fills the window.
   Germs are let in at the wound, a vaccine is given through the skin, the thermometer on the skin says how the body is doing
   and time runs under the picture. Tapping a cell follows it and says what it is doing right now and why; tapping a place says
   what it is for. The only text is one caption. The model is immune-sim.js, the drawing immune.js, the shared parts fxkit.js. */
(function () {
'use strict';
const L = window.immuneLab, LAB = window.LAB, FX = window.FX, LANG = window.LANG, IMM = window.IMM;
const root = document.getElementById('immuneApp');
if (!L || !LAB || !FX || !IMM || !root) return;
const sim = L.sim, st = sim.S, G = L.G, S = L.S, clamp = FX.clamp, esc = FX.esc;
const stage = root.querySelector('#iStage'), canvas = root.querySelector('#iGl'), hint = root.querySelector('#iHint');
const K = FX.create({ name: 'immune', root, stage, classic: false, toScreen: (p, o) => L.toScreen(p, o), active: () => LAB.active === 'immune' && L.ready() });
const hu = () => LANG && LANG.lang === 'hu';
const num = (v, d) => { const s = v.toFixed(d); return hu() ? s.replace('.', ',') : s; };
const el = (tag, cls, html) => { const n = document.createElement(tag); n.className = cls; if (html) n.innerHTML = html; return n; };
const W = G.WOUND, V = G.VACC, N = G.NODE;

// ------------------------------------------------------------------ what the captions say
const GERM = ['Green germ (a bacterium)', 'Purple germ (a bacterium)'];
function nameOf(a) {
  switch (a.kind) {
    case 'germ': return GERM[a.type];
    case 'piece': return 'A piece of a germ';
    case 'mac': return 'Big eater (macrophage)';
    case 'neu': return 'Neutrophil';
    case 'dc': return 'Messenger (dendritic cell)';
    case 'B': return a.state === 'plasma' ? 'Antibody factory (plasma cell)' : a.state === 'memory' ? 'Memory cell' : 'B cell';
    case 'T': return 'Helper T cell';
    case 'ab': return 'Antibody';
    default: return 'Red blood cell';
  }
}
// what a cell is doing right now, why, and (sometimes) what to try
function doing(a) {
  switch (a.kind) {
    case 'germ': return a.coat ? ['Caught', 'Antibodies are stuck all over it. It cannot divide any more, and every eater nearby finds it at once.']
      : ['Dividing', 'With room and food a bacterium splits in two about twice a day. That is how ten become a hundred in two days.'];
    case 'piece': return ['Harmless, but it has the shape', 'A vaccine holds only pieces like this one. They show the body the shape of the germ, but a piece cannot divide and cannot make you ill.'];
    case 'mac': return a.meal ? ['Swallowing a germ', 'It wraps itself round the germ and digests it. Each meal also sends out alarm signals: the yellow dots.']
      : a.target ? ['Chasing a germ', 'It crawls after the germs it can feel nearby. It is big and thorough, but slow.']
      : ['On guard', 'Big eaters live in the tissue all the time. They are the first to meet anything that gets through the skin.', 'Let germs in at the wound and watch it.'];
    case 'neu': return a.state === 'out' ? ['Squeezing out of the blood', 'The alarm has made the wall of the vessel leaky. This cell slips through it into the tissue.']
      : a.state === 'dead' ? ['Worn out', 'After a few germs a neutrophil dies. Dead neutrophils and dead germs together are what pus is made of.']
      : ['Hunting', 'Fast and hungry, but it only manages a few germs before it dies. More keep coming for as long as the alarm sounds.'];
    case 'dc': return a.state === 'fetch' ? ['Fetching a sample', 'It has felt something that does not belong to the body, and goes to break a piece off it.']
      : a.state === 'carry' ? ['Carrying a piece of the germ to the lymph node', 'The fighters that can beat this germ for good wait in the lymph node. They have to be shown what to look for.']
      : a.state === 'show' ? ['Showing the piece', 'It holds up the piece of the germ. Somewhere in this lymph node there is a B cell whose catcher fits exactly this shape.']
      : a.state === 'back' ? ['Going back to its place', 'Its message has been delivered. It returns to the tissue to feel around again.']
      : ['Feeling around', 'With its long arms it tastes whatever is near it. It does not fight: it is a messenger.', 'When germs come, watch where it goes.'];
    case 'B': return a.state === 'awake' ? ['It fits. Waking up', 'Its catcher fits the piece the messenger brought. A helper T cell gives the go-ahead, and it starts to copy itself.']
      : a.state === 'clone' ? ['A copy', 'A copy of the B cell that fits. Every few hours each copy divides again: 2, 4, 8, 16...']
      : a.state === 'plasma' ? ['Making antibodies', 'It has become a factory that lets go of thousands of catchers every second. A loose catcher is called an antibody.']
      : a.state === 'memory' ? ['Remembering', 'The fight is over, but this cell stays for years. If the same germ comes back, it starts copying at once.']
      : ['Asleep', 'Every B cell has catchers of one single shape. This one waits for a germ that fits its shape. It may wait a lifetime.'];
    case 'T': return a.state === 'awake' ? ['Giving the go-ahead', 'It has recognised the piece as well, and tells the B cell to start copying itself. Two cells have to agree before the strong weapons are used.']
      : ['Waiting', 'Helper T cells check the alarm before the strong weapons are used. Without their go-ahead a B cell does not start.'];
    case 'ab': return a.state === 'seek' ? ['Looking for its germ', 'An antibody is a loose catcher, and it fits one kind of germ only. Once it sticks, the germ cannot divide and the eaters find it at once.']
      : ['Travelling in the blood', 'Antibodies are made in the lymph node. The blood carries them to wherever the germs are.'];
    default: return ['Carrying oxygen', 'Red blood cells do not fight. But the same blood brings the white blood cells and the antibodies to where they are needed.'];
  }
}
// what became of a cell that was being followed and is no longer there
const GONE = {
  germ: ['Swallowed', 'An eater has wrapped itself round it and is digesting it.'],
  neu: ['Gone', 'It has done its work and died. Big eaters clear away what is left of it.'],
  ab: ['Stuck to a germ', 'It has found a germ of its own kind and holds on to it. That germ is marked for the eaters now.'],
  piece: ['Taken apart', 'The pieces of a vaccine do not last. What stays is the memory of their shape.'],
  B: ['Gone', 'When the germs are beaten most copies die. Only a few stay as memory cells.']
};
const PLACES = {
  skin: ['Skin', 'The first wall', 'Unbroken skin keeps almost every germ out. That is why a wound has to be cleaned: it is an open door.'],
  wound: ['Wound', 'An open door', 'A splinter has broken the skin, and germs from its surface can get in.', 'Use the buttons above it to let germs in.'],
  vessel: ['Blood vessel', 'The road for reinforcements', 'White blood cells ride in the blood all the time, and leave it wherever the alarm sounds. Antibodies arrive this way too.'],
  lymph: ['Lymph vessel', 'The way to the lymph node', 'Fluid from the tissue drains through these thin vessels to the lymph nodes. The messenger cell takes this road with its piece of the germ.'],
  node: ['Lymph node', 'The meeting place', 'Millions of B and T cells wait here, each with catchers of a different shape, for a messenger with a piece that fits. The swollen glands in your neck when you are ill are lymph nodes at work.', 'In the body it lies a few centimetres from the wound.']
};
const PLACE_AT = { skin: { x: -5.6, y: 2.45, z: 1.5 }, wound: { x: W.x, y: 2.3, z: 1.2 }, vessel: { x: -0.5, y: G.VY, z: 0.5 }, lymph: { x: 3.3, y: 0.95, z: 0.26 }, node: { x: N.x - 1.2, y: N.y + 0.9, z: 0.4 } };

// what the caption says when something new starts. at(e): the thing it belongs to; hot(e): what keeps its colour
const kind = (...k) => a => k.includes(a.kind);
const cellOf = id => [...st.macs, ...st.dcs, ...st.neus, ...st.lyms, ...st.germs].find(a => a.id === id) || null;
const mid = y => ({ x: clamp(sim.centroid(-1), G.X0 + 1, G.X1 - 1), y, z: 0.4 });
const fitB = t => st.lyms.find(c => c.kind === 'B' && c.type === t && !c.clone) || N;
const again = e => !!(st.ep[e.type] && st.ep[e.type].fast);
const NOTES = {
  enter: { t: e => (st.resp[e.type].memory ? 'The same germ again' : 'Germs are in'),
    p: e => (st.resp[e.type].memory ? 'This time memory cells for this germ are waiting in the lymph node, and antibodies from last time still drift in the blood.' : 'A handful of bacteria got in through the wound. With room and food each of them divides about twice a day.'),
    at: () => () => ({ x: W.x, y: 1.5, z: 0.3 }), hot: () => kind('germ') },
  eat: { t: 'First line: the big eaters', p: 'A big eater (macrophage) has swallowed its first germ. These cells live in the tissue, so they are on the spot at once. But there are only a few of them.',
    at: e => { const c = cellOf(e.cell); return () => c || mid(1); }, hot: () => kind('mac', 'germ') },
  alarm: { t: 'Second line: help from the blood', p: 'The eaters send out alarm signals: the yellow dots. The blood vessel widens and its wall turns leaky, and neutrophils squeeze out into the tissue. More blood under the skin is why a wound gets red, warm and swollen.',
    at: () => () => mid(G.VY + 0.3), hot: () => kind('neu'), place: 'vessel' },
  sample: { t: 'A messenger takes a sample', p: 'A dendritic cell has broken a piece off a germ. It sets off with it for the lymph node, where the specialists wait.',
    at: e => { const c = cellOf(e.cell); return () => c || mid(1); }, hot: () => kind('dc', 'piece') },
  ill: { t: 'Fever', p: 'The germs divide faster than the eaters can swallow them. The first two lines are holding on, but they cannot win this alone.', at: () => () => mid(0.9), hot: () => kind('germ') },
  present: { t: 'In the lymph node: which one fits?', p: 'The messenger holds up its piece of the germ. Each B cell has catchers of one shape only. One of them fits this piece.',
    at: e => { const c = cellOf(e.cell); return () => c || N; }, hot: () => kind('dc', 'B', 'T'), view: 'node' },
  match: { t: e => (e.fast ? 'The memory cells know it' : 'Third line: the one that fits'),
    p: e => (e.fast ? 'The memory cells recognise the piece at once and start copying themselves. No days of searching and waiting this time.' : 'The B cell that fits wakes up, and a helper T cell gives the go-ahead. Now it copies itself: 2, 4, 8... That takes days, and all that time the germs go on dividing.'),
    at: e => { const c = fitB(e.type); return () => c; }, hot: e => a => (a.kind === 'B' || a.kind === 'T') && a.type === e.type, view: 'node' },
  antibodies: { t: 'Antibodies set off', p: 'The copies have turned into antibody factories. Antibodies are loose catchers of exactly the right shape. The blood carries them to the wound.',
    at: () => () => G.NEXIT, hot: e => a => a.kind === 'ab' || (a.kind === 'B' && a.type === e.type), view: 'node' },
  arrive: { t: e => (again(e) ? 'Antibodies are there within hours' : 'Antibodies stick to the germs'),
    p: e => (again(e) ? 'They were left in the blood from last time. The germs are caught before they can get going.' : 'A germ with antibodies on it cannot divide, and the eaters find and swallow it far more easily. Now the tide turns.'),
    at: e => { const c = cellOf(e.germ); return () => (c && !c.dead ? c : mid(1)); }, hot: () => kind('germ', 'ab') },
  clear: { t: 'The germs are gone', p: e => 'It took ' + e.days.toFixed(1) + ' days. ' + (e.ill ? 'For part of that time you had a fever.' : 'There was no fever: you would hardly have noticed.'),
    at: () => () => ({ x: W.x, y: 1.5, z: 0.3 }), hot: null },
  memory: { t: 'It will remember', p: 'Most of the copies die now. A few stay for years as memory cells, marked with a gold ring. The same germ will not get far the next time.',
    at: e => { const c = st.lyms.find(a => a.kind === 'B' && a.type === e.type && a.state === 'memory') || N; return () => c; }, hot: e => a => a.kind === 'B' && a.type === e.type, view: 'node' },
  vaccine: { t: 'A vaccine', p: 'Harmless pieces of the germ, without the germ itself. The body learns their shape as if it were the real thing, but nothing divides and nothing has to be fought.',
    at: () => () => ({ x: V.x, y: 1.3, z: 0.3 }), hot: () => kind('piece', 'dc') }
};

// ------------------------------------------------------------------ the one caption
// cur: what the caption is about: { cell } a cell being followed, { place }, { note } something that has just started
let cur = null, seen = {}, hotUntil = 0, names = true, queue = [], noteAt = 0;
// whatever is in the lymph node gets its caption to the left of the node, so the caption does not cover the cells it is about
const RIM = { x: N.x - G.NR.x - 0.15, y: N.y, z: 0.7 }, RS = { x: 0, y: 0, ok: false };
function clear(at) {
  if (!at) return null;
  at.side = () => { const p = at(); return p && p.x > 3.6 ? -1 : 0; };
  at.gap = A => { const p = at(); if (!p || p.x <= 3.6) return 110; L.toScreen(RIM, RS); return Math.max(60, A.x - RS.x + 18); };
  return at;
}
const val = (v, e) => (typeof v === 'function' ? v(e) : v);
const sigOf = a => a.kind + '|' + (a.state || '') + '|' + (a.coat ? 1 : 0) + '|' + (a.meal ? 'm' : a.target ? 't' : '');
function capCell() {
  const a = cur.cell, d = doing(a);
  cur.sig = sigOf(a);
  K.show(`<p class="kicker">${esc(nameOf(a))}</p><h2>${esc(d[0])}</h2><p>${esc(d[1])}</p>${d[2] ? `<p class="note">${esc(d[2])}</p>` : ''}`, clear(() => a));
}
function select(a) { cur = { cell: a }; S.follow = a; S.hot = x => x === a; S.hotPlace = ''; hotUntil = 0; K.unplace(); capCell(); }
function release() { cur = null; S.follow = null; S.hot = null; S.hotPlace = ''; K.hide(); }
function showPlace(name, pt) {
  const p = PLACES[name]; if (!p) return;
  const at = name === 'vessel' && pt ? { x: pt.x, y: pt.y, z: pt.z } : PLACE_AT[name];
  cur = { place: name }; S.follow = null; S.hot = null; S.hotPlace = name; hotUntil = 0; K.unplace();
  K.show(`<p class="kicker">${esc(p[0])}</p><h2>${esc(p[1])}</h2><p>${esc(p[2])}</p>${p[3] ? `<p class="note">${esc(p[3])}</p>` : ''}`, clear(() => at));
}
function showNote(e, extra, kicker) {
  const n = NOTES[e.ev];
  cur = { note: e }; S.follow = null; S.hot = n.hot ? n.hot(e) : null; S.hotPlace = n.place || ''; K.unplace();
  K.show(`<p class="kicker">${esc(kicker || 'Happening now')}</p><h2>${esc(val(n.t, e))}</h2><p>${esc(val(n.p, e))}</p>${extra || ''}`, clear(n.at(e)));
}
function hintGone() { if (!S.touched) { S.touched = true; hint.classList.add('gone'); } inChip.classList.remove('im-new'); }

// ------------------------------------------------------------------ on the model: germs in, vaccine, thermometer, time
const SW = t => `<i class="im-sw t${t}" aria-hidden="true"></i>`;
const NEEDLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 20l4-4M7 13l4 4M9 15l8-8-3-3-8 8zM14 4l6 6M17 7l2-2"/></svg>';
const inChip = el('div', 'im-chip im-in im-new', `<span class="im-lab">Let germs in</span><button type="button" data-t="0" aria-label="Let the green germ in">${SW(0)}</button><button type="button" data-t="1" aria-label="Let the purple germ in">${SW(1)}</button>`);
const vacChip = el('div', 'im-chip im-vac', `${NEEDLE}<span class="im-lab">Vaccine</span><button type="button" data-t="0" aria-label="Vaccine against the green germ">${SW(0)}</button><button type="button" data-t="1" aria-label="Vaccine against the purple germ">${SW(1)}</button>`);
const thermo = el('div', 'im-thermo', `<b data-noi18n></b><span></span><em data-noi18n>${SW(0)}<u></u>${SW(1)}<u></u></em>`);
const time = el('div', 'im-time', `<button type="button" class="im-play" aria-label="Run or stop time"><i aria-hidden="true"></i></button><b class="im-day"></b><button type="button" class="im-speed" aria-label="Speed"><span data-noi18n></span></button>`);
const viewSw = el('div', 'im-view', '<button type="button" data-view="all" aria-pressed="true">Wound</button><button type="button" data-view="node" aria-pressed="false">Lymph node</button>');
for (const n of [thermo, inChip, vacChip, time, viewSw]) K.el.insertBefore(n, K.cap);
K.place(inChip, () => ({ x: W.x + 0.3, y: 3.95, z: 0.2 }), { ay: 0, dy: -50, pad: 6, hw: 80, hh: 20 });
K.place(vacChip, () => ({ x: V.x + 0.3, y: 2.86, z: 0 }), { ay: 0, dy: -58, pad: 6, hw: 74, hh: 21 });
// on a narrow stage the thermometer and the time have a fixed place at the top (see the styles): the picture is too small to carry them
K.place(thermo, () => (L.narrow ? null : { x: -6.5, y: 2.86, z: 0 }), { ay: 0, dy: -66, pad: 6, hw: 62, hh: 26, keep: true });
K.place(time, () => (L.narrow ? null : { x: S.view === 'node' ? N.x : -0.2, y: -3.9, z: 1.5 }), { ay: 0, dy: 10, pad: 6, hw: 100, hh: 21 });
const playBtn = time.querySelector('.im-play'), dayEl = time.querySelector('.im-day'), speedEl = time.querySelector('.im-speed span');
const set = (node, text) => { if (node._t !== text) { node._t = text; node.textContent = text; } };

function letIn(t) {
  hintGone(); K.closeMenu();
  if (story) return;
  if (R.state()) { taskAct('in', t); return; }
  if (cur && cur.place) release();
  sim.infect(t); S.run = true;
}
function vaccinate(t) {
  hintGone(); K.closeMenu();
  if (story) return;
  if (R.state()) { taskAct('vac', t); return; }
  if (cur && cur.place) release();
  sim.vaccinate(t); S.run = true;
}
inChip.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) letIn(+b.dataset.t); });
vacChip.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) vaccinate(+b.dataset.t); });
playBtn.addEventListener('click', () => { if (story && story.open) return; S.run = !S.run; });
time.querySelector('.im-speed').addEventListener('click', () => { S.speed = S.speed >= 3 ? 1 : 3; });
viewSw.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) L.view(b.dataset.view); });
function newBody() { L.reset(); seen = {}; queue.length = 0; noteAt = 0; release(); S.run = true; S.speed = 1; L.view('all'); }

// name tags: the places, and one cell of each kind that is there right now
const tags = [];
function tag(text, cls, point, click, dy) {
  const b = el('button', 'im-tag ' + cls); b.type = 'button'; b.textContent = text;
  b.addEventListener('click', () => { K.closeMenu(); if (R.state() || story) return; click(); });
  K.el.insertBefore(b, thermo);
  const t = { b, point, cell: null }; tags.push(t);
  K.place(b, () => (t.cell ? t.cell : point ? point() : null), { ay: -100, dy: dy || -4, pad: 4, hw: 40, hh: -11 });
  return t;
}
tag('skin', 'place', () => ({ x: -5.2, y: 2.4, z: 1.5 }), () => showPlace('skin'), 10);
tag('blood vessel', 'place', () => ({ x: 2.2, y: G.VY - 0.55, z: 0.6 }), () => showPlace('vessel'), 16);
tag('lymph vessel', 'place', () => ({ x: 3.25, y: 1.3, z: 0.3 }), () => showPlace('lymph'));
tag('lymph node', 'place', () => ({ x: N.x, y: N.y + G.NR.y + 0.12, z: 0 }), () => showPlace('node'));
const CELL_TAGS = [
  ['big eater', () => st.macs[0], 0.55], ['messenger', () => st.dcs[0], 0.5], ['neutrophil', () => st.neus.find(n => n.state === 'hunt'), 0.32],
  ['germ', () => st.germs.find(g => !g.held), 0.24], ['B cell', () => st.lyms.find(c => c.kind === 'B' && !c.clone), 0.62], ['helper T cell', () => st.lyms.find(c => c.kind === 'T'), 0.28],
  ['antibody', () => st.abs.find(a => a.state === 'seek'), 0.16]
].map(([text, find, r]) => { const t = tag(text, 'cell', null, () => { if (t.cell) select(t.cell); }); t.find = find; t.r = r; return t; });
const A0 = { x: 0, y: 0, ok: false }, A1 = { x: 0, y: 0, ok: false }, UP = { x: 0, y: 0, z: 0 }, rects = [];

// ------------------------------------------------------------------ taps on the model
function tap(cx, cy, slop) {
  K.closeMenu();
  const h = L.pick(cx, cy, slop);
  if (R.state()) { taskTap(h); return; }
  if (story) return;
  if (!h || h.place === 'tissue') { release(); return; }
  if (h.cell) { if (cur && cur.cell === h.cell) release(); else select(h.cell); return; }
  if (cur && cur.place === h.place) release(); else showPlace(h.place, h);
}
let down = null;
canvas.addEventListener('pointerdown', e => { down = e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0 } : null; });
canvas.addEventListener('pointermove', e => {
  if (down && e.pointerId === down.id) { down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y)); return; }
  if (e.pointerType !== 'mouse' || e.buttons || !K.on || !L.ready() || story) return;
  const h = L.pick(e.clientX, e.clientY, 0);
  canvas.classList.toggle('pointing', !!h && h.place !== 'tissue');
});
canvas.addEventListener('pointerup', e => {
  const d = down; down = null;
  if (!d || e.pointerId !== d.id || d.far > 6 || e.timeStamp - d.t > 600 || !K.on || !L.ready()) return;
  tap(e.clientX, e.clientY, e.pointerType === 'mouse' ? 0 : 14);
});
canvas.addEventListener('pointercancel', () => { down = null; });

// ------------------------------------------------------------------ "What happens?": one infection from the first germ to the memory of it, a step at a time
// The model runs; whenever something new starts it stops, and the caption says what it is. Then the same germ comes again.
const STORY = ['enter', 'eat', 'alarm', 'sample', 'ill', 'present', 'match', 'antibodies', 'arrive', 'clear', 'memory'], STORY2 = ['enter', 'arrive', 'clear'];
const STEPS = STORY.length + STORY2.length;
let story = null;
const dots = n => `<ol class="dots" aria-hidden="true">${Array.from({ length: STEPS }, (_, k) => `<li class="${k < n - 1 ? 'done' : k === n - 1 ? 'now' : ''}"></li>`).join('')}</ol>`;
function startStory() {
  if (R.state()) R.end();
  release(); hintGone(); L.reset(); seen = {}; queue.length = 0;
  story = { n: 0, part: 1, queue: [], open: false, shown: {} };
  K.setThread(true); K.el.classList.add('im-story'); S.speed = 2; S.run = true; L.view('all');
  sim.infect(0);
}
function storyEvent(e) {
  const list = story.part === 1 ? STORY : STORY2;
  if (e.type === 1 || !list.includes(e.ev) || story.shown[e.ev]) return;
  story.shown[e.ev] = true; story.queue.push(e);
}
function storyShow() {
  const e = story.queue.shift(), n = NOTES[e.ev];
  story.open = true; story.last = e; S.run = false;
  story.n++;                                                             // the model decides the order: a messenger may be quicker than an eater
  const last = story.part === 2 && e.ev === 'clear';
  L.view(n.view || 'all');
  showNote(e, `${dots(story.n)}<div class="row"><button type="button" class="btn primary" data-act="snext">${last ? 'Finish' : 'Go on'}</button></div>`, 'Step ' + story.n + ' of ' + STEPS);
}
function storyNext() {
  if (!story || !story.open) return;
  const e = story.last;
  if (story.part === 2 && e.ev === 'clear') { endStory(); return; }
  if (story.part === 1 && e.ev === 'memory') {
    // the bridge to the second part: the same germ once more
    story.bridge = true; S.hot = null; S.hotPlace = ''; L.view('all'); K.unplace();
    K.show(`<p class="kicker">What happens?</p><h2>And if the same germ comes back?</h2><p>The first time it took days, with fever. Now the memory cells are waiting. Let the same green germ in once more and compare.</p>
      <div class="row"><button type="button" class="btn primary" data-act="sagain">Let it in again</button></div>`, () => ({ x: W.x, y: 1.5, z: 0.3 }));
    return;
  }
  story.open = false; S.hot = null; S.hotPlace = ''; K.hide(); S.run = true;
}
function storyAgain() { story.bridge = false; story.part = 2; story.n = STORY.length; story.shown = {}; story.queue = []; story.open = false; K.hide(); S.run = true; sim.infect(0); }
function endStory() {
  if (!story) return;
  story = null; K.setThread(false); K.el.classList.remove('im-story'); S.speed = 1; S.run = true; L.view('all'); release();
}

// ------------------------------------------------------------------ tasks: find out how it works by doing it on the model
// A neutral pointer (not a wrong try) goes through the kit's gate; a wrong try is told why it cannot work.
let told = '', tk = {};
const gate = () => told;
const say = text => { told = text; R.pick(null); told = ''; };
const NUDGE = 'Tap one of the cells.';
const MISS1 = {
  germ: 'That is a germ: one of the invaders. Look for a cell of the body that goes after them.',
  dc: 'This one takes a sample of the germ, but it does not fight. It is a messenger. Look for the big cells closing in on the germs.',
  neu: 'Neutrophils do eat germs, but they come out of the blood a little later. Someone was here before them.',
  B: 'This cell waits in the lymph node, far from the wound. It does not know yet that anything has happened.',
  T: 'This cell waits in the lymph node, far from the wound. It does not know yet that anything has happened.',
  rbc: 'A red blood cell carries oxygen. It does not fight.'
};
function setup4() { L.reset(); sim.remember(0, true); S.speed = 1.5; S.run = true; L.view('all'); tk = {}; }
function setup5() { L.reset(); sim.remember(0, true); S.speed = 2; S.run = true; L.view('all'); tk = { vac: false, ready: false, test: false }; }
const LIST = [
  { title: 'Who is there first?', need: '', tap: true,
    enter() { L.reset(); sim.infect(0); S.speed = 0.6; S.run = true; L.view('wound'); },
    solved(v) { S.follow = v.cell; S.hot = kind('mac', 'germ'); },
    done: 'But there are only a few of them, and the germs keep dividing. Watch for a while: the big eaters cannot keep up.',
    steps: [{ gate, ask: 'Germs have just got in through the wound. Tap the cell that swallows them first.',
      ok: v => !!v && !!v.cell && v.cell.kind === 'mac',
      yes: 'Yes, a big eater (macrophage). These cells live in the tissue all the time, so they are on the spot at once. A big eater wraps itself round a germ and digests it.',
      miss: v => MISS1[v.cell.kind] || NUDGE }] },
  { title: 'Calling for help', need: '', tap: true, places: true,
    enter() { L.reset(); sim.infect(0); sim.step(0.85); st.events.length = 0; S.speed = 0.6; S.run = true; L.view('all'); },
    solved() { S.hot = kind('neu', 'germ'); S.hotPlace = 'vessel'; },
    done: 'Watch them: each neutrophil eats a few germs and then dies. Dead neutrophils and dead germs are what pus is made of.',
    steps: [{ gate, ask: 'Every time a big eater swallows a germ it sends out alarm signals: the yellow dots. Help is on its way. Tap the place the helpers come from.',
      ok: v => !!v && (v.place === 'vessel' || (!!v.cell && (v.cell.kind === 'rbc' || v.cell.kind === 'neu'))),
      yes: 'Yes, the blood. The signals make the vessel wider and its wall leaky, and neutrophils squeeze out into the tissue: fast eaters, and many of them. More blood under the skin is also why a wound turns red, warm and swollen.',
      miss: v => (v.place === 'node' || v.place === 'lymph' || (v.cell && (v.cell.kind === 'B' || v.cell.kind === 'T')) ? 'The specialists in the lymph node will come too, but they need days. Quicker help is much closer.'
        : v.place === 'skin' || v.place === 'wound' ? 'The skin is only a wall. Nothing comes through it but more germs.'
        : v.cell && v.cell.kind === 'mac' ? 'This one is here already. Look where the yellow dots are drifting to.'
        : v.cell && v.cell.kind === 'dc' ? 'The messenger is on its way for other help, which takes days. Quicker help is closer: look where the yellow dots are drifting to.'
        : 'That is a germ. Look where the yellow dots are drifting to.') }] },
  { title: 'The right key', need: '', tap: true,
    enter() {
      L.reset(); st.waitPick = true; sim.infect(0);
      for (let i = 0; i < 80 && st.resp[0].phase !== 'show'; i++) sim.step(0.05);
      st.events.length = 0; S.run = false; S.speed = 1; L.view('node'); S.hot = kind('dc', 'B', 'T');
    },
    solved(v) { sim.choose(v.cell); st.waitPick = false; S.run = true; S.speed = 3; S.hot = a => (a.kind === 'B' || a.kind === 'T') && a.type === 0; },
    leave() { st.waitPick = false; },
    done: 'Watch the copies: 2, 4, 8... After a few days they turn into antibody factories. That wait is why you stay ill for days the first time.',
    steps: [{ gate, ask: 'The messenger has brought a piece of the germ to the lymph node: the green triangle it holds up. Each B cell has catchers of one shape. Tap the B cell whose catcher fits the piece.',
      ok: v => !!v && !!v.cell && v.cell.kind === 'B' && v.cell.type === 0,
      yes: 'It fits. Out of millions, only this B cell wakes up. With the go-ahead of a helper T cell it starts to copy itself.',
      miss: v => (v.cell.kind === 'B' ? 'Look at its catcher: the hollow has a different shape, so the piece does not fit in. This cell stays asleep, and rightly so: it is waiting for some other germ.'
        : v.cell.kind === 'T' ? 'This is a helper T cell. It has no catchers to send after the germs. It gives the go-ahead once the right B cell is found.'
        : v.cell.kind === 'dc' ? 'That is the messenger itself. Look at the piece it holds up, then find the catcher with a hollow of the same shape.'
        : 'Look in the lymph node on the right: the cells with a white catcher above them are the B cells.') }] },
  { title: 'The second time', need: 'in', enter: setup4,
    solved() { S.hot = null; },
    steps: [{ gate, ask: 'This body has beaten the green germ once before. It took about nine days, with fever. Its memory cells are still in the lymph node: the ones with a gold ring. Let the green germ in again and watch the thermometer.',
      ok: v => !!v && !!v.clear,
      yes: v => 'Gone in ' + v.clear.days.toFixed(1) + ' days, and the thermometer hardly moved. Antibodies left from last time reached the germs within hours, and the memory cells began to copy themselves at once instead of after days. That is immunity.',
      miss: () => 'That is a different germ. The memory cells do not fit it, so the body would have to start from the beginning. Use the green one.' }] },
  { title: 'Ready without being ill', need: 'in vac', enter: setup5,
    solved() { S.hot = null; },
    steps: [{ gate, ask: 'The purple germ is new to this body: no memory cell fits it. Get the body ready for it without letting it fall ill. Then let the purple germ in to test it.',
      ok: v => !!v && !!v.clear,
      yes: v => 'The purple germ was gone in ' + v.clear.days.toFixed(1) + ' days, with no fever. The vaccine had shown the body the shape, so the memory cells were ready before the real germ came.',
      miss: v => (v.wrong === 'soon' ? 'Too soon: the body was still learning the shape. Antibodies take days the first time, with a vaccine too. Give the vaccine again and wait for the gold rings.'
        : 'Without preparation this is a first infection: days of fever before the antibodies come. A vaccine can teach the body the shape first. Use the syringe.') }] }
];
const R = K.tasks({
  list: LIST, endTitle: 'That is how your body defends itself', backLabel: 'Back to the body',
  endText: 'Three lines: big eaters on the spot, quick help from the blood, and antibodies made to fit one germ. The third line is slow the first time and fast ever after. That is immunity, and a vaccine gives it without the illness.',
  enter() { cur = null; queue.length = 0; S.follow = null; S.hot = null; S.hotPlace = ''; told = ''; tk = {}; },
  leave() { st.waitPick = false; S.follow = null; S.hot = null; S.hotPlace = ''; },
  finish() { S.speed = 1; S.run = true; L.reset(); L.view('all'); },
  end() { S.speed = 1; S.run = true; L.reset(); seen = {}; queue.length = 0; L.view('all'); cur = null; }
});
function startTasks() { endStory(); release(); hintGone(); R.start(); }
function taskTap(h) {
  const t = R.state(), T = LIST[t.i];
  if (t.solved || t.end || !T.tap) return;
  if (!h || (!h.cell && !T.places) || h.place === 'tissue') { say(T.places ? 'Tap a cell or a place on the model.' : NUDGE); return; }
  const at = h.cell || { x: h.x, y: h.y, z: h.z };
  R.setAnchor(clear(() => at)); R.pick(h);
}
// the buttons at the wound and the syringe, during a task
function taskAct(what, t) {
  const run = R.state(), T = LIST[run.i];
  if (run.solved || run.end) return;
  if (T.enter === setup4) {
    if (what !== 'in') return;
    if (t === 1) { R.pick({ wrong: 'other' }); setup4(); return; }
    sim.infect(0); tk.test = true; say('The green germs are in. Watch the thermometer, and the lymph node.');
  } else if (T.enter === setup5) {
    if (t === 0) { say(what === 'vac' ? 'The body already knows the green germ. It is the purple one that is new.' : 'The body already knows that one. This task is about the purple germ.'); return; }
    if (what === 'vac') { sim.vaccinate(1); tk.vac = true; S.speed = 3; say('The pieces are in. Now the body learns their shape just as with a real germ, but nothing divides. Wait for the memory cells: the gold rings in the lymph node.'); return; }
    if (!tk.ready) { R.pick({ wrong: tk.vac ? 'soon' : 'none' }); setup5(); return; }
    sim.infect(1); tk.test = true; S.speed = 1.5; say('The purple germs are in. Watch the thermometer.');
  }
}
function taskEvent(e) {
  const run = R.state(), T = LIST[run.i];
  if (T.enter === setup4 && e.ev === 'clear' && e.type === 0 && tk.test) R.pick({ clear: e });
  else if (T.enter === setup5) {
    if (e.ev === 'memory' && e.type === 1 && !tk.test) { tk.ready = true; S.speed = 1.5; say('Memory cells for the purple germ are ready: look for the gold rings in the lymph node. Now test them. Let the purple germ in.'); }
    else if (e.ev === 'clear' && e.type === 1 && tk.test) R.pick({ clear: e });
  }
}

// ------------------------------------------------------------------ what the model reports
L.onEvent(e => {
  const run = R.state();
  if (run) { if (!run.solved && !run.end) taskEvent(e); return; }
  if (story) { storyEvent(e); return; }
  // exploring: the first time something new starts, one caption says what it is. They wait their turn (see the frame code)
  if (QUIET[e.ev]) return;
  e.key = e.ev + (e.fast || (e.ev === 'arrive' && again(e)) ? 'f' : '') + (e.ev === 'enter' && st.resp[e.type].memory ? 'm' : '');
  if (e.ev === 'enter') { queue.length = 0; noteAt = 0; }
  queue.push(e);
});
// These are in "What happens?" and in the cells' own captions; while exploring they would come too thick and fast to read
const QUIET = { eat: true, sample: true, present: true };
const READ = 4500;                                                       // a caption stays at least this long before the next one
function nextNote(now) {
  if (!queue.length || now - noteAt < READ || (cur && !cur.note)) return;
  const end = queue.findIndex(e => e.ev === 'clear');
  if (end > 0) queue.splice(0, end);                                     // it is over: what led up to it is old news
  while (queue.length) {
    const e = queue.shift(), last = e.ev === 'clear' || e.ev === 'memory';
    if ((seen[e.key] && !last) || (!last && st.day - e.day > 1.5)) continue;
    seen[e.key] = true; showNote(e); noteAt = now; hotUntil = now + 7000;
    return;
  }
}

// ------------------------------------------------------------------ caption buttons, corner buttons, menu
K.onAct(act => {
  if (act === 'close') { if (story) endStory(); else release(); return true; }
  if (act === 'snext') storyNext(); else if (act === 'sagain') storyAgain();
});
K.escape = () => { if (story) { endStory(); return true; } if (cur) { release(); return true; } return false; };
K.go([{ label: 'What happens?', click: startStory }, { label: 'Tasks', primary: true, click: startTasks }]);
K.menu([
  ['Names', () => names, v => { names = v; }],
  // not a switch: a new body that has never met a germ
  ['New body', () => false, () => { if (R.state()) R.end(); endStory(); newBody(); K.closeMenu(); }]
]);

// ------------------------------------------------------------------ every frame
K.frame((now, w, h) => {
  const total = st.germs.length, n0 = sim.count(0), temp = 36.8 + 1.2 * Math.min(total / IMM.ILL, 2.3), run = R.state();
  set(thermo.children[0], num(temp, 1) + ' °C');
  set(thermo.children[1], total >= IMM.ILL ? 'fever' : total ? 'fighting' : 'healthy');
  thermo.classList.toggle('ill', total >= IMM.ILL);
  const counts = thermo.children[2].querySelectorAll('u'); set(counts[0], String(n0)); set(counts[1], String(total - n0));
  set(dayEl, 'Day ' + st.day.toFixed(1));
  set(speedEl, (S.speed >= 3 ? 3 : 1) + '×');
  playBtn.classList.toggle('on', S.run);
  for (const b of viewSw.children) { const on = String(b.dataset.view === (S.view === 'node' ? 'node' : 'all')); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); }
  // the cell that is being followed: the caption keeps up with what it does, and says what became of it when it is gone
  if (cur && cur.cell) {
    const a = cur.cell;
    if (!L.alive(a)) {
      const g = GONE[a.kind] || GONE.neu, at = { x: a.x, y: a.y, z: a.z };
      cur = { gone: true }; S.follow = null; S.hot = null;
      K.show(`<p class="kicker">${esc(nameOf(a))}</p><h2>${esc(g[0])}</h2><p>${esc(g[1])}</p>`, clear(() => at));
    } else if (sigOf(a) !== cur.sig) capCell();
  }
  if (hotUntil && now > hotUntil && cur && cur.note && !story) { hotUntil = 0; S.hot = null; S.hotPlace = ''; }
  if (story && !story.open && !story.bridge && story.queue.length) storyShow();
  if (!story && !run) nextNote(now);
  // what is outside the window is not squeezed in at its edge
  inChip.hidden = outside(W, w); vacChip.hidden = outside(V, w);
  // name tags: the places first, then one cell of each kind where there is room for its name
  const show = names && !story && !(run && !run.end);
  rects.length = 0;
  for (const t of tags) {
    const p = !show ? null : t.find ? t.find() || null : t.point();
    let vis = !!p;
    if (vis) {
      L.toScreen(p, A0);
      vis = A0.ok && A0.x > 14 && A0.x < w - 14 && A0.y > 0 && A0.y < h;
      let y = A0.y;
      // a cell's tag stands just above the cell, however far the camera is
      if (vis && t.find) { UP.x = p.x; UP.y = p.y + t.r; UP.z = p.z; L.toScreen(UP, A1); y = A1.y; t.b.style.marginTop = (A1.y - A0.y - 2).toFixed(1) + 'px'; }
      const hw = t.b.textContent.length * 3.3 + 10;
      if (vis && t.find && rects.some(r => Math.abs(r.x - A0.x) < r.hw + hw + 3 && Math.abs(r.y - y) < 22)) vis = false;
      if (vis) rects.push({ x: A0.x, y, hw });
    }
    t.cell = vis && t.find ? p : null;
    t.b.hidden = !vis;
  }
});
function outside(p, w) { L.toScreen(p, A0); return A0.x < 0 || A0.x > w; }

// ------------------------------------------------------------------ switching the look on and off
function enter() {
  if (!L.ready()) { setTimeout(() => { if (LAB.active === 'immune') enter(); }, 120); return; }
  if (K.on) return;
  K.enter();
}
LAB.look.immune = () => enter();                                        // there is no other page to go back to
if (LAB.active === 'immune') enter();

// ------------------------------------------------------------------ Hungarian
if (LANG) LANG.add({
  'The immune system': 'Az immunrendszer',
  'Drag to turn · scroll or pinch to zoom · tap a cell to follow it': 'Húzd a forgatáshoz · görgess vagy csippents a nagyításhoz · koppints egy sejtre, hogy kövesd',
  'A piece of skin with a wound, the tissue under it, a blood vessel and a lymph node': 'Egy bőrdarab sebbel, alatta a szövet, egy vérér és egy nyirokcsomó',
  'Let germs in': 'Kórokozó be', 'Vaccine': 'Oltás', 'Let the green germ in': 'A zöld kórokozó beengedése', 'Let the purple germ in': 'A lila kórokozó beengedése',
  'Vaccine against the green germ': 'Oltás a zöld kórokozó ellen', 'Vaccine against the purple germ': 'Oltás a lila kórokozó ellen',
  'Run or stop time': 'Idő indítása vagy megállítása', 'Speed': 'Sebesség', 'Wound': 'Seb', 'Lymph node': 'Nyirokcsomó',
  'healthy': 'egészséges', 'fighting': 'védekezik', 'fever': 'láz',
  'Names': 'Nevek', 'New body': 'Új test', 'What happens?': 'Mi történik?', 'Go on': 'Tovább', 'Let it in again': 'Engedd be újra', 'Happening now': 'Most történik',
  'skin': 'bőr', 'blood vessel': 'vérér', 'lymph vessel': 'nyirokér', 'lymph node': 'nyirokcsomó', 'big eater': 'nagy falósejt', 'messenger': 'hírvivő sejt', 'neutrophil': 'neutrofil',
  'germ': 'kórokozó', 'B cell': 'B-sejt', 'helper T cell': 'segítő T-sejt', 'antibody': 'ellenanyag',
  // names
  'Green germ (a bacterium)': 'Zöld kórokozó (baktérium)', 'Purple germ (a bacterium)': 'Lila kórokozó (baktérium)', 'A piece of a germ': 'Egy kórokozó darabja',
  'Big eater (macrophage)': 'Nagy falósejt (makrofág)', 'Neutrophil': 'Neutrofil (kis falósejt)', 'Messenger (dendritic cell)': 'Hírvivő (dendritikus sejt)',
  'Antibody factory (plasma cell)': 'Ellenanyaggyár (plazmasejt)', 'Memory cell': 'Emlékezősejt (memóriasejt)', 'Helper T cell': 'Segítő T-sejt', 'Antibody': 'Ellenanyag', 'Red blood cell': 'Vörösvértest',
  'Skin': 'Bőr', 'Blood vessel': 'Vérér', 'Lymph vessel': 'Nyirokér',
  // what a cell is doing
  'Caught': 'Elkapták', 'Antibodies are stuck all over it. It cannot divide any more, and every eater nearby finds it at once.': 'Tele van rátapadt ellenanyagokkal. Többé nem tud osztódni, és a közeli falósejtek azonnal megtalálják.',
  'Dividing': 'Osztódik', 'With room and food a bacterium splits in two about twice a day. That is how ten become a hundred in two days.': 'Ha van helye és tápláléka, egy baktérium naponta nagyjából kétszer kettéosztódik. Így lesz tízből két nap alatt száz.',
  'Harmless, but it has the shape': 'Ártalmatlan, de megvan az alakja', 'A vaccine holds only pieces like this one. They show the body the shape of the germ, but a piece cannot divide and cannot make you ill.': 'Az oltásban csak ilyen darabok vannak. Megmutatják a testnek a kórokozó alakját, de egy darab nem tud osztódni, és nem tud megbetegíteni.',
  'Swallowing a germ': 'Bekebelez egy kórokozót', 'It wraps itself round the germ and digests it. Each meal also sends out alarm signals: the yellow dots.': 'Körbefolyja a kórokozót, és megemészti. Minden falat után vészjeleket is kibocsát: ezek a sárga pöttyök.',
  'Chasing a germ': 'Kórokozót üldöz', 'It crawls after the germs it can feel nearby. It is big and thorough, but slow.': 'A közelben megérzett kórokozók után kúszik. Nagy és alapos, de lassú.',
  'On guard': 'Őrködik', 'Big eaters live in the tissue all the time. They are the first to meet anything that gets through the skin.': 'A nagy falósejtek állandóan a szövetben élnek. Ők találkoznak elsőként mindennel, ami átjut a bőrön.', 'Let germs in at the wound and watch it.': 'Engedj be kórokozókat a sebnél, és figyeld!',
  'Squeezing out of the blood': 'Kipréseli magát a vérből', 'The alarm has made the wall of the vessel leaky. This cell slips through it into the tissue.': 'A vészjeltől az ér fala áteresztővé vált. Ez a sejt átbújik rajta a szövetbe.',
  'Worn out': 'Kimerült', 'After a few germs a neutrophil dies. Dead neutrophils and dead germs together are what pus is made of.': 'Néhány kórokozó után a neutrofil elpusztul. Az elpusztult neutrofilekből és kórokozókból lesz a genny.',
  'Hunting': 'Vadászik', 'Fast and hungry, but it only manages a few germs before it dies. More keep coming for as long as the alarm sounds.': 'Gyors és falánk, de csak néhány kórokozóval bír el, aztán elpusztul. Amíg szól a vészjel, újabbak érkeznek.',
  'Fetching a sample': 'Mintát vesz', 'It has felt something that does not belong to the body, and goes to break a piece off it.': 'Megérzett valamit, ami nem a testhez tartozik, és odamegy, hogy letörjön belőle egy darabot.',
  'Carrying a piece of the germ to the lymph node': 'A kórokozó egy darabját viszi a nyirokcsomóba', 'The fighters that can beat this germ for good wait in the lymph node. They have to be shown what to look for.': 'A nyirokcsomóban várnak azok a sejtek, amelyek végleg le tudják győzni ezt a kórokozót. Meg kell mutatni nekik, mit keressenek.',
  'Showing the piece': 'Felmutatja a darabot', 'It holds up the piece of the germ. Somewhere in this lymph node there is a B cell whose catcher fits exactly this shape.': 'Felmutatja a kórokozó darabját. Valahol ebben a nyirokcsomóban van egy B-sejt, amelynek a fogója pontosan erre az alakra illik.',
  'Going back to its place': 'Visszamegy a helyére', 'Its message has been delivered. It returns to the tissue to feel around again.': 'Átadta az üzenetet. Visszatér a szövetbe, és tovább tapogatózik.',
  'Feeling around': 'Tapogatózik', 'With its long arms it tastes whatever is near it. It does not fight: it is a messenger.': 'Hosszú nyúlványaival megkóstol mindent, ami a közelében van. Nem harcol: ő a hírvivő.', 'When germs come, watch where it goes.': 'Ha kórokozók jönnek, figyeld, hová megy!',
  'It fits. Waking up': 'Illik rá. Felébred', 'Its catcher fits the piece the messenger brought. A helper T cell gives the go-ahead, and it starts to copy itself.': 'A fogója ráillik a hírvivő hozta darabra. Egy segítő T-sejt megadja az engedélyt, és a sejt másolni kezdi önmagát.',
  'A copy': 'Egy másolat', 'A copy of the B cell that fits. Every few hours each copy divides again: 2, 4, 8, 16...': 'Az illeszkedő B-sejt másolata. Néhány óránként mindegyik másolat újra osztódik: 2, 4, 8, 16...',
  'Making antibodies': 'Ellenanyagot gyárt', 'It has become a factory that lets go of thousands of catchers every second. A loose catcher is called an antibody.': 'Gyárrá alakult: másodpercenként több ezer fogót bocsát ki. A szabadon úszó fogó neve ellenanyag.',
  'Remembering': 'Emlékezik', 'The fight is over, but this cell stays for years. If the same germ comes back, it starts copying at once.': 'A harcnak vége, de ez a sejt évekig megmarad. Ha ugyanaz a kórokozó visszatér, azonnal másolni kezdi magát.',
  'Asleep': 'Alszik', 'Every B cell has catchers of one single shape. This one waits for a germ that fits its shape. It may wait a lifetime.': 'Minden B-sejtnek egyetlen alakú fogói vannak. Ez arra a kórokozóra vár, amelyik illik az alakjára. Lehet, hogy egy életen át vár.',
  'Giving the go-ahead': 'Megadja az engedélyt', 'It has recognised the piece as well, and tells the B cell to start copying itself. Two cells have to agree before the strong weapons are used.': 'Ő is felismerte a darabot, és szól a B-sejtnek, hogy kezdje másolni magát. Két sejtnek kell egyetértenie, mielőtt az erős fegyverek bevetésre kerülnek.',
  'Waiting': 'Várakozik', 'Helper T cells check the alarm before the strong weapons are used. Without their go-ahead a B cell does not start.': 'A segítő T-sejtek ellenőrzik a riasztást, mielőtt az erős fegyverek bevetésre kerülnek. Az engedélyük nélkül a B-sejt nem indul el.',
  'Looking for its germ': 'A kórokozóját keresi', 'An antibody is a loose catcher, and it fits one kind of germ only. Once it sticks, the germ cannot divide and the eaters find it at once.': 'Az ellenanyag egy szabadon úszó fogó, és csak egyféle kórokozóra illik. Ha rátapad, a kórokozó nem tud osztódni, és a falósejtek azonnal megtalálják.',
  'Travelling in the blood': 'A vérrel utazik', 'Antibodies are made in the lymph node. The blood carries them to wherever the germs are.': 'Az ellenanyagok a nyirokcsomóban készülnek. A vér viszi el őket oda, ahol a kórokozók vannak.',
  'Carrying oxygen': 'Oxigént szállít', 'Red blood cells do not fight. But the same blood brings the white blood cells and the antibodies to where they are needed.': 'A vörösvértestek nem harcolnak. De ugyanez a vér viszi a fehérvérsejteket és az ellenanyagokat oda, ahol szükség van rájuk.',
  'Swallowed': 'Bekebelezték', 'An eater has wrapped itself round it and is digesting it.': 'Egy falósejt körbefolyta, és most emészti.',
  'Gone': 'Eltűnt', 'It has done its work and died. Big eaters clear away what is left of it.': 'Elvégezte a dolgát, és elpusztult. Ami maradt belőle, azt a nagy falósejtek takarítják el.',
  'Stuck to a germ': 'Rátapadt egy kórokozóra', 'It has found a germ of its own kind and holds on to it. That germ is marked for the eaters now.': 'Megtalálta a hozzá illő kórokozót, és nem engedi el. A falósejtek számára ez a kórokozó most meg van jelölve.',
  'Taken apart': 'Lebomlott', 'The pieces of a vaccine do not last. What stays is the memory of their shape.': 'Az oltás darabjai nem maradnak meg sokáig. Ami megmarad, az az alakjuk emléke.',
  'When the germs are beaten most copies die. Only a few stay as memory cells.': 'Amikor a kórokozók elfogytak, a legtöbb másolat elpusztul. Csak néhány marad meg emlékezősejtként.',
  // places
  'The first wall': 'Az első védőfal', 'Unbroken skin keeps almost every germ out. That is why a wound has to be cleaned: it is an open door.': 'Az ép bőr szinte minden kórokozót kint tart. Ezért kell a sebet kitisztítani: a seb nyitott ajtó.',
  'An open door': 'Nyitott ajtó', 'A splinter has broken the skin, and germs from its surface can get in.': 'Egy szálka átszakította a bőrt, és a felületéről kórokozók juthatnak be.', 'Use the buttons above it to let germs in.': 'A fölötte lévő gombokkal engedhetsz be kórokozókat.',
  'The road for reinforcements': 'Az erősítés útja', 'White blood cells ride in the blood all the time, and leave it wherever the alarm sounds. Antibodies arrive this way too.': 'A fehérvérsejtek állandóan a vérrel utaznak, és ott lépnek ki belőle, ahol megszólal a vészjel. Az ellenanyagok is ezen az úton érkeznek.',
  'The way to the lymph node': 'Út a nyirokcsomóhoz', 'Fluid from the tissue drains through these thin vessels to the lymph nodes. The messenger cell takes this road with its piece of the germ.': 'A szövetek nedve ezeken a vékony ereken át folyik a nyirokcsomókba. A hírvivő sejt is ezen az úton viszi a kórokozó darabját.',
  'The meeting place': 'A találkozóhely', 'Millions of B and T cells wait here, each with catchers of a different shape, for a messenger with a piece that fits. The swollen glands in your neck when you are ill are lymph nodes at work.': 'B- és T-sejtek milliói várnak itt, mindegyik más alakú fogókkal, egy olyan hírvivőre, akinek a darabja illik rájuk. Ha betegen megduzzadnak a „mirigyek” a nyakadon, azok dolgozó nyirokcsomók.',
  'In the body it lies a few centimetres from the wound.': 'A testben néhány centiméterre van a sebtől.',
  // what happens
  'The same germ again': 'Újra ugyanaz a kórokozó', 'This time memory cells for this germ are waiting in the lymph node, and antibodies from last time still drift in the blood.': 'Ezúttal a nyirokcsomóban emlékezősejtek várják ezt a kórokozót, és a vérben még ott sodródnak a múltkori ellenanyagok.',
  'Germs are in': 'Bejutottak a kórokozók', 'A handful of bacteria got in through the wound. With room and food each of them divides about twice a day.': 'Egy maréknyi baktérium jutott be a seben át. Ha van helyük és táplálékuk, mindegyik naponta nagyjából kétszer osztódik.',
  'First line: the big eaters': 'Első védvonal: a nagy falósejtek', 'A big eater (macrophage) has swallowed its first germ. These cells live in the tissue, so they are on the spot at once. But there are only a few of them.': 'Egy nagy falósejt (makrofág) bekebelezte az első kórokozót. Ezek a sejtek a szövetben élnek, ezért azonnal a helyszínen vannak. Csakhogy kevesen vannak.',
  'Second line: help from the blood': 'Második védvonal: segítség a vérből', 'The eaters send out alarm signals: the yellow dots. The blood vessel widens and its wall turns leaky, and neutrophils squeeze out into the tissue. More blood under the skin is why a wound gets red, warm and swollen.': 'A falósejtek vészjeleket bocsátanak ki: ezek a sárga pöttyök. A vérér kitágul, a fala áteresztővé válik, és neutrofilek préselik ki magukat a szövetbe. A bőr alatti több vér miatt lesz a seb piros, meleg és duzzadt.',
  'A messenger takes a sample': 'Egy hírvivő mintát vesz', 'A dendritic cell has broken a piece off a germ. It sets off with it for the lymph node, where the specialists wait.': 'Egy dendritikus sejt letört egy darabot az egyik kórokozóból. Elindul vele a nyirokcsomóba, ahol a specialisták várnak.',
  'Fever': 'Láz', 'The germs divide faster than the eaters can swallow them. The first two lines are holding on, but they cannot win this alone.': 'A kórokozók gyorsabban osztódnak, mint ahogy a falósejtek bekebelezik őket. Az első két védvonal tartja magát, de egyedül nem tud győzni.',
  'In the lymph node: which one fits?': 'A nyirokcsomóban: melyik illik rá?', 'The messenger holds up its piece of the germ. Each B cell has catchers of one shape only. One of them fits this piece.': 'A hírvivő felmutatja a kórokozó darabját. Minden B-sejtnek csak egyféle alakú fogói vannak. Az egyikük ráillik erre a darabra.',
  'The memory cells know it': 'Az emlékezősejtek felismerik', 'The memory cells recognise the piece at once and start copying themselves. No days of searching and waiting this time.': 'Az emlékezősejtek azonnal felismerik a darabot, és másolni kezdik magukat. Ezúttal nincs napokig tartó keresés és várakozás.',
  'Third line: the one that fits': 'Harmadik védvonal: az, amelyik illik rá', 'The B cell that fits wakes up, and a helper T cell gives the go-ahead. Now it copies itself: 2, 4, 8... That takes days, and all that time the germs go on dividing.': 'Az illeszkedő B-sejt felébred, és egy segítő T-sejt megadja az engedélyt. Most másolni kezdi magát: 2, 4, 8... Ez napokig tart, és közben a kórokozók tovább osztódnak.',
  'Antibodies set off': 'Elindulnak az ellenanyagok', 'The copies have turned into antibody factories. Antibodies are loose catchers of exactly the right shape. The blood carries them to the wound.': 'A másolatok ellenanyaggyárrá alakultak. Az ellenanyagok szabadon úszó, pontosan megfelelő alakú fogók. A vér viszi őket a sebhez.',
  'Antibodies are there within hours': 'Az ellenanyagok órákon belül ott vannak', 'They were left in the blood from last time. The germs are caught before they can get going.': 'A múltkori fertőzésből maradtak a vérben. Elkapják a kórokozókat, mielőtt azok lendületbe jönnének.',
  'Antibodies stick to the germs': 'Az ellenanyagok rátapadnak a kórokozókra', 'A germ with antibodies on it cannot divide, and the eaters find and swallow it far more easily. Now the tide turns.': 'Az ellenanyaggal borított kórokozó nem tud osztódni, és a falósejtek sokkal könnyebben megtalálják és bekebelezik. Most fordul a kocka.',
  'The germs are gone': 'Eltűntek a kórokozók',
  'It will remember': 'Emlékezni fog', 'Most of the copies die now. A few stay for years as memory cells, marked with a gold ring. The same germ will not get far the next time.': 'A másolatok többsége most elpusztul. Néhány azonban évekig megmarad emlékezősejtként: ezeket aranygyűrű jelöli. Ugyanez a kórokozó legközelebb nem jut messzire.',
  'A vaccine': 'Oltás', 'Harmless pieces of the germ, without the germ itself. The body learns their shape as if it were the real thing, but nothing divides and nothing has to be fought.': 'A kórokozó ártalmatlan darabjai, maga a kórokozó nélkül. A test úgy tanulja meg az alakjukat, mintha valódi lenne, de semmi sem osztódik, és semmi ellen sem kell harcolni.',
  'And if the same germ comes back?': 'És ha ugyanaz a kórokozó visszatér?', 'The first time it took days, with fever. Now the memory cells are waiting. Let the same green germ in once more and compare.': 'Először napokig tartott, lázzal. Most várnak az emlékezősejtek. Engedd be újra ugyanazt a zöld kórokozót, és hasonlítsd össze!',
  // tasks
  'Tap one of the cells.': 'Koppints az egyik sejtre!', 'Tap a cell or a place on the model.': 'Koppints egy sejtre vagy egy helyre a modellen!',
  'Who is there first?': 'Ki ér oda elsőként?', 'Germs have just got in through the wound. Tap the cell that swallows them first.': 'A seben át épp most jutottak be kórokozók. Koppints arra a sejtre, amelyik elsőként kebelezi be őket!',
  'Yes, a big eater (macrophage). These cells live in the tissue all the time, so they are on the spot at once. A big eater wraps itself round a germ and digests it.': 'Igen, egy nagy falósejt (makrofág). Ezek a sejtek állandóan a szövetben élnek, ezért azonnal a helyszínen vannak. A nagy falósejt körbefolyja a kórokozót, és megemészti.',
  'But there are only a few of them, and the germs keep dividing. Watch for a while: the big eaters cannot keep up.': 'Csakhogy kevesen vannak, a kórokozók pedig tovább osztódnak. Figyeld egy darabig: a nagy falósejtek nem bírják az iramot.',
  'That is a germ: one of the invaders. Look for a cell of the body that goes after them.': 'Ez egy kórokozó: az egyik betolakodó. A test egyik olyan sejtjét keresd, amelyik üldözi őket!',
  'This one takes a sample of the germ, but it does not fight. It is a messenger. Look for the big cells closing in on the germs.': 'Ez mintát vesz a kórokozóból, de nem harcol. Ő a hírvivő. A kórokozók felé húzódó nagy sejteket keresd!',
  'Neutrophils do eat germs, but they come out of the blood a little later. Someone was here before them.': 'A neutrofilek valóban esznek kórokozót, de ők kicsit később érkeznek a vérből. Valaki már előttük itt volt.',
  'This cell waits in the lymph node, far from the wound. It does not know yet that anything has happened.': 'Ez a sejt a nyirokcsomóban várakozik, messze a sebtől. Még nem is tudja, hogy történt valami.',
  'A red blood cell carries oxygen. It does not fight.': 'A vörösvértest oxigént szállít. Nem harcol.',
  'Calling for help': 'Segítséghívás', 'Every time a big eater swallows a germ it sends out alarm signals: the yellow dots. Help is on its way. Tap the place the helpers come from.': 'Valahányszor egy nagy falósejt bekebelez egy kórokozót, vészjeleket bocsát ki: ezek a sárga pöttyök. Úton van a segítség. Koppints arra a helyre, ahonnan a segítők érkeznek!',
  'Yes, the blood. The signals make the vessel wider and its wall leaky, and neutrophils squeeze out into the tissue: fast eaters, and many of them. More blood under the skin is also why a wound turns red, warm and swollen.': 'Igen, a vér. A jelektől az ér kitágul, a fala áteresztővé válik, és neutrofilek préselik ki magukat a szövetbe: gyors falósejtek, és sokan vannak. A bőr alatti több vér miatt lesz a seb piros, meleg és duzzadt.',
  'Watch them: each neutrophil eats a few germs and then dies. Dead neutrophils and dead germs are what pus is made of.': 'Figyeld őket: mindegyik neutrofil megeszik néhány kórokozót, aztán elpusztul. Az elpusztult neutrofilekből és kórokozókból lesz a genny.',
  'The specialists in the lymph node will come too, but they need days. Quicker help is much closer.': 'A nyirokcsomó specialistái is jönni fognak, de nekik napok kellenek. A gyorsabb segítség sokkal közelebb van.',
  'The skin is only a wall. Nothing comes through it but more germs.': 'A bőr csak egy fal. Azon át legfeljebb újabb kórokozók jönnek.',
  'This one is here already. Look where the yellow dots are drifting to.': 'Ez már itt van. Figyeld meg, merre sodródnak a sárga pöttyök!',
  'The messenger is on its way for other help, which takes days. Quicker help is closer: look where the yellow dots are drifting to.': 'A hírvivő másfajta segítségért indult, az napokig tart. A gyorsabb segítség közelebb van: figyeld meg, merre sodródnak a sárga pöttyök!',
  'That is a germ. Look where the yellow dots are drifting to.': 'Ez egy kórokozó. Figyeld meg, merre sodródnak a sárga pöttyök!',
  'The right key': 'A megfelelő kulcs', 'The messenger has brought a piece of the germ to the lymph node: the green triangle it holds up. Each B cell has catchers of one shape. Tap the B cell whose catcher fits the piece.': 'A hírvivő elhozta a kórokozó egy darabját a nyirokcsomóba: ez a felmutatott zöld háromszög. Minden B-sejtnek egyféle alakú fogói vannak. Koppints arra a B-sejtre, amelynek a fogója ráillik a darabra!',
  'It fits. Out of millions, only this B cell wakes up. With the go-ahead of a helper T cell it starts to copy itself.': 'Illik rá. Milliók közül csak ez az egy B-sejt ébred fel. Egy segítő T-sejt engedélyével másolni kezdi önmagát.',
  'Watch the copies: 2, 4, 8... After a few days they turn into antibody factories. That wait is why you stay ill for days the first time.': 'Figyeld a másolatokat: 2, 4, 8... Néhány nap múlva ellenanyaggyárrá alakulnak. Emiatt a várakozás miatt vagy első alkalommal napokig beteg.',
  'Look at its catcher: the hollow has a different shape, so the piece does not fit in. This cell stays asleep, and rightly so: it is waiting for some other germ.': 'Nézd meg a fogóját: a mélyedése más alakú, így a darab nem illik bele. Ez a sejt alszik tovább, és jól teszi: ő egy másik kórokozóra vár.',
  'This is a helper T cell. It has no catchers to send after the germs. It gives the go-ahead once the right B cell is found.': 'Ez egy segítő T-sejt. Nincsenek fogói, amelyeket a kórokozók után küldhetne. Ő adja meg az engedélyt, ha megvan a megfelelő B-sejt.',
  'That is the messenger itself. Look at the piece it holds up, then find the catcher with a hollow of the same shape.': 'Ez maga a hírvivő. Nézd meg a darabot, amelyet felmutat, aztán keresd meg azt a fogót, amelynek ugyanilyen alakú a mélyedése!',
  'Look in the lymph node on the right: the cells with a white catcher above them are the B cells.': 'Jobb oldalt, a nyirokcsomóban keresd: a B-sejtek azok, amelyek fölött fehér fogó látszik.',
  'The second time': 'Másodszorra', 'This body has beaten the green germ once before. It took about nine days, with fever. Its memory cells are still in the lymph node: the ones with a gold ring. Let the green germ in again and watch the thermometer.': 'Ez a test egyszer már legyőzte a zöld kórokozót. Körülbelül kilenc napig tartott, lázzal. Az emlékezősejtjei még ott vannak a nyirokcsomóban: ők az aranygyűrűsek. Engedd be újra a zöld kórokozót, és figyeld a hőmérőt!',
  'That is a different germ. The memory cells do not fit it, so the body would have to start from the beginning. Use the green one.': 'Ez egy másik kórokozó. Az emlékezősejtek nem illenek rá, így a testnek elölről kellene kezdenie. A zöldet használd!',
  'The green germs are in. Watch the thermometer, and the lymph node.': 'Bent vannak a zöld kórokozók. Figyeld a hőmérőt és a nyirokcsomót!',
  'Ready without being ill': 'Felkészülve, betegség nélkül', 'The purple germ is new to this body: no memory cell fits it. Get the body ready for it without letting it fall ill. Then let the purple germ in to test it.': 'A lila kórokozó új ennek a testnek: egyetlen emlékezősejt sem illik rá. Készítsd fel rá a testet úgy, hogy közben ne betegedjen meg! Aztán engedd be a lila kórokozót, hogy kipróbáld.',
  'Too soon: the body was still learning the shape. Antibodies take days the first time, with a vaccine too. Give the vaccine again and wait for the gold rings.': 'Túl korán: a test még tanulta az alakot. Az ellenanyagokhoz első alkalommal napok kellenek, oltás után is. Add be újra az oltást, és várd meg az aranygyűrűket!',
  'Without preparation this is a first infection: days of fever before the antibodies come. A vaccine can teach the body the shape first. Use the syringe.': 'Felkészülés nélkül ez egy első fertőzés: napokig tartó láz, mire megjönnek az ellenanyagok. Egy oltás előre megtaníthatja a testnek az alakot. Használd a fecskendőt!',
  'The body already knows the green germ. It is the purple one that is new.': 'A zöld kórokozót a test már ismeri. A lila az, amelyik új.', 'The body already knows that one. This task is about the purple germ.': 'Azt a test már ismeri. Ez a feladat a lila kórokozóról szól.',
  'The pieces are in. Now the body learns their shape just as with a real germ, but nothing divides. Wait for the memory cells: the gold rings in the lymph node.': 'Bent vannak a darabok. A test most ugyanúgy megtanulja az alakjukat, mint egy valódi kórokozónál, de semmi sem osztódik. Várd meg az emlékezősejteket: az aranygyűrűket a nyirokcsomóban!',
  'Memory cells for the purple germ are ready: look for the gold rings in the lymph node. Now test them. Let the purple germ in.': 'Elkészültek a lila kórokozó emlékezősejtjei: keresd az aranygyűrűket a nyirokcsomóban! Most próbáld ki őket. Engedd be a lila kórokozót!',
  'The purple germs are in. Watch the thermometer.': 'Bent vannak a lila kórokozók. Figyeld a hőmérőt!',
  'That is how your body defends itself': 'Így védekezik a tested',
  'Three lines: big eaters on the spot, quick help from the blood, and antibodies made to fit one germ. The third line is slow the first time and fast ever after. That is immunity, and a vaccine gives it without the illness.': 'Három védvonal: a helyszínen lévő nagy falósejtek, a vérből érkező gyors segítség és az egyetlen kórokozóra szabott ellenanyagok. A harmadik vonal első alkalommal lassú, utána mindig gyors. Ez az immunitás, és az oltás betegség nélkül adja meg.',
  'Back to the body': 'Vissza a testhez'
}, [
  [/^Day (\d+)\.(\d)$/, m => m[1] + ',' + m[2] + '. nap'],
  [/^It took (\d+)\.(\d) days\. For part of that time you had a fever\.$/, m => m[1] + ',' + m[2] + ' napig tartott. Az idő egy részében lázas voltál.'],
  [/^It took (\d+)\.(\d) days\. There was no fever: you would hardly have noticed\.$/, m => m[1] + ',' + m[2] + ' napig tartott. Láz nem volt: szinte észre sem vetted volna.'],
  [/^Gone in (\d+)\.(\d) days, and the thermometer hardly moved\. Antibodies left from last time reached the germs within hours, and the memory cells began to copy themselves at once instead of after days\. That is immunity\.$/,
    m => m[1] + ',' + m[2] + ' nap alatt eltűnt, és a hőmérő alig mozdult. A múltkorról maradt ellenanyagok órákon belül elérték a kórokozókat, az emlékezősejtek pedig nem napok múlva, hanem azonnal másolni kezdték magukat. Ez az immunitás.'],
  [/^The purple germ was gone in (\d+)\.(\d) days, with no fever\. The vaccine had shown the body the shape, so the memory cells were ready before the real germ came\.$/,
    m => 'A lila kórokozó ' + m[1] + ',' + m[2] + ' nap alatt eltűnt, láz nélkül. Az oltás megmutatta a testnek az alakot, így az emlékezősejtek készen álltak, mire a valódi kórokozó megérkezett.']
]);

window.immuneFocus = { K, R, LIST, tap, select, release, showPlace, letIn, vaccinate, startStory, storyNext, storyAgain, endStory, startTasks, newBody,
  run(n, each) { for (let i = 0; i < (n || 1); i++) { L.step(1); if (!each || i % each === 0 || i === n - 1) K.layout(); } },
  state: () => ({ on: K.on, cur, story, tk, task: R.state(), need: K.el.dataset.need }) };
})();
