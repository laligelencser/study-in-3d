/* Moving Plates Lab: a block of the Earth's outer shell, cut open at the front. Two plates meet in the middle.
   You choose what each plate carries (ocean or continent) and how they move (together, apart, past each other);
   time in millions of years does the rest: trenches, volcanoes, fold mountains, rift valleys, new sea floor.
   Everything is a function of how far the plates have moved (speed x time), so the time slider works both ways.
   Needs THREE (r128) and window.LAB (shell.js). */
(function () {
'use strict';
const root = document.getElementById('platesApp'), LAB = window.LAB;
if (!root || !LAB) return;
const $ = s => root.querySelector(s);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TR = s => (window.LANG ? window.LANG.t(s) : s);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bump = u => Math.exp(-u * u);
const frac = x => x - Math.floor(x);
const hash = n => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);

// ------------------------------------------------------------------ scale
// Along the ground 1 unit is 200 km. Heights are stretched: 1 unit is 4 km of height above or below sea level (y = 0).
// The layers under the surface are drawn thicker still, as in a textbook block diagram.
const X = 10, W = 8, HW = W / 2, YB = -6.5, YT = 3.5, KZ = 2 * Math.PI / W;
const KM_U = 200, M_U = 4000, T_MAX = 30, D_CM = 0.05;                  // D_CM: units moved in a million years at 1 cm a year
const FLOOR = -1, LAND = 0.125, CR_O = 0.45, CR_L = 2.3, PL = 2.3, LI_L = -4, LI_O = FLOOR - PL, YMELT = -3.5;
const wrapZ = z => ((z + HW) % W + W) % W - HW;
// bumpy ground, the same at the front and the back edge of the block so that the two cut faces can share one picture
const rough = (x, z) => 0.45 * Math.sin(1.9 * x + 2 * Math.sin(KZ * z + 1)) + 0.3 * Math.sin(3.7 * x + 1.1 + 1.5 * Math.cos(2 * KZ * z))
  + 0.25 * Math.sin(6.1 * x + 3 * Math.sin(3 * KZ * z + 2)) * Math.cos(2 * KZ * z + 0.7);

// ------------------------------------------------------------------ the model
// Each builder returns: h(x, z) the surface; col(x) what is under it (crust kind, base of the crust, base of the plate);
// mat(x) which piece of ground is at x now (so details ride with the plate); and the things to draw on top.
const C = { t: 0, moho: 0, lith: 0, fo: 0 };                             // crust kind: 0 ocean, 1 continent, 2 new sea floor
const put = (t, moho, lith, fo) => { C.t = t; C.moho = moho; C.lith = lith; C.fo = fo || 0; return C; };

// two continents: neither sinks, the crust between them shortens, thickens and folds
function collide(d) {
  const w = 1.2 + 0.2 * d, k = w / (w + d / 2), Hp = 2.25 * (1 - Math.exp(-d / 3)), xo = 0.12 * w;
  const mat = x => (Math.abs(x) <= w ? x / k : x + Math.sign(x) * d / 2);
  const unmat = a => (Math.abs(a) <= w + d / 2 ? a * k : a - Math.sign(a) * d / 2);
  const env = x => bump((x - xo) / (0.6 * w));
  const wob = z => 0.9 * Math.sin(KZ * z + 0.5) + 0.5 * Math.sin(2 * KZ * z);
  const amp = Math.min(0.2, 0.09 * (1 / k - 1)), w0 = wob(HW);
  const ticks = [];
  for (let j = -40; j <= 40; j++) { const x = unmat(j * 0.8); if (j && Math.abs(x) < X - 0.05) ticks.push(x); }
  const labels = [];
  if (Hp > 0.3) labels.push({ t: 'fold mountains', x: xo, z: 0.6, off: 0.5 });
  if (Hp > 0.9) labels.push({ t: 'root of the range', x: xo, y: LAND - CR_L - 0.75 * Hp + 0.5, face: true });
  return {
    kind: 'collide', info: 'collide', stage: d < 0.25 ? 'start' : 1 / k < 2 ? 'crumple' : 'high',
    h: (x, z) => { const m = mat(x); return LAND + 0.03 * (1 + rough(m, z)) + Hp * env(x) * (0.5 + 0.16 * (1 + Math.cos(2.6 * m + wob(z))) + 0.09 * (1 + rough(1.3 * m, z))); },
    col: x => { const e = Hp * env(x); return put(1, LAND - CR_L - 0.75 * e, LI_L - 0.8 * e, amp * env(x) * Math.cos(2.6 * mat(x) + w0)); },
    mat, bounds: [], ticks, labels, magma: [], vents: [],
    flags: [{ x: unmat(-6), z: -1.2 }, { x: unmat(6), z: -1.2 }],
    arrows: [{ x: -6.5, z: 1.8, dx: 1, dz: 0 }, { x: 6.5, z: 1.8, dx: -1, dz: 0 }],
    quake: (a, b) => [xo + (a - 0.5) * 1.7 * w, LAND - 0.3 - 1.8 * b]
  };
}

// the top of a sinking ocean plate, from the left edge of the block to its tip
function slabLine(d, over) {
  const xt = -1.5, r = 0.5, dip = over ? 1 : 1.35, xc = xt + (over ? 0.9 : 1.05), B = 0.25 + 0.75 * (1 - Math.exp(-d / 1.2));
  const ys = x => { const u = (x - xt) / r; return FLOOR - B * dip * (u > 30 ? x - xt : r * Math.log(1 + Math.exp(u))); };
  const top = [], reach = d + 0.4, st = 0.05;
  let x = -X, y = ys(x), len = 0;
  top.push([x, y]);
  for (;;) {
    const nx = x + st, ny = ys(nx), seg = Math.hypot(st, ny - y);
    if (nx > xc) {
      if (len + seg >= reach) { const f = (reach - len) / seg; top.push([x + st * f, y + (ny - y) * f]); break; }
      len += seg;
    }
    top.push([nx, ny]); x = nx; y = ny;
    if (y < YB - 2.6) break;
  }
  const tip = top[top.length - 1];
  return { xt, r, dip, xc, ys, top, tipX: tip[0], tipY: tip[1] };
}
const DM = {};
function meltStart(over) {                                               // how far the plate must sink before the mantle above it melts
  if (DM[over] === undefined) { let d = 0; while (d < 20 && slabLine(d, over).tipY > YMELT - 0.3) d += 0.05; DM[over] = d; }
  return DM[over];
}
const VOLC = [{ ox: 0, z: HW, s: 1, dl: 0.3 }, { ox: 0.3, z: HW - W / 3, s: 0.82, dl: 0.9 }, { ox: -0.2, z: HW - 2 * W / 3, s: 0.9, dl: 0.6 }];

// an ocean plate sinks under the plate on its right (a continent, or another ocean plate)
function subduct(d, over) {
  const G = slabLine(d, over), xc = G.xc, ys = G.ys, yTr = ys(xc), dm = meltStart(over);
  const xa = G.xt + G.r * Math.log(Math.exp((FLOOR - YMELT) / G.dip / G.r) - 1);        // above the place where the plate is 100 km down
  const melt = sm(YMELT + 0.2, YMELT - 0.4, G.tipY), act = 1 - Math.exp(-Math.max(0, d - dm) / 2.2);
  const Hr = over ? 1.3 * (1 - Math.exp(-d / 5)) : 0, swell = over ? 0 : 0.3 * act;
  const V = VOLC.map(v => { const g = d > dm + v.dl ? 1 - Math.exp(-(d - dm - v.dl) / (over ? 2 : 1.6)) : 0; return { x: xa + v.ox, z: v.z, g, H: (over ? 0.75 : 2.05) * v.s * g, R: 0.5 + 0.45 * g }; });
  const range = x => Hr * bump((x - xa - 0.3) / 1.7);
  const cones = (x, z) => { let s = 0; for (const v of V) if (v.g > 0) { const q = 1 - Math.hypot(x - v.x, wrapZ(z - v.z)) / v.R; if (q > 0) s += v.H * Math.pow(q, 1.25); } return s; };
  const cone = (x, z) => { let s = 0; for (const v of V) if (v.g > 0.02) s = Math.max(s, 1 - Math.hypot(x - v.x, wrapZ(z - v.z)) / v.R); return s; };
  const ease = x => 1 - Math.exp(-(x - xc) / 0.5);
  const flat = x => (over ? LAND + 0.03 + 0.78 * range(x) : FLOOR + swell * bump((x - xa) / 1.3));   // the upper plate without its details
  const h = (x, z) => {
    if (x < xc) return ys(x) + 0.025 * rough(x - d, z) * sm(xc - 0.3, xc - 1.6, x);
    const e = over ? LAND + 0.03 * (1 + rough(x, z)) + range(x) * (0.55 + 0.225 * (1 + Math.cos(3.2 * x + Math.sin(KZ * z + 1) + 0.5 * Math.sin(2 * KZ * z))))
      : FLOOR + 0.025 * rough(x, z) + swell * bump((x - xa) / 1.3);
    return yTr + (e + cones(x, z) - yTr) * ease(x);
  };
  const col = x => {
    const s = ys(x);
    if (x < xc) return put(0, s - CR_O, s - PL);
    const t = yTr + (flat(x) - yTr) * ease(x);
    return over ? put(1, Math.max(s, t - CR_L - 0.8 * range(x)), Math.max(s, t - (LAND - LI_L) - 0.4 * range(x)))
      : put(0, Math.max(s, t - CR_O - swell * bump((x - xa) / 1.3)), Math.max(s, t - PL));
  };
  const magma = [], src = YMELT + 0.35, room = yTr + (flat(xa) - yTr) * ease(xa) - 0.8;
  if (melt > 0.02) {
    magma.push({ x: xa, y: src, rx: 0.6, ry: 0.34, a: melt });
    for (let j = 0; j < 5; j++) {
      const p = frac(d * 0.8 + j / 5);
      magma.push({ x: xa + 0.13 * Math.sin(j * 2.4 + p * 5), y: src + (room - src) * p, rx: 0.13 + 0.04 * (j % 2), ry: 0.2, a: melt * Math.sqrt(Math.sin(Math.PI * p)) });
    }
    if (d > dm) {
      const a = Math.min(1, (d - dm) / 0.5);
      magma.push({ x: xa, y: room, rx: 0.45, ry: 0.22, a });
      if (V[0].g > 0) magma.push({ x: xa, y: room, x2: xa, y2: h(xa, HW) - 0.03, w: 0.07, a });
    }
  }
  const ticks = [];
  for (let x = Math.ceil((xc + 0.6) / 0.8) * 0.8; x < X - 0.05; x += 0.8) ticks.push(x);
  const labels = [{ t: 'deep-sea trench', x: xc, z: 2.2, off: 0.4 }];
  if (V[1].g > 0.15) labels.push({ t: 'volcanoes', x: V[1].x, z: V[1].z, off: 0.55 });
  if (melt > 0.6) labels.push({ t: 'magma', x: xa + 1, y: (src + room) / 2, face: true });
  if (G.tipX > xc + 2) labels.push({ t: 'sinking plate', x: xc + 1.2, y: ys(xc + 1.2) - 1.5, face: true });
  return {
    kind: 'subduct', info: over ? 'subL' : 'subO', over, stage: d < 0.5 ? 'start' : d < dm + 0.4 ? 'dive' : 'volc',
    h, col, mat: x => (x < xc ? x - d : x), cone, bounds: [xc], ticks, labels, magma,
    vents: V.map(v => ({ x: v.x, z: v.z, g: v.g })), volcanoes: V.filter(v => v.g > 0.2).length,
    slab: { top: G.top, phase: d % 0.8, under: d + 0.4 },
    flags: [{ x: -6 + d, z: -1.2, gone: -6 + d > xc - 0.25 }, { x: 6, z: -1.2 }],
    arrows: [{ x: -6.5, z: 1.8, dx: 1, dz: 0 }],
    quake: (a, b) => { const x = xc + a * Math.min(G.tipX - xc, 4.5); return [x, ys(x) - 0.06 - 0.3 * b]; }
  };
}
function mirror(M) {
  const fl = o => Object.assign({}, o, { x: -o.x }, o.x2 !== undefined ? { x2: -o.x2 } : null, o.dx !== undefined ? { dx: -o.dx } : null);
  return Object.assign({}, M, {
    h: (x, z) => M.h(-x, z), col: x => M.col(-x), mat: x => M.mat(-x), cone: (x, z) => M.cone(-x, z),
    bounds: M.bounds.map(x => -x).reverse(), ticks: M.ticks.map(x => -x), labels: M.labels.map(fl), magma: M.magma.map(fl), vents: M.vents.map(fl),
    flags: M.flags.map(fl).reverse(), arrows: M.arrows.map(fl), quake: (a, b) => { const p = M.quake(a, b); p[0] = -p[0]; return p; },
    slab: Object.assign({}, M.slab, { top: M.slab.top.map(p => [-p[0], p[1]]) })
  });
}

// plates moving apart: a ridge that makes new sea floor; two continents first stretch into a rift valley, then break
function spread(d, L, R) {
  const both = L && R, db = 2;
  const g = both ? Math.max(0, d - db) / 2 : d / 2;                      // half the width of the new sea floor
  const q = both ? sm(0, db, d) : 1;                                     // how far the continent has been stretched (1 = torn in two)
  const grown = both ? 1 : 1 - Math.exp(-d);                             // the ridge swells as hot mantle rises under it
  const sea = a => FLOOR + 0.375 * grown * Math.exp(-a / 2);             // sea floor: highest at the ridge, sinking as it cools
  const lithO = a => LI_O + 1.9 * grown * Math.exp(-a / 2.2);
  const vf = LAND - (LAND - 0.03) * sm(0, 0.6, q) - 0.655 * sm(0.6, 1, q);   // floor of the rift valley
  const open = !both || g > 0, low = open ? sea(g) : vf;
  const wall = both ? 0.6 + 0.5 * q : 1, Sh = both ? 0.45 * sm(0, 0.5, q) * Math.exp(-g / 5) : 0;
  const notch = both ? sm(0, 0.6, g) : grown, act = both ? q : grown;
  const out = a => g + (d / 2 - g) * sm(0, 2, a - g);                    // how far a point now at distance a has moved outward
  const place = a0 => { let lo = a0, hi = a0 + d / 2 + 0.01; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (m - out(m) < a0) lo = m; else hi = m; } return (lo + hi) / 2; };
  const mat = x => { const a = Math.abs(x); return a < g ? x : x - Math.sign(x) * out(a); };
  const h = (x, z) => {
    const a = Math.abs(x), T = x < 0 ? L : R;
    if (a < g || !T) {
      let y = sea(a) + 0.02 * rough(mat(x), z);
      if (open) y -= 0.08 * notch * bump(x / 0.16);
      if (a < g) y += 0.02 * Math.cos((g - a) * 21);
      return y;
    }
    const u = a - g, s = sm(0, wall, u), m = mat(x);
    return low + (LAND - low) * s + Sh * bump((u - wall - 0.2) / 0.9) * (0.75 + 0.25 * rough(m, z)) + 0.03 * (1 + rough(m, z)) * s;
  };
  const thE = CR_L - (CR_L - CR_O) * q, lE = LI_L + (lithO(g) - LI_L) * q;
  const col = x => {
    const a = Math.abs(x), T = x < 0 ? L : R;
    if (a < g || !T) return put(a < g ? 2 : 0, sea(a) - CR_O, lithO(a));
    const u = a - g, moho = low + (LAND - low) * sm(0, wall, u) - (thE + (CR_L - thE) * sm(0, 1.8 * wall, u));
    return put(1, moho, Math.min(moho - 0.12, lE + (LI_L - lE) * sm(0, 2.5, u)));
  };
  const magma = [];
  if (act > 0.1) {
    const ly = open ? lithO(0) : lE;
    magma.push({ x: 0, y: ly - 0.55, rx: 0.95, ry: 0.8, a: 0.8 * act });
    for (let j = 0; j < 4; j++) { const p = frac(d * 0.8 + j / 4); magma.push({ x: 0.25 * Math.sin(j * 2.1), y: -5.6 + (ly + 5.4) * p, rx: 0.16, ry: 0.26, a: act * Math.sin(Math.PI * p) }); }
    if (open) magma.push({ x: 0, y: ly, x2: 0, y2: sea(0) - 0.1, w: 0.08, a: act });
  }
  const ticks = [];
  for (let j = 1; j < 16; j++) { const a = place(j * 0.8); if (a < X - 0.05) ticks.push(-a, a); }
  const labels = [];
  if (both && g === 0 && q > 0.2) labels.push({ t: 'rift valley', x: 0, z: 0.6, off: 0.6 });
  if (open && g > 0.5) labels.push({ t: 'mid-ocean ridge', x: 0, z: 0.6, off: 0.4 }, { t: 'new sea floor', x: Math.min(g * 0.6, 3.6), y: sea(g * 0.6) - CR_O - 0.3, face: true });
  if (act > 0.5) labels.push({ t: 'rising hot mantle', x: 0, y: -4.4, face: true });
  const f = place(2.5);
  return {
    kind: 'spread', info: both ? 'spreadL' : L || R ? 'spreadM' : 'spreadO',
    stage: d < 0.25 ? 'start' : !both ? 'ocean' : q < 0.62 ? 'rift' : g === 0 ? 'flood' : 'ocean',
    h, col, mat, bounds: g > 0 ? [-g, g] : L !== R ? [0] : [], ticks, labels, magma, vents: [], newFloor: 2 * g * KM_U,
    stripe: x => { const a = Math.abs(x); return a < g ? Math.floor((g - a) / 0.4) & 1 : 0; },
    hot: x => (open ? 0.7 * act * Math.max(0, 1 - Math.abs(x) / 0.2) : 0), stripes: g > 0 ? { g, w: 0.4 } : null,
    flags: [{ x: -f, z: -1.2, gone: f > X - 0.3 }, { x: f, z: -1.2, gone: f > X - 0.3 }],
    arrows: [{ x: -6.5, z: 1.8, dx: -1, dz: 0 }, { x: 6.5, z: 1.8, dx: 1, dz: 0 }],
    quake: (a, b) => [(a - 0.5) * 1.4, (open ? sea(0) : vf) - 0.25 - 0.7 * b]
  };
}

