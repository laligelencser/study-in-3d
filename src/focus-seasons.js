/* The seasons with the model-first look (#seasons; #seasons-classic is the earlier page). The Earth fills the window and what you can
   change sits on it: the tip of the red axis is dragged to change the tilt, the date hangs under the Earth (in the whole-orbit view the
   Earth itself is dragged along its orbit), and a tap on the globe moves the pin. The one caption is tied to the circle the pin travels
   in a day, because that circle is what every number in it is about. Same model as the classic page: everything goes through
   window.earthLab (seasons.js) and the shared kit (fxkit.js). */
(function () {
'use strict';
const E = window.earthLab, LAB = window.LAB, FX = window.FX, THREE = window.THREE, LANG = window.LANG;
if (!E || !LAB || !FX || !THREE) return;
const root = document.getElementById('earthApp'), stage = document.getElementById('eStage'), canvas = document.getElementById('eGl');
const S = E.S, DEG = Math.PI / 180, REAL = E.REAL_TILT, AMS = 1, TIP = 1.74;
const clamp = FX.clamp, esc = FX.esc;
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ------------------------------------------------------------------ Hungarian for the texts of this look
if (LANG) LANG.add({
  'Drag to tilt the axis': 'Húzd, és megdöntöd a tengelyt', 'Previous day': 'Előző nap', 'Next day': 'Következő nap',
  'Drag to change the date': 'Húzd a dátum változtatásához', 'Drag the Earth along its orbit': 'Húzd a Földet a pályája mentén',
  'no daylight': 'nincs nappal', 'Tromsø': 'Tromsø', 'Budapest': 'Budapest', 'Sydney': 'Sydney', 'Ushuaia': 'Ushuaia',
  'Daylight': 'Nappal hossza', 'Sun at midday': 'A Nap délben', 'Warmth (model)': 'Hőmérséklet (modell)',
  'Daylight here through the year': 'A nappal hossza itt az év során',
  'The Sun does not set here today. The whole circle through the pin stays in the light.': 'Itt ma nem nyugszik le a Nap. A jelölőn átmenő kör végig fényben marad.',
  'The Sun does not rise here today. The whole circle through the pin stays in the dark.': 'Itt ma nem kel fel a Nap. A jelölőn átmenő kör végig sötétben marad.',
  'Near the equator half of the circle is always in the light. The day is about 12 hours long all year.': 'Az Egyenlítő közelében a kör fele mindig fényben van. A nappal egész évben körülbelül 12 órás.',
  'This half of the Earth leans toward the Sun now. More than half of the circle is in the light: long days and a high Sun.': 'A Földnek ez a fele most a Nap felé dől. A kör több mint fele fényben van: hosszú a nappal, és magasan jár a Nap.',
  'This half of the Earth leans away from the Sun now. More than half of the circle is in the dark: short days and a low Sun.': 'A Földnek ez a fele most elfordul a Naptól. A kör több mint fele sötétben van: rövid a nappal, és alacsonyan jár a Nap.',
  'Many people think summer comes when the Earth is closer to the Sun. Look at the distance under the date: it is closest in early January, in the middle of the northern winter.': 'Sokan azt hiszik, akkor van nyár, amikor a Föld közelebb van a Naphoz. Nézd meg a távolságot a dátum alatt: január elején van a legközelebb, az északi tél közepén.',
  'Drag the tip of the red axis upright. Day length stops changing and the seasons disappear. Then try a bigger tilt and see what happens to an Amsterdam winter.': 'Húzd a piros tengely csúcsát függőlegesre! A nappalok hossza többé nem változik, és eltűnnek az évszakok. Aztán próbálj ki nagyobb dőlést, és nézd meg, mi történik az amszterdami téllel.',
  'Back to the Earth': 'Vissza a Földhöz',
  'That is why there are seasons': 'Ezért vannak évszakok',
  'The Earth leans, and the lean always points the same way. So each half gets its turn to lean toward the Sun: long days and a high Sun make summer. How far away the Sun is does not matter.': 'A Föld tengelye ferde, és mindig ugyanarra mutat. Így mindkét félgömb sorra kerül, hogy a Nap felé dőljön: a hosszú nappalok és a magasan járó Nap hozzák a nyarat. Az, hogy milyen messze van a Nap, nem számít.',
  'The pin stays where it is in this task. Change the date under the Earth.': 'Ebben a feladatban a jelölő a helyén marad. A Föld alatti dátumot állítsd!',
  'The pin stays where it is in this task. Drag the Earth along its orbit.': 'Ebben a feladatban a jelölő a helyén marad. A Földet húzd a pályája mentén!',
  'The longest day': 'A leghosszabb nappal',
  'The pin is on Amsterdam. The number on it tells how long the day is there. Change the date under the Earth until the day in Amsterdam is as long as it can get.': 'A jelölő Amszterdamon áll. A rajta lévő szám azt mutatja, milyen hosszú ott a nappal. Állítsd a Föld alatti dátumot addig, amíg Amszterdamban a lehető leghosszabb nem lesz a nappal!',
  'Not yet. From this date on the days in Amsterdam are still getting longer. Go on to a later date.': 'Még nem. Ettől a naptól Amszterdamban még hosszabbodnak a nappalok. Menj tovább egy későbbi dátumra!',
  'Not yet. From this date on the days in Amsterdam are getting shorter. Go back to an earlier date.': 'Még nem. Ettől a naptól Amszterdamban már rövidülnek a nappalok. Menj vissza egy korábbi dátumra!',
  'Look at the circle through Amsterdam: most of it is yellow. The north leans toward the Sun, so Amsterdam spends most of each spin in the light.': 'Nézd meg az Amszterdamon átmenő kört: a nagy része sárga. Észak a Nap felé dől, ezért Amszterdam minden fordulat nagy részét fényben tölti.',
  'The other half': 'A másik félgömb',
  'It is 21 June, the longest day in Amsterdam. Somewhere else it is the middle of winter today. Tap the globe to put the pin there.': 'Június 21. van, Amszterdamban ez a leghosszabb nappal. Máshol viszont ma a tél közepe van. Koppints a földgömbre, és tedd oda a jelölőt!',
  'Yes. The southern half leans away from the Sun now. More than half of the circle through the pin is in the dark: a short day and a low Sun, so it is winter.': 'Igen. A déli félgömb most elfordul a Naptól. A jelölőn átmenő kör több mint fele sötétben van: rövid a nappal, alacsonyan jár a Nap, vagyis tél van.',
  'When one half has summer, the other half has winter. In half a year they swap.': 'Amikor az egyik félgömbön nyár van, a másikon tél. Fél év múlva helyet cserélnek.',
  'That place is in the northern half too. The whole northern half leans toward the Sun now, so it has summer as well.': 'Ez a hely is az északi félgömbön van. Most az egész északi félgömb a Nap felé dől, ezért ott is nyár van.',
  'Near the equator the day is about 12 hours all year, so there is hardly any summer or winter. Look further away from the equator.': 'Az Egyenlítő közelében egész évben nagyjából 12 órás a nappal, ezért ott alig van nyár vagy tél. Keress távolabb az Egyenlítőtől!',
  'The Sun that does not set': 'A Nap, amely nem nyugszik le',
  'It is still 21 June. The circle through the pin is the path of that place in one day: yellow in sunlight, dark blue at night. Put the pin where the Sun does not set at all today.': 'Még mindig június 21. van. A jelölőn átmenő kör az az út, amelyet a hely egy nap alatt megtesz: napfényben sárga, éjszaka sötétkék. Tedd a jelölőt oda, ahol ma egyáltalán nem nyugszik le a Nap!',
  'Here the Sun does not rise at all today: the whole circle is in the dark. Try the other end of the Earth.': 'Itt ma fel sem kel a Nap: az egész kör sötétben van. Próbáld a Föld másik végén!',
  'This half leans away from the Sun now, so the days here are short. Look in the half that leans toward the Sun.': 'Ez a félgömb most elfordul a Naptól, ezért itt rövidek a nappalok. Azon a félgömbön keress, amelyik a Nap felé dől!',
  'Not yet. Part of this circle is still dark, so the Sun does set here. Go further north.': 'Még nem. Ennek a körnek egy része még sötét, vagyis itt lenyugszik a Nap. Menj északabbra!',
  'Equal day and night': 'Egyforma nappal és éjszaka',
  'Find a date when day and night are the same length in Amsterdam. Watch the circle through the pin: half of it should be yellow and half dark.': 'Keress olyan dátumot, amikor Amszterdamban egyforma hosszú a nappal és az éjszaka! Figyeld a jelölőn átmenő kört: a fele legyen sárga, a fele sötét.',
  'Not yet. More than half of the circle is yellow: the north still leans toward the Sun.': 'Még nem. A kör több mint fele sárga: észak még a Nap felé dől.',
  'Not yet. More than half of the circle is dark: the north still leans away from the Sun.': 'Még nem. A kör több mint fele sötét: észak még elfordul a Naptól.',
  'This is an equinox. Neither half leans toward the Sun, so day and night are about 12 hours each, here and everywhere else on Earth.': 'Ez a napéjegyenlőség. Egyik félgömb sem dől a Nap felé, ezért a nappal és az éjszaka körülbelül 12-12 órás, itt és a Földön mindenütt.',
  'It happens twice a year, around 20 March and 22 September.': 'Évente kétszer fordul elő, március 20. és szeptember 22. körül.',
  'Is the Sun closer in summer?': 'Nyáron közelebb van a Nap?',
  'Many people think it is summer when the Earth is closest to the Sun. Check it. Drag the Earth along its orbit to the place where the distance under the date is smallest.': 'Sokan azt hiszik, akkor van nyár, amikor a Föld a legközelebb van a Naphoz. Nézz utána! Húzd a Földet a pályája mentén oda, ahol a dátum alatti távolság a legkisebb.',
  'This is about as far from the Sun as the Earth gets. And the pin says summer. Now look for the closest point.': 'Ennél távolabb nemigen kerül a Föld a Naptól. A jelölő mégis nyarat mutat. Most keresd meg a legközelebbi pontot!',
  'Not yet. Watch the distance under the date while you drag. Go on as long as it gets smaller.': 'Még nem. Húzás közben figyeld a dátum alatti távolságot. Addig menj, amíg csökken!',
  'This is as close as the Earth gets, in early January. And the pin says winter: Amsterdam has its shortest days.': 'Ennél közelebb nem kerül a Föld a Naphoz: ez január eleje. A jelölő mégis telet mutat: Amszterdamban most a legrövidebbek a nappalok.',
  'So distance is not what makes summer. It changes by only about 3 percent over the year. And the whole Earth is closer at once, yet the south has summer while the north has winter.': 'Tehát nem a távolságtól lesz nyár. Az év során csak nagyjából 3 százalékot változik. Ráadásul az egész Föld egyszerre kerül közelebb, mégis délen nyár van, északon pedig tél.',
  'Switch the seasons off': 'Kapcsold ki az évszakokat!',
  'Now make the seasons go away. Change the model so that the day in Amsterdam is just as long in June as in December.': 'Most tüntesd el az évszakokat! Változtasd meg úgy a modellt, hogy Amszterdamban júniusban ugyanolyan hosszú legyen a nappal, mint decemberben.',
  'The date only moves the Earth along its orbit, and the seasons stay. Try the red axis: drag its tip.': 'A dátum csak a pályája mentén viszi tovább a Földet, az évszakok megmaradnak. Próbáld a piros tengelyt: húzd a csúcsát!',
  'That is more lean, not less. Now summer days are even longer and winter days even shorter. Try the other way.': 'Ez több dőlés, nem kevesebb. Így a nyári nappalok még hosszabbak, a téliek még rövidebbek. Próbáld a másik irányba!',
  'Not yet. While the axis leans at all, the north still leans toward the Sun in June. Stand it up straight, along the dashed line.': 'Még nem. Amíg a tengely egy kicsit is dől, észak júniusban a Nap felé dől. Állítsd teljesen egyenesre, a szaggatott vonal mentén!',
  'Moving the pin only shows another place. The seasons are still there.': 'A jelölő áthelyezése csak egy másik helyet mutat. Az évszakok megmaradnak.',
  'The year is running now. Watch the number on the pin: it stays at 12 hours, month after month.': 'Most telik az év. Figyeld a jelölőn lévő számot: hónapról hónapra 12 óra marad.'
}, [
  [/^(\d+) h (\d+) min$/, m => m[1] + ' óra ' + m[2] + ' perc'],
  [/^([\d.]+) million km from the Sun$/, m => m[1].replace('.', ',') + ' millió km-re a Naptól'],
  [/^(\d+)°([NS]), (\d+)°([EW])$/, m => m[1] + '°' + (m[2] === 'N' ? 'É' : 'D') + ', ' + m[3] + '°' + (m[4] === 'E' ? 'K' : 'Ny')]
]);

// ------------------------------------------------------------------ where things are, in the scene and on the screen
let T = null, upLine = null;                      // the scene's camera, Earth and pin (once the model has started); the "no tilt" line
const V3 = () => new THREE.Vector3();
const P = { earth: V3(), tip: V3(), up: V3(), pin: V3(), under: V3(), edge: V3(), dist: V3(), sun: new THREE.Vector3(0, -1.7, 0) };
const vs = V3(), va = V3(), vb = V3(), right = V3(), upv = V3(), axis = V3();
const A = { x: 0, y: 0, ok: false }, B = { x: 0, y: 0, ok: false }, C = { x: 0, y: 0, ok: false };
let pinSeen = false, edgeSide = 1, dateUp = false;
function toScreen(p, out) {
  vs.set(p.x, p.y, p.z).project(T.camera);
  out.x = (vs.x * 0.5 + 0.5) * stage.clientWidth; out.y = (-vs.y * 0.5 + 0.5) * stage.clientHeight; out.ok = vs.z < 1;
  return out;
}
function geometry() {
  const e = T.earth.position, sc = T.earth.scale.x, t = S.tilt * DEG, cam = T.camera;
  right.set(1, 0, 0).applyQuaternion(cam.quaternion); upv.set(0, 1, 0).applyQuaternion(cam.quaternion);
  axis.set(0, Math.cos(t), -Math.sin(t));                       // the axis leans toward -z (seasons.js)
  P.earth.copy(e);
  P.tip.copy(axis).multiplyScalar(TIP * sc).add(e);
  P.up.set(0, TIP * sc, 0).add(e);
  P.under.copy(upv).multiplyScalar(-1.97 * sc).add(e);           // just below the south end of the axis, whichever way the camera looks
  // on the near side of the orbit the Earth is at the bottom of the window: there the date goes above it
  const low = stage.clientHeight - toScreen(P.under, A).y;
  if (S.view !== 'orbit' || low > 92) dateUp = false; else if (low < 64) dateUp = true;
  if (dateUp) P.under.copy(upv).multiplyScalar(2.25 * sc).add(e);
  // on a phone the date is wider than the far view has room for beside the small Earth: there it sits under the whole orbit
  if (S.view === 'orbit' && K.narrow) { const r = e.length(); P.under.set(cam.position.x, 0, cam.position.z).normalize().multiplyScalar(r).addScaledVector(upv, -0.32 * r); }
  P.pin.copy(T.pin.position).applyQuaternion(T.spinG.quaternion).applyQuaternion(T.tiltG.quaternion);
  // while the pin is round the back, its chip waits at the edge of the globe, at the point nearest to it
  const back = va.copy(cam.position).sub(e).normalize().dot(P.pin.normalize());
  pinSeen = back > 0.05;
  if (!pinSeen) P.pin.addScaledVector(va, -back).normalize();
  P.pin.multiplyScalar(1.012 * sc).add(e);
  // The caption is tied to the pin's daily circle where it meets the edge of the globe, on the side away from the Sun. The pin itself
  // goes round once every few seconds, and a caption that chased it could not be read.
  const sun = va.copy(e).multiplyScalar(-1).normalize().dot(right), lat = S.lat * DEG;
  if (Math.abs(sun) > 0.2) edgeSide = sun > 0 ? -1 : 1;
  vb.copy(right).addScaledVector(axis, -right.dot(axis));
  if (vb.lengthSq() < 1e-4) vb.copy(upv);
  P.edge.copy(axis).multiplyScalar(Math.sin(lat) * sc).addScaledVector(vb.normalize(), edgeSide * Math.max(0.04, Math.cos(lat)) * sc * 1.01).add(e);
  // the end of the date pill on the caption's side: a caption about the date or the distance points there without covering the pill
  toScreen(e, A); toScreen(va.copy(e).add(right), B);
  P.dist.copy(P.under).addScaledVector(right, (K.box.side < 0 ? -1 : 1) * (dateEl.offsetWidth / 2 + 4) / Math.max(1, Math.hypot(B.x - A.x, B.y - A.y)));
}
const tipAt = (t, out) => { const e = T.earth.position, k = TIP * T.earth.scale.x; return toScreen(va.set(e.x, e.y + Math.cos(t * DEG) * k, e.z - Math.sin(t * DEG) * k), out); };

const K = FX.create({ name: 'seasons', root, stage, toScreen, active: () => LAB.active === 'seasons' && E.ready() });

// ------------------------------------------------------------------ the controls on the model
function make(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); const n = d.firstElementChild; K.el.appendChild(n); return n; }
const tiltEl = make(`<div class="fs-tilt">
    <button type="button" class="fs-grip" role="slider" aria-label="Drag to tilt the axis" aria-valuemin="0" aria-valuemax="45" aria-valuenow="23.4"></button>
    <span class="fs-deg"><b></b><button type="button" class="fx-link" hidden>Real tilt</button></span></div>`);
const dateEl = make(`<div class="fs-date" role="group" aria-label="Date">
    <button type="button" class="fs-prev" aria-label="Previous day"><span data-noi18n aria-hidden="true">&lsaquo;</span></button>
    <button type="button" class="fs-day" aria-label="Drag to change the date"><b></b></button>
    <button type="button" class="fs-next" aria-label="Next day"><span data-noi18n aria-hidden="true">&rsaquo;</span></button>
    <button type="button" class="fs-run" aria-label="Run the year" aria-pressed="false"><i aria-hidden="true"></i></button>
    <span class="fx-word"></span></div>`);
const pinEl = make('<button type="button" class="fs-pin"><span></span><b></b></button>');
const viewEl = make(`<div class="seg fs-view" role="group" aria-label="View"><button type="button" data-view="orbit" aria-pressed="false">Whole orbit</button><button type="button" data-view="close" aria-pressed="true">Close to Earth</button></div>`);
const grip = tiltEl.querySelector('.fs-grip'), degEl = tiltEl.querySelector('b'), realBtn = tiltEl.querySelector('.fx-link');
const dayBtn = dateEl.querySelector('.fs-day'), dateText = dayBtn.firstElementChild, runBtn = dateEl.querySelector('.fs-run'), word = dateEl.querySelector('.fx-word');
const tiltIt = K.place(tiltEl, () => P.tip, { pad: 22, hw: 20, hh: 20, need: 'tilt' });
const dateIt = K.place(dateEl, () => P.under, { pad: 28, hw: 128, hh: 22, need: 'date' });
K.place(pinEl, () => P.pin, { dy: -24, pad: 14, hw: 50, hh: 12, keep: true });

let tryBy = '';                                   // which control the learner has just used; the tasks answer every finished try
function tried(by) { tryBy = by; if (tasks.state()) tasks.pick(by); }
const set = (el, text) => { if (el._t !== text) { el._t = text; el.textContent = text; } };

// ---- the tilt: the tip of the red axis is the handle
function setTilt(v) { S.tilt = clamp(Math.round(v * 10) / 10, 0, 45); E.sync(); }
// Seen end-on, the lean has nowhere to go on the screen. Then the view swings round to show it from the side while the tip is held.
function sideOn() {
  tipAt(0, A); tipAt(45, B); toScreen(P.earth, C);
  if (Math.hypot(A.x - B.x, A.y - B.y) > 0.5 * Math.hypot(A.x - C.x, A.y - C.y)) return false;
  const cam = E.cam, e = T.earth.position, base = S.view === 'close' ? Math.atan2(-e.x, -e.z) : 0;
  let best = cam.tth, bd = Infinity;
  for (const s of [-1, 1]) {
    let c = s * Math.PI / 2 - base; c += 2 * Math.PI * Math.round((cam.tth - c) / (2 * Math.PI));
    if (Math.abs(c - cam.tth) < bd) { bd = Math.abs(c - cam.tth); best = c; }
  }
  cam.tth = best;
  return true;
}
let tdrag = null;
grip.addEventListener('pointerdown', e => {
  try { grip.setPointerCapture(e.pointerId); } catch (err) {}
  tipAt(S.tilt, A);                                             // the tip keeps its place under the finger: remember how far off the grab was
  tdrag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX - A.x, oy: e.clientY - A.y, moved: 0, on: false, wait: 0, th: E.cam.tth, turned: false };
});
grip.addEventListener('pointermove', e => {
  const d = tdrag;
  if (!d || e.pointerId !== d.id) return;
  d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y); d.x = e.clientX; d.y = e.clientY;
  if (d.moved < 4) return;
  if (!d.on) { d.on = true; d.turned = sideOn(); if (d.turned) { d.wait = performance.now() + 450; d.ox = NaN; } }
  if (performance.now() < d.wait) return;                       // the view is still swinging round
  if (isNaN(d.ox)) { tipAt(S.tilt, A); d.ox = e.clientX - A.x; d.oy = e.clientY - A.y; }   // and the tip is somewhere else on the screen now
  // the tilt whose tip is nearest to the pointer on the screen: works from any side the Earth is looked at
  const x = e.clientX - d.ox, y = e.clientY - d.oy;
  let best = S.tilt, bd = Infinity;
  const near = (a, b, step) => { for (let t = a; t <= b + 1e-6; t += step) { tipAt(t, A); const q = (A.x - x) * (A.x - x) + (A.y - y) * (A.y - y); if (q < bd) { bd = q; best = t; } } };
  near(0, 45, 1); const mid = best; bd = Infinity; near(Math.max(0, mid - 1), Math.min(45, mid + 1), 0.1);
  if (Math.abs(best - REAL) < 0.7) best = REAL; else if (best < 0.8) best = 0;   // the two tilts worth landing on exactly
  setTilt(best);
});
const tiltUp = e => {
  const d = tdrag;
  if (!d || e.pointerId !== d.id) return;
  tdrag = null;
  if (d.turned) E.cam.tth = d.th;                               // back to where you were looking from
  if (d.on) tried('tilt');
};
grip.addEventListener('pointerup', tiltUp); grip.addEventListener('pointercancel', tiltUp);
grip.addEventListener('keydown', e => {
  const to = { ArrowLeft: S.tilt - 1, ArrowDown: S.tilt - 1, ArrowRight: S.tilt + 1, ArrowUp: S.tilt + 1, Home: 0, End: 45 }[e.key];
  if (to === undefined) return;
  e.preventDefault(); setTilt(to); tried('tilt');
});
realBtn.addEventListener('click', () => { setTilt(REAL); tried('tilt'); });

