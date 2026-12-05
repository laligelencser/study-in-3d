/* States of matter with the model-first look (#matter; #matter-classic is the earlier page). The box of molecules fills the
   window. The heater is a knob under the box (drag it up to heat, down to cool, tap it to switch off), the thermometer sits on
   top of the box, and tapping a molecule follows that one and says what it is doing right now. The only text is one caption.
   Same model as the classic page: everything goes through window.matterLab (matter.js) and the kit in fxkit.js. */
(function () {
'use strict';
const M = window.matterLab, LAB = window.LAB, FX = window.FX, LANG = window.LANG;
const root = document.getElementById('matterApp');
if (!M || !LAB || !FX || !root) return;
const $ = s => root.querySelector(s);
const S = M.S, E = M.E, BW = M.box.BW, BH = M.box.BH, clamp = FX.clamp, esc = FX.esc;
const TR = s => (LANG ? LANG.t(s) : s);
const stage = $('#mStage'), canvas = $('#mGl'), hint = $('#mHint');
const HINT_OLD = 'Drag to turn · scroll or pinch to zoom', HINT_NEW = 'Drag to turn · tap a molecule to follow it';
const TIP = 'Drag up to heat, down to cool';
const BASE_Y = BH * 0.42, FOV_T = Math.tan((32 * Math.PI) / 360);     // where the camera of matter.js looks, and half its opening

if (LANG) LANG.add({
  'Heater: drag up to heat, down to cool': 'Főzőlap: húzd felfelé a melegítéshez, lefelé a hűtéshez',
  'Drag up to heat, down to cool': 'Felfelé húzva melegít, lefelé húzva hűt',
  'Drag to turn · tap a molecule to follow it': 'Húzd a forgatáshoz · koppints egy molekulára, hogy kövesd',
  'Heating curve': 'Melegítési görbe',
  // a molecule that was tapped
  'The molecule you picked': 'A kiválasztott molekula',
  'Shaking in its place': 'A helyén rezeg',
  'Its neighbours hold it with bonds, so it cannot leave its place. It can only shake, and the warmer the ice, the harder it shakes.': 'A szomszédai kötésekkel tartják, ezért nem tud elmozdulni a helyéről. Csak rezegni tud, és minél melegebb a jég, annál erősebben rezeg.',
  'Heat the box and see when it breaks free.': 'Melegítsd a dobozt, és figyeld meg, mikor szabadul ki!',
  'Sliding past its neighbours': 'Elcsúszik a szomszédai mellett',
  'It moves too fast for one neighbour to hold it for long. A bond breaks, the next neighbour catches it, and so it wanders through the water.': 'Túl gyorsan mozog ahhoz, hogy egy szomszédja sokáig megtartsa. Egy kötés felszakad, a következő szomszéd elkapja, és így vándorol a vízben.',
  'Keep heating and see if it is among the first to fly off.': 'Melegíts tovább, és figyeld meg, az elsők között repül-e ki!',
  'Flying free': 'Szabadon repül',
  'It is so fast that no neighbour can catch it. It flies in a straight line until it hits a wall or another molecule.': 'Olyan gyors, hogy egyetlen szomszédja sem tudja elkapni. Egyenes vonalban repül, amíg falnak vagy egy másik molekulának nem ütközik.',
  'Cool the box and watch the water catch it again.': 'Hűtsd le a dobozt, és nézd, ahogy a víz újra elkapja!',
  // what has just started in the box
  'Happening now': 'Most történik',
  'The ice is melting': 'Olvad a jég',
  'The thermometer has stopped at 0 °C. The heat now breaks the bonds that hold the molecules in their places, so none of it is left to make them faster.': 'A hőmérő megállt 0 °C-nál. A hő most azokat a kötéseket bontja fel, amelyek a molekulákat a helyükön tartják, így a gyorsításukra már nem jut belőle.',
  'The water is boiling': 'Forr a víz',
  'The thermometer has stopped again, at 100 °C. Now the heat tears molecules right out of the water, one by one. That takes much more heat than melting.': 'A hőmérő megint megállt, most 100 °C-nál. A hő most egyenként szakítja ki a molekulákat a vízből. Ehhez sokkal több hő kell, mint az olvadáshoz.',
  'The steam is turning back into water': 'A gőz visszaalakul vízzé',
  'Slow molecules that touch the water get caught by their neighbours again. The thermometer waits at 100 °C until all of them are back.': 'A lassú molekulákat, amelyek a vízhez érnek, újra elkapják a szomszédaik. A hőmérő 100 °C-on vár, amíg mind vissza nem kerül.',
  'The water is freezing': 'Fagy a víz',
  'The molecules are now slow enough for the bonds to hold them in one place. The pattern of ice builds itself again, starting at the bottom.': 'A molekulák már elég lassúak ahhoz, hogy a kötések egy helyben tartsák őket. A jég mintázata újra felépül, alulról kezdve.',
  // tasks
  'Melt the ice': 'Olvaszd meg a jeget!',
  'The box is full of cold ice. Push the knob under the box up to heat it, and keep heating until all the ice has turned into water.': 'A doboz tele van hideg jéggel. Told felfelé a doboz alatti gombot, hogy melegítsd, és melegíts addig, amíg az összes jég vízzé nem válik.',
  'All water. The heat made the molecules shake harder and harder, until they shook themselves out of their places. That is what melting is.': 'Csupa víz. A hőtől a molekulák egyre erősebben rezegtek, míg végül kirázódtak a helyükről. Ez az olvadás.',
  'That takes heat away, and the molecules shake even less. Push the knob up.': 'Így hőt vonsz el, és a molekulák még kevésbé rezegnek. Told felfelé a gombot!',
  '0 °C. The molecules at the edges break free first, because they have the fewest neighbours to hold them. Keep heating.': '0 °C. Először a széleken lévő molekulák szabadulnak ki, mert őket tartja a legkevesebb szomszéd. Melegíts tovább!',
  'Ice and water are waiting together at 0 °C. Switch the heater back on to melt the rest.': 'A jég és a víz együtt várakozik 0 °C-on. Kapcsold vissza a főzőlapot, hogy a maradék is megolvadjon!',
  'The ice is warming up. Its molecules shake harder, but the bonds still hold them in place.': 'A jég melegszik. A molekulái erősebben rezegnek, de a kötések még a helyükön tartják őket.',
  'The heater is off. Push the knob up.': 'A főzőlap ki van kapcsolva. Told felfelé a gombot!',
  'The thermometer stops': 'Megáll a hőmérő',
  'Heat the ice again, but this time watch the thermometer on top of the box. When about half of the ice has melted, tap the knob to switch the heater off.': 'Melegítsd újra a jeget, de most figyeld a hőmérőt a doboz tetején. Amikor a jég nagyjából fele megolvadt, koppints a gombra, hogy kikapcsold a főzőlapot.',
  'Half ice, half water, and still 0 °C. While ice melts, the heat goes into breaking bonds, not into making the molecules faster. That is why the thermometer stood still, and why the curve is flat there.': 'Fele jég, fele víz, és még mindig 0 °C. Amíg a jég olvad, a hő a kötések felbontására megy el, nem a molekulák gyorsítására. Ezért állt a hőmérő, és ezért vízszintes ott a görbe.',
  'The thermometer is climbing: the heat makes the molecules shake harder.': 'A hőmérő emelkedik: a hőtől a molekulák erősebben rezegnek.',
  'That takes heat away. Push the knob up to heat the ice.': 'Így hőt vonsz el. Told felfelé a gombot, hogy melegítsd a jeget!',
  'The thermometer has stopped at 0 °C, although the heater is still on. Keep heating until half of the ice is gone.': 'A hőmérő megállt 0 °C-nál, pedig a főzőlap még megy. Melegíts tovább, amíg a jég fele el nem fogy!',
  'Most of it is still ice. Heat it a little more.': 'A nagy része még jég. Melegítsd még egy kicsit!',
  'Cooling makes the water freeze again. Push the knob up.': 'A hűtéstől a víz újra megfagy. Told felfelé a gombot!',
  'About half ice, half water. Tap the knob now to switch it off.': 'Nagyjából fele jég, fele víz. Most koppints a gombra, hogy kikapcsold!',
  'Too much has melted. Pull the knob down: the water freezes again, still at 0 °C. Stop at about half.': 'Túl sok olvadt meg. Húzd lefelé a gombot: a víz újra megfagy, még mindig 0 °C-on. Állj meg nagyjából a felénél!',
  'It is freezing again: the molecules lock back into their places. Stop at about half.': 'Újra fagy: a molekulák visszakapaszkodnak a helyükre. Állj meg nagyjából a felénél!',
  'All the ice has melted, and only now does the thermometer climb again. Pull the knob down to cool the water back to 0 °C.': 'Az összes jég megolvadt, és a hőmérő csak most kezd újra emelkedni. Húzd lefelé a gombot, és hűtsd vissza a vizet 0 °C-ra!',
  'The water is cooling back toward 0 °C. Keep going until half of it has frozen.': 'A víz hűl vissza 0 °C felé. Folytasd, amíg a fele meg nem fagy!',
  'The first to escape': 'Az első szökevények',
  'The water is boiling at 100 °C, shown in slow motion. Most molecules are still in the water, but a few have already escaped. Tap one that has escaped.': 'A víz 100 °C-on forr, lassítva látod. A legtöbb molekula még a vízben van, de néhány már kiszökött. Koppints egy olyanra, amelyik kiszökött!',
  'Yes. It got enough energy to break every bond to its neighbours, and now it flies alone. In steam the molecules are far apart, which is why steam needs so much more room than water.': 'Igen. Annyi energiát kapott, hogy minden kötése felszakadt, amely a szomszédaihoz fűzte, és most egyedül repül. A gőzben a molekulák messze vannak egymástól, ezért kell a gőznek sokkal több hely, mint a víznek.',
  'This one is still in the water: its neighbours keep pulling it back. Look higher up, where molecules fly alone.': 'Ez még a vízben van: a szomszédai mindig visszahúzzák. Nézz feljebb, ahol a molekulák egyedül repülnek!',
  'Boil it all away': 'Forrald el az egészet!',
  'Now heat the water until every molecule has escaped into steam. Watch the thermometer and the curve: how long do they wait at 100 °C?': 'Most melegítsd a vizet addig, amíg minden molekula gőzzé nem válik. Figyeld a hőmérőt és a görbét: meddig várnak 100 °C-nál?',
  'All steam. Boiling took almost seven times as much heat as melting. To melt, a molecule only has to get out of its place. To boil, it has to break away from every neighbour.': 'Csupa gőz. A forráshoz majdnem hétszer annyi hő kellett, mint az olvadáshoz. Az olvadáshoz a molekulának csak a helyéről kell kimozdulnia. A forráshoz minden szomszédjától el kell szakadnia.',
  'Cooling slows the molecules down, and a slow molecule cannot escape. Push the knob up.': 'A hűtés lelassítja a molekulákat, a lassú molekula pedig nem tud kiszökni. Told felfelé a gombot!',
  'The thermometer waits at 100 °C. Every molecule that leaves needs enough energy to break all its bonds at once. Keep heating.': 'A hőmérő 100 °C-on vár. Minden távozó molekulának annyi energia kell, hogy az összes kötése egyszerre felszakadjon. Melegíts tovább!',
  'Water and steam are waiting together at 100 °C. Switch the heater back on to free the rest.': 'A víz és a gőz együtt várakozik 100 °C-on. Kapcsold vissza a főzőlapot, hogy a többi is kiszabaduljon!',
  'The water is getting hotter: its molecules slide past each other faster and faster.': 'A víz egyre forróbb: a molekulái egyre gyorsabban csúsznak el egymás mellett.',
  'And back to water': 'És vissza vízzé',
  'The box is full of steam. Pull the knob down to cool it, and keep cooling until all the steam has turned back into water.': 'A doboz tele van gőzzel. Húzd lefelé a gombot, hogy hűtsd, és hűtsd addig, amíg az összes gőz vissza nem alakul vízzé.',
  'All water again. Cooling took energy away, the molecules slowed down, and slow molecules get caught by their neighbours. Cool it further and the same happens again at 0 °C: the water locks into ice.': 'Újra csupa víz. A hűtés energiát vont el, a molekulák lelassultak, a lassú molekulákat pedig elkapják a szomszédaik. Ha tovább hűtöd, 0 °C-on ugyanez történik újra: a víz jéggé dermed.',
  'Heating makes the molecules even faster, and a fast molecule cannot be caught. Pull the knob down.': 'A melegítéstől a molekulák még gyorsabbak lesznek, a gyors molekulát pedig nem lehet elkapni. Húzd lefelé a gombot!',
  'At 100 °C the slowest molecules get caught by the water again. Each one gives back the heat it once took to escape. Keep cooling.': '100 °C-on a leglassabb molekulákat újra elkapja a víz. Mindegyik visszaadja azt a hőt, amelyet a kiszökéshez felvett. Hűtsd tovább!',
  'Steam and water are waiting together at 100 °C. Keep cooling to catch the rest.': 'A gőz és a víz együtt várakozik 100 °C-on. Hűtsd tovább, hogy a többit is elkapja a víz!',
  'The steam is cooling: its molecules fly more slowly.': 'A gőz hűl: a molekulái lassabban repülnek.',
  'The cooling is off. Pull the knob down.': 'A hűtés ki van kapcsolva. Húzd lefelé a gombot!',
  'That is how heat changes water': 'Így változtatja meg a hő a vizet',
  'Heat makes the molecules move. In ice they shake in their places, in water they slide past each other, in steam they fly free. And while bonds are breaking, the thermometer stands still.': 'A hőtől mozognak a molekulák. A jégben a helyükön rezegnek, a vízben elcsúsznak egymás mellett, a gőzben szabadon repülnek. Amíg pedig a kötések szakadnak, a hőmérő áll.',
  'Back to the box': 'Vissza a dobozhoz'
});

const K = FX.create({ name: 'matter', root, stage, toScreen: (p, out) => M.toScreen(p, out), active: () => LAB.active === 'matter' && M.ready() });
const A = { x: 0, y: 0, ok: false }, B = { x: 0, y: 0, ok: false };
const pt = () => ({ x: 0, y: 0, z: 0 });

// ------------------------------------------------------------------ points of the model that things hang on
// The box turns about its upright middle line. A point pushed toward the eye from that line stays in the middle of the screen,
// and pushed as far as the corners reach it is level with the lowest (or highest) thing you can see of the box.
const HP = pt(), HS = pt(), RP = pt(), RS = pt(), XP = pt(), MP = pt(), UP = pt();
const reach = () => { const c = M.cam; return (Math.abs(Math.sin(c.th)) + Math.abs(Math.cos(c.th))) * clamp(c.ph / 0.05, -1, 1); };
const along = (o, r, y) => { const c = M.cam; o.x = Math.sin(c.th) * r; o.y = y; o.z = Math.cos(c.th) * r; return o; };
const aside = (o, p, d) => { const c = M.cam; o.x = p.x + Math.cos(c.th) * d; o.y = p.y; o.z = p.z - Math.sin(c.th) * d; return o; };
const heatAt = () => along(HP, (BW + 0.4) * reach(), -0.4);            // the near edge of the heater: the knob hangs from it
const readAt = () => along(RP, 0, BH);                                 // the middle of the lid: the thermometer lies on it
const farTop = () => along(UP, -BW * reach(), BH);                     // the highest thing you can see of the box
// captions about the heater or the thermometer point a little to the right of them, so they always open on the same side
const heatSide = () => aside(HS, heatAt(), 1.5), readSide = () => aside(RS, readAt(), 1.6);
const sideAt = () => aside(XP, along(UP, 0, BH * 0.6), 6);             // beside the box, where a caption can wait
const molAt = i => () => (M.st[i] === 2 && !K.narrow ? sideAt() : M.pos(i, MP));

// ------------------------------------------------------------------ the heater: a knob under the box
const FLAME = '<svg class="f" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.6 2.2c.5 3.2 5.4 5.6 5.4 11a6 6 0 0 1-12 0c0-2.2 1-3.9 2.2-5 .1 1.9.9 3 2 3.2-.6-3 .3-6.6 2.4-9.2z"/></svg>';
const SNOW = '<svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.6 12 7l2.5-2.4M9.5 19.4 12 17l2.5 2.4"/></svg>';
const GRIP = '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7.5 9.5 12 5l4.5 4.5M7.5 14.5 12 19l4.5-4.5"/></svg>';
const travel = () => (K.narrow ? 20 : 28);                             // how far the knob slides each way (the track is shorter on a phone, see the styles)
const heat = document.createElement('div');
heat.className = 'mx-heat'; heat.tabIndex = 0; heat.dataset.mode = 'off';
heat.setAttribute('role', 'slider'); heat.setAttribute('aria-orientation', 'vertical');
heat.setAttribute('aria-label', 'Heater: drag up to heat, down to cool');
heat.setAttribute('aria-valuemin', '-100'); heat.setAttribute('aria-valuemax', '100'); heat.setAttribute('aria-valuenow', '0');
heat.innerHTML = `<span class="mx-end hot" aria-hidden="true">${FLAME}</span><span class="mx-end cold" aria-hidden="true">${SNOW}</span>
  <i class="mx-fill" aria-hidden="true"></i><span class="mx-knob" aria-hidden="true">${FLAME}${SNOW}${GRIP}</span><span class="mx-word"></span>`;
const read = document.createElement('div');
read.className = 'mx-read';
read.innerHTML = '<b data-noi18n></b><span></span><i class="mx-share" aria-hidden="true"><i class="ice"></i><i class="water"></i><i class="steam"></i></i>';
const own = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
own.setAttribute('class', 'fx-lead mx-lead'); own.setAttribute('aria-hidden', 'true');
own.innerHTML = '<path></path><circle r="4.5"></circle>';
for (const n of [own, heat, read]) K.el.insertBefore(n, K.cap);        // under the caption, so the caption is never written over
const heatIt = K.place(heat, heatAt, { dy: 62, hw: 30, hh: 54, pad: 60, need: 'heat' });
K.place(read, readAt, { hw: 62, pad: 30, keep: true });

let used = false, nudge = 0, drag = null;
const powerWord = p => (p < -60 ? 'strong cooling' : p < 0 ? 'cooling' : p <= 60 ? 'heating' : 'strong heating');
// the classic slider owns the number; a little play around the middle makes Off easy to find
function setPower(v) { const el = $('#mPower'); el.value = Math.abs(v) < 12 ? 0 : Math.round(v); el.dispatchEvent(new Event('input')); }
const touched = () => { used = true; S.touched = true; hint.classList.add('gone'); };
heat.addEventListener('pointerdown', e => {
  try { heat.setPointerCapture(e.pointerId); } catch (err) {}
  drag = { id: e.pointerId, y: e.clientY, p: S.power, far: 0 }; heat.classList.add('drag'); K.closeMenu();
});
heat.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dy = e.clientY - drag.y;
  drag.far = Math.max(drag.far, Math.abs(dy));
  if (drag.far < 4) return;
  touched(); setPower(clamp(drag.p - dy * (100 / travel()), -100, 100));   // the knob stays under the finger
});
const heatUp = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null; heat.classList.remove('drag');
  if (d.far >= 4 || e.type === 'pointercancel') return;
  if (S.power) { touched(); setPower(0); } else nudge = performance.now() + 2600;   // a tap switches it off; when it is off already, say how it works
};
heat.addEventListener('pointerup', heatUp); heat.addEventListener('pointercancel', heatUp);
heat.addEventListener('keydown', e => {
  const k = e.key, step = k === 'ArrowUp' || k === 'ArrowRight' ? 20 : k === 'ArrowDown' || k === 'ArrowLeft' ? -20 : 0;
  if (step) setPower(clamp(S.power + step, -100, 100));
  else if (k === 'Enter' || k === ' ' || k === '0') setPower(0);
  else if (k === 'Home') setPower(-100); else if (k === 'End') setPower(100);
  else return;
  e.preventDefault(); touched();
});
const wordEl = heat.lastElementChild, seenHeat = { p: NaN, word: null };
function drawHeat(now) {
  const p = S.power, word = p ? powerWord(p) : !used || now < nudge ? TIP : '';
  if (p !== seenHeat.p) {
    seenHeat.p = p; heat.dataset.mode = p > 0 ? 'hot' : p < 0 ? 'cold' : 'off';
    heat.style.setProperty('--p', (p / 100).toFixed(2)); heat.style.setProperty('--a', (Math.abs(p) / 100).toFixed(2));
    heat.setAttribute('aria-valuenow', String(p));
  }
  if (word !== seenHeat.word) { seenHeat.word = word; wordEl.textContent = word; heat.setAttribute('aria-valuetext', TR(p ? word : 'off')); }
}

