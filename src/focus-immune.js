/* The immune system with the model-first look (#immune; this subject has no other page). The picture fills the window.
   There are two scales. The whole body: germs are let in at the hand or breathed in at the nose, a vaccine goes into the upper
   arm, and the organs that take part can be tapped. The close-up of the place where the germs are (a wound in the skin, or the
   lining of the airways): the cells themselves. The thermometer says how the body is doing and time runs under the picture. Tapping a cell follows it and says what it is doing right now and why; tapping a place says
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
const isBody = () => S.scale === 'body';
const BP = name => { const p = L.body.P[name]; return typeof p === 'function' ? p(st.site) : p; };   // a point of the whole body

// ------------------------------------------------------------------ what the captions say
const GERM = ['Green germ (a bacterium)', 'Purple germ (a bacterium)', 'Pink germ (a bacterium that is breathed in)', 'Virus'];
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
    case 'K': case 'kt': return 'Killer T cell';
    case 'epi': return 'Cell of the airway lining';
    default: return 'Red blood cell';
  }
}
// what a cell is doing right now, why, and (sometimes) what to try
function doing(a) {
  switch (a.kind) {
    case 'germ': if (a.type === 3) return a.coat ? ['Caught', 'Antibodies are stuck all over it. It cannot get into a cell any more, and every eater nearby finds it at once.']
        : ['Looking for a cell to get into', 'A virus cannot multiply by itself. It has to get into a cell of the body and make that cell build new viruses.'];
      return a.coat ? ['Caught', 'Antibodies are stuck all over it. It cannot divide any more, and every eater nearby finds it at once.']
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
    case 'epi': return a.state === 'inf' ? ['Taken over by the virus', 'The virus is inside and makes this cell build new viruses. Antibodies cannot get in. Only a killer T cell can stop it, by destroying the whole cell.']
      : a.state === 'dead' ? ['Destroyed. A new cell is growing', 'This cell was lost, with the viruses in it. The cells next to it divide and close the gap in a day or two.']
      : ['Sweeping the mucus along', 'Its tiny hairs beat about ten times a second and push the mucus, with whatever is stuck in it, toward the throat. There it is swallowed or coughed out.'];
    case 'K': return a.state === 'awake' ? ['It fits. Waking up', 'Its catcher fits the piece of the virus. It starts to copy itself.']
      : a.state === 'clone' ? ['A copy', 'A copy of the killer T cell that fits the virus. When there are enough of them, they leave for the airways.']
      : a.state === 'memory' ? ['Remembering', 'This killer T cell stays for years. If the same virus comes back, it sets off at once.']
      : ['Asleep', 'A killer T cell has catchers of one shape, like a B cell. It waits for a messenger with a piece that fits. Its job is to destroy cells of the body that a virus has taken over.'];
    case 'kt': return a.state === 'kill' ? ['Destroying a cell that was taken over', 'It has found a cell with the virus inside, and makes that cell destroy itself. The viruses in it are lost with it.']
      : a.state === 'seek' ? ['Checking the cells one by one', 'Every cell shows on its surface what is being made inside it. A killer T cell feels for pieces of the virus there.']
      : a.state === 'dead' ? ['Worn out', 'Its work is done. Most killer T cells die when the infection is over. A few stay as memory cells.']
      : ['Travelling in the blood', 'Killer T cells are sent out from the lymph node. The blood carries them to the place where cells have been taken over.'];
    default: return ['Carrying oxygen', 'Red blood cells do not fight. But the same blood brings the white blood cells and the antibodies to where they are needed.'];
  }
}
// what became of a cell that was being followed and is no longer there
const GONE = {
  germ: ['Swallowed', 'An eater has wrapped itself round it and is digesting it.'],
  neu: ['Gone', 'It has done its work and died. Big eaters clear away what is left of it.'],
  ab: ['Stuck to a germ', 'It has found a germ of its own kind and holds on to it. That germ is marked for the eaters now.'],
  piece: ['Taken apart', 'The pieces of a vaccine do not last. What stays is the memory of their shape.'],
  B: ['Gone', 'When the germs are beaten most copies die. Only a few stay as memory cells.'],
  K: ['Set off', 'The copies have left the lymph node. The blood carries them to the place where cells have been taken over.'],
  kt: ['Gone', 'Its work is done. Most killer T cells die when the infection is over. A few stay as memory cells.']
};
const PLACES = {
  skin: ['Skin', 'The first wall', 'Unbroken skin keeps almost every germ out. That is why a wound has to be cleaned: it is an open door.'],
  wound: ['Wound', 'An open door', 'A splinter has broken the skin, and germs from its surface can get in.', 'Use the buttons above it to let germs in.'],
  vessel: ['Blood vessel', 'The road for reinforcements', 'White blood cells ride in the blood all the time, and leave it wherever the alarm sounds. Antibodies arrive this way too.'],
  lymph: ['Lymph vessel', 'The way to the lymph node', 'Fluid from the tissue drains through these thin vessels to the lymph nodes. The messenger cell takes this road with its piece of the germ.'],
  node: ['Lymph node', 'The meeting place', 'Millions of B and T cells wait here, each with catchers of a different shape, for a messenger with a piece that fits. The swollen glands in your neck when you are ill are lymph nodes at work.', 'In the body it lies some centimetres away. The whole-body view shows where.'],
  lining: ['Lining of the airways', 'A wall one cell thick', 'The inside of your nose, throat and windpipe is covered with cells like these. Their tiny hairs beat all the time and push the mucus, with whatever is stuck in it, up and out.', 'A virus has to get into one of these cells to multiply.'],
  mucus: ['Mucus', 'Flypaper for germs', 'Sticky mucus covers the lining of the airways. Most of what you breathe in gets stuck in it and is swept away before it can do anything.', 'That is why your nose runs when you have a cold: more mucus washes more out.']
};
// the same for the whole body: what each organ does in the defence
const PLACES_B = {
  skin: ['Skin', 'The first wall', 'Unbroken skin keeps almost every germ out. That is why a wound has to be cleaned: it is an open door.'],
  airway: ['Airways', 'The other way in', 'About ten thousand litres of air pass through here every day, and germs ride in on it. There is no thick skin here: the defence is mucus, tiny beating hairs, and coughing.', 'Use the buttons at the nose to breathe a germ in.'],
  marrow: ['Bone marrow', 'Where the defenders are born', 'Every blood cell is made in the soft marrow inside your bones: the red ones, and all the white ones that fight. About a hundred billion neutrophils leave it every day, and more when the alarm sounds.'],
  thymus: ['Thymus', 'The school of the T cells', 'Young T cells come here from the bone marrow to learn what belongs to the body. Those that would attack the body itself are removed: only a few in a hundred pass.', 'It is at its biggest in children.'],
  spleen: ['Spleen', 'The filter of the blood', 'It works like one big lymph node on the road of the blood. It catches germs that have got into the bloodstream, and it is one of the places where memory cells wait.'],
  nodes: ['Lymph nodes', 'Meeting places all over the body', 'You have several hundred of them, in groups: in the neck, the armpits, the groin, the belly. Each group watches over one part of the body. The nodes nearest to an infection swell while the defenders in them multiply.', 'A sore throat swells the nodes in the neck. A wound on the hand swells the ones in the armpit.'],
  lymph: ['Lymph vessels', 'The road to the lymph nodes', 'Fluid that seeps out of the blood into the tissue drains through these vessels, passes through the lymph nodes and flows back into the blood near the heart. The messenger cells travel this way.'],
  blood: ['Heart and blood vessels', 'Everywhere within a minute', 'The heart pumps the blood round the whole body about once a minute. That is how white blood cells, alarm signals and antibodies get from one end of the body to the other.'],
  brain: ['The thermostat in the brain', 'Fever is made on purpose', 'A small part of the brain sets the temperature of the body. When alarm signals reach it, it turns the setting up. In the heat germs multiply more slowly and the defenders work faster.'],
  tonsil: ['Tonsils', 'Guards at the entrance', 'They are made of the same tissue as lymph nodes, and they sit right where air and food come in. So they meet new germs early, and that is why they so often swell and hurt.']
};
const PLACE_AT = { skin: { x: -5.6, y: 2.45, z: 1.5 }, wound: { x: W.x, y: 2.3, z: 1.2 }, vessel: { x: -0.5, y: G.VY, z: 0.5 }, lymph: { x: 3.3, y: 0.95, z: 0.26 }, node: { x: N.x - 1.2, y: N.y + 0.9, z: 0.4 } };

// what the caption says when something new starts. at(e): the thing it belongs to; hot(e): what keeps its colour
const kind = (...k) => a => k.includes(a.kind);
const cellOf = id => [...st.macs, ...st.dcs, ...st.neus, ...st.lyms, ...st.germs].find(a => a.id === id) || null;
const mid = y => ({ x: clamp(sim.centroid(-1), G.X0 + 1, G.X1 - 1), y, z: 0.4 });
const fitB = t => st.lyms.find(c => c.kind === 'B' && c.type === t && !c.clone) || N;
const again = e => !!(st.ep[e.type] && st.ep[e.type].fast);
const NOTES = {
  enter: { t: e => (st.resp[e.type].memory ? 'The same germ again' : e.type === 3 ? 'A virus has been breathed in' : e.type === 2 ? 'Bacteria have been breathed in' : 'Germs are in'),
    p: e => (st.resp[e.type].memory ? 'This time memory cells for this germ are waiting in the lymph node, and antibodies from last time still drift in the blood.'
      : e.type === 3 ? 'Most of it is stuck in the mucus, and the tiny hairs are sweeping it away. But some viruses have reached the cells of the lining. A virus cannot multiply by itself: it has to get into a cell.'
      : e.type === 2 ? 'Most of them are stuck in the mucus, and the tiny hairs are sweeping them away. But some have got through the lining. With room and food each of them divides about twice a day.'
      : 'A handful of bacteria got in through the wound. With room and food each of them divides about twice a day.'),
    at: () => () => ({ x: W.x, y: 1.5, z: 0.3 }), hot: () => kind('germ') },
  eat: { t: 'First line: the big eaters', p: 'A big eater (macrophage) has swallowed its first germ. These cells live in the tissue, so they are on the spot at once. But there are only a few of them.',
    at: e => { const c = cellOf(e.cell); return () => c || mid(1); }, hot: () => kind('mac', 'germ') },
  alarm: { t: 'Second line: help from the blood', p: 'The eaters send out alarm signals: the yellow dots. The blood vessel widens and its wall turns leaky, and neutrophils squeeze out into the tissue. More blood under the skin is why a wound gets red, warm and swollen.',
    at: () => () => mid(G.VY + 0.3), hot: () => kind('neu'), place: 'vessel' },
  sample: { t: 'A messenger takes a sample', p: 'A dendritic cell has broken a piece off a germ. It sets off with it for the lymph node, where the specialists wait.',
    at: e => { const c = cellOf(e.cell); return () => c || mid(1); }, hot: () => kind('dc', 'piece') },
  ill: { t: 'Fever', p: e => (e.type === 3 ? 'The virus takes over cell after cell, and each of them turns out new viruses. The eaters catch the loose ones, but they cannot reach the ones inside the cells.'
    : 'The germs divide faster than the eaters can swallow them. The first two lines are holding on, but they cannot win this alone.'), at: () => () => mid(0.9), hot: () => kind('germ', 'epi') },
  inside: { t: 'The virus is inside a cell', p: 'It has got into a cell of the lining, and makes the cell build new viruses. In there no eater and no antibody can reach it. The cell changes colour: it has been taken over.',
    at: e => { const c = st.epi.find(a => a.id === e.cell); return () => c || mid(1.9); }, hot: () => a => a.kind === 'germ' || (a.kind === 'epi' && a.state === 'inf') },
  killers: { t: e => (e.fast ? 'Killer T cells set off at once' : 'Killer T cells set off'),
    p: e => (e.fast ? 'The killer T cells that remember this virus do not need days to get ready. They leave for the airways at once.' : 'Antibodies cannot get into a cell. So the lymph node also sends killer T cells: the dark blue ones. They find the cells the virus has taken over and destroy them, with the viruses inside.'),
    at: () => () => G.NEXIT, hot: () => kind('K', 'kt'), view: 'node' },
  kill: { t: 'A cell is given up', p: 'A killer T cell has destroyed a cell that was taken over. A piece of the lining is lost, but so is a virus factory. New cells grow in its place within days. A sore throat is partly this damage.',
    at: e => { const c = st.epi.find(a => a.id === e.cell); return () => c || mid(1.9); }, hot: () => kind('kt', 'epi') },
  present: { t: 'In the lymph node: which one fits?', p: 'The messenger holds up its piece of the germ. Each B cell has catchers of one shape only. One of them fits this piece.',
    at: e => { const c = cellOf(e.cell); return () => c || N; }, hot: () => kind('dc', 'B', 'T'), view: 'node' },
  match: { t: e => (e.fast ? 'The memory cells know it' : 'Third line: the one that fits'),
    p: e => (e.fast ? 'The memory cells recognise the piece at once and start copying themselves. No days of searching and waiting this time.' : 'The B cell that fits wakes up, and a helper T cell gives the go-ahead. Now it copies itself: 2, 4, 8... That takes days, and all that time the germs go on dividing.'),
    at: e => { const c = fitB(e.type); return () => c; }, hot: e => a => (a.kind === 'B' || a.kind === 'T') && a.type === e.type, view: 'node' },
  antibodies: { t: 'Antibodies set off', p: 'The copies have turned into antibody factories. Antibodies are loose catchers of exactly the right shape. The blood carries them to where the germs are.',
    at: () => () => G.NEXIT, hot: e => a => a.kind === 'ab' || (a.kind === 'B' && a.type === e.type), view: 'node' },
  arrive: { t: e => (again(e) ? 'Antibodies are there within hours' : 'Antibodies stick to the germs'),
    p: e => (again(e) ? 'They were left in the blood from last time. The germs are caught before they can get going.'
      : e.type === 3 ? 'A virus with antibodies on it cannot get into a cell any more, and the eaters swallow it easily. The ones already inside cells are left to the killer T cells.'
      : 'A germ with antibodies on it cannot divide, and the eaters find and swallow it far more easily. Now the tide turns.'),
    at: e => { const c = cellOf(e.germ); return () => (c && !c.dead ? c : mid(1)); }, hot: () => kind('germ', 'ab') },
  clear: { t: 'The germs are gone', p: e => 'It took ' + e.days.toFixed(1) + ' days. ' + (e.ill ? 'For part of that time you had a fever.' : 'There was no fever: you would hardly have noticed.'),
    at: () => () => ({ x: W.x, y: 1.5, z: 0.3 }), hot: null },
  memory: { t: 'It will remember', p: 'Most of the copies die now. A few stay for years as memory cells, marked with a gold ring. The same germ will not get far the next time.',
    at: e => { const c = st.lyms.find(a => a.kind === 'B' && a.type === e.type && a.state === 'memory') || N; return () => c; }, hot: e => a => a.kind === 'B' && a.type === e.type, view: 'node' },
  vaccine: { t: 'A vaccine', p: 'Harmless pieces of the germ, without the germ itself. The body learns their shape as if it were the real thing, but nothing divides and nothing has to be fought.',
    at: () => () => ({ x: V.x, y: 1.3, z: 0.3 }), hot: () => kind('piece', 'dc') }
};
// the same moments seen on the whole body: what the rest of the body does about it
const BNOTES = {
  enter: { t: e => (e.type > 1 ? 'Germs have been breathed in' : 'Germs got in through a wound'),
    p: e => (e.type > 1 ? 'They came in with the air and landed on the lining of the airways. Look at it from close up to see what happens there.' : 'A splinter in the hand has broken the skin, and bacteria are in the tissue under it. Look at it from close up to see what happens there.'),
    at: () => () => BP('site') },
  alarm: { t: 'The bone marrow sends reinforcements', p: 'Alarm signals from the fight travel in the blood: the yellow dots. The bone marrow answers by letting go of neutrophils by the billion: the pale dots. The blood takes them to the fight within a minute.',
    at: () => () => BP('marrow'), place: 'marrow' },
  ill: { t: 'Fever: the brain turns the heat up', p: 'The alarm signals have reached the brain, and its thermostat sets the temperature of the whole body higher. In the heat germs multiply more slowly and the defenders work faster. Fever is part of the defence.',
    at: () => () => BP('brain'), place: 'brain' },
  sample: { t: 'A messenger travels to the nearest lymph node', p: () => (st.site === 'airway' ? 'A messenger cell has taken a piece of the germ and carries it along a lymph vessel. From the throat the nearest lymph nodes are in the neck.' : 'A messenger cell has taken a piece of the germ and carries it along a lymph vessel. From the hand the nearest lymph nodes are in the armpit.'),
    at: () => () => BP('node'), place: 'lymph' },
  match: { t: 'The lymph node swells', p: 'In this node the cells that fit the germ are copying themselves, thousands of times over. That is why the node grows, and why it can hurt when you press it.',
    at: () => () => BP('node'), place: 'nodes' },
  antibodies: { t: 'Antibodies reach every part of the body', p: 'From the lymph node they flow into the blood near the heart, and the heart pumps them everywhere. So they find the germ wherever it is, not only where the fight began.',
    at: () => () => BP('heart'), place: 'blood' },
  clear: { t: 'The germs are gone', p: e => NOTES.clear.p(e), at: () => () => BP('site') },
  memory: { t: 'The whole body remembers', p: 'Memory cells do not stay in one lymph node. They settle in lymph nodes all over the body and in the spleen: the dots with a gold ring. Whichever way the same germ comes in next time, it will be recognised.',
    at: () => () => BP('spleen'), place: 'nodes' },
  vaccine: { t: 'A vaccine in the upper arm', p: 'Harmless pieces of the germ go into the muscle. A messenger cell takes one to the lymph nodes in the armpit, and the body learns the shape with no germ to fight. The memory cells then spread through the whole body.',
    at: () => () => BP('arm') }
};

// ------------------------------------------------------------------ the one caption
// cur: what the caption is about: { cell } a cell being followed, { place }, { note } something that has just started
let cur = null, seen = {}, hotUntil = 0, names = true, queue = [], noteAt = 0;
// whatever is in the lymph node gets its caption to the left of the node, so the caption does not cover the cells it is about
const RIM = { x: N.x - G.NR.x - 0.15, y: N.y, z: 0.7 }, RS = { x: 0, y: 0, ok: false };
function clear(at) {
  if (!at || isBody()) return at || null;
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
  const body = isBody(), p = (body ? PLACES_B : PLACES)[name]; if (!p) return;
  const at = (body || name === 'vessel') && pt ? { x: pt.x, y: pt.y, z: pt.z } : body ? BP(name) : PLACE_AT[name];
  cur = { place: name }; S.follow = null; S.hot = null; S.hotPlace = name; hotUntil = 0; K.unplace();
  K.show(`<p class="kicker">${esc(p[0])}</p><h2>${esc(p[1])}</h2><p>${esc(p[2])}</p>${p[3] ? `<p class="note">${esc(p[3])}</p>` : ''}`, clear(() => at));
}
function showNote(e, extra, kicker, key) {
  const n = key ? BNOTES[key] : (isBody() ? BNOTES : NOTES)[e.ev];
  cur = { note: e }; S.follow = null; S.hot = n.hot ? n.hot(e) : null; S.hotPlace = n.place || ''; K.unplace();
  K.show(`<p class="kicker">${esc(kicker || 'Happening now')}</p><h2>${esc(val(n.t, e))}</h2><p>${esc(val(n.p, e))}</p>${extra || ''}`, clear(n.at(e)));
}
function hintGone() { if (!S.touched) { S.touched = true; hint.classList.add('gone'); } inChip.classList.remove('im-new'); airChip.classList.remove('im-new'); }
// something that has to be said once, about no cell and no place in particular
function inform(kicker, title, text, at) {
  cur = { info: true, until: performance.now() + 7000 }; S.follow = null; S.hot = null; S.hotPlace = ''; K.unplace();
  K.show(`<p class="kicker">${esc(kicker)}</p><h2>${esc(title)}</h2><p>${esc(text)}</p>`, at ? () => at : null);
}
const busyNote = () => inform('One place at a time', 'The body is busy', st.site === 'skin' ? 'It is dealing with what got in at the wound. Wait until that is over, or start with a new body from the menu.'
  : 'It is dealing with what was breathed in. Wait until that is over, or start with a new body from the menu.', isBody() ? BP('site') : { x: W.x, y: 1.5, z: 0.3 });
// the whole body, or the place where the germs are
function setScale(name) {
  if (S.scale === name) return;
  release(); L.scale(name);
  L.view(name === 'body' ? 'body' : L.narrow && S.view === 'node' ? 'node' : 'all');
}
function zoomTo(site) {
  hintGone(); K.closeMenu();
  if (story || R.state()) return;
  if (st.site !== site) { if (!sim.canEnter(site === 'skin' ? 0 : 2)) { busyNote(); return; } sim.setSite(site); }
  setScale('site');
}

// ------------------------------------------------------------------ on the model: germs in, vaccine, thermometer, time
const SW = t => `<i class="im-sw t${t}" aria-hidden="true"></i>`;
const NEEDLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 20l4-4M7 13l4 4M9 15l8-8-3-3-8 8zM14 4l6 6M17 7l2-2"/></svg>';
const LENS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const GB = (t, label) => `<button type="button" data-t="${t}" aria-label="${label}">${SW(t)}</button>`;
const ZB = (site, label) => `<button type="button" class="im-lens" data-zoom="${site}" aria-label="${label}">${LENS}</button>`;
const inChip = el('div', 'im-chip im-in im-new', `<span class="im-lab">Let germs in</span>${GB(0, 'Let the green germ in')}${GB(1, 'Let the purple germ in')}${ZB('skin', 'Look at the wound from close up')}`);
const airChip = el('div', 'im-chip im-in im-air im-new', `<span class="im-lab">Breathe in</span>${GB(2, 'Breathe the pink germ in')}${GB(3, 'Breathe the virus in')}${ZB('airway', 'Look at the airways from close up')}`);
const vacChip = el('div', 'im-chip im-vac', `${NEEDLE}<span class="im-lab">Vaccine</span>${GB(0, 'Vaccine against the green germ')}${GB(1, 'Vaccine against the purple germ')}${GB(2, 'Vaccine against the pink germ')}${GB(3, 'Vaccine against the virus')}`);
const thermo = el('div', 'im-thermo', `<b data-noi18n></b><span></span><em data-noi18n>${[0, 1, 2, 3].map(t => `<small hidden data-tip="count" data-t="${t}">${SW(t)}<u></u></small>`).join('')}</em>`);
const time = el('div', 'im-time', `<button type="button" class="im-play" data-tip="play" aria-label="Run or stop time"><i aria-hidden="true"></i></button><b class="im-day"></b><button type="button" class="im-speed" data-tip="speed" aria-label="Speed"><span data-noi18n></span></button>`);
const viewSw = el('div', 'im-view', '<button type="button" data-view="body" aria-pressed="true">Whole body</button><button type="button" data-view="all" aria-pressed="false"></button><button type="button" data-view="node" aria-pressed="false">Lymph node</button>');
for (const n of [thermo, inChip, airChip, vacChip, time, viewSw]) K.el.insertBefore(n, K.cap);
// the same buttons in both scales: above the wound (or the lining) in the close-up, at the hand and at the nose on the whole body
const pIn = K.place(inChip, () => (isBody() ? BP('hand') : { x: W.x + 0.3, y: 3.95, z: 0.2 }), { ay: 0, dy: -50, pad: 6, hw: 80, hh: 20 });
const pAir = K.place(airChip, () => (isBody() ? BP('nose') : { x: W.x + 0.3, y: 3.95, z: 0.2 }), { ay: 0, dy: -50, pad: 6, hw: 80, hh: 20 });
const pVac = K.place(vacChip, () => (isBody() ? BP(L.narrow ? 'top' : 'arm') : { x: V.x + 0.3, y: 2.86, z: 0 }), { ay: 0, dy: -58, pad: 6, hw: 100, hh: 21 });
// on a narrow stage the thermometer and the time have a fixed place at the top (see the styles): the picture is too small to carry them
const pTh = K.place(thermo, () => (L.narrow ? null : isBody() ? (S.bview === 'chest' ? { x: -2.7, y: 7.5, z: 0 } : { x: 3.5, y: 2.3, z: 0 }) : { x: -6.5, y: 2.86, z: 0 }), { ay: 0, dy: -66, pad: 6, hw: 62, hh: 26, keep: true });
K.place(time, () => (L.narrow ? null : isBody() ? BP('feet') : { x: S.view === 'node' ? N.x : -0.2, y: -3.9, z: 1.5 }), { ay: 0, dy: 10, pad: 6, hw: 100, hh: 21 });
const at = (it, ax, ay, dx, dy) => { it.ax = ax; it.ay = ay; it.dx = dx; it.dy = dy; };
const playBtn = time.querySelector('.im-play'), dayEl = time.querySelector('.im-day'), speedEl = time.querySelector('.im-speed span');
const set = (node, text) => { if (node._t !== text) { node._t = text; node.textContent = text; } };

// what a small picture stands for, said while the mouse rests on it (a finger cannot rest: there the tap itself is answered by a caption)
const TIP_GERM = ['Green germ (a bacterium)', 'Purple germ (a bacterium)', 'Pink germ (a bacterium)', 'Virus'];
const TIP_DO = { in: 'It gets in through the wound', air: 'It is breathed in', vac: 'A vaccine against it', count: 'How many are in the body now' };
const TIPS = '.im-chip button, .im-time button, .im-thermo small, .fx-more';
for (const [c, k] of [[inChip, 'in'], [airChip, 'air'], [vacChip, 'vac']]) for (const b of c.querySelectorAll('[data-t]')) b.dataset.tip = k;
const tip = el('div', 'im-tip'); tip.hidden = true; tip.setAttribute('data-noi18n', ''); tip.setAttribute('aria-hidden', 'true'); K.el.appendChild(tip);
const say1 = s => (LANG && LANG.t ? LANG.t(s) : s);
let tipOn = null, tipText = '';
function tipFor(n) {
  const k = n.dataset.tip;
  if (k === 'play') return [S.run ? 'Stop time' : 'Run time', ''];
  if (k === 'speed') return [S.speed >= 3 ? 'Back to normal speed' : 'Three times faster', ''];
  if (k) return [TIP_GERM[+n.dataset.t], TIP_DO[k]];
  return [n.getAttribute('aria-label') || '', ''];                      // already in the page's language
}
// called every frame while a tip is up: the button rides on the model, and what it does can change under the mouse
function placeTip() {
  const n = tipOn; if (!n) return;
  const r = n.getBoundingClientRect();
  if (!r.width || n.closest('.under') || n.getAttribute('aria-expanded') === 'true') { hideTip(); return; }
  const [a, b] = tipFor(n), text = a + '|' + b + '|' + (LANG ? LANG.lang : '');
  if (text !== tipText) { tipText = text; tip.innerHTML = '<b>' + esc(n.dataset.tip ? say1(a) : a) + '</b>' + (b ? '<span>' + esc(say1(b)) + '</span>' : ''); }
  tip.hidden = false;
  const s = K.el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, up = r.top - s.top - h - 8;   // above it, or below where there is no room (and under a count, so the temperature stays readable)
  tip.style.transform = 'translate(' + Math.round(clamp(r.left + r.width / 2 - s.left - w / 2, 6, s.width - w - 6)) + 'px, ' + Math.round(up >= 6 && n.dataset.tip !== 'count' ? up : r.bottom - s.top + 8) + 'px)';
}
function hideTip() { tipOn = null; tipText = ''; tip.hidden = true; }
K.el.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const n = e.target.closest(TIPS); if (n) { tipOn = n; placeTip(); } });
K.el.addEventListener('pointerout', e => { if (tipOn && !(e.relatedTarget && tipOn.contains(e.relatedTarget))) hideTip(); });
K.el.addEventListener('focusin', e => { const n = e.target.closest(TIPS); if (n && n.matches(':focus-visible')) { tipOn = n; placeTip(); } });
K.el.addEventListener('focusout', hideTip);

function letIn(t) {
  hintGone(); K.closeMenu();
  if (story) return;
  if (R.state()) { taskAct('in', t); return; }
  if (!sim.canEnter(t)) { busyNote(); return; }
  if (cur && (cur.place || cur.info)) release();
  sim.infect(t); S.run = true;
}
function vaccinate(t) {
  hintGone(); K.closeMenu();
  if (story) return;
  if (R.state()) { taskAct('vac', t); return; }
  if (!sim.canVaccinate()) { busyNote(); return; }
  if (cur && (cur.place || cur.info)) release();
  sim.vaccinate(t); S.run = true;
}
const chip = fn => e => { const z = e.target.closest('[data-zoom]'); if (z) { zoomTo(z.dataset.zoom); return; } const b = e.target.closest('[data-t]'); if (b) fn(+b.dataset.t); };
inChip.addEventListener('click', chip(letIn)); airChip.addEventListener('click', chip(letIn)); vacChip.addEventListener('click', chip(vaccinate));
playBtn.addEventListener('click', () => { if (story && story.open) return; S.run = !S.run; });
time.querySelector('.im-speed').addEventListener('click', () => { S.speed = S.speed >= 3 ? 1 : 3; });
viewSw.addEventListener('click', e => {
  const b = e.target.closest('[data-view]'); if (!b) return;
  hintGone(); K.closeMenu();
  if (b.dataset.view === 'body') { if (R.state()) return; if (isBody()) L.view(S.bview); else setScale('body'); return; }   // pressed again: back to where it started
  if (isBody()) setScale('site');
  L.view(b.dataset.view);
});
function newBody() { L.reset(); seen = {}; queue.length = 0; noteAt = 0; release(); S.run = true; S.speed = 1; S.demo = ''; L.view('all'); L.view('body'); L.scale('body'); }

// name tags: the places, and one cell of each kind that is there right now
const tags = [];
// when: () => true while the tag belongs on the picture. side, lead: a tag of the whole body stands beside its organ, at the end of a short line
function tag(text, cls, point, click, dy, when, side, lead) {
  const b = el('button', 'im-tag ' + cls + (side ? (side < 0 ? ' side left' : ' side') : '')); b.type = 'button'; b.textContent = text;
  b.addEventListener('click', () => { K.closeMenu(); if (R.state() || story) return; click(); });
  K.el.insertBefore(b, thermo);
  const t = { b, point, cell: null, when, side: side || 0, lead: lead || 0 }; tags.push(t);
  t.it = K.place(b, () => (t.cell ? t.cell : point ? point() : null), side ? { ax: side < 0 ? -100 : 0, ay: -50, dx: side * lead, dy: 0, pad: 4, hw: 4, hh: 11 } : { ay: -100, dy: dy || -4, pad: 4, hw: 40, hh: -11 });
  return t;
}
const close = () => !isBody(), at1 = name => () => !isBody() && st.site === name;
tag('skin', 'place', () => ({ x: -5.2, y: 2.4, z: 1.5 }), () => showPlace('skin'), 10, at1('skin'));
tag('lining of the airways', 'place', () => ({ x: -5.2, y: 2.4, z: 1.5 }), () => showPlace('lining'), 10, at1('airway'));
tag('mucus', 'place', () => ({ x: 1.4, y: 3.2, z: 1.5 }), () => showPlace('mucus'), -2, at1('airway'));
tag('blood vessel', 'place', () => ({ x: 2.2, y: G.VY - 0.55, z: 0.6 }), () => showPlace('vessel'), 16, close);
tag('lymph vessel', 'place', () => ({ x: 3.25, y: 1.3, z: 0.3 }), () => showPlace('lymph'), 0, close);
tag('lymph node', 'place', () => ({ x: N.x, y: N.y + G.NR.y + 0.12, z: 0 }), () => showPlace('node'), 0, close);
for (const [text, name, pt, side, lead] of [['thermostat', 'brain', 'brain', -1, 44], ['thymus', 'thymus', 'thymus', 1, 92], ['airways', 'airway', 'airway', 1, 62], ['spleen', 'spleen', 'spleen', 1, 70],
  ['lymph nodes', 'nodes', 'groin', 1, 40], ['bone marrow', 'marrow', 'marrow2', 1, 40], ['skin', 'skin', 'forearm', 1, 22]])
  tag(text, 'place', () => BP(pt), () => showPlace(name), 0, isBody, side, lead);
const CELL_TAGS = [
  ['big eater', () => st.macs[0], 0.55], ['messenger', () => st.dcs[0], 0.5], ['neutrophil', () => st.neus.find(n => n.state === 'hunt'), 0.32],
  ['germ', () => st.germs.find(g => !g.held && g.type !== 3), 0.24], ['virus', () => st.germs.find(g => !g.held && g.type === 3), 0.2], ['B cell', () => st.lyms.find(c => c.kind === 'B' && !c.clone), 0.62], ['helper T cell', () => st.lyms.find(c => c.kind === 'T'), 0.28],
  ['killer T cell', () => st.kts.find(k => k.state === 'seek' || k.state === 'kill') || st.lyms.find(c => c.kind === 'K'), 0.3], ['antibody', () => st.abs.find(a => a.state === 'seek'), 0.16]
].map(([text, find, r]) => { const t = tag(text, 'cell', null, () => { if (t.cell) select(t.cell); }, 0, close); t.find = find; t.r = r; return t; });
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
canvas.addEventListener('pointerdown', e => { down = e.isPrimary && e.button === 0 && !e.shiftKey ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0 } : null; });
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
// follow: after that step the same moment is shown on the whole body (which of its pictures: see DEMO)
const STORIES = {
  wound: { type: 0, list: ['enter', 'eat', 'alarm', 'sample', 'ill', 'present', 'match', 'antibodies', 'arrive', 'clear', 'memory'], list2: ['enter', 'arrive', 'clear'],
    follow: { alarm: 'marrow', sample: 'travel', ill: 'fever', antibodies: 'spread', memory: 'settle' },
    again: ['And if the same germ comes back?', 'The first time it took days, with fever. Now the memory cells are waiting. Let the same green germ in once more and compare.', 'Let it in again'] },
  virus: { type: 3, list: ['enter', 'inside', 'ill', 'present', 'match', 'killers', 'kill', 'arrive', 'clear', 'memory'], list2: ['enter', 'killers', 'clear'], follow: { ill: 'fever' },
    again: ['And if the same virus comes back?', 'The first time it took days, with fever. Now memory cells are waiting: B cells and killer T cells. Breathe the same virus in once more and compare.', 'Breathe it in again'] }
};
const DEMO = { marrow: 'alarm', travel: 'sample', fever: 'ill', spread: 'antibodies', settle: 'memory' };
let story = null;
const dots = (n, of) => `<ol class="dots" aria-hidden="true">${Array.from({ length: of }, (_, k) => `<li class="${k < n - 1 ? 'done' : k === n - 1 ? 'now' : ''}"></li>`).join('')}</ol>`;
function askStory() {
  if (R.state()) R.end();
  endStory(); release(); hintGone(); cur = { info: true };
  K.show(`<p class="kicker">What happens?</p><h2>Which story?</h2><p>One infection, a step at a time, from the first germ to the memory of it.</p>
    <div class="row"><button type="button" class="btn primary" data-act="story-wound">A splinter in the hand</button><button type="button" class="btn" data-act="story-virus">A virus breathed in</button></div>`, null);
}
function startStory(name) {
  const cfg = STORIES[name] || STORIES.wound;
  if (R.state()) R.end();
  endStory(); release(); hintGone(); L.reset(); seen = {}; queue.length = 0;
  story = { cfg, n: 0, total: cfg.list.length + cfg.list2.length + Object.keys(cfg.follow).length, part: 1, queue: [], open: false, shown: {}, demo: '' };
  K.setThread(true); K.el.classList.add('im-story'); S.speed = 2; S.run = true; S.demo = ''; L.scale('site', true); L.view('all');
  sim.infect(cfg.type);
}
function storyEvent(e) {
  const list = story.part === 1 ? story.cfg.list : story.cfg.list2;
  if ((e.type !== undefined && e.type !== story.cfg.type) || !list.includes(e.ev) || story.shown[e.ev]) return;
  story.shown[e.ev] = true; story.queue.push(e);
}
function storyStep(e, key, last) {
  story.n = last ? story.total : story.n + 1;                            // the model decides the order: a messenger may be quicker than an eater
  showNote(e, `${dots(story.n, story.total)}<div class="row"><button type="button" class="btn primary" data-act="snext">${last ? 'Finish' : 'Go on'}</button></div>`, 'Step ' + story.n + ' of ' + story.total, key);
}
function storyShow() {
  const e = story.queue.shift(), n = NOTES[e.ev];
  story.open = true; story.last = e; S.run = false;
  L.scale('site'); L.view(n.view || 'all');
  storyStep(e, '', story.part === 2 && e.ev === 'clear');
}
function storyNext() {
  if (!story || !story.open || story.bridge) return;
  const e = story.last, f = story.part === 1 && !story.demo ? story.cfg.follow[e.ev] : '';
  // the same moment once more, on the whole body: what the rest of the body does about it
  if (f) { story.demo = f; S.demo = f; S.demoType = story.cfg.type; L.scale('body'); L.view('body'); storyStep(e, DEMO[f]); return; }
  if (story.demo) { story.demo = ''; S.demo = ''; L.scale('site'); }
  if (story.part === 2 && e.ev === 'clear') { endStory(); return; }
  if (story.part === 1 && e.ev === 'memory') {
    // the bridge to the second part: the same germ once more
    const a = story.cfg.again;
    story.bridge = true; S.hot = null; S.hotPlace = ''; L.view('all'); K.unplace();
    K.show(`<p class="kicker">What happens?</p><h2>${esc(a[0])}</h2><p>${esc(a[1])}</p>
      <div class="row"><button type="button" class="btn primary" data-act="sagain">${esc(a[2])}</button></div>`, () => ({ x: W.x, y: 1.5, z: 0.3 }));
    return;
  }
  story.open = false; S.hot = null; S.hotPlace = ''; K.hide(); S.run = true;
}
function storyAgain() { if (!story || !story.bridge) return; story.bridge = false; story.part = 2; story.n = story.total - story.cfg.list2.length; story.shown = {}; story.queue = []; story.open = false; K.hide(); S.run = true; sim.infect(story.cfg.type); }
function endStory() {
  if (!story) return;
  story = null; K.setThread(false); K.el.classList.remove('im-story'); S.speed = 1; S.run = true; S.demo = ''; L.view('all'); release();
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
  K: 'This cell waits in the lymph node, far from the wound. It does not know yet that anything has happened.',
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
      miss: v => (v.place === 'node' || v.place === 'lymph' || (v.cell && (v.cell.kind === 'B' || v.cell.kind === 'T' || v.cell.kind === 'K')) ? 'The specialists in the lymph node will come too, but they need days. Quicker help is much closer.'
        : v.place === 'skin' || v.place === 'wound' ? 'The skin is only a wall. Nothing comes through it but more germs.'
        : v.cell && v.cell.kind === 'mac' ? 'This one is here already. Look where the yellow dots are drifting to.'
        : v.cell && v.cell.kind === 'dc' ? 'The messenger is on its way for other help, which takes days. Quicker help is closer: look where the yellow dots are drifting to.'
        : 'That is a germ. Look where the yellow dots are drifting to.') }] },
  { title: 'Where do the new ones come from?', need: '', tap: true, places: true,
    enter() { L.reset(); sim.infect(0); sim.step(1.4); st.events.length = 0; S.speed = 0.6; S.run = true; L.scale('body', true); L.view('body'); },
    solved() { S.hotPlace = 'marrow'; },
    done: 'Watch the yellow signals travel to the marrow, and the pale dots come back to the hand.',
    steps: [{ gate, ask: 'This is the whole body, with the fight going on in the hand. Neutrophils pour out of the blood there, and each of them dies after a few germs: billions are used up in a day. Tap the place where new ones are made.',
      ok: v => !!v && v.place === 'marrow',
      yes: 'Yes, the bone marrow. Every blood cell is born in the soft inside of the bones. When alarm signals arrive with the blood, the marrow lets go of its reserve of neutrophils and makes new ones faster.',
      miss: v => (v.place === 'nodes' ? 'In the lymph nodes B and T cells wait and multiply. Neutrophils are not made there.'
        : v.place === 'blood' ? 'The heart only pumps the blood, and the vessels only carry it. The cells in it are made somewhere else.'
        : v.place === 'spleen' ? 'The spleen filters the blood. It does not make neutrophils.'
        : v.place === 'thymus' ? 'The thymus is where T cells learn. Neutrophils are made somewhere else.'
        : v.place === 'brain' ? 'The brain sets the fever, but it makes no blood cells.'
        : 'Not there. Follow the yellow alarm signals in the blood: where do they go?') }] },
  { title: 'Which lymph nodes swell?', need: '', tap: true, places: true,
    enter() { L.reset(); sim.infect(2); sim.step(0.5); st.events.length = 0; S.speed = 0.6; S.run = true; L.scale('body', true); L.view('chest'); },
    solved() { S.hotPlace = ''; S.speed = 3; },
    done: 'Watch the node on the left: it swells while the cells in it copy themselves.',
    steps: [{ gate, ask: 'Bacteria have been breathed in, and they are multiplying in the throat. The small violet beans are lymph nodes. Tap the ones that will swell.',
      ok: v => !!v && v.place === 'nodes' && /^neck/.test(v.node || ''),
      yes: 'Yes, the nodes in the neck. Lymph from the nose and the throat drains to them, so that is where the messenger cells arrive and where the defenders multiply. That is why a doctor feels your neck when your throat is sore.',
      miss: v => (v.place !== 'nodes' ? 'That is not a lymph node. The lymph nodes are the small violet beans. Look for the ones nearest to the throat.'
        : /^ax/.test(v.node) ? 'The nodes in the armpit watch over the arm and the hand. The germs are in the throat: which nodes are nearest to it?'
        : /^gr/.test(v.node) ? 'The nodes in the groin watch over the legs. The germs are in the throat: which nodes are nearest to it?'
        : 'These watch over the belly. The germs are in the throat: which nodes are nearest to it?') }] },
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
        : v.cell.kind === 'K' ? 'This is a killer T cell. It destroys cells that a virus has taken over. Against bacteria the weapon is antibodies: find the B cell that fits.'
        : v.cell.kind === 'dc' ? 'That is the messenger itself. Look at the piece it holds up, then find the catcher with a hollow of the same shape.'
        : 'Look in the lymph node on the right: the cells with a white catcher above them are the B cells.') }] },
  { title: 'Where the virus hides', need: '', tap: true,
    enter() {
      L.reset(); st.waitPick = true; sim.infect(3);
      for (let i = 0; i < 80 && st.resp[3].phase !== 'show'; i++) sim.step(0.05);
      st.events.length = 0; S.run = false; S.speed = 1; L.view('node'); S.hot = kind('dc', 'B', 'T', 'K');
    },
    solved() { sim.choose(st.lyms.find(c => c.kind === 'B' && c.type === 3)); st.waitPick = false; S.run = true; S.speed = 3; S.hot = a => (a.kind === 'B' || a.kind === 'T' || a.kind === 'K') && a.type === 3; },
    leave() { st.waitPick = false; },
    done: 'Watch: the killer T cells copy themselves first. In a few days they set off for the airways, and destroy the cells that have been taken over.',
    steps: [{ gate, ask: 'A virus has been breathed in. It is inside cells of the airways now, and antibodies cannot get into a cell. The messenger has brought a piece of the virus to the lymph node. Tap a cell of the kind that can deal with a cell the virus has taken over.',
      ok: v => !!v && !!v.cell && v.cell.kind === 'K',
      yes: 'Yes, a killer T cell: the dark blue ones. Killer T cells check the cells of the body one by one, and destroy those that show pieces of a virus on their surface, with the viruses inside them.',
      miss: v => (v.cell.kind === 'B' ? 'A B cell makes antibodies. They catch the viruses that are loose, but they cannot get into a cell.'
        : v.cell.kind === 'T' ? 'A helper T cell gives the go-ahead to the others. It does not destroy anything itself.'
        : v.cell.kind === 'dc' ? 'That is the messenger. It has brought the news, but it does not fight.'
        : 'Look in the lymph node on the right. One kind of cell there has not come up yet.') }] },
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
  endText: 'Three lines: big eaters on the spot, quick help from the blood, and antibodies and killer T cells made to fit one germ. The whole body takes part: the bone marrow makes the cells, the blood carries them, the lymph nodes are where they get ready. The third line is slow the first time and fast ever after. That is immunity, and a vaccine gives it without the illness.',
  enter() { cur = null; queue.length = 0; S.follow = null; S.hot = null; S.hotPlace = ''; S.demo = ''; told = ''; tk = {}; L.scale('site', true); },
  leave() { st.waitPick = false; S.follow = null; S.hot = null; S.hotPlace = ''; },
  finish() { S.speed = 1; S.run = true; L.reset(); L.view('all'); L.view('body'); L.scale('body'); },
  end() { S.speed = 1; S.run = true; L.reset(); seen = {}; queue.length = 0; L.view('all'); L.view('body'); L.scale('body'); cur = null; }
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
    if (t !== 0) { R.pick({ wrong: 'other' }); setup4(); return; }
    sim.infect(0); tk.test = true; say('The green germs are in. Watch the thermometer, and the lymph node.');
  } else if (T.enter === setup5) {
    if (t === 0) { say(what === 'vac' ? 'The body already knows the green germ. It is the purple one that is new.' : 'The body already knows that one. This task is about the purple germ.'); return; }
    if (t !== 1) { say('That one is breathed in. This task is about the purple germ, which gets in through a wound.'); return; }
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
  if (e.ev === 'site') { if (cur && (cur.cell || cur.gone)) release(); return; }        // the close-up now shows another place: its cells are not the same ones
  if (run) { if (!run.solved && !run.end) taskEvent(e); return; }
  if (story) { storyEvent(e); return; }
  // exploring: the first time something new starts, one caption says what it is. They wait their turn (see the frame code)
  if (QUIET[e.ev]) return;
  e.key = e.ev + (e.fast || (e.ev === 'arrive' && again(e)) ? 'f' : '') + (e.ev === 'enter' ? e.type + (st.resp[e.type].memory ? 'm' : '') : '');
  if (e.ev === 'enter') { queue.length = 0; noteAt = 0; }
  queue.push(e);
});
// These are in "What happens?" and in the cells' own captions; while exploring they would come too thick and fast to read
const QUIET = { eat: true, sample: true, present: true };
const ZOOM = '<div class="row"><button type="button" class="btn primary" data-act="zoom">Look closer</button></div>';
const READ = 4500;                                                       // a caption stays at least this long before the next one
function nextNote(now) {
  if (!queue.length || now - noteAt < READ || (cur && !cur.note)) return;
  const end = queue.findIndex(e => e.ev === 'clear');
  if (end > 0) queue.splice(0, end);                                     // it is over: what led up to it is old news
  while (queue.length) {
    const e = queue.shift(), last = e.ev === 'clear' || e.ev === 'memory', body = isBody(), key = e.key + (body ? '|b' : '');
    if (!(body ? BNOTES : NOTES)[e.ev] || (seen[key] && !last) || (!last && st.day - e.day > 1.5)) continue;
    seen[key] = true; showNote(e, body && e.ev === 'enter' ? ZOOM : ''); noteAt = now; hotUntil = now + 7000;
    return;
  }
}

// ------------------------------------------------------------------ caption buttons, corner buttons, menu
K.onAct(act => {
  if (act === 'close') { if (story) endStory(); else release(); return true; }
  if (act === 'snext') storyNext(); else if (act === 'sagain') storyAgain();
  else if (act === 'story-wound') startStory('wound'); else if (act === 'story-virus') startStory('virus');
  else if (act === 'zoom') { release(); zoomTo(st.site); }
});
K.escape = () => { if (story) { endStory(); return true; } if (cur) { release(); return true; } return false; };
K.go([{ label: 'What happens?', click: askStory }, { label: 'Tasks', primary: true, click: startTasks }]);
K.menu([
  ['Names', () => names, v => { names = v; }],
  // not a switch: a new body that has never met a germ
  ['New body', () => false, () => { if (R.state()) R.end(); endStory(); newBody(); K.closeMenu(); }]
]);

// ------------------------------------------------------------------ every frame
K.frame((now, w, h) => {
  const total = sim.load(), temp = 36.8 + 1.2 * Math.min(total / IMM.ILL, 2.3), run = R.state(), body = isBody(), narrow = L.narrow;
  if (K.el.dataset.scale !== S.scale) K.el.dataset.scale = S.scale;
  if (K.el.dataset.site !== st.site) K.el.dataset.site = st.site;
  set(thermo.children[0], num(temp, 1) + ' °C');
  set(thermo.children[1], total >= IMM.ILL ? 'fever' : total ? 'fighting' : 'healthy');
  thermo.classList.toggle('ill', total >= IMM.ILL);
  const counts = thermo.children[2].children;
  for (let t = 0; t < 4; t++) { const n = sim.count(t), on = n > 0 || (t === 3 && sim.infected() > 0); if (counts[t].hidden === on) counts[t].hidden = !on; set(counts[t].lastChild, String(n)); }
  set(dayEl, 'Day ' + st.day.toFixed(1));
  set(speedEl, (S.speed >= 3 ? 3 : 1) + '×');
  playBtn.classList.toggle('on', S.run);
  const now1 = body ? 'body' : S.view === 'node' ? 'node' : 'all';
  for (const b of viewSw.children) { const on = String(b.dataset.view === now1); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); }
  set(viewSw.children[1], st.site === 'airway' ? 'Airways' : 'Wound');
  // where the buttons stand: beside the hand, the nose and the upper arm on the whole body; above the skin in the close-up
  if (body) { if (narrow) at(pIn, -50, 0, 0, 26); else at(pIn, -100, -50, -30, 0); at(pAir, 0, -50, 30, 0); if (narrow) at(pVac, -50, -100, -62, 5); else at(pVac, -100, -50, -34, 0); at(pTh, -50, -50, 0, 0); }
  else { at(pIn, -50, 0, 0, -50); at(pAir, -50, 0, 0, -50); at(pVac, -50, 0, 0, -58); at(pTh, -50, 0, 0, -66); }
  inChip.classList.toggle('off', !sim.canEnter(0)); airChip.classList.toggle('off', !sim.canEnter(2)); vacChip.classList.toggle('off', !sim.canVaccinate());
  // the cell that is being followed: the caption keeps up with what it does, and says what became of it when it is gone
  if (cur && cur.info && now > cur.until) release();                      // said once, then out of the way
  if (tipOn) placeTip();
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
  inChip.hidden = !body && (st.site !== 'skin' || outside(W, w)); airChip.hidden = !body && (st.site !== 'airway' || outside(W, w)); vacChip.hidden = !body && (st.site !== 'skin' || outside(V, w));
  // name tags: the places first, then one cell of each kind where there is room for its name
  const show = names && !story && !(run && !run.end);
  rects.length = 0;
  for (const t of tags) {
    const p = !show || (t.when && !t.when()) ? null : t.find ? t.find() || null : t.point();
    let vis = !!p;
    if (vis && t.side) {                                                 // beside its organ, at the end of a line that is shorter on a small screen
      L.toScreen(p, A0); vis = A0.ok && A0.x > 0 && A0.x < w && A0.y > 0 && A0.y < h;
      const lead = narrow ? Math.min(t.lead, 16) : t.lead;
      if (t.it.dx !== t.side * lead) { t.it.dx = t.side * lead; t.b.style.setProperty('--lead', lead + 'px'); }
    } else if (vis) {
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
  'Let a germ in at the hand or at the nose · tap an organ to see what it does': 'Engedj be egy kórokozót a kéznél vagy az orrnál · koppints egy szervre, hogy megtudd, mit csinál',
  'Let a germ in at the hand or at the nose · tap an organ · right-drag or two fingers to move': 'Engedj be egy kórokozót a kéznél vagy az orrnál · koppints egy szervre · jobb gombbal vagy két ujjal húzva mozgatod',
  'The human body with the organs of its defence; from close up, a wound or the lining of the airways with the cells at work': 'Az emberi test a védekezésben részt vevő szervekkel; közelről egy seb vagy a légutak nyálkahártyája a dolgozó sejtekkel',
  'Breathe in': 'Belélegzés', 'Breathe the pink germ in': 'A rózsaszín kórokozó belélegzése', 'Breathe the virus in': 'A vírus belélegzése',
  'Look at the wound from close up': 'A seb megnézése közelről', 'Look at the airways from close up': 'A légutak megnézése közelről',
  'Vaccine against the pink germ': 'Oltás a rózsaszín kórokozó ellen', 'Vaccine against the virus': 'Oltás a vírus ellen',
  'Whole body': 'Egész test', 'Airways': 'Légutak', 'Look closer': 'Nézd meg közelről',
  'One place at a time': 'Egyszerre egy helyen', 'The body is busy': 'A test most el van foglalva',
  'It is dealing with what got in at the wound. Wait until that is over, or start with a new body from the menu.': 'Azzal küzd, ami a sebnél jutott be. Várd meg, amíg végez, vagy kezdj új testtel a menüből!',
  'It is dealing with what was breathed in. Wait until that is over, or start with a new body from the menu.': 'Azzal küzd, amit belélegzett. Várd meg, amíg végez, vagy kezdj új testtel a menüből!',
  'lining of the airways': 'légúti nyálkahártya', 'mucus': 'nyálka', 'thermostat': 'hőszabályozó', 'thymus': 'csecsemőmirigy', 'airways': 'légutak', 'spleen': 'lép', 'lymph nodes': 'nyirokcsomók',
  'bone marrow': 'csontvelő', 'virus': 'vírus', 'killer T cell': 'ölő T-sejt',
  'Pink germ (a bacterium that is breathed in)': 'Rózsaszín kórokozó (belélegzett baktérium)', 'Virus': 'Vírus', 'Killer T cell': 'Ölő T-sejt', 'Cell of the airway lining': 'A légúti nyálkahártya sejtje',
  // the virus, the lining of the airways, killer T cells
  'Antibodies are stuck all over it. It cannot get into a cell any more, and every eater nearby finds it at once.': 'Tele van rátapadt ellenanyagokkal. Többé egyetlen sejtbe sem tud bejutni, és a közeli falósejtek azonnal megtalálják.',
  'Looking for a cell to get into': 'Sejtet keres, amelybe bejuthat', 'A virus cannot multiply by itself. It has to get into a cell of the body and make that cell build new viruses.': 'A vírus magától nem tud szaporodni. Be kell jutnia a test egyik sejtjébe, és azzal kell legyártatnia az új vírusokat.',
  'Taken over by the virus': 'Elfoglalta a vírus', 'The virus is inside and makes this cell build new viruses. Antibodies cannot get in. Only a killer T cell can stop it, by destroying the whole cell.': 'A vírus bent van, és ezzel a sejttel gyártatja az új vírusokat. Az ellenanyagok nem jutnak be. Csak egy ölő T-sejt állíthatja meg, úgy, hogy az egész sejtet elpusztítja.',
  'Destroyed. A new cell is growing': 'Elpusztult. Új sejt nő a helyére', 'This cell was lost, with the viruses in it. The cells next to it divide and close the gap in a day or two.': 'Ez a sejt elveszett, a benne lévő vírusokkal együtt. A szomszédos sejtek osztódnak, és egy-két nap alatt betöltik a rést.',
  'Sweeping the mucus along': 'Tovább söpri a nyálkát', 'Its tiny hairs beat about ten times a second and push the mucus, with whatever is stuck in it, toward the throat. There it is swallowed or coughed out.': 'Apró csillói másodpercenként nagyjából tízszer csapnak, és a nyálkát a beleragadt dolgokkal együtt a torok felé terelik. Ott lenyeled vagy kiköhögöd.',
  'Its catcher fits the piece of the virus. It starts to copy itself.': 'A fogója ráillik a vírus darabjára. Másolni kezdi önmagát.',
  'A copy of the killer T cell that fits the virus. When there are enough of them, they leave for the airways.': 'A vírusra illő ölő T-sejt másolata. Ha elegen vannak, elindulnak a légutakba.',
  'This killer T cell stays for years. If the same virus comes back, it sets off at once.': 'Ez az ölő T-sejt évekig megmarad. Ha ugyanaz a vírus visszatér, azonnal elindul.',
  'A killer T cell has catchers of one shape, like a B cell. It waits for a messenger with a piece that fits. Its job is to destroy cells of the body that a virus has taken over.': 'Az ölő T-sejtnek is egyféle alakú fogói vannak, akárcsak a B-sejtnek. Olyan hírvivőre vár, akinek a darabja illik rá. Az a dolga, hogy elpusztítsa a test azon sejtjeit, amelyeket egy vírus elfoglalt.',
  'Destroying a cell that was taken over': 'Elpusztít egy elfoglalt sejtet', 'It has found a cell with the virus inside, and makes that cell destroy itself. The viruses in it are lost with it.': 'Talált egy sejtet, amelyben vírus van, és ráveszi, hogy pusztítsa el önmagát. A benne lévő vírusok vele együtt vesznek oda.',
  'Checking the cells one by one': 'Egyenként ellenőrzi a sejteket', 'Every cell shows on its surface what is being made inside it. A killer T cell feels for pieces of the virus there.': 'Minden sejt megmutatja a felszínén, mi készül a belsejében. Az ölő T-sejt ott tapogat a vírus darabjai után.',
  'Its work is done. Most killer T cells die when the infection is over. A few stay as memory cells.': 'Elvégezte a dolgát. A fertőzés végén a legtöbb ölő T-sejt elpusztul. Néhány megmarad emlékezősejtként.',
  'Killer T cells are sent out from the lymph node. The blood carries them to the place where cells have been taken over.': 'Az ölő T-sejtek a nyirokcsomóból indulnak. A vér viszi el őket oda, ahol a vírus sejteket foglalt el.',
  'Set off': 'Elindult', 'The copies have left the lymph node. The blood carries them to the place where cells have been taken over.': 'A másolatok elhagyták a nyirokcsomót. A vér viszi el őket oda, ahol a vírus sejteket foglalt el.',
  'In the body it lies some centimetres away. The whole-body view shows where.': 'A testben néhány centiméterrel arrébb van. Az egész testes nézet megmutatja, hol.',
  'Lining of the airways': 'Légúti nyálkahártya', 'A wall one cell thick': 'Egyetlen sejtrétegnyi fal',
  'The inside of your nose, throat and windpipe is covered with cells like these. Their tiny hairs beat all the time and push the mucus, with whatever is stuck in it, up and out.': 'Az orrod, a torkod és a légcsöved belsejét ilyen sejtek borítják. Apró csillóik folyamatosan csapkodnak, és a nyálkát a beleragadt dolgokkal együtt felfelé, kifelé hajtják.',
  'A virus has to get into one of these cells to multiply.': 'A vírusnak egy ilyen sejtbe kell bejutnia ahhoz, hogy szaporodhasson.',
  'Mucus': 'Nyálka', 'Flypaper for germs': 'Légypapír a kórokozóknak',
  'Sticky mucus covers the lining of the airways. Most of what you breathe in gets stuck in it and is swept away before it can do anything.': 'A légutak falát ragadós nyálka borítja. Amit belélegzel, annak nagy része beleragad, és a csillók elsöprik, mielőtt bármit tehetne.',
  'That is why your nose runs when you have a cold: more mucus washes more out.': 'Ezért folyik az orrod, ha megfáztál: a több nyálka több kórokozót mos ki.',
  // the whole body
  'The other way in': 'A másik bejárat', 'About ten thousand litres of air pass through here every day, and germs ride in on it. There is no thick skin here: the defence is mucus, tiny beating hairs, and coughing.': 'Naponta körülbelül tízezer liter levegő halad át itt, és vele kórokozók is érkeznek. Itt nincs vastag bőr: a védelem a nyálka, az apró csillók és a köhögés.',
  'Use the buttons at the nose to breathe a germ in.': 'Az orrnál lévő gombokkal lélegeztethetsz be kórokozót.',
  'Bone marrow': 'Csontvelő', 'Where the defenders are born': 'Itt születnek a védők',
  'Every blood cell is made in the soft marrow inside your bones: the red ones, and all the white ones that fight. About a hundred billion neutrophils leave it every day, and more when the alarm sounds.': 'Minden vérsejt a csontjaid belsejében lévő puha csontvelőben készül: a vörösek és az összes harcoló fehérvérsejt is. Naponta körülbelül százmilliárd neutrofil hagyja el, riasztáskor még több.',
  'Thymus': 'Csecsemőmirigy', 'The school of the T cells': 'A T-sejtek iskolája',
  'Young T cells come here from the bone marrow to learn what belongs to the body. Those that would attack the body itself are removed: only a few in a hundred pass.': 'A fiatal T-sejtek a csontvelőből ide jönnek megtanulni, mi tartozik a testhez. Amelyik a saját testet támadná meg, azt kiszűrik: százból csak néhány megy át a vizsgán.',
  'It is at its biggest in children.': 'Gyerekkorban a legnagyobb.',
  'Spleen': 'Lép', 'The filter of the blood': 'A vér szűrője',
  'It works like one big lymph node on the road of the blood. It catches germs that have got into the bloodstream, and it is one of the places where memory cells wait.': 'Úgy működik, mint egy nagy nyirokcsomó a vér útjában. Kiszűri a véráramba került kórokozókat, és ez az egyik hely, ahol az emlékezősejtek várakoznak.',
  'Lymph nodes': 'Nyirokcsomók', 'Meeting places all over the body': 'Találkozóhelyek az egész testben',
  'You have several hundred of them, in groups: in the neck, the armpits, the groin, the belly. Each group watches over one part of the body. The nodes nearest to an infection swell while the defenders in them multiply.': 'Több száz van belőlük, csoportokban: a nyakon, a hónaljban, a lágyékban, a hasban. Mindegyik csoport egy-egy testrészre felügyel. A fertőzéshez legközelebbi csomók megduzzadnak, amíg a védősejtek sokasodnak bennük.',
  'A sore throat swells the nodes in the neck. A wound on the hand swells the ones in the armpit.': 'Torokfájásnál a nyaki csomók duzzadnak meg, a kéz sebénél a hónaljiak.',
  'Lymph vessels': 'Nyirokerek', 'The road to the lymph nodes': 'Út a nyirokcsomókhoz',
  'Fluid that seeps out of the blood into the tissue drains through these vessels, passes through the lymph nodes and flows back into the blood near the heart. The messenger cells travel this way.': 'A vérből a szövetekbe szivárgó folyadék ezeken az ereken át folyik el, áthalad a nyirokcsomókon, és a szív közelében visszajut a vérbe. A hírvivő sejtek is ezen az úton utaznak.',
  'Heart and blood vessels': 'Szív és vérerek', 'Everywhere within a minute': 'Egy perc alatt mindenhová',
  'The heart pumps the blood round the whole body about once a minute. That is how white blood cells, alarm signals and antibodies get from one end of the body to the other.': 'A szív nagyjából percenként egyszer körbehajtja a vért az egész testben. Így jutnak el a fehérvérsejtek, a vészjelek és az ellenanyagok a test egyik végéből a másikba.',
  'The thermostat in the brain': 'A hőszabályozó az agyban', 'Fever is made on purpose': 'A láz szándékos',
  'A small part of the brain sets the temperature of the body. When alarm signals reach it, it turns the setting up. In the heat germs multiply more slowly and the defenders work faster.': 'Az agy egy kis része állítja be a test hőmérsékletét. Ha vészjelek érik el, feljebb csavarja. A melegben a kórokozók lassabban szaporodnak, a védősejtek pedig gyorsabban dolgoznak.',
  'Tonsils': 'Mandulák', 'Guards at the entrance': 'Őrök a bejáratnál',
  'They are made of the same tissue as lymph nodes, and they sit right where air and food come in. So they meet new germs early, and that is why they so often swell and hurt.': 'Ugyanolyan szövetből állnak, mint a nyirokcsomók, és pont ott ülnek, ahol a levegő és az étel bejön. Így korán találkoznak az új kórokozókkal, és ezért duzzadnak meg és fájnak olyan gyakran.',
  // what happens: the virus, and the whole body
  'A virus has been breathed in': 'Belélegeztél egy vírust', 'Bacteria have been breathed in': 'Baktériumokat lélegeztél be',
  'Most of it is stuck in the mucus, and the tiny hairs are sweeping it away. But some viruses have reached the cells of the lining. A virus cannot multiply by itself: it has to get into a cell.': 'A nagy része beleragadt a nyálkába, és a csillók már söprik is kifelé. Néhány vírus azonban elérte a nyálkahártya sejtjeit. A vírus magától nem tud szaporodni: be kell jutnia egy sejtbe.',
  'Most of them are stuck in the mucus, and the tiny hairs are sweeping them away. But some have got through the lining. With room and food each of them divides about twice a day.': 'A többségük beleragadt a nyálkába, és a csillók már söprik is kifelé őket. Néhány azonban átjutott a nyálkahártyán. Ha van helyük és táplálékuk, mindegyik naponta nagyjából kétszer osztódik.',
  'The virus takes over cell after cell, and each of them turns out new viruses. The eaters catch the loose ones, but they cannot reach the ones inside the cells.': 'A vírus egyik sejtet a másik után foglalja el, és mindegyik új vírusokat ont. A falósejtek elkapják a szabadon lévőket, de a sejtekben megbújókhoz nem férnek hozzá.',
  'The virus is inside a cell': 'A vírus bejutott egy sejtbe', 'It has got into a cell of the lining, and makes the cell build new viruses. In there no eater and no antibody can reach it. The cell changes colour: it has been taken over.': 'Bejutott a nyálkahártya egyik sejtjébe, és azzal gyártatja az új vírusokat. Odabent sem falósejt, sem ellenanyag nem éri el. A sejt színt vált: a vírus elfoglalta.',
  'Killer T cells set off at once': 'Az ölő T-sejtek azonnal elindulnak', 'Killer T cells set off': 'Elindulnak az ölő T-sejtek',
  'The killer T cells that remember this virus do not need days to get ready. They leave for the airways at once.': 'Azoknak az ölő T-sejteknek, amelyek emlékeznek erre a vírusra, nem kellenek napok a felkészüléshez. Azonnal elindulnak a légutakba.',
  'Antibodies cannot get into a cell. So the lymph node also sends killer T cells: the dark blue ones. They find the cells the virus has taken over and destroy them, with the viruses inside.': 'Az ellenanyag nem jut be a sejtbe. Ezért a nyirokcsomó ölő T-sejteket is küld: ők a sötétkékek. Megkeresik a vírus által elfoglalt sejteket, és elpusztítják őket a bennük lévő vírusokkal együtt.',
  'A cell is given up': 'Egy sejtet fel kell áldozni', 'A killer T cell has destroyed a cell that was taken over. A piece of the lining is lost, but so is a virus factory. New cells grow in its place within days. A sore throat is partly this damage.': 'Egy ölő T-sejt elpusztított egy elfoglalt sejtet. A nyálkahártya egy darabja odavan, de vele egy vírusgyár is. Napokon belül új sejtek nőnek a helyére. A torokfájás részben ez a kár.',
  'A virus with antibodies on it cannot get into a cell any more, and the eaters swallow it easily. The ones already inside cells are left to the killer T cells.': 'Az ellenanyaggal borított vírus többé egyetlen sejtbe sem tud bejutni, és a falósejtek könnyen bekebelezik. A sejtekben megbújók az ölő T-sejtekre maradnak.',
  'Germs have been breathed in': 'Kórokozókat lélegeztél be', 'Germs got in through a wound': 'Kórokozók jutottak be egy seben át',
  'They came in with the air and landed on the lining of the airways. Look at it from close up to see what happens there.': 'A levegővel érkeztek, és a légutak nyálkahártyáján landoltak. Nézd meg közelről, mi történik ott!',
  'A splinter in the hand has broken the skin, and bacteria are in the tissue under it. Look at it from close up to see what happens there.': 'Egy szálka átszakította a kéz bőrét, és baktériumok jutottak az alatta lévő szövetbe. Nézd meg közelről, mi történik ott!',
  'The bone marrow sends reinforcements': 'A csontvelő erősítést küld',
  'Alarm signals from the fight travel in the blood: the yellow dots. The bone marrow answers by letting go of neutrophils by the billion: the pale dots. The blood takes them to the fight within a minute.': 'A harc vészjelei a vérrel utaznak: ezek a sárga pöttyök. A csontvelő válaszul milliárdszámra engedi ki a neutrofileket: ők a halvány pöttyök. A vér egy percen belül a harc helyszínére viszi őket.',
  'Fever: the brain turns the heat up': 'Láz: az agy feljebb csavarja a fűtést',
  'The alarm signals have reached the brain, and its thermostat sets the temperature of the whole body higher. In the heat germs multiply more slowly and the defenders work faster. Fever is part of the defence.': 'A vészjelek elérték az agyat, és a hőszabályozója magasabbra állítja az egész test hőmérsékletét. A melegben a kórokozók lassabban szaporodnak, a védősejtek pedig gyorsabban dolgoznak. A láz a védekezés része.',
  'A messenger travels to the nearest lymph node': 'Egy hírvivő a legközelebbi nyirokcsomóba utazik',
  'A messenger cell has taken a piece of the germ and carries it along a lymph vessel. From the throat the nearest lymph nodes are in the neck.': 'Egy hírvivő sejt letört egy darabot a kórokozóból, és egy nyirokéren viszi magával. A toroktól a legközelebbi nyirokcsomók a nyakon vannak.',
  'A messenger cell has taken a piece of the germ and carries it along a lymph vessel. From the hand the nearest lymph nodes are in the armpit.': 'Egy hírvivő sejt letört egy darabot a kórokozóból, és egy nyirokéren viszi magával. A kéztől a legközelebbi nyirokcsomók a hónaljban vannak.',
  'The lymph node swells': 'A nyirokcsomó megduzzad', 'In this node the cells that fit the germ are copying themselves, thousands of times over. That is why the node grows, and why it can hurt when you press it.': 'Ebben a csomóban a kórokozóra illő sejtek ezerszámra másolják önmagukat. Ettől nő meg a csomó, és ezért fájhat, ha megnyomod.',
  'Antibodies reach every part of the body': 'Az ellenanyagok a test minden részébe eljutnak',
  'From the lymph node they flow into the blood near the heart, and the heart pumps them everywhere. So they find the germ wherever it is, not only where the fight began.': 'A nyirokcsomóból a szív közelében a vérbe jutnak, a szív pedig mindenhová elpumpálja őket. Így bárhol megtalálják a kórokozót, nem csak ott, ahol a harc elkezdődött.',
  'The whole body remembers': 'Az egész test emlékezik',
  'Memory cells do not stay in one lymph node. They settle in lymph nodes all over the body and in the spleen: the dots with a gold ring. Whichever way the same germ comes in next time, it will be recognised.': 'Az emlékezősejtek nem maradnak egyetlen nyirokcsomóban. Az egész test nyirokcsomóiban és a lépben is megtelepednek: ők az aranygyűrűs pöttyök. Bárhol jön be legközelebb ugyanez a kórokozó, a test felismeri.',
  'A vaccine in the upper arm': 'Oltás a felkarba',
  'Harmless pieces of the germ go into the muscle. A messenger cell takes one to the lymph nodes in the armpit, and the body learns the shape with no germ to fight. The memory cells then spread through the whole body.': 'A kórokozó ártalmatlan darabjai az izomba kerülnek. Egy hírvivő sejt elvisz egyet a hónalji nyirokcsomókba, és a test megtanulja az alakot úgy, hogy nincs is mivel harcolnia. Az emlékezősejtek aztán az egész testben szétterjednek.',
  'Which story?': 'Melyik történetet nézzük?', 'One infection, a step at a time, from the first germ to the memory of it.': 'Egy fertőzés lépésről lépésre, az első kórokozótól az emlékéig.',
  'A splinter in the hand': 'Szálka a kézben', 'A virus breathed in': 'Belélegzett vírus',
  'And if the same virus comes back?': 'És ha ugyanaz a vírus visszatér?',
  'The first time it took days, with fever. Now memory cells are waiting: B cells and killer T cells. Breathe the same virus in once more and compare.': 'Először napokig tartott, lázzal. Most emlékezősejtek várnak: B-sejtek és ölő T-sejtek. Lélegezd be újra ugyanazt a vírust, és hasonlítsd össze!',
  'Breathe it in again': 'Lélegezd be újra',
  // tasks on the whole body, and with the virus
  'Where do the new ones come from?': 'Honnan jön az utánpótlás?',
  'This is the whole body, with the fight going on in the hand. Neutrophils pour out of the blood there, and each of them dies after a few germs: billions are used up in a day. Tap the place where new ones are made.': 'Ez az egész test, a harc a kézben folyik. Ott ömlenek ki a vérből a neutrofilek, és mindegyik elpusztul néhány kórokozó után: naponta milliárdok fogynak el. Koppints arra a helyre, ahol az újak készülnek!',
  'Yes, the bone marrow. Every blood cell is born in the soft inside of the bones. When alarm signals arrive with the blood, the marrow lets go of its reserve of neutrophils and makes new ones faster.': 'Igen, a csontvelő. Minden vérsejt a csontok puha belsejében születik. Amikor a vérrel megérkeznek a vészjelek, a csontvelő kiengedi a tartalék neutrofiljeit, és gyorsabban gyártja az újakat.',
  'Watch the yellow signals travel to the marrow, and the pale dots come back to the hand.': 'Figyeld, ahogy a sárga jelek a csontvelőbe utaznak, a halvány pöttyök pedig visszajönnek a kézhez!',
  'In the lymph nodes B and T cells wait and multiply. Neutrophils are not made there.': 'A nyirokcsomókban B- és T-sejtek várakoznak és sokasodnak. Neutrofil ott nem készül.',
  'The heart only pumps the blood, and the vessels only carry it. The cells in it are made somewhere else.': 'A szív csak pumpálja a vért, az erek csak szállítják. A benne lévő sejtek máshol készülnek.',
  'The spleen filters the blood. It does not make neutrophils.': 'A lép szűri a vért. Neutrofilt nem gyárt.',
  'The thymus is where T cells learn. Neutrophils are made somewhere else.': 'A csecsemőmirigyben a T-sejtek tanulnak. A neutrofilek máshol készülnek.',
  'The brain sets the fever, but it makes no blood cells.': 'Az agy állítja be a lázat, de vérsejtet nem gyárt.',
  'Not there. Follow the yellow alarm signals in the blood: where do they go?': 'Nem ott. Kövesd a sárga vészjeleket a vérben: hová tartanak?',
  'Which lymph nodes swell?': 'Melyik nyirokcsomó duzzad meg?',
  'Bacteria have been breathed in, and they are multiplying in the throat. The small violet beans are lymph nodes. Tap the ones that will swell.': 'Baktériumokat lélegeztél be, és a torokban szaporodnak. A kis lila babszemek a nyirokcsomók. Koppints azokra, amelyek meg fognak duzzadni!',
  'Yes, the nodes in the neck. Lymph from the nose and the throat drains to them, so that is where the messenger cells arrive and where the defenders multiply. That is why a doctor feels your neck when your throat is sore.': 'Igen, a nyaki csomók. Az orr és a torok nyirka hozzájuk folyik, ezért oda érkeznek a hírvivő sejtek, és ott sokasodnak a védősejtek. Ezért tapogatja meg az orvos a nyakadat, ha fáj a torkod.',
  'Watch the node on the left: it swells while the cells in it copy themselves.': 'Figyeld a bal oldali csomót: megduzzad, miközben a benne lévő sejtek másolják önmagukat.',
  'That is not a lymph node. The lymph nodes are the small violet beans. Look for the ones nearest to the throat.': 'Ez nem nyirokcsomó. A nyirokcsomók a kis lila babszemek. A torokhoz legközelebbieket keresd!',
  'The nodes in the armpit watch over the arm and the hand. The germs are in the throat: which nodes are nearest to it?': 'A hónalji csomók a karra és a kézre felügyelnek. A kórokozók a torokban vannak: melyik csomók vannak hozzá a legközelebb?',
  'The nodes in the groin watch over the legs. The germs are in the throat: which nodes are nearest to it?': 'A lágyéki csomók a lábakra felügyelnek. A kórokozók a torokban vannak: melyik csomók vannak hozzá a legközelebb?',
  'These watch over the belly. The germs are in the throat: which nodes are nearest to it?': 'Ezek a hasra felügyelnek. A kórokozók a torokban vannak: melyik csomók vannak hozzá a legközelebb?',
  'This is a killer T cell. It destroys cells that a virus has taken over. Against bacteria the weapon is antibodies: find the B cell that fits.': 'Ez egy ölő T-sejt. Olyan sejteket pusztít el, amelyeket egy vírus elfoglalt. A baktériumok ellen az ellenanyag a fegyver: keresd meg az illeszkedő B-sejtet!',
  'Where the virus hides': 'Ahol a vírus megbújik',
  'A virus has been breathed in. It is inside cells of the airways now, and antibodies cannot get into a cell. The messenger has brought a piece of the virus to the lymph node. Tap a cell of the kind that can deal with a cell the virus has taken over.': 'Belélegeztél egy vírust. Már a légutak sejtjeiben van, és az ellenanyag nem jut be a sejtbe. A hírvivő elhozta a vírus egy darabját a nyirokcsomóba. Koppints egy olyan fajta sejtre, amelyik el tud bánni a vírus által elfoglalt sejttel!',
  'Yes, a killer T cell: the dark blue ones. Killer T cells check the cells of the body one by one, and destroy those that show pieces of a virus on their surface, with the viruses inside them.': 'Igen, egy ölő T-sejt: ők a sötétkékek. Az ölő T-sejtek egyenként ellenőrzik a test sejtjeit, és elpusztítják azokat, amelyek a felszínükön egy vírus darabjait mutatják, a bennük lévő vírusokkal együtt.',
  'Watch: the killer T cells copy themselves first. In a few days they set off for the airways, and destroy the cells that have been taken over.': 'Figyeld: az ölő T-sejtek először másolják önmagukat. Néhány nap múlva elindulnak a légutakba, és elpusztítják az elfoglalt sejteket.',
  'A B cell makes antibodies. They catch the viruses that are loose, but they cannot get into a cell.': 'A B-sejt ellenanyagot gyárt. Az elkapja a szabadon lévő vírusokat, de a sejtbe nem jut be.',
  'A helper T cell gives the go-ahead to the others. It does not destroy anything itself.': 'A segítő T-sejt engedélyt ad a többieknek. Ő maga semmit sem pusztít el.',
  'That is the messenger. It has brought the news, but it does not fight.': 'Ez a hírvivő. Elhozta a hírt, de nem harcol.',
  'Look in the lymph node on the right. One kind of cell there has not come up yet.': 'Jobb oldalt, a nyirokcsomóban keresd! Van ott egy sejtfajta, amelyről eddig nem volt szó.',
  'Let germs in': 'Kórokozó be', 'Vaccine': 'Oltás', 'Let the green germ in': 'A zöld kórokozó beengedése', 'Let the purple germ in': 'A lila kórokozó beengedése',
  'Vaccine against the green germ': 'Oltás a zöld kórokozó ellen', 'Vaccine against the purple germ': 'Oltás a lila kórokozó ellen',
  'Run or stop time': 'Idő indítása vagy megállítása', 'Speed': 'Sebesség', 'Stop time': 'Idő megállítása', 'Run time': 'Idő indítása', 'Back to normal speed': 'Vissza a rendes sebességre', 'Three times faster': 'Háromszor gyorsabban',
  'Pink germ (a bacterium)': 'Rózsaszín kórokozó (baktérium)', 'It gets in through the wound': 'A seben át jut be', 'It is breathed in': 'Belégzéssel jut be', 'A vaccine against it': 'Oltás ellene', 'How many are in the body now': 'Ennyi van most a szervezetben', 'Wound': 'Seb', 'Lymph node': 'Nyirokcsomó',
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
  'Antibodies set off': 'Elindulnak az ellenanyagok', 'The copies have turned into antibody factories. Antibodies are loose catchers of exactly the right shape. The blood carries them to where the germs are.': 'A másolatok ellenanyaggyárrá alakultak. Az ellenanyagok szabadon úszó, pontosan megfelelő alakú fogók. A vér viszi őket oda, ahol a kórokozók vannak.',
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
  'That one is breathed in. This task is about the purple germ, which gets in through a wound.': 'Az belégzéssel jut be. Ez a feladat a lila kórokozóról szól, amely seben át jut be.',
  'The pieces are in. Now the body learns their shape just as with a real germ, but nothing divides. Wait for the memory cells: the gold rings in the lymph node.': 'Bent vannak a darabok. A test most ugyanúgy megtanulja az alakjukat, mint egy valódi kórokozónál, de semmi sem osztódik. Várd meg az emlékezősejteket: az aranygyűrűket a nyirokcsomóban!',
  'Memory cells for the purple germ are ready: look for the gold rings in the lymph node. Now test them. Let the purple germ in.': 'Elkészültek a lila kórokozó emlékezősejtjei: keresd az aranygyűrűket a nyirokcsomóban! Most próbáld ki őket. Engedd be a lila kórokozót!',
  'The purple germs are in. Watch the thermometer.': 'Bent vannak a lila kórokozók. Figyeld a hőmérőt!',
  'That is how your body defends itself': 'Így védekezik a tested',
  'Three lines: big eaters on the spot, quick help from the blood, and antibodies and killer T cells made to fit one germ. The whole body takes part: the bone marrow makes the cells, the blood carries them, the lymph nodes are where they get ready. The third line is slow the first time and fast ever after. That is immunity, and a vaccine gives it without the illness.': 'Három védvonal: a helyszínen lévő nagy falósejtek, a vérből érkező gyors segítség, valamint az egyetlen kórokozóra szabott ellenanyagok és ölő T-sejtek. Az egész test részt vesz benne: a csontvelő gyártja a sejteket, a vér szállítja őket, a nyirokcsomókban készülnek fel. A harmadik vonal első alkalommal lassú, utána mindig gyors. Ez az immunitás, és az oltás betegség nélkül adja meg.',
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

window.immuneFocus = { K, R, LIST, tap, select, release, showPlace, letIn, vaccinate, askStory, startStory, storyNext, storyAgain, endStory, startTasks, newBody, setScale, zoomTo,
  run(n, each) { for (let i = 0; i < (n || 1); i++) { L.step(1); if (!each || i % each === 0 || i === n - 1) K.layout(); } },
  state: () => ({ on: K.on, cur, story, tk, task: R.state(), need: K.el.dataset.need }) };
})();