// ---- the date: a day at a time, a drag across the date, or the year running by itself
const wrap = d => ((d - 1) % 365 + 365) % 365 + 1;
const setDoy = d => E.setDate(wrap(d));
function hold(b, step) {
  let timer = 0;
  const go = () => setDoy(Math.round(S.doy) + step), stop = () => { clearTimeout(timer); clearInterval(timer); };
  b.addEventListener('pointerdown', () => { go(); stop(); timer = setTimeout(() => { timer = setInterval(go, 70); }, 380); });
  for (const ev of ['pointerleave', 'pointercancel']) b.addEventListener(ev, stop);
  b.addEventListener('pointerup', () => { stop(); tried('date'); });
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); tried('date'); } });
}
hold(dateEl.querySelector('.fs-prev'), -1); hold(dateEl.querySelector('.fs-next'), 1);
let sdrag = null;
dayBtn.addEventListener('pointerdown', e => {
  try { dayBtn.setPointerCapture(e.pointerId); } catch (err) {}
  sdrag = { id: e.pointerId, x: e.clientX, d: S.doy, on: false };
});
dayBtn.addEventListener('pointermove', e => {
  if (!sdrag || e.pointerId !== sdrag.id) return;
  const dx = e.clientX - sdrag.x;
  if (!sdrag.on && Math.abs(dx) < 4) return;
  sdrag.on = true;
  setDoy(sdrag.d + dx * 365 / Math.max(340, Math.min(stage.clientWidth, 900) * 0.8));   // most of the window's width is one year
});
const dayUp = e => {
  if (!sdrag || e.pointerId !== sdrag.id) return;
  const on = sdrag.on; sdrag = null;
  if (on) { setDoy(Math.round(S.doy)); tried('date'); }
};
dayBtn.addEventListener('pointerup', dayUp); dayBtn.addEventListener('pointercancel', dayUp);
dayBtn.addEventListener('keydown', e => {
  const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
  if (step) { e.preventDefault(); setDoy(Math.round(S.doy) + step); tried('date'); }
});
runBtn.addEventListener('click', () => {
  S.running = !S.running;
  if (S.running) E.sync(); else { setDoy(Math.round(S.doy)); tried('date'); }
});
for (const b of viewEl.querySelectorAll('button')) b.addEventListener('click', () => { K.closeMenu(); E.setView(b.dataset.view); });