// ------------------------------------------------------------------ the thermometer on the box
const seenRead = { deg: '', name: '', key: '' }, share = read.lastElementChild.children;
function drawRead() {
  const s = S.st, deg = Math.round(s.T) + ' °C', name = M.TITLE[M.phase()], key = Math.round(s.melt * 100) + ' ' + Math.round(s.boil * 100);
  if (deg !== seenRead.deg) read.children[0].textContent = seenRead.deg = deg;
  if (name !== seenRead.name) read.children[1].textContent = seenRead.name = name;
  if (key === seenRead.key) return;
  seenRead.key = key;
  share[0].style.width = ((1 - s.melt) * 100).toFixed(1) + '%'; share[1].style.width = ((s.melt - s.boil) * 100).toFixed(1) + '%'; share[2].style.width = (s.boil * 100).toFixed(1) + '%';
}

// The knob needs room under the heater, and on a phone the caption is docked at the bottom as well.
// So the whole model is lifted (the camera looks a little lower) until the knob fits, as long as the top of the box stays in view.
let lift = 0, fit = 1, tight = 0;
function makeRoom(h) {
  const half = K.narrow ? 42 : 50, top = K.narrow ? 24 : 44, room = 2 * half + 24;
  heatIt.dy = 12 + half; heatIt.pad = half + 10; heatIt.hh = half + 4;
  const at = heatAt(); M.toScreen(at, A); UP.x = at.x; UP.y = at.y + 1; UP.z = at.z; M.toScreen(UP, B);
  const unit = Math.max(6, A.y - B.y);                                 // one unit of height, in pixels
  const floor = !K.narrow ? h : !K.cap.hidden && K.box.placed ? K.box.y - 8 : h - 62;   // on a phone: above the caption, or above the corner buttons
  M.toScreen(farTop(), B);
  // on a phone a tall caption leaves too little height for the box and the knob: then the camera also steps back a little (see fitNow)
  const z = K.narrow && floor < h - 62 ? (M.cam.zoom * (A.y - B.y)) / Math.max(120, floor - top - room) : 0;
  tight = z > 1.08 ? 1.25 : z < 0.98 ? 0 : tight;                      // one step, so the model does not breathe with every line of text
  const more = Math.min((A.y + room - floor) / unit, Math.max(0, (B.y - top) / unit));
  lift += (clamp(lift + more, 0, 14) - lift) * 0.2; M.tgt.y = BASE_Y - lift;   // also in a task without the knob: the box should not jump between tasks
}