// plates sliding past each other: nothing is made and nothing is lost
function slide(d, L, R) {
  const off = d / 2, mixed = L !== R;
  const base = x => { const T = x < 0 ? L : R; return !T ? FLOOR : mixed ? FLOOR + (LAND - FLOOR) * sm(0, 1, Math.abs(x)) : LAND; };
  const zoff = x => (x < 0 ? off : -off);                                // how far this side has slid along the fault
  const h = (x, z) => {
    const a = Math.abs(x), T = x < 0 ? L : R, zz = z - zoff(x);
    if (T) return base(x) + (0.03 * (1 + rough(x, zz)) + 0.075 * (1 + Math.cos(3 * KZ * zz + 0.7 * Math.sin(0.8 * x))) * sm(0.3, 1.8, a)) * (mixed ? sm(0.2, 1, a) : 1) - (mixed ? 0 : 0.06 * bump(x / 0.15));
    return FLOOR + 0.025 * rough(x, zz) + 0.025 * (1 + Math.cos(2 * KZ * zz + x)) * sm(0.3, 1.5, a) - 0.05 * bump(x / 0.15);
  };
  const col = x => {
    const a = Math.abs(x), T = x < 0 ? L : R;
    if (!T) return put(0, FLOOR - CR_O, LI_O);
    return mixed ? put(1, base(x) - CR_O - (CR_L - CR_O) * sm(0, 1.8, a), LI_O + (LI_L - LI_O) * sm(0, 2.5, a)) : put(1, LAND - CR_L, LI_L);
  };
  const ticks = [];
  for (let j = 1; j < 13; j++) ticks.push(-j * 0.8, j * 0.8);
  return {
    kind: 'slide', info: 'slide', stage: d < 0.25 ? 'start' : 'slide',
    h, col, mat: x => x, zoff, bounds: mixed ? [0] : [], ticks, magma: [], vents: [], fault: true,
    labels: [{ t: 'fault', x: 0, z: -2.4, off: 0.5 }],
    line: { l: wrapZ(1 + off), r: wrapZ(1 - off) },
    flags: [{ x: -1.6, z: wrapZ(-1 + off) }, { x: 1.6, z: wrapZ(-1 - off) }],
    arrows: [{ x: -5, z: 0, dx: 0, dz: 1 }, { x: 5, z: 0, dx: 0, dz: -1 }],
    quake: (a, b) => [(a - 0.5) * 0.2, base(0) - 0.15 - 2.2 * b]
  };
}
function build(L, R, move, d) {
  if (move === 'past') return slide(d, L, R);
  if (move === 'apart') return spread(d, L, R);
  if (L && R) return collide(d);
  return L ? mirror(subduct(d, 1)) : subduct(d, R);                      // the ocean plate sinks; of two ocean plates, the left one
}