// ---- the pin, and in the whole-orbit view the Earth itself
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ball = new THREE.Sphere(), hit = V3(), quat = new THREE.Quaternion();
function locate(cx, cy) {                                       // the place on the globe under a point of the window
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), T.camera);
  ball.center.copy(T.earth.position); ball.radius = T.earth.scale.x;
  if (!ray.ray.intersectSphere(ball, hit)) return null;
  quat.copy(T.tiltG.quaternion).multiply(T.spinG.quaternion).invert();
  hit.sub(T.earth.position).applyQuaternion(quat).normalize();
  return { lat: Math.asin(clamp(hit.y, -1, 1)) / DEG, lon: Math.atan2(-hit.z, hit.x) / DEG };
}
const apart = (a, b, c, d) => Math.acos(clamp(Math.sin(a * DEG) * Math.sin(c * DEG) + Math.cos(a * DEG) * Math.cos(c * DEG) * Math.cos((b - d) * DEG), -1, 1)) / DEG;
function movePin(h) {                                           // a tap close to a named place means that place
  const i = E.PLACES.findIndex(p => apart(h.lat, h.lon, p[1], p[2]) < 4);
  if (i >= 0) E.setPlace(i); else E.setPin(h.lat, h.lon, -1);
}
let odrag = null, orbHint = true;
const ui = {
  pick(cx, cy) {
    K.closeMenu();
    const h = locate(cx, cy), run = tasks.state();
    if (run) {
      if (!h || run.end || run.solved) return;
      if (LIST[run.i].pin) movePin(h);
      tried('pin');
      return;
    }
    if (!h) { if (capOn) closePin(); return; }
    if (apart(h.lat, h.lon, S.lat, S.lon) < 5) { if (tour < 0) capOn ? closePin() : showPin(); return; }   // a tap on the pin itself
    movePin(h);
    if (tour < 0) showPin();
  },
  // in the whole-orbit view a drag that starts on the Earth takes it along its orbit; anywhere else it turns the view as before
  grab(e) {
    if (!K.on || S.view !== 'orbit') return false;
    const run = tasks.state();
    if (run && !run.end && !/date/.test(LIST[run.i].need)) return false;
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    toScreen(P.earth, A); toScreen(va.copy(P.earth).addScaledVector(upv, T.earth.scale.x), B);
    if (Math.hypot(x - A.x, y - A.y) > Math.hypot(A.x - B.x, A.y - B.y) + 12) return false;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    odrag = { id: e.pointerId, ox: x - A.x, oy: y - A.y, x: e.clientX, y: e.clientY, moved: 0 };
    return true;
  }
};
canvas.addEventListener('pointermove', e => {
  const d = odrag;
  if (!d || e.pointerId !== d.id) return;
  d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y); d.x = e.clientX; d.y = e.clientY;
  if (d.moved < 6) return;
  // the day whose place on the orbit is nearest to the pointer; only days near today, so the far side of the orbit cannot steal the Earth
  const r = stage.getBoundingClientRect(), x = e.clientX - r.left - d.ox, y = e.clientY - r.top - d.oy, R = T.earth.position.length();
  let best = S.doy, bd = Infinity;
  for (let k = -40; k <= 40; k += 0.25) {
    const lam = E.sunAt(S.doy + k, 0).lam;
    toScreen(va.set(-Math.cos(lam) * R, 0, Math.sin(lam) * R), A);
    const q = (A.x - x) * (A.x - x) + (A.y - y) * (A.y - y);
    if (q < bd) { bd = q; best = S.doy + k; }
  }
  setDoy(best);
});
const orbUp = e => {
  const d = odrag;
  if (!d || e.pointerId !== d.id) return;
  odrag = null;
  if (d.moved < 6) { if (e.type === 'pointerup') ui.pick(e.clientX, e.clientY); return; }
  setDoy(Math.round(S.doy)); orbHint = false; tried('date');
};
canvas.addEventListener('pointerup', orbUp); canvas.addEventListener('pointercancel', orbUp);