// ------------------------------------------------------------------ the one caption
// note: what the caption is about when it tells of a change of state; lead: the molecule the caption belongs to (or -1)
let who = -1, whoSt = -1, tour = -1, note = '', lead = -1, lastPhase = '', seen = {};
const CURVE = '<canvas class="mx-curve" aria-hidden="true"></canvas>';
const kitShow = K.show;
// tasks about the flat parts of the heating curve get the small curve in their caption
K.show = (html, at) => {
  const t = R.state();
  kitShow(t && !t.end && LIST[t.i].chart ? html.replace('<ol class="dots"', CURVE + '<ol class="dots"') : html, at);
};
function say(html, at, about) { note = about || ''; K.show(html, at); }
function drawCurve() {
  const c = K.cap.querySelector('.mx-curve');
  if (!c || K.cap.hidden) return;
  const w = c.clientWidth, h = c.clientHeight, r = Math.min(window.devicePixelRatio || 1, 2);
  if (!w) return;
  if (c._w !== w) { c._w = w; c.width = Math.round(w * r); c.height = Math.round(h * r); c._ctx = c.getContext('2d'); c._ctx.setTransform(r, 0, 0, r, 0, 0); }
  M.curve(c._ctx, w, h);
}

// a molecule that was tapped: what it is doing right now, and why
const MOL = [
  ['Shaking in its place', 'Its neighbours hold it with bonds, so it cannot leave its place. It can only shake, and the warmer the ice, the harder it shakes.', 'Heat the box and see when it breaks free.'],
  ['Sliding past its neighbours', 'It moves too fast for one neighbour to hold it for long. A bond breaks, the next neighbour catches it, and so it wanders through the water.', 'Keep heating and see if it is among the first to fly off.'],
  ['Flying free', 'It is so fast that no neighbour can catch it. It flies in a straight line until it hits a wall or another molecule.', 'Cool the box and watch the water catch it again.']
];
function capMol() {
  const m = MOL[whoSt = M.st[who]];
  say(`<p class="kicker">The molecule you picked</p><h2>${m[0]}</h2><p>${m[1]}</p><p class="note">${m[2]}</p>`, molAt(who));
}
function follow(i) { who = lead = i; M.follow(i, true); capMol(); }
function release() { who = lead = -1; note = ''; M.follow(0, false); K.hide(); }