// ------------------------------------------------------------------ content
const INFO = {
  collide: { title: 'Two continents collide', real: 'The Himalayas, the Alps, the Carpathians', text: {
    start: 'Both plates carry thick, light continental crust. Press Run time and see what happens when they are pushed together.',
    crumple: 'Neither continent can sink into the mantle: both are too light. The crust between them is squeezed, folds like a pushed tablecloth and piles up.',
    high: 'The crust here is now more than twice as thick as before. It rises into a high range and also sinks into the mantle as a deep root.' } },
  subL: { title: 'An ocean plate dives under a continent', real: 'The Andes', text: {
    start: 'Oceanic crust is thin but heavy. Continental crust is thick but light. Press Run time to see which one goes down.',
    dive: 'The heavy ocean plate bends and sinks under the continent. A deep-sea trench marks the place where it disappears.',
    volc: 'About 100 km down, water from the sinking plate makes the hot mantle above it melt. The magma rises and builds a row of volcanoes, and the squeezed edge of the continent is pushed up as well.' } },
  subO: { title: 'One ocean plate dives under another', real: 'Japan, the Mariana Islands', text: {
    start: 'Both plates are oceanic. The older one is colder and heavier, so that is the one that will sink.',
    dive: 'The heavier plate bends down steeply and makes a very deep trench.',
    volc: 'Magma rises from above the sinking plate and builds volcanoes on the sea floor. They are still under water.',
    isl: 'The volcanoes have grown out of the sea and make a row of islands.' } },
  spreadO: { title: 'Two ocean plates move apart', real: 'The Mid-Atlantic Ridge, Iceland', text: {
    start: 'Press Run time and watch the gap between the two plates.',
    ocean: 'Hot mantle rises into the gap, melts and hardens into new sea floor. The young, warm crust stands higher than the old, cold sea floor: it is an underwater mountain range.' } },
  spreadL: { title: 'A continent is torn apart', real: 'The East African Rift, the Red Sea, the Atlantic Ocean', text: {
    start: 'Both plates are continents. Press Run time and pull them apart.',
    rift: 'The crust is stretched thin. A long strip in the middle sinks and makes a rift valley, with raised edges on both sides.',
    flood: 'The valley floor has sunk below sea level and the sea floods in. The continent is about to break in two.',
    ocean: 'The continent has split. Between the two halves magma makes new sea floor, and the new ocean grows wider every year.' } },
  spreadM: { title: 'An ocean opens next to a continent', real: 'The coasts of the Atlantic Ocean', text: {
    start: 'Press Run time and watch the gap between the two plates.',
    ocean: 'New sea floor forms in the gap and the continent drifts away from the ridge. Its edge is quiet now: no trench and no volcanoes.' } },
  slide: { title: 'Two plates slide past each other', real: 'The San Andreas Fault in California', text: {
    start: 'The yellow line runs straight across both plates. Press Run time and watch what happens to it.',
    slide: 'Crust is neither made nor destroyed here, so no mountains rise. The plates stick together, then slip with a jolt: that is an earthquake.' } }
};
const peakLine = m => (m < 0 ? 'The highest point is still under the sea.' : m < 1014 ? 'Lowland and hills so far.'
  : m < 2655 ? 'Higher than Kékes, the top of Hungary (1,014 m).' : m < 4800 ? 'Higher than Gerlach Peak, the top of the Carpathians (2,655 m).'
  : m < 8849 ? 'Higher than Mont Blanc, the top of the Alps (about 4,800 m).' : 'Higher than Mount Everest (8,849 m).');
const TOUR = [
  { title: 'The ground is in pieces', L: 0, R: 1, move: 'together', t: 0, run: false,
    text: 'The Earth\'s hard outer shell is broken into huge pieces called plates. A plate is the crust plus the solid top of the mantle, about 100 km thick altogether. It rides on hotter mantle that is soft enough to flow very slowly.' },
  { title: 'Two kinds of crust', L: 0, R: 1, move: 'together', t: 0, run: false,
    text: 'Look at the cut face. Under the sea the crust is thin, dark and heavy. Under the continents it is thick and light. This difference decides what happens when two plates meet.' },
  { title: 'Slow, but for a very long time', L: 0, R: 1, move: 'together', t: 0, run: true,
    text: 'Plates move a few centimetres a year, about as fast as your fingernails grow. That sounds like nothing, but in a million years it adds up to 50 km. Watch the flags and the clock.' },
  { title: 'Ocean meets continent', L: 0, R: 1, move: 'together', t: 10, run: true,
    text: 'The heavy ocean plate bends and dives under the light continent. Deep down it gives off water, which makes the mantle above it melt. The magma rises and builds volcanoes. The Andes grew like this.' },
  { title: 'Continent meets continent', L: 1, R: 1, move: 'together', t: 0, run: true,
    text: 'Now neither plate can sink: both are too light. The crust between them is squeezed, folds like a pushed tablecloth and piles up into fold mountains. There are no volcanoes here. The Himalayas, the Alps and the Carpathians grew like this.' },
  { title: 'Mountains have roots', L: 1, R: 1, move: 'together', t: 30, run: false,
    text: 'The thickened crust does not only rise, it also sinks deeper into the mantle, like an iceberg in water. Under the Himalayas the crust is about 70 km thick, twice the usual. The range is still rising a few millimetres a year, while ice and rivers wear it down.' },
  { title: 'Where plates move apart', L: 0, R: 0, move: 'apart', t: 0, run: true,
    text: 'Mountains also grow where plates separate. Hot mantle rises into the gap and hardens into new sea floor. The warm young crust stands high and makes the mid-ocean ridges, the longest mountain chain on Earth, almost all of it under water.' },
  { title: 'Where plates slide past', L: 1, R: 1, move: 'past', t: 0, run: true,
    text: 'Here crust is neither made nor destroyed, so no mountains grow. The plates stick together until the strain is too much, then slip with a jolt. That jolt is an earthquake.' }
];
const TASKS = [
  { q: 'Build a mountain range that has no volcanoes.', setup: () => set({ L: 0, R: 0, move: 'together', speed: 5 }, 0, false),
    check: () => M.kind === 'collide' && S.peak >= 3000,
    yes: 'Two continents are both too light to sink, so nothing melts underneath. The crust just folds and piles up. The Himalayas, the Alps and the Carpathians are ranges like this.',
    hint: 'Not yet. Volcanoes need a plate that sinks and melts the mantle. Which kind of plate never sinks? Choose the plates, then run the time until the range is at least 3,000 m high.' },
  { q: 'Make a row of volcanoes on the edge of a continent.', setup: () => set({ L: 1, R: 1, move: 'apart', speed: 5 }, 0, false),
    check: () => M.kind === 'subduct' && M.over === 1 && M.volcanoes >= 2,
    yes: 'The ocean plate sinks, the mantle above it melts, and the magma comes up through the edge of the continent. The Andes are the longest range of this kind.',
    hint: 'Not yet. You need a plate that sinks under a continent. Push an ocean plate and a continent together and give it time: the volcanoes appear only when the sinking plate is deep enough.' },
  { q: 'Raise new islands out of the open ocean.', setup: () => set({ L: 1, R: 1, move: 'together', speed: 5 }, 0, false),
    check: () => M.kind === 'subduct' && !M.over && S.peak > 0,
    yes: 'One ocean plate sinks under the other, and volcanoes grow up from the sea floor until they break the surface. Japan and the Mariana Islands were built like this.',
    hint: 'Not yet. Islands in the open ocean are the tops of volcanoes. Push two ocean plates together and wait until the volcanoes reach the surface.' },
  { q: 'Make at least 500 km of new sea floor.', setup: () => set({ L: 1, R: 1, move: 'together', speed: 5 }, 10, false),
    check: () => M.kind === 'spread' && M.newFloor >= 500,
    yes: 'Where plates move apart, magma fills the gap and hardens into new sea floor. The Atlantic Ocean grows a few centimetres wider every year in this way.',
    hint: 'Not yet. New crust forms only where plates move apart. Pull the plates apart and run the time. The stripes on the sea floor are the new crust.' },
  { q: 'Lift a range above 6,000 m in less than 10 million years.', setup: () => set({ L: 1, R: 1, move: 'together', speed: 3 }, 0, false),
    check: () => S.move === 'together' && S.peak >= 6000 && S.t <= 10,
    yes: 'A faster plate does the same work in less time. India is still pushing into Asia at about 4 to 5 cm a year, which is fast for a continent.',
    hint: 'Not yet. Either the range is not high enough or too much time has passed. Press Start again, raise the speed, then run the time.' }
];