// ------------------------------------------------------------------ the caption of the pin: what this place gets today, and why
let capOn = false, moreOn = false, chartKey = '';
const cq = s => K.cap.querySelector(s);
function showPin() {
  capOn = true; chartKey = '';
  K.show(`<p class="kicker"><span id="fcWhere"></span><span id="fcDate"></span></p><h2 id="fcName"></h2>
    <dl class="facts fs-facts">
      <div><dt id="fcHalf"></dt><dd id="fcSeason"></dd></div>
      <div><dt>Daylight</dt><dd id="fcDay"></dd></div>
      <div><dt>Sun at midday</dt><dd id="fcNoon"></dd></div>
      <div><dt>Warmth (model)</dt><dd id="fcTemp"></dd></div>
    </dl>
    <p class="fs-why" id="fcWhy"></p>
    <div class="fx-long" id="fcLong" ${moreOn ? '' : 'hidden'}>
      <p class="note">Daylight here through the year</p><canvas class="fs-chart" id="fcChart"></canvas>
      <dl class="facts fs-facts"><div><dt>Distance to the Sun</dt><dd id="fcDist"></dd></div></dl>
      <div class="fx-next"><span>Put your pin on</span>${E.PLACES.map((p, i) => `<button type="button" class="chip" data-act="place" data-place="${i}">${esc(p[0])}</button>`).join('')}</div>
    </div>
    <button type="button" class="fx-link" data-act="more" aria-expanded="${moreOn}">${moreOn ? 'Less' : 'More'}</button>`, () => P.edge);
  fillPin();
}
function closePin() { capOn = false; K.hide(); }
function why(dec, hours) {
  if (S.tilt < 1) return 'With no tilt the Sun stays above the equator. Every place gets 12 hours of daylight all year, and the seasons are gone.';
  if (hours >= 24) return 'The Sun does not set here today. The whole circle through the pin stays in the light.';
  if (hours <= 0) return 'The Sun does not rise here today. The whole circle through the pin stays in the dark.';
  if (Math.abs(dec) < 3) return 'Neither half leans toward the Sun right now. Day and night are almost the same length everywhere.';
  if (Math.abs(S.lat) < 10) return 'Near the equator half of the circle is always in the light. The day is about 12 hours long all year.';
  return S.lat * dec > 0 ? 'This half of the Earth leans toward the Sun now. More than half of the circle is in the light: long days and a high Sun.'
    : 'This half of the Earth leans away from the Sun now. More than half of the circle is in the dark: short days and a low Sun.';
}
function fillPin() {
  if (!cq('#fcName')) return;
  const a = E.sunAt(S.doy, S.tilt), dec = a.dec / DEG, hours = E.dayHours(S.lat, a.dec), d = Math.round(S.doy);
  set(cq('#fcWhere'), E.pinWhere()); set(cq('#fcDate'), E.dateOf(S.doy)); set(cq('#fcName'), E.pinName());
  set(cq('#fcHalf'), S.lat >= 0 ? 'Northern half' : 'Southern half'); set(cq('#fcSeason'), E.seasonsOf(a.lam, S.tilt)[S.lat >= 0 ? 0 : 1]);
  set(cq('#fcDay'), hours <= 0 ? 'none' : hours >= 24 ? '24 hours' : 'about ' + E.hm(hours));
  set(cq('#fcNoon'), hours <= 0 ? 'below the horizon' : Math.round(90 - Math.abs(S.lat - dec)) + '° high');
  set(cq('#fcTemp'), '≈ ' + Math.round(E.tempAt(S.lat, d, S.tilt)) + ' °C');
  set(cq('#fcWhy'), why(dec, hours));
  set(cq('#fcDist'), (a.r * 149.6).toFixed(1) + ' million km');
  for (const c of K.cap.querySelectorAll('.chip')) c.classList.toggle('on', +c.dataset.place === S.place);
  if (moreOn) drawChart(d);
}
function drawChart(d) {                                         // day length at the pin through the year, with today marked
  const c = cq('#fcChart'), w = c.clientWidth, h = c.clientHeight, r = Math.min(window.devicePixelRatio || 1, 2);
  const key = [w, S.lat.toFixed(1), S.tilt.toFixed(1), d, LANG && LANG.lang, document.documentElement.dataset.theme].join('|');
  if (!w || key === chartKey) return;
  chartKey = key;
  c.width = Math.round(w * r); c.height = Math.round(h * r);
  const x = c.getContext('2d'), cs = getComputedStyle(document.documentElement), col = n => cs.getPropertyValue(n).trim();
  const px = k => ((k - 1) / 364) * w, py = hr => h - 3 - (hr / 24) * (h - 6), len = k => E.dayHours(S.lat, E.sunAt(k, S.tilt).dec);
  x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h);
  x.strokeStyle = col('--line'); x.lineWidth = 1; x.fillStyle = col('--ink-2'); x.font = '10px sans-serif'; x.textBaseline = 'top';
  for (let m = 0; m < 12; m++) {
    const mx = px(E.doyOf(m, 1));
    if (m) { x.beginPath(); x.moveTo(mx, 0); x.lineTo(mx, h); x.stroke(); }
    x.fillText((LANG ? LANG.t(MON3[m]) : MON3[m])[0].toUpperCase(), mx + 3, 2);
  }
  x.setLineDash([4, 4]); x.strokeStyle = col('--ink-2'); x.beginPath(); x.moveTo(0, py(12)); x.lineTo(w, py(12)); x.stroke(); x.setLineDash([]);
  x.textBaseline = 'bottom'; x.textAlign = 'right'; x.fillText(LANG ? LANG.t('12 h') : '12 h', w - 3, py(12) - 1); x.textAlign = 'left';
  x.beginPath(); x.moveTo(0, h);
  for (let k = 1; k <= 365; k += 2) x.lineTo(px(k), py(len(k)));
  x.lineTo(w, h); x.closePath(); x.globalAlpha = 0.22; x.fillStyle = col('--hi'); x.fill(); x.globalAlpha = 1;
  x.beginPath();
  for (let k = 1; k <= 365; k += 2) k === 1 ? x.moveTo(px(k), py(len(k))) : x.lineTo(px(k), py(len(k)));
  x.strokeStyle = col('--hi'); x.lineWidth = 2; x.stroke();
  x.fillStyle = col('--rich'); x.beginPath(); x.arc(px(clamp(d, 1, 365)), py(len(d)), 4.5, 0, 7); x.fill();
}
pinEl.addEventListener('click', () => { if (tour < 0 && !tasks.state()) capOn ? closePin() : showPin(); });