// the first time something new starts in the box while the learner is heating or cooling, one caption says what it is
const NOTES = {
  melting: ['The ice is melting', 'The thermometer has stopped at 0 °C. The heat now breaks the bonds that hold the molecules in their places, so none of it is left to make them faster.', readSide, true],
  boiling: ['The water is boiling', 'The thermometer has stopped again, at 100 °C. Now the heat tears molecules right out of the water, one by one. That takes much more heat than melting.', readSide, true],
  condensing: ['The steam is turning back into water', 'Slow molecules that touch the water get caught by their neighbours again. The thermometer waits at 100 °C until all of them are back.', readSide, true],
  freezing: ['The water is freezing', 'The molecules are now slow enough for the bonds to hold them in one place. The pattern of ice builds itself again, starting at the bottom.', () => along(UP, 0, 0.6)]
};
function watchPhase() {
  const ph = M.phase();
  if (ph === lastPhase) return;
  lastPhase = ph;
  if (note) release();                                                  // what the caption told about is over
  const n = NOTES[ph];
  if (!n || seen[ph] || !S.power || tour >= 0 || R.state() || !K.cap.hidden) return;
  seen[ph] = true;
  say(`<p class="kicker">Happening now</p><h2>${n[0]}</h2><p>${n[1]}</p>${n[3] ? '<button type="button" class="fx-link" data-act="curve" aria-expanded="false">Heating curve</button>' : ''}`, n[2], ph);
}