// ------------------------------------------------------------------ state
const S = { L: 0, R: 1, move: 'together', speed: 5, t: 0, d: 0, run: true, names: true, sea: true, quakes: true, mode: 'explore', tour: 0, quiz: null, touched: false, peak: 0, deep: 0 };
let M = build(S.L, S.R, S.move, 0), dirty = true;
let ui = null;                                                           // the model-first look (focus-plates.js) plugs in here: { glow(), arrows }

// ------------------------------------------------------------------ 3D
const NX = 160, NZ = 48, VX = NX + 1, VZ = NZ + 1, DX = 2 * X / NX;
const xs = new Float32Array(VX), zs = new Float32Array(VZ);
for (let i = 0; i < VX; i++) xs[i] = -X + i * DX;
for (let j = 0; j < VZ; j++) zs[j] = -HW + j * W / NZ;
const rgb = v => [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255], css = v => '#' + v.toString(16).padStart(6, '0');
const COL = { land: 0xc9a874, ocean: 0x55616d, fresh: 0x6b7885, stripe: 0x48545f, lith: 0x8a6248, soft0: 0xe8903f, soft1: 0xc4501e, water0: 0x6cb6e6, water1: 0x2a6ba6 };
const CRUST = [COL.ocean, COL.land, COL.fresh];
const PAL = { green: rgb(0x7fa85a), dry: rgb(0xa39063), rock: rgb(0x8c857f), snow: rgb(0xf5f7f9), sand: rgb(0xcdbf93), mud: rgb(0x707c80),
  basalt: rgb(0x56626e), newA: rgb(0x48545f), newB: rgb(0x6b7885), ash: rgb(0x5b4c47), hot: rgb(0xff7a2e), glow: rgb(0xffc233) };
const softAt = y => { const t = clamp((-1 - y) / (-1 - YB), 0, 1), a = rgb(COL.soft0), b = rgb(COL.soft1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const waterAt = y => { const t = clamp(-y / 2.6, 0, 1), a = rgb(COL.water0), b = rgb(COL.water1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };

let renderer, scene, camera, cam, tgt, started = false;
const tPos = new Float32Array(VX * VZ * 3), tCol = new Float32Array(VX * VZ * 3);
let terrain, sides = [], water, faceTex, fctx, flagObj = [], arrowObj = [], ribbons = [], ventObj = [], puffs, labels = [], clock = 0;
const cT = new Int8Array(VX), cS = new Int8Array(VX), cM = new Float32Array(VX), cZ = new Float32Array(VX), cHot = new Float32Array(VX), cG = new Float32Array(VX);
const faces = [];
const fTop = new Float32Array(VX), fMo = new Float32Array(VX), fLi = new Float32Array(VX), fFo = new Float32Array(VX);
const CW = 1600, CH = Math.round(CW * (YT - YB) / (2 * X)), PX = CW / (2 * X);
const fx = x => (x + X) * PX, fy = y => (YT - y) * PX;

function init() {
  const canvas = $('#pGl');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.5, 300);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x556070, 0.8));
  const sun = new THREE.DirectionalLight(0xffffff, 0.8); sun.position.set(-7, 11, 9); scene.add(sun);
  cam = { th: 0.5, ph: 0.4, zoom: 1, tth: 0.5, tph: 0.4, tzoom: 1, dist: 40 };
  tgt = new THREE.Vector3(0, -1.9, 0);

  // the ground
  const tg = new THREE.BufferGeometry(), idx = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * VX + i, b = a + 1, c = a + VX, e = c + 1; idx.push(a, c, b, b, c, e); }
  tg.setIndex(idx); tg.setAttribute('position', new THREE.BufferAttribute(tPos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
  terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }));
  terrain.frustumCulled = false; scene.add(terrain);
  tg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -1.5, 0), 14);   // for picking: the ground changes shape, so its sphere is set by hand

  // the cut faces at the front and the back share one drawing
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; fctx = cv.getContext('2d');
  faceTex = new THREE.CanvasTexture(cv); faceTex.minFilter = THREE.LinearFilter; faceTex.generateMipmaps = false;
  const fm = new THREE.MeshBasicMaterial({ map: faceTex, alphaTest: 0.5, side: THREE.DoubleSide });
  for (const z of [HW, -HW]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, YT - YB), fm); m.position.set(0, (YT + YB) / 2, z); scene.add(m); faces.push(m); }
  // the two ends: crust, plate, soft mantle and sea as four bands
  for (const x of [-X, X]) {
    const n = VZ * 8, g = new THREE.BufferGeometry(), id = [], o = { x, pos: new Float32Array(n * 3), col: new Float32Array(n * 3) };
    for (let s = 0; s < 4; s++) for (let j = 0; j < NZ; j++) { const a = (s * VZ + j) * 2; id.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setIndex(id); g.setAttribute('position', new THREE.BufferAttribute(o.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(o.col, 3));
    o.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); o.mesh.frustumCulled = false;
    scene.add(o.mesh); sides.push(o);
  }
  const bottom = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, W), new THREE.MeshBasicMaterial({ color: COL.soft1, side: THREE.DoubleSide }));
  bottom.rotation.x = -Math.PI / 2; bottom.position.y = YB; scene.add(bottom);
  water = new THREE.Mesh(new THREE.PlaneGeometry(2 * X, W), new THREE.MeshBasicMaterial({ color: 0x3f8fd4, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
  water.rotation.x = -Math.PI / 2; water.position.y = -0.004; scene.add(water);

  // two flags that ride on the plates
  for (const c of [0xcf3f37, 0x2f62cc]) {
    const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), new THREE.MeshStandardMaterial({ color: 0x2c3238, roughness: 0.6 }));
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.6, -0.17, 0, 0, -0.34, 0]), 3));
    const cloth = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    g.add(pole, cloth); scene.add(g); flagObj.push({ g, pole, cloth });
  }
  // arrows that show which way each plate moves
  const sh = new THREE.Shape(); [[-0.9, -0.14], [0.25, -0.14], [0.25, -0.36], [0.9, 0], [0.25, 0.36], [0.25, 0.14], [-0.9, 0.14]].forEach(([a, b], i) => (i ? sh.lineTo(a, b) : sh.moveTo(a, b)));
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0xf0a400, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
    m.rotation.x = -Math.PI / 2; scene.add(m); arrowObj.push(m);
  }
  // the yellow line across a fault, one half on each plate
  for (let i = 0; i < 2; i++) {
    const n = NX / 2 + 1, g = new THREE.BufferGeometry(), id = [], pos = new Float32Array(n * 6);
    for (let k = 0; k < n - 1; k++) { const a = k * 2; id.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setIndex(id); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffc233, side: THREE.DoubleSide })); m.frustumCulled = false;
    scene.add(m); ribbons.push({ m, pos });
  }
  // glowing craters and their smoke
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff6a1f })); scene.add(m); ventObj.push(m); }
  puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xd3d7da, transparent: true, opacity: 0.42, depthWrite: false }), 9);
  puffs.frustumCulled = false; scene.add(puffs);

  bindStage(canvas); bindDock(); buildPanel();
  new ResizeObserver(resize).observe($('#pStage'));
  resize(); syncControls();
  requestAnimationFrame(tick);
}