// ------------------------------------------------------------------ "Why seasons?": the tour of the classic page, one step at a time in the caption
// two steps talk about controls of the classic page, so they are told again for this one
const TOUR_TEXT = {
  5: 'Many people think summer comes when the Earth is closer to the Sun. Look at the distance under the date: it is closest in early January, in the middle of the northern winter.',
  6: 'Drag the tip of the red axis upright. Day length stops changing and the seasons disappear. Then try a bigger tilt and see what happens to an Amsterdam winter.'
};
const TOUR_AT = [() => P.tip, () => P.edge, () => P.edge, () => P.edge, () => P.sun, () => P.dist, () => P.tip];   // what each step points at
let tour = -1, showUp = false, capSide = 0;        // capSide: the side of its anchor a caption has to keep to (0: wherever there is room)
function tourShow(i) {
  const n = E.TOUR.length;
  tour = clamp(i, 0, n - 1);
  const st = E.TOUR[tour];
  S.tilt = REAL; S.running = !!st.run; S.spinning = true;
  if (st.doy !== undefined) S.doy = st.doy;
  E.setPlace(st.place); E.setView(st.view); E.sync();
  showUp = tour === 0 || tour === 6; capSide = tour === 4 ? 1 : 0;
  K.unplace();
  K.show(`<p class="kicker">Step ${tour + 1} of ${n}</p><h2>${esc(st.title)}</h2><p>${esc(TOUR_TEXT[tour] || st.text)}</p>
    <ol class="dots" aria-hidden="true">${E.TOUR.map((_, k) => `<li class="${k < tour ? 'done' : k === tour ? 'now' : ''}"></li>`).join('')}</ol>
    <div class="row"><button type="button" class="btn" data-act="prev" ${tour ? '' : 'disabled'}>Back</button>
    <button type="button" class="btn primary" data-act="next">${tour === n - 1 ? 'Start again' : 'Next step'}</button></div>`, TOUR_AT[tour]);
}
function startTour() { capOn = false; K.setThread(true); tourShow(0); }
function endTour() {
  if (tour < 0) return;
  tour = -1; showUp = false; capSide = 0; S.running = false; E.sync();
  K.setThread(false); K.hide();
}
K.escape = () => { if (tour < 0) return false; endTour(); return true; };
K.onAct((act, b) => {
  if (act === 'close') { if (tour >= 0) { endTour(); return true; } capOn = false; return false; }
  if (act === 'prev') tourShow(tour - 1);
  else if (act === 'next') tourShow(tour === E.TOUR.length - 1 ? 0 : tour + 1);
  else if (act === 'place') { E.setPlace(+b.dataset.place); fillPin(); }
  else if (act === 'more') {
    moreOn = !moreOn; cq('#fcLong').hidden = !moreOn;
    b.textContent = moreOn ? 'Less' : 'More'; b.setAttribute('aria-expanded', String(moreOn));
    chartKey = ''; fillPin();
  }
});