// ------------------------------------------------------------------ Why? the tour of the classic page, one step at a time in the caption
// The tour points at the top corner of the ice that faces you (matter.js: 6 x 5 x 6 places, 1.2 apart), and follows the molecule nearest to it.
const CORNER = pt();
let hero = 0;
const heroAt = () => molAt(hero)();
const TOUR_AT = [() => CORNER, heatSide, readSide, heroAt, readSide, heroAt, heatSide];
function tourGo(i) {
  const n = M.TOUR.length, st = M.TOUR[tour = clamp(i, 0, n - 1)], c = M.cam;
  CORNER.x = Math.sin(c.th) < 0 ? -3 : 3; CORNER.y = 5.27; CORNER.z = Math.cos(c.th) < 0 ? -3 : 3;
  let best = 1e9;
  for (let k = 0; k < M.N; k++) { M.pos(k, MP); const d = (MP.x - CORNER.x) ** 2 + (MP.y - CORNER.y) ** 2 + (MP.z - CORNER.z) ** 2; if (d < best) { best = d; hero = k; } }
  M.tourGo(tour); M.follow(hero, st.follow);
  lead = st.follow ? hero : -1; K.unplace();
  say(`<p class="kicker">Step ${tour + 1} of ${n}</p><h2>${esc(st.title)}</h2><p>${esc(st.text)}</p>${tour === 4 ? CURVE : ''}
    <ol class="dots" aria-hidden="true">${M.TOUR.map((_, k) => `<li class="${k < tour ? 'done' : k === tour ? 'now' : ''}"></li>`).join('')}</ol>
    <div class="row"><button type="button" class="btn" data-act="prev" ${tour ? '' : 'disabled'}>Back</button>
    <button type="button" class="btn primary" data-act="next">${tour === n - 1 ? 'Start again' : 'Next step'}</button></div>`, TOUR_AT[tour]);
}
function startTour() { release(); hint.classList.add('gone'); K.setThread(true); tourGo(0); }
function endTour() {
  if (tour < 0) return;
  tour = -1; K.setThread(false); setPower(0); release();               // the tour switched the heater on, so it switches it off again
}