let pr = 0, pg = 0, pb = 0;
const ink = c => { pr = c[0]; pg = c[1]; pb = c[2]; }, mixTo = (c, t) => { pr += (c[0] - pr) * t; pg += (c[1] - pg) * t; pb += (c[2] - pb) * t; };
function paint(k, x, z, y, i) {
  const n = rough(1.7 * cM[i], z - cZ[i]), cone = M.cone ? M.cone(x, z) : 0, km = y * 4 + 0.3 * n;
  if (y > 0.004) {
    ink(PAL.green); mixTo(PAL.dry, sm(0.5, 2, km)); mixTo(PAL.rock, sm(2, 3.8, km));
    if (cone > 0) mixTo(PAL.ash, Math.min(1, cone * 1.5));
    mixTo(PAL.snow, sm(4.3, 5.2, km + 0.2 * n));
  } else {
    const t = cT[i];
    if (t === 1) { ink(PAL.sand); mixTo(PAL.mud, sm(0, -0.8, y)); } else ink(t === 2 ? (cS[i] ? PAL.newA : PAL.newB) : PAL.basalt);
    if (cone > 0) mixTo(PAL.ash, Math.min(1, cone * 1.5));
    if (cHot[i] > 0) mixTo(PAL.hot, cHot[i]);
  }
  if (cone > 0.82) mixTo(PAL.hot, Math.min(1, (cone - 0.82) * 6));
  if (cG[i] > 0) mixTo(PAL.glow, cG[i]);                                 // the strip of ground a caption is talking about
  const s = 0.95 + 0.05 * n;
  tCol[k] = pr * s; tCol[k + 1] = pg * s; tCol[k + 2] = pb * s;
}
function updateTerrain() {
  const glow = ui && ui.glow ? ui.glow() : null;
  for (let i = 0; i < VX; i++) { const x = xs[i]; cG[i] = glow ? glow(x) : 0; cT[i] = M.col(x).t; cM[i] = M.mat(x); cZ[i] = M.zoff ? M.zoff(x) : 0; cS[i] = M.stripe ? M.stripe(x) : 0; cHot[i] = M.hot ? M.hot(x) : 0; }
  let hi = -1e9, lo = 1e9, k = 0;
  for (let j = 0; j < VZ; j++) for (let i = 0; i < VX; i++, k += 3) {
    const x = xs[i], z = zs[j], y = M.h(x, z);
    tPos[k] = x; tPos[k + 1] = y; tPos[k + 2] = z;
    if (y > hi) hi = y; if (y < lo) lo = y;
    paint(k, x, z, y, i);
  }
  S.peak = Math.round(hi * M_U / 10) * 10; S.deep = Math.round(lo * M_U / 10) * 10;
  if (!terrain) return;
  const g = terrain.geometry; g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
}
function updateSides() {
  for (const o of sides) {
    const c = M.col(o.x), moho = c.moho, lith = c.lith, cc = rgb(CRUST[c.t]), li = rgb(COL.lith), i0 = o.x < 0 ? 0 : NX;
    let k = 0;
    const v = (y, z, q) => { o.pos[k] = o.x; o.pos[k + 1] = y; o.pos[k + 2] = z; o.col[k] = q[0]; o.col[k + 1] = q[1]; o.col[k + 2] = q[2]; k += 3; };
    for (let s = 0; s < 4; s++) for (let j = 0; j < VZ; j++) {
      const z = zs[j], top = tPos[(j * VX + i0) * 3 + 1], mo = Math.min(moho, top - 0.02), lb = Math.min(lith, mo - 0.02), wl = S.sea && top < 0 ? 0 : top;   // wl: the water line
      if (s === 0) { v(top, z, cc); v(mo, z, cc); }
      else if (s === 1) { v(mo, z, li); v(lb, z, li); }
      else if (s === 2) { v(lb, z, softAt(lb)); v(YB, z, softAt(YB)); }
      else { v(Math.max(wl, top), z, waterAt(0)); v(top, z, waterAt(wl)); }
    }
    const g = o.mesh.geometry; g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ the cut face, drawn as a picture
const at = (a, x) => { const f = clamp((x + X) / DX, 0, NX), i = Math.min(NX - 1, Math.floor(f)); return a[i] + (a[i + 1] - a[i]) * (f - i); };
function band(c, xa, xb, up, lo) {                                       // the area between two lines, from xa to xb
  const i0 = Math.ceil((xa + X) / DX + 1e-6), i1 = Math.floor((xb + X) / DX - 1e-6), flat = typeof lo === 'number';
  c.beginPath(); c.moveTo(fx(xa), fy(at(up, xa)));
  for (let i = i0; i <= i1; i++) c.lineTo(fx(xs[i]), fy(up[i]));
  c.lineTo(fx(xb), fy(at(up, xb))); c.lineTo(fx(xb), fy(flat ? lo : at(lo, xb)));
  if (!flat) for (let i = i1; i >= i0; i--) c.lineTo(fx(xs[i]), fy(lo[i]));
  c.lineTo(fx(xa), fy(flat ? lo : at(lo, xa))); c.closePath();
}
function line(c, xa, xb, f) {
  const i0 = Math.ceil((xa + X) / DX + 1e-6), i1 = Math.floor((xb + X) / DX - 1e-6);
  c.beginPath(); c.moveTo(fx(xa), fy(f(xa)));
  for (let i = i0; i <= i1; i++) c.lineTo(fx(xs[i]), fy(f(xs[i])));
  c.lineTo(fx(xb), fy(f(xb)));
}
function arrow2(c, x, y, ux, uy, len) {
  const x2 = x + ux * len, y2 = y + uy * len, bx = x2 - ux * 0.34, by = y2 - uy * 0.34;
  for (const [st, lw] of [['rgba(20,25,30,0.45)', 13], ['#ffffff', 7]]) {
    c.strokeStyle = c.fillStyle = st; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(fx(x), fy(y)); c.lineTo(fx(bx), fy(by)); c.stroke();
    c.lineWidth = lw - 7;
    c.beginPath(); c.moveTo(fx(x2), fy(y2)); c.lineTo(fx(bx - uy * 0.2), fy(by + ux * 0.2)); c.lineTo(fx(bx + uy * 0.2), fy(by - ux * 0.2)); c.closePath(); c.fill(); if (lw > 7) c.stroke();
  }
}
function drawSlab(c) {
  const P = M.slab.top, n = P.length;
  if (n < 2) return;
  const nx = new Float32Array(n), ny = new Float32Array(n), al = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    let qx = ty, qy = -tx; if (qy > 0) { qx = -qx; qy = -qy; }               // points down, into the plate
    nx[i] = qx; ny[i] = qy; al[i] = i ? al[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) : 0;
  }
  const path = (o1, o2) => {
    c.beginPath();
    for (let i = 0; i < n; i++) { const a = fx(P[i][0] + nx[i] * o1), b = fy(P[i][1] + ny[i] * o1); if (i) c.lineTo(a, b); else c.moveTo(a, b); }
    if (o2 !== undefined) { for (let i = n - 1; i >= 0; i--) c.lineTo(fx(P[i][0] + nx[i] * o2), fy(P[i][1] + ny[i] * o2)); c.closePath(); }
  };
  path(CR_O, PL); c.fillStyle = css(COL.lith); c.fill();
  path(0, CR_O); c.fillStyle = css(COL.ocean); c.fill();
  // marks that ride down with the plate
  c.strokeStyle = 'rgba(10,15,20,0.4)'; c.lineWidth = 2; c.beginPath();
  for (let a = M.slab.phase, i = 1; a < al[n - 1]; a += 0.8) {
    while (i < n - 1 && al[i] < a) i++;
    const f = (a - al[i - 1]) / ((al[i] - al[i - 1]) || 1), x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, y = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f;
    c.moveTo(fx(x), fy(y)); c.lineTo(fx(x + nx[i] * CR_O), fy(y + ny[i] * CR_O));
  }
  c.stroke();
  c.lineWidth = 2; c.strokeStyle = 'rgba(25,35,45,0.6)'; path(0); c.stroke();
  c.lineWidth = 1.5; c.strokeStyle = 'rgba(40,25,15,0.45)'; path(CR_O); c.stroke();
  c.setLineDash([9, 7]); c.strokeStyle = 'rgba(60,25,10,0.55)'; path(PL); c.stroke(); c.setLineDash([]);
  if (M.slab.under > 2.4) {                                               // an arrow down the plate
    let i = n - 1; while (i > 1 && al[n - 1] - al[i] < 1.7) i--;
    const j = Math.min(n - 1, i + 3), tx = P[j][0] - P[i][0], ty = P[j][1] - P[i][1], l = Math.hypot(tx, ty) || 1;
    arrow2(c, P[i][0] + nx[i] * 1.3, P[i][1] + ny[i] * 1.3, tx / l, ty / l, 1.15);
  }
}
function drawFace() {
  const c = fctx;
  c.clearRect(0, 0, CW, CH);
  for (let i = 0; i < VX; i++) {
    const q = M.col(xs[i]);
    fTop[i] = tPos[(NZ * VX + i) * 3 + 1];                                // the front edge of the ground, so the two meet exactly
    fMo[i] = Math.min(q.moho, fTop[i] - 0.02); fLi[i] = Math.min(q.lith, fMo[i] - 0.02); fFo[i] = q.fo;
  }
  // soft mantle under everything, then the solid mantle of the plates, then the crust
  const sg = c.createLinearGradient(0, fy(-1), 0, fy(YB)); sg.addColorStop(0, css(COL.soft0)); sg.addColorStop(1, css(COL.soft1));
  band(c, -X, X, fTop, YB); c.fillStyle = sg; c.fill();
  band(c, -X, X, fMo, fLi); c.fillStyle = css(COL.lith); c.fill();
  const cuts = [-X].concat(M.bounds, [X]), kinds = [];
  for (let s = 0; s < cuts.length - 1; s++) {
    const a = cuts[s], b = cuts[s + 1]; if (b - a < 1e-4) { kinds.push(-1); continue; }
    const t = M.col((a + b) / 2).t; kinds.push(t);
    band(c, a - (s ? 0.006 : 0), b, fTop, fMo); c.fillStyle = css(CRUST[t]); c.fill();
  }
  if (M.stripes) {                                                        // new sea floor, in bands of the same age on both sides of the ridge
    const g = M.stripes.g, w = M.stripes.w; c.fillStyle = css(COL.stripe);
    for (let k = 1; k * w < g; k += 2) for (const s of [-1, 1]) {
      const a = Math.max(0, g - (k + 1) * w), b = g - k * w;
      band(c, s < 0 ? -b : a, s < 0 ? -a : b, fTop, fMo); c.fill();
    }
  }
  if (M.slab) drawSlab(c);
  if (S.sea) {
    const wg = c.createLinearGradient(0, fy(0), 0, fy(-2.6)); wg.addColorStop(0, css(COL.water0)); wg.addColorStop(1, css(COL.water1));
    c.beginPath(); c.moveTo(fx(-X), fy(0));
    for (let i = 0; i < VX; i++) c.lineTo(fx(xs[i]), fy(Math.min(fTop[i], 0)));
    c.lineTo(fx(X), fy(0)); c.closePath(); c.fillStyle = wg; c.fill();
  }
  // layers of rock in the continents: they bend where the crust is squeezed
  c.strokeStyle = 'rgba(95,60,25,0.42)'; c.lineWidth = 2;
  for (let s = 0; s < kinds.length; s++) if (kinds[s] === 1) for (const f of [0.2, 0.42, 0.64, 0.86]) {
    line(c, cuts[s], cuts[s + 1], x => { const t = at(fTop, x), m = at(fMo, x); return t - f * (t - m) + at(fFo, x) * (1 - 0.4 * f) * Math.min(1, (t - m) / 1.2); });
    c.stroke();
  }
  // marks that ride with the crust
  c.strokeStyle = 'rgba(10,15,20,0.3)'; c.lineWidth = 2; c.beginPath();
  for (const x of M.ticks) { c.moveTo(fx(x), fy(at(fTop, x))); c.lineTo(fx(x), fy(at(fMo, x))); }
  c.stroke();
  if (M.fault) { c.strokeStyle = 'rgba(15,15,15,0.75)'; c.lineWidth = 4; c.beginPath(); c.moveTo(fx(0), fy(at(fTop, 0))); c.lineTo(fx(0), fy(at(fLi, 0))); c.stroke(); }
  // magma
  for (const m of M.magma) {
    if (m.a <= 0.01) continue;
    if (m.x2 !== undefined) { c.strokeStyle = 'rgba(255,196,70,' + m.a.toFixed(3) + ')'; c.lineWidth = m.w * PX; c.lineCap = 'round'; c.beginPath(); c.moveTo(fx(m.x), fy(m.y)); c.lineTo(fx(m.x2), fy(m.y2)); c.stroke(); continue; }
    c.save(); c.translate(fx(m.x), fy(m.y)); c.scale(m.rx * PX, m.ry * PX);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1), a = m.a.toFixed(3);
    g.addColorStop(0, 'rgba(255,246,180,' + a + ')'); g.addColorStop(0.5, 'rgba(255,176,46,' + a + ')'); g.addColorStop(1, 'rgba(232,80,26,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  }
  // outlines
  c.lineJoin = 'round'; c.lineWidth = 2; c.strokeStyle = 'rgba(25,35,45,0.6)'; line(c, -X, X, x => at(fTop, x)); c.stroke();
  c.lineWidth = 1.5; c.strokeStyle = 'rgba(40,25,15,0.45)'; line(c, -X, X, x => at(fMo, x)); c.stroke();
  c.setLineDash([9, 7]); c.strokeStyle = 'rgba(60,25,10,0.55)'; line(c, -X, X, x => at(fLi, x)); c.stroke(); c.setLineDash([]);
  // which way the plates go
  for (const a of M.arrows) {
    if (a.dx) { const x = Math.sign(a.x) * 4.8; arrow2(c, x - a.dx * 0.65, (at(fMo, x) + at(fLi, x)) / 2, a.dx, 0, 1.3); continue; }
    const x = Math.sign(a.x) * 1.3, y = (at(fMo, x) + at(fLi, x)) / 2;     // toward you (dot) or away from you (cross)
    for (const [st, lw] of [['rgba(20,25,30,0.45)', 11], ['#ffffff', 5]]) {
      c.strokeStyle = c.fillStyle = st; c.lineWidth = lw; c.beginPath(); c.arc(fx(x), fy(y), 0.3 * PX, 0, 7); c.stroke();
      if (a.dz > 0) { c.beginPath(); c.arc(fx(x), fy(y), lw + 2, 0, 7); c.fill(); }
      else { const r = 0.19 * PX; c.beginPath(); c.moveTo(fx(x) - r, fy(y) - r); c.lineTo(fx(x) + r, fy(y) + r); c.moveTo(fx(x) + r, fy(y) - r); c.lineTo(fx(x) - r, fy(y) + r); c.stroke(); }
    }
  }
  // earthquakes: where rock breaks as the plates grind along
  if (S.quakes && S.d > 0.05) for (let s = 0; s < 2; s++) {
    const cyc = S.t * 0.7 + s * 0.5, n = Math.floor(cyc), p = cyc - n, q = M.quake(hash(n * 2 + s * 7 + 1), hash(n * 3 + s * 11 + 2));
    c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,' + (0.95 * (1 - p)).toFixed(3) + ')';
    c.beginPath(); c.arc(fx(q[0]), fy(q[1]), (0.1 + 0.55 * p) * PX, 0, 7); c.stroke();
    c.fillStyle = 'rgba(214,32,24,' + (1 - p * p).toFixed(3) + ')'; c.beginPath(); c.arc(fx(q[0]), fy(q[1]), 7, 0, 7); c.fill();
  }
  faceTex.needsUpdate = true;
}

// ------------------------------------------------------------------ things that stand on the ground
function updateProps() {
  water.visible = S.sea;
  M.flags.forEach((f, i) => {
    const o = flagObj[i]; o.g.visible = !f.gone; if (f.gone) return;
    const y = M.h(f.x, f.z), len = Math.max(y, S.sea ? 0 : y) + 1 - y;
    o.g.position.set(f.x, y, f.z); o.pole.scale.y = len; o.pole.position.y = len / 2; o.cloth.position.y = len;
  });
  arrowObj.forEach((m, i) => {
    const a = M.arrows[i]; m.visible = !!a && !(ui && ui.arrows === false); if (!a) return;
    let y = 0; for (let k = -2; k <= 2; k++) y = Math.max(y, M.h(a.x + a.dx * k * 0.45, a.z + a.dz * k * 0.45));
    m.userData = { x: a.x, y: y + 0.45, z: a.z, dx: a.dx, dz: a.dz }; m.rotation.z = Math.atan2(-a.dz, a.dx);
  });
  ribbons.forEach((r, i) => {
    r.m.visible = !!M.line; if (!M.line) return;
    const z = clamp(i ? M.line.r : M.line.l, -HW + 0.12, HW - 0.12), n = NX / 2 + 1;
    for (let k = 0; k < n; k++) {
      const x = xs[i ? NX / 2 + k : k], xe = i ? Math.max(x, 0.001) : Math.min(x, -0.001), y = M.h(xe, z) + 0.07, o = k * 6;
      r.pos[o] = xe; r.pos[o + 1] = y; r.pos[o + 2] = z - 0.11; r.pos[o + 3] = xe; r.pos[o + 4] = y; r.pos[o + 5] = z + 0.11;
    }
    r.m.geometry.attributes.position.needsUpdate = true;
  });
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < 3; i++) {
    const v = M.vents[i], on = !!v && v.g > 0.02, y = on ? M.h(v.x, v.z) : 0, air = on && (y > 0 || !S.sea);
    ventObj[i].visible = on;
    if (on) { ventObj[i].position.set(v.x, y, v.z); ventObj[i].scale.setScalar(0.6 + 0.6 * v.g); }
    for (let j = 0; j < 3; j++) {
      const u = frac(S.t * 0.9 + j / 3 + i * 0.37), s = air ? (0.09 + 0.26 * u) * Math.min(1, (1 - u) * 4) * Math.min(1, u * 6) * v.g : 0;
      if (on) p.set(v.x + 0.3 * u, y + 0.12 + 1.3 * u, v.z - 0.15 * u); else p.set(0, -50, 0);
      puffs.setMatrixAt(i * 3 + j, mt.compose(p, q, sc.setScalar(Math.max(s, 1e-4))));
    }
  }
  puffs.instanceMatrix.needsUpdate = true;
  // names
  labels = M.labels.map(l => (l.face ? l : { t: l.t, x: l.x, z: l.z, y: Math.max(M.h(l.x, l.z), S.sea ? 0 : -9) + l.off }));
  for (const x of [-7.4, 7.4]) { const c = M.col(x), t = c.t, mo = c.moho; labels.push({ t: t === 1 ? 'continental crust' : 'oceanic crust', x, y: (M.h(x, HW) + mo) / 2, face: true }); }
  const c = M.col(-7.3); labels.push({ t: 'solid mantle (part of the plate)', x: -7.3, y: (c.moho + c.lith) / 2, face: true });
  labels.push({ t: 'soft, slowly flowing mantle', x: 5.8, y: -5.6, face: true });
}
const tagPool = [], V3 = new THREE.Vector3();
function updateTags() {
  const st = $('#pStage'), w = st.clientWidth, h = st.clientHeight, front = Math.cos(cam.th) > 0.15, box = $('#pLabels');
  let n = 0;
  if (S.names) for (const l of labels) {
    if (l.face && !front) continue;
    V3.set(l.x, l.y, l.face ? HW : l.z).project(camera);
    if (V3.z > 1 || Math.abs(V3.x) > 0.98 || Math.abs(V3.y) > 0.96) continue;
    let e = tagPool[n];
    if (!e) { e = document.createElement('span'); e.className = 'tag pill'; e._t = ''; box.appendChild(e); tagPool[n] = e; }
    if (e._t !== l.t) { e._t = l.t; e.textContent = l.t; }
    if (e.hidden) e.hidden = false;
    e.style.transform = 'translate(' + ((V3.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-V3.y * 0.5 + 0.5) * h).toFixed(1) + 'px) translate(-50%,-50%)';
    n++;
  }
  for (let i = n; i < tagPool.length; i++) if (!tagPool[i].hidden) tagPool[i].hidden = true;
}