// ------------------------------------------------------------------ tasks: each is done on the model, and each try gets a reason
const sunNow = () => E.sunAt(S.doy, S.tilt);
const dayAt = d => E.dayHours(S.lat, E.sunAt(d, S.tilt).dec);
const km = d => (E.sunAt(d, 0).r * 149.6).toFixed(1);
let KM_MIN = '';
const PIN_STAYS = 'The pin stays where it is in this task. Change the date under the Earth.';
let dateTries = 0;
const LIST = [
  { title: 'The longest day', need: 'date',
    done: 'Look at the circle through Amsterdam: most of it is yellow. The north leans toward the Sun, so Amsterdam spends most of each spin in the light.',
    enter() { E.setPlace(AMS); E.setDate(E.doyOf(2, 1)); },
    steps: [{ anchor: () => P.edge,
      ask: 'The pin is on Amsterdam. The number on it tells how long the day is there. Change the date under the Earth until the day in Amsterdam is as long as it can get.',
      gate: () => (tryBy !== 'date' ? PIN_STAYS : E.TASKS[0].check() ? '' : dayAt(S.doy + 1) > dayAt(S.doy)
        ? 'Not yet. From this date on the days in Amsterdam are still getting longer. Go on to a later date.'
        : 'Not yet. From this date on the days in Amsterdam are getting shorter. Go back to an earlier date.'),
      ok: () => true, yes: () => E.TASKS[0].yes() }] },
  { title: 'The other half', need: 'pin', pin: true,
    done: 'When one half has summer, the other half has winter. In half a year they swap.',
    enter() { E.setPlace(AMS); E.setDate(172); },
    steps: [{ anchor: () => P.edge,
      ask: 'It is 21 June, the longest day in Amsterdam. Somewhere else it is the middle of winter today. Tap the globe to put the pin there.',
      ok: () => S.lat < -15,
      yes: 'Yes. The southern half leans away from the Sun now. More than half of the circle through the pin is in the dark: a short day and a low Sun, so it is winter.',
      miss: () => (S.lat > 15 ? 'That place is in the northern half too. The whole northern half leans toward the Sun now, so it has summer as well.'
        : 'Near the equator the day is about 12 hours all year, so there is hardly any summer or winter. Look further away from the equator.') }] },
  { title: 'The Sun that does not set', need: 'pin', pin: true,
    enter() { E.setPlace(AMS); E.setDate(172); },
    steps: [{ anchor: () => P.edge,
      ask: 'It is still 21 June. The circle through the pin is the path of that place in one day: yellow in sunlight, dark blue at night. Put the pin where the Sun does not set at all today.',
      ok: () => E.TASKS[3].check(), yes: () => E.TASKS[3].yes(),
      miss: () => (dayAt(S.doy) <= 0 ? 'Here the Sun does not rise at all today: the whole circle is in the dark. Try the other end of the Earth.'
        : S.lat < 0 ? 'This half leans away from the Sun now, so the days here are short. Look in the half that leans toward the Sun.'
        : 'Not yet. Part of this circle is still dark, so the Sun does set here. Go further north.') }] },
  { title: 'Equal day and night', need: 'date',
    done: 'It happens twice a year, around 20 March and 22 September.',
    enter() { E.setPlace(AMS); E.setDate(E.doyOf(0, 15)); },
    steps: [{ anchor: () => P.edge,
      ask: 'Find a date when day and night are the same length in Amsterdam. Watch the circle through the pin: half of it should be yellow and half dark.',
      gate: () => (tryBy !== 'date' ? PIN_STAYS : E.TASKS[2].check() ? '' : sunNow().dec > 0
        ? 'Not yet. More than half of the circle is yellow: the north still leans toward the Sun.'
        : 'Not yet. More than half of the circle is dark: the north still leans away from the Sun.'),
      ok: () => true,
      yes: 'This is an equinox. Neither half leans toward the Sun, so day and night are about 12 hours each, here and everywhere else on Earth.' }] },
  { title: 'Is the Sun closer in summer?', need: 'date', view: 'orbit',
    done: 'So distance is not what makes summer. It changes by only about 3 percent over the year. And the whole Earth is closer at once, yet the south has summer while the north has winter.',
    enter() { E.setPlace(AMS); E.setDate(172); capSide = 1; },
    steps: [{ anchor: () => P.sun,
      ask: 'Many people think it is summer when the Earth is closest to the Sun. Check it. Drag the Earth along its orbit to the place where the distance under the date is smallest.',
      gate: () => (tryBy !== 'date' ? 'The pin stays where it is in this task. Drag the Earth along its orbit.' : km(S.doy) === KM_MIN ? '' : +km(S.doy) > 151.5
        ? 'This is about as far from the Sun as the Earth gets. And the pin says summer. Now look for the closest point.'
        : 'Not yet. Watch the distance under the date while you drag. Go on as long as it gets smaller.'),
      ok: () => true,
      yes: 'This is as close as the Earth gets, in early January. And the pin says winter: Amsterdam has its shortest days.' }] },
  { title: 'Switch the seasons off', need: 'tilt date', up: true,
    done: 'The year is running now. Watch the number on the pin: it stays at 12 hours, month after month.',
    enter() { E.setPlace(AMS); E.setDate(172); dateTries = 0; },
    solved() { S.running = true; E.sync(); },
    steps: [{ anchor: () => P.up,
      ask: 'Now make the seasons go away. Change the model so that the day in Amsterdam is just as long in June as in December.',
      gate: () => (tryBy === 'pin' ? 'Moving the pin only shows another place. The seasons are still there.' : tryBy !== 'tilt' || E.TASKS[5].check() ? ''
        : S.tilt > REAL + 0.5 ? 'That is more lean, not less. Now summer days are even longer and winter days even shorter. Try the other way.'
        : 'Not yet. While the axis leans at all, the north still leans toward the Sun in June. Stand it up straight, along the dashed line.'),
      ok: by => by === 'tilt', yes: () => E.TASKS[5].yes(),
      miss: () => (dateTries++ ? 'The date only moves the Earth along its orbit, and the seasons stay. Try the red axis: drag its tip.' : E.TASKS[5].hint()) }] }
];
const tasks = K.tasks({
  list: LIST, endTitle: 'That is why there are seasons', backLabel: 'Back to the Earth',
  endText: 'The Earth leans, and the lean always points the same way. So each half gets its turn to lean toward the Sun: long days and a high Sun make summer. How far away the Sun is does not matter.',
  enter(t) {
    capOn = false; tryBy = ''; showUp = !!t.up; capSide = 0;
    S.tilt = REAL; S.running = false; S.spinning = true;
    // a control this task uses stays on the model even where the caption lands on it
    tiltIt.need = /tilt/.test(t.need) ? t.need : 'tilt'; dateIt.need = /date/.test(t.need) ? t.need : 'date';
    E.setView(t.view || 'close'); E.sync();
  },
  leave() { S.tilt = REAL; S.running = false; E.sync(); },
  finish() { showUp = false; capSide = 0; E.setView('close'); },
  end() { showUp = false; capSide = 0; tiltIt.need = 'tilt'; dateIt.need = 'date'; E.setView('close'); }
});