// ------------------------------------------------------------------ tasks: find out how it works by doing it on the model
// A task done with the heater is checked as the model runs. Its probe() says where the learner stands right now: true (done),
// ['hint', text] for a half-way state or ['bad', text] for a wrong try, each with the reason. They reach the caption through the
// kit's pick(): a hint is the step's gate, a wrong try its miss.
let told = null, toldKey = '', okAt = 0, acted = false, slowOn = false;
const OFF = ['hint', 'The heater is off. Push the knob up.'];
const heatStep = (ask, yes, anchor, probe) => ({ ask, yes, anchor, probe, ok: v => v === true, gate: () => (told && told[0] === 'hint' ? told[1] : ''), miss: () => told[1] });
const off = () => setPower(0);
const LIST = [
  { title: 'Melt the ice', need: 'heat', enter: () => { M.setTemp(-20); M.reset(); }, solved: off,
    steps: [heatStep('The box is full of cold ice. Push the knob under the box up to heat it, and keep heating until all the ice has turned into water.',
      'All water. The heat made the molecules shake harder and harder, until they shook themselves out of their places. That is what melting is.', heatSide,
      () => (S.st.melt >= 1 ? true : S.power < 0 ? ['bad', 'That takes heat away, and the molecules shake even less. Push the knob up.']
        : S.st.phase === 'melting' ? ['hint', S.power ? '0 °C. The molecules at the edges break free first, because they have the fewest neighbours to hold them. Keep heating.' : 'Ice and water are waiting together at 0 °C. Switch the heater back on to melt the rest.']
        : S.power ? ['hint', 'The ice is warming up. Its molecules shake harder, but the bonds still hold them in place.'] : OFF))] },
  { title: 'The thermometer stops', need: 'heat', chart: true, enter: () => { M.setTemp(-12); M.reset(); }, solved: off,
    steps: [heatStep('Heat the ice again, but this time watch the thermometer on top of the box. When about half of the ice has melted, tap the knob to switch the heater off.',
      'Half ice, half water, and still 0 °C. While ice melts, the heat goes into breaking bonds, not into making the molecules faster. That is why the thermometer stood still, and why the curve is flat there.', readSide,
      () => {
        const m = S.st.melt, p = S.power;
        if (m >= 1) return ['hint', p < 0 ? 'The water is cooling back toward 0 °C. Keep going until half of it has frozen.' : 'All the ice has melted, and only now does the thermometer climb again. Pull the knob down to cool the water back to 0 °C.'];
        if (m >= 0.72) return ['hint', p < 0 ? 'It is freezing again: the molecules lock back into their places. Stop at about half.' : 'Too much has melted. Pull the knob down: the water freezes again, still at 0 °C. Stop at about half.'];
        if (m > 0.28) return p ? ['hint', 'About half ice, half water. Tap the knob now to switch it off.'] : true;
        if (m > 0) return ['hint', p > 0 ? 'The thermometer has stopped at 0 °C, although the heater is still on. Keep heating until half of the ice is gone.' : p < 0 ? 'Cooling makes the water freeze again. Push the knob up.' : 'Most of it is still ice. Heat it a little more.'];
        return p > 0 ? ['hint', 'The thermometer is climbing: the heat makes the molecules shake harder.'] : p < 0 ? ['bad', 'That takes heat away. Push the knob up to heat the ice.'] : OFF;
      })] },
  { title: 'The first to escape', need: 'pick', slow: true, enter: () => { M.setEnergy(E.E3 + 0.12 * (E.E4 - E.E3)); off(); },
    steps: [{ tap: true, ok: i => M.st[i] === 2,
      ask: 'The water is boiling at 100 °C, shown in slow motion. Most molecules are still in the water, but a few have already escaped. Tap one that has escaped.',
      yes: 'Yes. It got enough energy to break every bond to its neighbours, and now it flies alone. In steam the molecules are far apart, which is why steam needs so much more room than water.',
      miss: () => 'This one is still in the water: its neighbours keep pulling it back. Look higher up, where molecules fly alone.' }] },
  { title: 'Boil it all away', need: 'heat', chart: true, enter: () => M.setTemp(85), solved: off,
    steps: [heatStep('Now heat the water until every molecule has escaped into steam. Watch the thermometer and the curve: how long do they wait at 100 °C?',
      'All steam. Boiling took almost seven times as much heat as melting. To melt, a molecule only has to get out of its place. To boil, it has to break away from every neighbour.', readSide,
      () => (S.st.boil >= 1 ? true : S.power < 0 ? ['bad', 'Cooling slows the molecules down, and a slow molecule cannot escape. Push the knob up.']
        : S.st.phase === 'boiling' ? ['hint', S.power ? 'The thermometer waits at 100 °C. Every molecule that leaves needs enough energy to break all its bonds at once. Keep heating.' : 'Water and steam are waiting together at 100 °C. Switch the heater back on to free the rest.']
        : S.power ? ['hint', 'The water is getting hotter: its molecules slide past each other faster and faster.'] : OFF))] },
  { title: 'And back to water', need: 'heat', enter: () => M.setTemp(112), solved: off,
    steps: [heatStep('The box is full of steam. Pull the knob down to cool it, and keep cooling until all the steam has turned back into water.',
      'All water again. Cooling took energy away, the molecules slowed down, and slow molecules get caught by their neighbours. Cool it further and the same happens again at 0 °C: the water locks into ice.', heatSide,
      () => (S.st.boil <= 0 ? true : S.power > 0 ? ['bad', 'Heating makes the molecules even faster, and a fast molecule cannot be caught. Pull the knob down.']
        : S.st.phase === 'boiling' ? ['hint', S.power ? 'At 100 °C the slowest molecules get caught by the water again. Each one gives back the heat it once took to escape. Keep cooling.' : 'Steam and water are waiting together at 100 °C. Keep cooling to catch the rest.']
        : S.power ? ['hint', 'The steam is cooling: its molecules fly more slowly.'] : ['hint', 'The cooling is off. Pull the knob down.']))] }
];
const R = K.tasks({
  list: LIST, endTitle: 'That is how heat changes water', backLabel: 'Back to the box',
  endText: 'Heat makes the molecules move. In ice they shake in their places, in water they slide past each other, in steam they fly free. And while bonds are breaking, the thermometer stands still.',
  enter(T) {
    told = null; toldKey = ''; okAt = 0; acted = false; lead = -1; M.follow(0, false);
    if (T.slow && !S.slow) { $('#mSlow').click(); slowOn = true; }
  },
  leave() { if (slowOn && S.slow) $('#mSlow').click(); slowOn = false; lead = -1; M.follow(0, false); },
  finish: off, end: off
});
function startTasks() { endTour(); release(); hint.classList.add('gone'); R.start(); }
function taskWatch(now) {
  const t = R.state();
  if (!t || t.solved || t.end) return;
  const st = LIST[t.i].steps[t.s];
  if (!st.probe) return;
  if (S.power) acted = true;                                            // nothing is said before the learner has tried something
  if (!acted) return;
  const r = st.probe();
  if (r === true) {
    if (!okAt) okAt = now;
    if (now - okAt > 700) { told = null; R.pick(true); }
    return;
  }
  okAt = 0;
  if (r[1] === toldKey) return;
  toldKey = r[1]; told = r; R.pick(false);
}
// a tap on a molecule answers a task that asks for one; the answer appears next to what was tapped
function taskTap(i) {
  const t = R.state(), st = LIST[t.i].steps[t.s];
  if (!st.tap || t.solved || t.end || i < 0) return;
  lead = i; M.follow(i, true); R.setAnchor(molAt(i)); R.pick(i);
}