// for the model-first look: where a point of the model is in the stage, and what a tap lands on (the ground, or a cut face)
function toScreen(p, out) {
  const st = $('#pStage');
  V3.set(p.x, p.y, p.z).project(camera);
  out.x = (V3.x * 0.5 + 0.5) * st.clientWidth; out.y = (-V3.y * 0.5 + 0.5) * st.clientHeight; out.ok = V3.z < 1;
  return out;
}
let RC, ND;
function pickAt(cx, cy) {
  if (!renderer) return null;
  if (!RC) { RC = new THREE.Raycaster(); ND = new THREE.Vector2(); }
  const r = renderer.domElement.getBoundingClientRect();
  RC.setFromCamera(ND.set((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2), camera);
  for (const hit of RC.intersectObjects([terrain, faces[0], faces[1]])) {
    const p = hit.point, top = hit.object === terrain;
    if (top || p.y < M.h(p.x, p.z > 0 ? HW : -HW)) return { x: p.x, y: p.y, z: p.z, top };
    if (S.sea && p.y < 0) return { x: p.x, y: p.y, z: p.z, top: true };   // the sea, seen through its cut edge; higher up the face is see-through
  }
  return null;
}

function refresh() {
  S.d = S.speed * D_CM * S.t;
  M = build(S.L, S.R, S.move, S.d);
  updateTerrain();
  if (renderer) { updateSides(); drawFace(); updateProps(); readouts(); }
  dirty = false;
}
let last = 0;
function tick(now) {
  if (LAB.active !== 'plates') { last = now; requestAnimationFrame(tick); return; }
  const dt = clamp((now - last) / 1000 || 0.016, 0, 0.05); last = now;
  if (S.run) {
    S.t = Math.min(T_MAX, S.t + dt * 2.5); clock += dt; dirty = true;
    if (S.t >= T_MAX) { S.run = false; syncControls(); }
    $('#pTime').value = S.t;
  }
  if (dirty) refresh();
  placeCamera(dt);
  const sl = S.run ? frac(clock * 0.9) * 0.7 - 0.35 : 0;
  for (const m of arrowObj) if (m.visible) { const u = m.userData; m.position.set(u.x + u.dx * sl, u.y, u.z + u.dz * sl); }
  for (const f of flagObj) f.cloth.rotation.y = cam.th;
  updateTags();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
function placeCamera(dt) {
  const k = dt ? 1 - Math.exp(-dt * 6) : 1;
  cam.th += (cam.tth - cam.th) * k; cam.ph += (cam.tph - cam.ph) * k; cam.zoom += (cam.tzoom - cam.zoom) * k;
  const d = cam.dist * cam.zoom, c = Math.cos(cam.ph);
  camera.position.set(tgt.x + d * Math.sin(cam.th) * c, tgt.y + d * Math.sin(cam.ph), tgt.z + d * Math.cos(cam.th) * c);
  camera.lookAt(tgt);
}
function resize() {
  const s = $('#pStage'), w = s.clientWidth, h = s.clientHeight;
  if (!w || !h || !renderer) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const t = Math.tan((camera.fov * Math.PI) / 360);
  cam.dist = Math.max(7.4 / t, 11.6 / (t * camera.aspect));
  sizeChart(); dirty = true; placeCamera(0);
}
function bindStage(canvas) {
  const pts = new Map(); let pinch = 0;
  const touched = () => { if (!S.touched) { S.touched = true; $('#pHint').classList.add('gone'); } };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); touched();
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    canvas.classList.add('grabbing');
  });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { cam.tth -= dx * 0.0075; cam.tph = clamp(cam.tph + dy * 0.0075, 0.03, 1.4); }
    else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.tzoom = clamp(cam.tzoom * pinch / d, 0.35, 1.5); pinch = d; }
  });
  const up = e => { pts.delete(e.pointerId); canvas.classList.remove('grabbing'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); touched(); cam.tzoom = clamp(cam.tzoom * Math.exp(e.deltaY * 0.0012), 0.35, 1.5); }, { passive: false });
}