// ------------------------------------------------------------------ corner buttons and the few switches about the whole model
// The view is not in the menu: it is a small switch on the stage, because going between the two scales is part of using the model
// (the Earth can only be dragged along its orbit in the far view) and should not be two taps away.
K.go([{ label: 'Why seasons?', click: startTour }, { label: 'Tasks', primary: true, click: () => { if (tour >= 0) endTour(); tasks.start(); } }]);
K.menu([
  ['Spin', () => S.spinning, v => { S.spinning = v; E.sync(); }],
  ['Names', () => S.names, v => { S.names = v; E.sync(); }],
  ['Warmth', () => S.heat, v => { S.heat = v; E.sync(); }]
]);

// ------------------------------------------------------------------ every frame: the controls say what the model is doing
let lift = 0, lifted = 0;
K.frame((now, w, h) => {
  // a caption beside the Sun stays on the side where the Earth is not (the kit would follow the Sun across the window while the view flies out)
  if (capSide) K.box.side = capSide;
  geometry();
  const a = sunNow(), orbit = S.view === 'orbit', run = tasks.state();
  set(dateText, E.dateOf(S.doy));
  if (runBtn._on !== S.running) { runBtn._on = S.running; runBtn.setAttribute('aria-pressed', String(S.running)); }
  set(degEl, S.tilt.toFixed(1) + '°');
  const off = Math.abs(S.tilt - REAL) > 0.05;
  if (realBtn.hidden === off) realBtn.hidden = !off;
  if (grip._v !== S.tilt) { grip._v = S.tilt; grip.setAttribute('aria-valuenow', S.tilt.toFixed(1)); }
  // far away the Earth is too small to carry the tilt handle; there it is the Earth itself that is dragged
  if (tiltEl.hidden !== orbit) tiltEl.hidden = orbit;
  tiltEl.classList.toggle('flip', !K.cap.hidden && K.box.side > 0);
  pinEl.classList.toggle('back', !pinSeen);
  set(pinEl.firstElementChild, E.pinName());
  set(pinEl.lastElementChild, orbit ? E.seasonsOf(a.lam, S.tilt)[S.lat >= 0 ? 0 : 1] : E.hm(E.dayHours(S.lat, a.dec)));
  // under the date, in the far view: how far the Sun is (and, until it has been tried, that the Earth can be dragged)
  set(word, !orbit ? '' : orbHint && !run && tour < 0 ? 'Drag the Earth along its orbit' : (a.r * 149.6).toFixed(1) + ' million km from the Sun');
  word.classList.toggle('on', orbit);
  for (const b of viewEl.children) { const on = String(b.dataset.view === S.view); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); }
  if (upLine) upLine.visible = !orbit && (!!tdrag || showUp || off);
  if (capOn) fillPin();
  // On a phone the caption is docked at the bottom. The picture moves up, so that the Earth sits in what is left of the window.
  const want = K.narrow && !K.cap.hidden ? Math.min(h * 0.3, (K.box.h + 8) / 2) : 0;
  lift += (want - lift) * 0.2; if (Math.abs(want - lift) < 0.6) lift = want;
  const px = Math.round(lift), key = px + '|' + w + '|' + h;
  if (key !== lifted) { lifted = key; if (px) T.camera.setViewOffset(w, h, 0, px, w, h); else T.camera.clearViewOffset(); }
});