// ------------------------------------------------------------------ taps on the model
function tap(x, y, slop) {
  K.closeMenu();
  const i = M.pick(x, y, slop);
  if (R.state()) { taskTap(i); return; }
  if (tour >= 0) return;
  if (i < 0 || i === who) release(); else follow(i);
}
const canPick = () => { const t = R.state(); return K.on && tour < 0 && (!t || (!t.end && !t.solved && !!LIST[t.i].steps[t.s].tap)); };
let down = null;
canvas.addEventListener('pointerdown', e => { down = e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0 } : null; });   // a second finger is a pinch
canvas.addEventListener('pointermove', e => {
  if (down && e.pointerId === down.id) { down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y)); return; }
  if (e.pointerType !== 'mouse' || e.buttons || !K.on || !M.ready()) return;
  const r = canvas.getBoundingClientRect();
  canvas.classList.toggle('pointing', canPick() && M.pick(e.clientX - r.left, e.clientY - r.top, 0) >= 0);
});
canvas.addEventListener('pointerup', e => {
  const d = down; down = null;
  if (!d || e.pointerId !== d.id || d.far > 6 || e.timeStamp - d.t > 600 || !K.on || !M.ready()) return;
  const r = canvas.getBoundingClientRect();
  tap(e.clientX - r.left, e.clientY - r.top, e.pointerType === 'mouse' ? 0 : 14);
});
canvas.addEventListener('pointercancel', () => { down = null; });