// ------------------------------------------------------------------ readouts and the chart
const fmt = n => (n < 0 ? '−' : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const speedWord = v => (v <= 3 ? 'a slow plate' : v <= 6 ? 'about as fast as fingernails grow' : 'a fast plate');
function readouts() {
  const set = (id, t) => { const e = $(id); if (e && e._t !== t) { e._t = t; e.textContent = t; } };
  const I = INFO[M.info], stage = M.info === 'subO' && M.stage === 'volc' && S.peak > 0 ? 'isl' : M.stage, tt = Math.round(S.t);
  set('#pClock', String(tt)); set('#pTimeNum', String(tt));
  set('#pSpeedNum', String(S.speed)); set('#pSpeedWord', speedWord(S.speed));
  set('#pTitle', I.title); set('#pFTime', tt === 1 ? '1 million year' : tt + ' million years'); set('#pFMoved', fmt(Math.round(S.d * KM_U / 10) * 10) + ' km');
  set('#pFHigh', fmt(S.peak) + ' m'); set('#pFLow', fmt(S.deep) + ' m'); set('#pFReal', I.real); set('#pWhat', I.text[stage] || '');
  set('#pChartText', peakLine(S.peak));
  drawChart();
}
const curves = new Map();
function peakAt(d) {                                                      // the highest point after the plates have moved d, for this pair and movement
  const key = [S.L, S.R, S.move].join();
  let a = curves.get(key);
  if (!a) {
    a = [];
    for (let k = 0; k <= 60; k++) { const m = build(S.L, S.R, S.move, k * 0.25); let hi = -1e9; for (let j = 0; j <= NZ; j += 2) for (let i = 0; i <= NX; i += 2) hi = Math.max(hi, m.h(xs[i], zs[j])); a.push(hi * M_U); }
    curves.set(key, a);
  }
  const f = clamp(d / 0.25, 0, 60), i = Math.min(59, Math.floor(f));
  return a[i] + (a[i + 1] - a[i]) * (f - i);
}
let chartCtx, cW = 0, cH = 0;
function sizeChart() {
  const c = $('#pChart'), r = Math.min(window.devicePixelRatio || 1, 2);
  cW = c.clientWidth; cH = c.clientHeight; if (!cW) return;
  c.width = Math.round(cW * r); c.height = Math.round(cH * r);
  chartCtx = c.getContext('2d'); chartCtx.setTransform(r, 0, 0, r, 0, 0);
}
function drawChart() {
  if (!chartCtx || !cW) return;
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  const c = chartCtx, w = cW, h = cH, Xp = t => 6 + (t / T_MAX) * (w - 14), Yp = m => h - 4 - ((m + 5000) / 16000) * (h - 8);
  c.clearRect(0, 0, w, h); c.font = '10px sans-serif'; c.lineWidth = 1;
  c.globalAlpha = 0.14; c.fillStyle = v('--poor'); c.fillRect(0, Yp(0), w, h - Yp(0)); c.globalAlpha = 1;
  c.strokeStyle = v('--line'); c.fillStyle = v('--ink-2'); c.textAlign = 'left'; c.textBaseline = 'bottom';
  for (const [m, name] of [[0, 'sea level'], [8849, 'Mount Everest']]) { c.setLineDash([3, 4]); c.beginPath(); c.moveTo(0, Yp(m)); c.lineTo(w, Yp(m)); c.stroke(); c.setLineDash([]); c.fillText(TR(name), 6, Yp(m) - 1); }
  c.textAlign = 'right'; c.fillText(TR('million years') + ' →', w - 4, h - 1);
  c.beginPath();
  for (let t = 0; t <= T_MAX; t += 0.5) { const x = Xp(t), y = Yp(peakAt(S.speed * D_CM * t)); if (t) c.lineTo(x, y); else c.moveTo(x, y); }
  c.strokeStyle = v('--hi'); c.lineWidth = 2; c.stroke();
  c.fillStyle = v('--rich'); c.beginPath(); c.arc(Xp(S.t), Yp(S.peak), 4.5, 0, 7); c.fill();
}

// ------------------------------------------------------------------ interface
function set(cfg, t, run) {
  Object.assign(S, cfg);
  if (t !== undefined) S.t = clamp(t, 0, T_MAX);
  if (run !== undefined) S.run = run;
  dirty = true; syncControls();
}
function syncControls() {
  const press = (sel, key, val) => { for (const b of root.querySelectorAll(sel + ' button')) b.setAttribute('aria-pressed', String(b.dataset[key] === String(val))); };
  press('#pLeft', 'v', S.L); press('#pRight', 'v', S.R); press('#pMove', 'move', S.move);
  $('#pSpeed').value = S.speed; $('#pTime').value = S.t;
  $('#pRun').setAttribute('aria-pressed', String(S.run)); $('#pNames').setAttribute('aria-pressed', String(S.names));
  $('#pSea').setAttribute('aria-pressed', String(S.sea)); $('#pQuakes').setAttribute('aria-pressed', String(S.quakes));
}
function bindDock() {
  for (const b of root.querySelectorAll('#pLeft button')) b.addEventListener('click', () => set({ L: +b.dataset.v }, 0, true));
  for (const b of root.querySelectorAll('#pRight button')) b.addEventListener('click', () => set({ R: +b.dataset.v }, 0, true));
  for (const b of root.querySelectorAll('#pMove button')) b.addEventListener('click', () => set({ move: b.dataset.move }, 0, true));
  $('#pSpeed').addEventListener('input', e => { S.speed = +e.target.value; dirty = true; });
  $('#pTime').addEventListener('input', e => { S.t = +e.target.value; S.run = false; dirty = true; syncControls(); });
  $('#pRun').addEventListener('click', () => { if (!S.run && S.t >= T_MAX) S.t = 0; set({}, undefined, !S.run); });
  $('#pReset').addEventListener('click', () => set({}, 0, false));
  $('#pNames').addEventListener('click', () => set({ names: !S.names }));
  $('#pSea').addEventListener('click', () => set({ sea: !S.sea }));
  $('#pQuakes').addEventListener('click', () => set({ quakes: !S.quakes }));
  for (const t of root.querySelectorAll('#pTabs button')) t.addEventListener('click', () => setMode(t.dataset.mode));
}
function buildPanel() {
  $('#pCard').innerHTML = `<p class="kicker">Happening now</p><h2 id="pTitle"></h2>
    <dl class="facts">
      <div><dt>Time</dt><dd id="pFTime"></dd></div>
      <div><dt>The plates have moved</dt><dd id="pFMoved"></dd></div>
      <div><dt>Highest point</dt><dd id="pFHigh"></dd></div>
      <div><dt>Deepest point</dt><dd id="pFLow"></dd></div>
      <div><dt>In the real world</dt><dd id="pFReal"></dd></div>
    </dl>
    <p class="fact plain"><b>What is going on:</b> <span id="pWhat"></span></p>`;
  $('#pTry').innerHTML = `<div class="pgroup"><h3>Things to try</h3><ul class="try">
      <li>Push two continents together and run the time. Watch the layers in the cut face fold.</li>
      <li>Change one continent to ocean. Which plate goes under, and where do the volcanoes come up?</li>
      <li>Switch off the Sea to look at the trench and the sea floor.</li>
      <li>Pull two continents apart until a new ocean opens between them.</li>
      <li>Double the speed. Do the mountains end up higher, or do they just get there sooner?</li></ul></div>`;
}
function setMode(mode) {
  S.mode = mode;
  for (const t of root.querySelectorAll('#pTabs button')) t.setAttribute('aria-selected', String(t.dataset.mode === mode));
  $('#pExplore').hidden = mode !== 'explore'; $('#pTour').hidden = mode !== 'tour'; $('#pQuiz').hidden = mode !== 'quiz';
  if (mode === 'tour') tourGo(0);
  if (mode === 'quiz') { S.quiz = null; renderQuiz(); }
}
function tourGo(i) {
  S.tour = clamp(i, 0, TOUR.length - 1);
  const t = TOUR[S.tour];
  set({ L: t.L, R: t.R, move: t.move, speed: 5, names: true, sea: true }, t.t, t.run);
  $('#pTour').innerHTML = `<article class="card" aria-live="polite">
      <p class="kicker">Step ${S.tour + 1} of ${TOUR.length}</p><h2>${esc(t.title)}</h2><p>${esc(t.text)}</p>
      <ol class="dots" aria-hidden="true">${TOUR.map((_, k) => `<li class="${k < S.tour ? 'done' : k === S.tour ? 'now' : ''}"></li>`).join('')}</ol>
      <div class="row"><button type="button" class="btn" id="pTourPrev" ${S.tour ? '' : 'disabled'}>Back</button>
      <button type="button" class="btn primary" id="pTourNext">${S.tour === TOUR.length - 1 ? 'Start again' : 'Next step'}</button></div>
    </article>
    <p class="note">Every control still works while you read. Change the plates and see for yourself.</p>`;
  $('#pTourPrev').addEventListener('click', () => tourGo(S.tour - 1));
  $('#pTourNext').addEventListener('click', () => tourGo(S.tour === TOUR.length - 1 ? 0 : S.tour + 1));
}
function renderQuiz() {
  const box = $('#pQuiz'), Q = S.quiz;
  if (!Q) {
    box.innerHTML = `<article class="card"><p class="kicker">Check yourself</p><h2>Can you build it?</h2>
      <p>Five challenges. You answer by changing the plates, their movement and the time, then press Check.</p>
      <div class="row"><button type="button" class="btn primary" id="pQuizStart">Start the challenges</button></div></article>`;
    $('#pQuizStart').addEventListener('click', () => { S.quiz = { i: 0, marks: [], state: 'ask', msg: '' }; quizAsk(); });
    return;
  }
  const dots = `<ol class="dots" aria-hidden="true">${TASKS.map((_, k) => `<li class="${Q.marks[k] === 1 ? 'good' : Q.marks[k] === 0 ? 'bad' : k === Q.i ? 'now' : ''}"></li>`).join('')}</ol>`;
  if (Q.i >= TASKS.length) {
    const s = Q.marks.filter(m => m === 1).length, n = TASKS.length;
    const text = s === n ? 'Every one first time. You know how plates build mountains.' : s >= n - 1 ? 'Nearly all first time. One more round should do it.' : 'A good start. Walk through How? again, then have another go.';
    box.innerHTML = `<article class="card" aria-live="polite"><p class="kicker">Result</p><p class="score">${s} / ${n}</p><p>${text}</p>${dots}
      <div class="row"><button type="button" class="btn primary" id="pQuizStart">Try again</button><button type="button" class="btn" id="pQuizExplore">Back to exploring</button></div></article>`;
    $('#pQuizStart').addEventListener('click', () => { S.quiz = { i: 0, marks: [], state: 'ask', msg: '' }; quizAsk(); });
    $('#pQuizExplore').addEventListener('click', () => setMode('explore'));
    return;
  }
  const t = TASKS[Q.i], done = Q.state === 'right';
  const fb = done ? `<p class="verdict good">That does it.</p><p>${esc(Q.msg)}</p>` : Q.msg ? `<p class="verdict bad">${esc(Q.msg)}</p>` : '';
  box.innerHTML = `<article class="card" aria-live="polite"><p class="kicker">Challenge ${Q.i + 1} of ${TASKS.length}</p><h2>${esc(t.q)}</h2>${fb}${dots}
    <div class="row"><button type="button" class="btn primary" id="pQuizGo">${done ? (Q.i === TASKS.length - 1 ? 'See my score' : 'Next challenge') : 'Check'}</button></div></article>`;
  $('#pQuizGo').addEventListener('click', () => {
    if (done) { Q.i++; if (Q.i < TASKS.length) quizAsk(); else renderQuiz(); return; }
    if (dirty) refresh();
    if (t.check()) { if (Q.marks[Q.i] === undefined) Q.marks[Q.i] = 1; Q.state = 'right'; Q.msg = t.yes; S.run = false; syncControls(); }
    else { Q.marks[Q.i] = 0; Q.msg = t.hint; }
    renderQuiz();
  });
}
function quizAsk() {
  const Q = S.quiz;
  Q.state = 'ask'; Q.msg = '';
  TASKS[Q.i].setup(); renderQuiz();
}

// ------------------------------------------------------------------ start when first shown
LAB.on.plates = () => {
  if (!window.THREE) { $('#pHint').textContent = 'The 3D library did not load. Check your connection and reload.'; return; }
  if (!started) { started = true; try { init(); } catch (e) { console.error(e); $('#pHint').textContent = 'This browser could not start 3D graphics.'; } }
  else resize();
};
if (LAB.active === 'plates') LAB.on.plates();

// test hooks
window.platesLab = { S, TASKS, TOUR, INFO, build, set, setMode, refresh, get M() { return M; }, get cam() { return cam; },
  peakLine, fmt, toScreen, pick: pickAt, ready: () => started && !!renderer, get labels() { return labels; }, get tgt() { return tgt; },
  setUi: u => { ui = u || null; dirty = true; },
  redraw: () => { dirty = true; },
  step: () => { const n = performance.now(); last = n - 16; const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; try { tick(n); } finally { window.requestAnimationFrame = raf; } } };
})();