// ------------------------------------------------------------------ switching the look on and off
function build() {
  T = E.three;
  // a dashed line straight up through the Earth: where the axis would be with no tilt
  upLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -TIP, 0), new THREE.Vector3(0, TIP, 0)]),
    new THREE.LineDashedMaterial({ color: 0x8796a5, dashSize: 0.07, gapSize: 0.05 }));
  upLine.computeLineDistances(); upLine.visible = false; T.earth.add(upLine);
  let lo = Infinity;
  for (let d = 1; d <= 365; d++) lo = Math.min(lo, +km(d));
  KM_MIN = lo.toFixed(1);
}
function enter() {
  if (!E.ready()) { setTimeout(() => { if (LAB.focus && LAB.active === 'seasons') enter(); }, 120); return; }
  if (K.on) return;
  if (!T) build();
  if (S.mode !== 'explore') E.setMode('explore');
  tour = -1; capOn = false; showUp = false; capSide = 0; lifted = 0;
  K.enter(); E.setUi(ui);
}
function leave() {
  if (!K.on) return;
  endTour(); K.leave(); E.setUi(null);
  capOn = false; tdrag = sdrag = odrag = null; lift = 0; lifted = 0;
  if (upLine) upLine.visible = false;
  if (T) T.camera.clearViewOffset();
}
LAB.look.seasons = on => (on ? enter() : leave());
if (LAB.active === 'seasons') LAB.look.seasons(LAB.focus);

window.earthFocus = { K, P, LIST, tasks, ui, tried, setTilt, setDoy, showPin, closePin, startTour, endTour, tourShow, locate, toScreen,
  state: () => ({ on: K.on, capOn, moreOn, tour, tryBy, lift, task: tasks.state() }) };
})();