// ------------------------------------------------------------------ caption buttons, corner buttons, menu
K.onAct((act, b) => {
  if (act === 'close') { if (tour >= 0) endTour(); else release(); return true; }
  if (act === 'prev') tourGo(tour - 1);
  else if (act === 'next') tourGo(tour === M.TOUR.length - 1 ? 0 : tour + 1);
  else if (act === 'curve') {
    const c = K.cap.querySelector('.mx-curve');
    if (c) c.remove(); else b.insertAdjacentHTML('beforebegin', CURVE);
    b.setAttribute('aria-expanded', String(!c));
  }
});
K.escape = () => { if (tour >= 0) endTour(); else if (who >= 0 || note) release(); else return false; return true; };
K.go([{ label: 'Why?', click: startTour }, { label: 'Tasks', primary: true, click: startTasks }]);
K.menu([
  ['Bonds', () => S.bonds, () => $('#mBonds').click()],
  ['Slow motion', () => S.slow, () => $('#mSlow').click()],
  // not a switch: it puts the box back to how it was at the start, and ends whatever was running
  ['Start again as ice', () => false, () => { if (R.state()) R.end(); endTour(); release(); $('#mReset').click(); K.closeMenu(); }]
]);

// ------------------------------------------------------------------ every frame
K.frame((now, w, h) => {
  makeRoom(h); drawHeat(now); drawRead(); watchPhase();
  if (who >= 0 && M.st[who] !== whoSt) capMol();                        // the molecule being followed has just changed what it does
  taskWatch(now); drawCurve();
  // the default distance follows the shape of the window until the learner zooms
  const f = fitNow();
  if (Math.abs(f - fit) > 0.01) { if (M.cam.tzoom === fit) M.cam.tzoom = f; fit = f; }
  // the line to a molecule in the steam (see molAt)
  const free = lead >= 0 && !K.cap.hidden && !K.narrow && K.box.placed && M.st[lead] === 2;
  K.el.classList.toggle('mx-free', free);
  if (free) M.toScreen(M.pos(lead, MP), A);
  if (!free || !A.ok) { own.style.display = 'none'; return; }
  const bx = K.box, ex = A.x < bx.x + bx.w / 2 ? bx.x : bx.x + bx.w, ey = clamp(A.y, bx.y + 22, bx.y + bx.h - 22);
  own.style.display = 'block';
  own.firstElementChild.setAttribute('d', `M${A.x.toFixed(1)} ${A.y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`);
  own.lastElementChild.setAttribute('cx', A.x.toFixed(1)); own.lastElementChild.setAttribute('cy', A.y.toFixed(1));
});

// ------------------------------------------------------------------ switching the look on and off
// a little further back than the classic page, so the knob and the thermometer have room under and over the box
const fitNow = () => clamp(Math.max(8.5 / (FOV_T * M.cam.dist), tight), 1, 1.6);
let newHint = false;
function enter() {
  if (!M.ready()) { setTimeout(() => { if (LAB.focus && LAB.active === 'matter') enter(); }, 120); return; }
  if (K.on) return;
  K.enter();
  if (S.mode !== 'explore') M.setMode('explore');
  who = lead = tour = -1; note = ''; used = false; seen = {}; lastPhase = M.phase(); lift = tight = 0;
  M.follow(0, false);
  fit = fitNow();
  if (M.cam.tzoom === 1) M.cam.tzoom = fit;
  if (!S.touched) { hint.textContent = HINT_NEW; newHint = true; }
}
function leave() {
  if (!K.on) return;
  if (tour >= 0) endTour();
  K.leave(); release();
  K.el.classList.remove('mx-free'); canvas.classList.remove('pointing');
  lift = 0; M.tgt.y = BASE_Y;
  if (M.cam.tzoom === fit) M.cam.tzoom = 1;
  if (newHint) { hint.textContent = HINT_OLD; newHint = false; }
  if (!S.touched) hint.classList.remove('gone');
}
LAB.look.matter = v => (v ? enter() : leave());
if (LAB.active === 'matter') LAB.look.matter(LAB.focus);

window.matterFocus = { K, tasks: R, LIST, tap, follow, release, setPower, startTour, endTour, tourGo, startTasks, heatAt, readAt,
  run(n, each) { for (let i = 0; i < (n || 1); i++) { M.step(); if (!each || i % each === 0 || i === n - 1) K.layout(); } },
  state: () => ({ on: K.on, who, lead, tour, note, lift, used, fit }) };
})();
