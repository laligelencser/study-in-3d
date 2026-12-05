/* States of Matter Lab: water molecules in a closed glass box, heated or cooled from below.
   The heater adds or takes away energy; a heating curve decides the temperature and how much is ice, water and steam,
   and the molecules follow: ice sits in a fixed pattern, water slides around at the bottom, steam flies everywhere.
   Needs THREE (r128) and window.LAB (shell.js). */
(function () {
'use strict';
const root = document.getElementById('matterApp'), LAB = window.LAB;
if (!root || !LAB) return;
const $ = s => root.querySelector(s);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TR = s => (window.LANG ? window.LANG.t(s) : s);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2;

// ------------------------------------------------------------------ heating curve: 1 gram of water, energy in joules from ice at -30 °C
const C_ICE = 2.1, C_WATER = 4.18, C_STEAM = 2.0, L_MELT = 334, L_BOIL = 2260, T0 = -30, T_MAX = 130;
const E1 = -T0 * C_ICE, E2 = E1 + L_MELT, E3 = E2 + 100 * C_WATER, E4 = E3 + L_BOIL, EMAX = E4 + (T_MAX - 100) * C_STEAM;
function stateOf(E) {
  E = clamp(E, 0, EMAX);
  if (E < E1) return { T: T0 + E / C_ICE, melt: 0, boil: 0, phase: 'ice' };
  if (E < E2) return { T: 0, melt: (E - E1) / L_MELT, boil: 0, phase: 'melting' };
  if (E < E3) return { T: (E - E2) / C_WATER, melt: 1, boil: 0, phase: 'water' };
  if (E < E4) return { T: 100, melt: 1, boil: (E - E3) / L_BOIL, phase: 'boiling' };
  return { T: 100 + (E - E4) / C_STEAM, melt: 1, boil: 1, phase: 'steam' };
}
const energyAt = T => (T <= 0 ? (T - T0) * C_ICE : T <= 100 ? E2 + T * C_WATER : E4 + (T - 100) * C_STEAM);

// ------------------------------------------------------------------ content
const TITLE = { ice: 'Ice', melting: 'Ice melting', freezing: 'Water freezing', water: 'Water', boiling: 'Water boiling', condensing: 'Steam turning to water', steam: 'Steam' };
const WHAT = {
  ice: 'The molecules hold on to their neighbours in a fixed pattern. They can only shake in place, and the warmer the ice, the harder they shake.',
  melting: 'The temperature stays at 0 °C. All the heat goes into breaking the bonds that hold the molecules in place, so the ice falls apart into water.',
  freezing: 'The temperature stays at 0 °C. The molecules slow down enough to lock into place again, and they give out heat as they do.',
  water: 'The molecules still cling to each other, but they slide past one another. That is why water flows and takes the shape of its container.',
  boiling: 'The temperature stays at 100 °C. The heat tears molecules away from the water completely. This takes much more energy than melting.',
  condensing: 'The temperature stays at 100 °C. Slow steam molecules stick to the water again and give out the heat they took to escape.',
  steam: 'The molecules are far apart and fly in straight lines until they hit something. A gas fills the whole box.'
};
const CURVE = {
  ice: 'Ice: the heat changes its temperature.', water: 'Water: the heat changes its temperature.', steam: 'Steam: the heat changes its temperature.',
  melting: 'The thermometer stays at 0 °C until all the ice has melted.', freezing: 'The thermometer stays at 0 °C until all the water has frozen.',
  boiling: 'The thermometer stays at 100 °C until all the water has boiled away.', condensing: 'The thermometer stays at 100 °C until all the steam has turned back into water.'
};
const TOUR = [
  { title: 'Water is made of molecules', T: -15, power: 0, follow: false,
    text: 'Every water molecule is one oxygen atom (red) with two hydrogen atoms (white). In ice the molecules hold on to each other with weak links called hydrogen bonds, shown as thin lines, and sit in a fixed pattern.' },
  { title: 'Warming the ice', T: -30, power: 35, follow: false,
    text: 'The heater is on. The molecules shake in place, and the warmer the ice gets, the harder they shake. Watch the thermometer climb toward 0 °C.' },
  { title: 'Melting', E: E1 + 0.2 * L_MELT, power: 25, follow: false,
    text: 'At 0 °C something new happens: the temperature stops rising. The heat now goes into breaking the bonds, and molecules break free from the edges of the ice first.' },
  { title: 'Liquid water', T: 40, power: 0, follow: true,
    text: 'In water the molecules still cling to each other, but the bonds keep breaking and forming again. The molecules slide past one another, so water flows and spreads over the bottom of the box. The yellow one shows the path of a single molecule.' },
  { title: 'Boiling', E: E3 + 0.12 * L_BOIL, power: 100, follow: false,
    text: 'At 100 °C the thermometer stops again. Now each molecule needs enough energy to escape from the water completely. Look at the heating curve: boiling needs almost seven times as much heat as melting.' },
  { title: 'Steam', T: 115, power: 0, follow: true,
    text: 'In steam the molecules are far apart and fly fast in straight lines until they hit a wall or each other. A gas fills the whole box, whatever its shape.' },
  { title: 'And back again', T: 108, power: -100, follow: false,
    text: 'Turn the heater into a cooler and everything runs backwards. The steam turns into water at 100 °C and the water freezes at 0 °C. The heat that went in now comes back out.' }
];
const TASKS = [
  { q: 'Melt about half of the ice.', setup: () => setTemp(-20),
    check: () => S.st.melt > 0.3 && S.st.melt < 0.7,
    yes: 'Ice and water together always sit at 0 °C. Heating only changes how much there is of each.',
    hint: 'Not yet. Turn the heater on, then turn it off when about half of the ice is gone. The Ice and Water rows show how much there is of each.' },
  { q: 'Warm the water to between 45 and 55 °C.', setup: () => setTemp(5),
    check: () => S.st.phase === 'water' && S.st.T >= 45 && S.st.T <= 55,
    yes: 'Between melting and boiling, heat raises the temperature of the water again.',
    hint: 'Not yet. Watch the thermometer in the corner of the box and turn the heater off in time.' },
  { q: 'Get water and steam into the box at the same time.', setup: () => setTemp(60),
    check: () => S.st.boil > 0.05 && S.st.boil < 0.95,
    yes: 'Water and steam together sit at 100 °C, just like ice and water sit together at 0 °C.',
    hint: 'Not yet. Keep heating until the water starts to boil, then turn the heater off.' },
  { q: 'Turn all the steam back into ice.', setup: () => setTemp(120),
    check: () => S.E < E1,
    yes: 'Cooling takes heat out of the box. The steam turns to water at 100 °C, and the water freezes at 0 °C.',
    hint: 'Not yet. Move the heat slider to the left to cool the box, and wait until no water is left.' }
];

// ------------------------------------------------------------------ state
const S = { mode: 'explore', E: energyAt(-10), power: 0, slow: false, bonds: true, follow: false, tour: 0, quiz: null, touched: false, st: null };
S.st = stateOf(S.E);
const phaseName = () => {
  const p = S.st.phase;
  if (p === 'melting' && S.power < 0) return 'freezing';
  if (p === 'boiling' && S.power < 0) return 'condensing';
  return p;
};

// ------------------------------------------------------------------ the box and its molecules
const NX = 6, NY = 5, NZ = 6, N = NX * NY * NZ, A = 1.2, D = 0.9, BW = 4.4, BH = 8.8;
const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N);
const st = new Int8Array(N), site = new Int16Array(N), ph = new Float32Array(N);   // 0 ice, 1 water, 2 steam; the ice site it sits on
const sx = new Float32Array(N), sy = new Float32Array(N), sz = new Float32Array(N), occ = new Int16Array(N), nbr = [];
let renderer, scene, camera, oMesh, hMesh, bondLines, bondPos, trail, trailPos, heater, quats = [], siteQ = [], axes = [], started = false, cam, tgt;
const MAXB = 1200, TRAIL = 140;
let trailBuf = [], seed = 0, FOLLOW = 0;                        // FOLLOW: the molecule that Follow one marks (the model-first look lets you choose it)

function buildSites() {
  let k = 0;
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) {
    sx[k] = (x - (NX - 1) / 2) * A; sy[k] = D / 2 + 0.02 + y * A; sz[k] = (z - (NZ - 1) / 2) * A; k++;
  }
  const at = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= NX || y >= NY || z >= NZ ? -1 : (y * NX + x) * NZ + z);
  k = 0;
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) {
    nbr[k] = [at(x + 1, y, z), at(x - 1, y, z), at(x, y + 1, z), at(x, y - 1, z), at(x, y, z + 1), at(x, y, z - 1)].filter(j => j >= 0); k++;
  }
  // the first ice to form when water freezes: bottom middle
  let best = 1e9;
  for (let i = 0; i < N; i++) { const d = sy[i] * 3 + Math.hypot(sx[i], sz[i]); if (d < best) { best = d; seed = i; } }
}
function resetIce() {
  for (let i = 0; i < N; i++) { st[i] = 0; site[i] = i; occ[i] = i; px[i] = sx[i]; py[i] = sy[i]; pz[i] = sz[i]; vx[i] = vy[i] = vz[i] = 0; quats[i].copy(siteQ[i]); }
}
const iceNbrs = k => { let n = 0; for (const j of nbr[k]) if (occ[j] >= 0) n++; return n; };

// keep the number of ice, water and steam molecules in step with the heating curve
function transitions() {
  const nIce = Math.round((1 - S.st.melt) * N), nGas = Math.round(S.st.boil * N);
  let ci = 0, cg = 0;
  for (let i = 0; i < N; i++) { if (st[i] === 0) ci++; else if (st[i] === 2) cg++; }
  while (ci > nIce) {                       // melt: the molecule with the fewest ice neighbours goes first, from the top
    let b = -1, bs = 1e9;
    for (let i = 0; i < N; i++) if (st[i] === 0) { const s = iceNbrs(site[i]) * 10 - sy[site[i]]; if (s < bs) { bs = s; b = i; } }
    occ[site[b]] = -1; site[b] = -1; st[b] = 1; vx[b] = gauss() * 0.5; vy[b] = 0; vz[b] = gauss() * 0.5; ci--;
  }
  while (ci < nIce) {                       // freeze: fill the empty spot with the most ice around it, using the nearest water molecule
    let k = -1, bs = -1;
    for (let s = 0; s < N; s++) if (occ[s] < 0) { const n = iceNbrs(s); const sc = n > 0 ? n * 10 - sy[s] : -1; if (sc > bs) { bs = sc; k = s; } }
    if (bs < 0) k = occ[seed] < 0 ? seed : k;
    if (k < 0) break;
    let b = -1, bd = 1e9;
    for (let i = 0; i < N; i++) if (st[i] === 1) { const d = (px[i] - sx[k]) ** 2 + (py[i] - sy[k]) ** 2 + (pz[i] - sz[k]) ** 2; if (d < bd) { bd = d; b = i; } }
    if (b < 0) break;
    st[b] = 0; site[b] = k; occ[k] = b; vx[b] = vy[b] = vz[b] = 0; ci++;
  }
  while (cg < nGas) {                       // boil: the molecule highest in the water escapes
    let b = -1, by = -1e9;
    for (let i = 0; i < N; i++) if (st[i] === 1 && py[i] > by) { by = py[i]; b = i; }
    if (b < 0) break;
    st[b] = 2; vy[b] = 4 + Math.random() * 2; vx[b] += gauss(); vz[b] += gauss(); cg++;
  }
  while (cg > nGas) {                       // condense: the lowest steam molecule rejoins the water
    let b = -1, by = 1e9;
    for (let i = 0; i < N; i++) if (st[i] === 2 && py[i] < by) { by = py[i]; b = i; }
    st[b] = 1; vx[b] *= 0.3; vy[b] *= 0.3; vz[b] *= 0.3; cg--;
  }
}

let nb = 0;
function step(dt, time, last) {
  const T = S.st.T, K = T + 273;
  const vL = 0.35 + 0.0022 * K, vG = 2.6 + 0.007 * K;             // how fast molecules move: grows with temperature
  const lim = (1.6 * D) ** 2, wall = BW - D / 2, top = BH - D / 2, bot = D / 2;
  if (last) nb = 0;
  // pushes and pulls between molecules (ice does not move)
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    if (st[i] === 0 && st[j] === 0) continue;
    const dx = px[j] - px[i], dy = py[j] - py[i], dz = pz[j] - pz[i], r2 = dx * dx + dy * dy + dz * dz;
    if (r2 > lim || r2 < 1e-6) continue;
    const r = Math.sqrt(r2);
    let f = 0;
    if (r < D) f = -70 * (D - r);
    else if (st[i] !== 2 && st[j] !== 2) f = 2;                     // water sticks to water and to ice
    if (last && st[i] !== 2 && st[j] !== 2 && r < 1.3 * D && nb < MAXB) addBond(px[i], py[i], pz[i], px[j], py[j], pz[j]);
    const fx = f * dx / r * dt, fy = f * dy / r * dt, fz = f * dz / r * dt;
    if (st[i]) { vx[i] += fx; vy[i] += fy; vz[i] += fz; }
    if (st[j]) { vx[j] -= fx; vy[j] -= fy; vz[j] -= fz; }
  }
  for (let i = 0; i < N; i++) {
    if (st[i] === 0) {
      // ice: glide onto its spot, then shake there
      const k = site[i], a = 0.012 + 0.0011 * (T - T0), t = time * 9 + i * 1.7;
      const hx = sx[k] + a * Math.sin(t * 1.3), hy = sy[k] + a * Math.sin(t * 1.7 + 1), hz = sz[k] + a * Math.sin(t * 1.1 + 2);
      const g = 1 - Math.exp(-dt * 7);
      px[i] += (hx - px[i]) * g; py[i] += (hy - py[i]) * g; pz[i] += (hz - pz[i]) * g;
      continue;
    }
    const gas = st[i] === 2, gam = gas ? 0.35 : 3, v = gas ? vG : vL, kick = Math.sqrt((2 * gam * v * v * dt) / 3);
    vx[i] += -gam * vx[i] * dt + kick * gauss();
    vy[i] += -gam * vy[i] * dt + kick * gauss() - (gas ? 0.6 : 12) * dt;
    vz[i] += -gam * vz[i] * dt + kick * gauss();
    px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt;
    if (px[i] < -wall) { px[i] = -wall; vx[i] = Math.abs(vx[i]); } else if (px[i] > wall) { px[i] = wall; vx[i] = -Math.abs(vx[i]); }
    if (pz[i] < -wall) { pz[i] = -wall; vz[i] = Math.abs(vz[i]); } else if (pz[i] > wall) { pz[i] = wall; vz[i] = -Math.abs(vz[i]); }
    if (py[i] < bot) { py[i] = bot; vy[i] = Math.abs(vy[i]) * (gas ? 1 : 0.3); } else if (py[i] > top) { py[i] = top; vy[i] = -Math.abs(vy[i]); }
  }
  if (last) for (let i = 0; i < N; i++) if (st[i] === 0) for (const k of nbr[site[i]]) {
    const j = occ[k];
    if (j > i && nb < MAXB) addBond(px[i], py[i], pz[i], px[j], py[j], pz[j]);
  }
}
function addBond(ax, ay, az, bx, by, bz) {
  // a short line between the two molecules, kept off their atoms
  const dx = bx - ax, dy = by - ay, dz = bz - az, o = nb * 6;
  bondPos[o] = ax + dx * 0.3; bondPos[o + 1] = ay + dy * 0.3; bondPos[o + 2] = az + dz * 0.3;
  bondPos[o + 3] = ax + dx * 0.7; bondPos[o + 4] = ay + dy * 0.7; bondPos[o + 5] = az + dz * 0.7;
  nb++;
}

// ------------------------------------------------------------------ 3D
function init() {
  const canvas = $('#mGl');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 0.85));
  const sun = new THREE.DirectionalLight(0xffffff, 0.75); sun.position.set(4, 10, 7); scene.add(sun);
  cam = { th: 0.6, ph: 0.32, zoom: 1, tth: 0.6, tph: 0.32, tzoom: 1, dist: 30 };
  tgt = new THREE.Vector3(0, BH * 0.42, 0);

  // the glass box and the heater under it
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * BW, BH, 2 * BW)), new THREE.LineBasicMaterial({ color: 0x8796a5 }));
  box.position.y = BH / 2; scene.add(box);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2 * BW, BH, 2 * BW), new THREE.MeshBasicMaterial({ color: 0x9fc3e6, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.BackSide }));
  glass.position.y = BH / 2; scene.add(glass);
  heater = new THREE.Mesh(new THREE.BoxGeometry(2 * BW + 0.8, 0.35, 2 * BW + 0.8), new THREE.MeshStandardMaterial({ color: 0x59636e, roughness: 0.6, emissive: 0x000000 }));
  heater.position.y = -0.22; scene.add(heater);

  // molecules: one red oxygen and two white hydrogens each
  oMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 18, 12), new THREE.MeshStandardMaterial({ roughness: 0.35 }), N);
  hMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.35 }), 2 * N);
  oMesh.frustumCulled = hMesh.frustumCulled = false;
  scene.add(oMesh, hMesh);
  for (let i = 0; i < N; i++) {
    quats.push(new THREE.Quaternion());
    siteQ.push(new THREE.Quaternion().setFromEuler(new THREE.Euler((i % 4) * Math.PI / 2, ((i * 7) % 5) * 0.6, (i % 3) * Math.PI / 2)));
    axes.push(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize());
    ph[i] = Math.random() * 6.28;
  }
  bondPos = new Float32Array(MAXB * 6);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bondPos, 3));
  bondLines = new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: 0x2f8fd8, transparent: true, opacity: 0.85 }));
  bondLines.frustumCulled = false; scene.add(bondLines);
  trailPos = new Float32Array(TRAIL * 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xf0a400 }));
  trail.frustumCulled = false; scene.add(trail);

  buildSites(); resetIce(); colorMolecules();
  bindStage(canvas); bindDock(); buildPanel();
  new ResizeObserver(resize).observe($('#mStage'));
  resize(); syncControls();
  requestAnimationFrame(tick);
}
function colorMolecules() {
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) oMesh.setColorAt(i, c.set(i === FOLLOW && S.follow ? 0xffc233 : 0xe8483d));
  oMesh.instanceColor.needsUpdate = true;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _h = new THREE.Vector3();
const H1 = new THREE.Vector3(0.262, 0.2, 0), H2 = new THREE.Vector3(-0.262, 0.2, 0);
function draw(dt, T) {
  const spin = st => (st === 2 ? 5 : 1.2 + 0.03 * Math.max(0, T));
  for (let i = 0; i < N; i++) {
    if (st[i] === 0) quats[i].slerp(siteQ[site[i]], 1 - Math.exp(-dt * 6));
    else quats[i].multiply(_q.setFromAxisAngle(axes[i], spin(st[i]) * dt));
    _p.set(px[i], py[i], pz[i]);
    _s.setScalar(i === FOLLOW && S.follow ? 1.3 : 1);
    oMesh.setMatrixAt(i, _m.compose(_p, quats[i], _s));
    _s.setScalar(1);
    hMesh.setMatrixAt(2 * i, _m.compose(_h.copy(H1).applyQuaternion(quats[i]).add(_p), quats[i], _s));
    hMesh.setMatrixAt(2 * i + 1, _m.compose(_h.copy(H2).applyQuaternion(quats[i]).add(_p), quats[i], _s));
  }
  oMesh.instanceMatrix.needsUpdate = true; hMesh.instanceMatrix.needsUpdate = true;
  bondLines.visible = S.bonds;
  bondLines.geometry.setDrawRange(0, nb * 2); bondLines.geometry.attributes.position.needsUpdate = true;
  // the path of the yellow molecule
  trail.visible = S.follow;
  if (S.follow) {
    trailBuf.push(px[FOLLOW], py[FOLLOW], pz[FOLLOW]);
    if (trailBuf.length > TRAIL * 3) trailBuf.splice(0, trailBuf.length - TRAIL * 3);
    trailPos.set(trailBuf);
    trail.geometry.setDrawRange(0, trailBuf.length / 3); trail.geometry.attributes.position.needsUpdate = true;
  }
  // the heater glows red when heating and blue when cooling
  const k = Math.abs(S.power) / 100;
  heater.material.emissive.setRGB(S.power > 0 ? 0.9 * k : 0.05 * k, S.power > 0 ? 0.25 * k : 0.35 * k, S.power > 0 ? 0.05 * k : 0.95 * k);
}

let last = 0, ticks = 0;
function tick(now) {
  if (LAB.active !== 'matter') { last = now; requestAnimationFrame(tick); return; }
  const dt = clamp((now - last) / 1000 || 0.016, 0, 0.05) * (S.slow ? 0.35 : 1); last = now;
  S.E = clamp(S.E + S.power * dt, 0, EMAX);
  if ((S.E <= 0 && S.power < 0) || (S.E >= EMAX && S.power > 0)) { S.power = 0; syncControls(); }
  S.st = stateOf(S.E);
  transitions();
  const sub = 3, h = Math.min(dt, 0.034) / sub, t = now / 1000;
  for (let k = 0; k < sub; k++) step(h, t, k === sub - 1);
  draw(dt, S.st.T);
  placeCamera(dt);
  renderer.render(scene, camera);
  if (++ticks % 4 === 0) readouts();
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
  const s = $('#mStage'), w = s.clientWidth, h = s.clientHeight;
  if (!w || !h || !renderer) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const t = Math.tan((camera.fov * Math.PI) / 360);
  cam.dist = Math.max(7.2 / t, 7.6 / (t * camera.aspect));
  sizeChart(); placeCamera(0); renderer.render(scene, camera); readouts();
}
function bindStage(canvas) {
  const pts = new Map(); let pinch = 0;
  const touched = () => { if (!S.touched) { S.touched = true; $('#mHint').classList.add('gone'); } };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); touched();
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    canvas.classList.add('grabbing');
  });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { cam.tth -= dx * 0.0075; cam.tph = clamp(cam.tph + dy * 0.0075, -0.2, 1.4); }
    else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.tzoom = clamp(cam.tzoom * pinch / d, 0.35, 1.6); pinch = d; }
  });
  const up = e => { pts.delete(e.pointerId); canvas.classList.remove('grabbing'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); touched(); cam.tzoom = clamp(cam.tzoom * Math.exp(e.deltaY * 0.0012), 0.35, 1.6); }, { passive: false });
}

// ------------------------------------------------------------------ readouts and heating curve
const powerWord = p => (p < -60 ? 'strong cooling' : p < -4 ? 'cooling' : p <= 4 ? 'off' : p <= 60 ? 'heating' : 'strong heating');
function readouts() {
  const s = S.st, name = phaseName();
  const set = (id, t) => { const e = $(id); if (e && e._t !== t) { e._t = t; e.textContent = t; } };
  const deg = Math.round(s.T) + ' °C';
  set('#mTemp', deg); set('#mPhase', TITLE[name]); set('#mPowerWord', powerWord(S.power));
  set('#mTitle', TITLE[name]); set('#mT', deg);
  set('#mIce', Math.round((1 - s.melt) * 100) + '%'); set('#mWater', Math.round((s.melt - s.boil) * 100) + '%'); set('#mSteam', Math.round(s.boil * 100) + '%');
  set('#mWhat', WHAT[name]); set('#mChartText', CURVE[name]);
  drawChart();
}
let chartCtx, cW = 0, cH = 0;
function sizeChart() {
  const c = $('#mChart'), r = Math.min(window.devicePixelRatio || 1, 2);
  cW = c.clientWidth; cH = c.clientHeight; if (!cW) return;
  c.width = Math.round(cW * r); c.height = Math.round(cH * r);
  chartCtx = c.getContext('2d'); chartCtx.setTransform(r, 0, 0, r, 0, 0);
}
function drawChart(c = chartCtx, w = cW, h = cH) {                 // also draws the small curve of the model-first look (focus-matter.js)
  if (!c || !w) return;
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  const L = 30, X = e => L + (e / EMAX) * (w - L - 6), Y = T => h - 6 - ((T - T0) / (T_MAX - T0)) * (h - 14);
  c.clearRect(0, 0, w, h);
  c.font = '10px sans-serif'; c.fillStyle = v('--ink-2'); c.strokeStyle = v('--line'); c.lineWidth = 1;
  for (const T of [0, 100]) { c.setLineDash([3, 4]); c.beginPath(); c.moveTo(L, Y(T)); c.lineTo(w, Y(T)); c.stroke(); c.setLineDash([]); c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(T + ' °C', L - 3, Y(T)); }
  // the two flat parts, labelled
  c.globalAlpha = 0.14; c.fillStyle = v('--poor'); c.fillRect(X(E1), 0, X(E2) - X(E1), h); c.fillStyle = v('--rich'); c.fillRect(X(E3), 0, X(E4) - X(E3), h); c.globalAlpha = 1;
  c.fillStyle = v('--ink-2'); c.textAlign = 'center'; c.textBaseline = 'top';
  if (X(E2) - X(E1) > 34) c.fillText(TR('melting'), (X(E1) + X(E2)) / 2, 2);
  c.fillText(TR('boiling'), (X(E3) + X(E4)) / 2, Y(100) + 4);
  c.beginPath();
  [[0, T0], [E1, 0], [E2, 0], [E3, 100], [E4, 100], [EMAX, T_MAX]].forEach(([e, T], k) => (k ? c.lineTo(X(e), Y(T)) : c.moveTo(X(e), Y(T))));
  c.strokeStyle = v('--hi'); c.lineWidth = 2; c.stroke();
  c.fillStyle = v('--rich'); c.beginPath(); c.arc(X(S.E), Y(S.st.T), 4.5, 0, 7); c.fill();
  c.fillStyle = v('--ink-2'); c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText(TR('heat added') + ' →', w - 4, h - 1);
}

// ------------------------------------------------------------------ interface
function setTemp(T) { S.E = energyAt(T); S.power = 0; S.st = stateOf(S.E); syncControls(); }
function setEnergy(E) { S.E = E; S.st = stateOf(S.E); syncControls(); }
function syncControls() {
  $('#mPower').value = S.power;
  $('#mBonds').setAttribute('aria-pressed', String(S.bonds)); $('#mFollow').setAttribute('aria-pressed', String(S.follow)); $('#mSlow').setAttribute('aria-pressed', String(S.slow));
  if (oMesh) colorMolecules();
  if (renderer) readouts();
}
function bindDock() {
  $('#mPower').addEventListener('input', e => { S.power = +e.target.value; if (Math.abs(S.power) <= 4) S.power = 0; readouts(); });
  $('#mOff').addEventListener('click', () => { S.power = 0; syncControls(); });
  $('#mReset').addEventListener('click', () => { setTemp(-10); resetIce(); });
  $('#mBonds').addEventListener('click', () => { S.bonds = !S.bonds; syncControls(); });
  $('#mFollow').addEventListener('click', () => { S.follow = !S.follow; trailBuf = []; syncControls(); });
  $('#mSlow').addEventListener('click', () => { S.slow = !S.slow; syncControls(); });
  for (const t of root.querySelectorAll('#mTabs button')) t.addEventListener('click', () => setMode(t.dataset.mode));
}
function buildPanel() {
  $('#mCard').innerHTML = `<p class="kicker">In the box right now</p><h2 id="mTitle"></h2>
    <dl class="facts">
      <div><dt>Temperature</dt><dd id="mT"></dd></div>
      <div><dt>Ice</dt><dd id="mIce"></dd></div>
      <div><dt>Water</dt><dd id="mWater"></dd></div>
      <div><dt>Steam</dt><dd id="mSteam"></dd></div>
    </dl>
    <p class="fact plain"><b>What the molecules do:</b> <span id="mWhat"></span></p>`;
  $('#mTry').innerHTML = `<div class="pgroup"><h3>Things to try</h3><ul class="try">
      <li>Turn the heater up and watch the thermometer stop at 0 °C and again at 100 °C.</li>
      <li>Compare the flat parts of the heating curve. Which needs more heat, melting or boiling?</li>
      <li>Switch on Follow one and compare how far a molecule gets in ice, water and steam.</li>
      <li>Cool the steam right down and watch the ice crystal build itself again.</li></ul></div>`;
}
function setMode(mode) {
  S.mode = mode;
  for (const t of root.querySelectorAll('#mTabs button')) t.setAttribute('aria-selected', String(t.dataset.mode === mode));
  $('#mExplore').hidden = mode !== 'explore'; $('#mTour').hidden = mode !== 'tour'; $('#mQuiz').hidden = mode !== 'quiz';
  if (mode === 'tour') tourGo(0);
  if (mode === 'quiz') { S.quiz = null; renderQuiz(); }
}
function tourGo(i) {
  S.tour = clamp(i, 0, TOUR.length - 1);
  const t = TOUR[S.tour];
  if (t.E !== undefined) setEnergy(t.E); else setTemp(t.T);
  S.power = t.power; S.follow = t.follow; trailBuf = []; S.bonds = true; syncControls();
  $('#mTour').innerHTML = `<article class="card" aria-live="polite">
      <p class="kicker">Step ${S.tour + 1} of ${TOUR.length}</p><h2>${esc(t.title)}</h2><p>${esc(t.text)}</p>
      <ol class="dots" aria-hidden="true">${TOUR.map((_, k) => `<li class="${k < S.tour ? 'done' : k === S.tour ? 'now' : ''}"></li>`).join('')}</ol>
      <div class="row"><button type="button" class="btn" id="mTourPrev" ${S.tour ? '' : 'disabled'}>Back</button>
      <button type="button" class="btn primary" id="mTourNext">${S.tour === TOUR.length - 1 ? 'Start again' : 'Next step'}</button></div>
    </article>
    <p class="note">Every control still works while you read. Change the heat and see for yourself.</p>`;
  $('#mTourPrev').addEventListener('click', () => tourGo(S.tour - 1));
  $('#mTourNext').addEventListener('click', () => tourGo(S.tour === TOUR.length - 1 ? 0 : S.tour + 1));
}
function renderQuiz() {
  const box = $('#mQuiz'), Q = S.quiz;
  if (!Q) {
    box.innerHTML = `<article class="card"><p class="kicker">Check yourself</p><h2>Can you make it happen?</h2>
      <p>Four challenges. You answer by heating or cooling the box, then press Check.</p>
      <div class="row"><button type="button" class="btn primary" id="mQuizStart">Start the challenges</button></div></article>`;
    $('#mQuizStart').addEventListener('click', () => { S.quiz = { i: 0, marks: [], state: 'ask', msg: '' }; quizAsk(); });
    return;
  }
  const dots = `<ol class="dots" aria-hidden="true">${TASKS.map((_, k) => `<li class="${Q.marks[k] === 1 ? 'good' : Q.marks[k] === 0 ? 'bad' : k === Q.i ? 'now' : ''}"></li>`).join('')}</ol>`;
  if (Q.i >= TASKS.length) {
    const s = Q.marks.filter(m => m === 1).length, n = TASKS.length;
    const line = s === n ? 'Every one first time. You know how heat changes ice, water and steam.' : s >= n - 1 ? 'Nearly all first time. One more round should do it.' : 'A good start. Walk through Why? again, then have another go.';
    box.innerHTML = `<article class="card" aria-live="polite"><p class="kicker">Result</p><p class="score">${s} / ${n}</p><p>${line}</p>${dots}
      <div class="row"><button type="button" class="btn primary" id="mQuizStart">Try again</button><button type="button" class="btn" id="mQuizExplore">Back to exploring</button></div></article>`;
    $('#mQuizStart').addEventListener('click', () => { S.quiz = { i: 0, marks: [], state: 'ask', msg: '' }; quizAsk(); });
    $('#mQuizExplore').addEventListener('click', () => setMode('explore'));
    return;
  }
  const t = TASKS[Q.i], done = Q.state === 'right';
  const fb = done ? `<p class="verdict good">That does it.</p><p>${esc(Q.msg)}</p>` : Q.msg ? `<p class="verdict bad">${esc(Q.msg)}</p>` : '';
  box.innerHTML = `<article class="card" aria-live="polite"><p class="kicker">Challenge ${Q.i + 1} of ${TASKS.length}</p><h2>${esc(t.q)}</h2>${fb}${dots}
    <div class="row"><button type="button" class="btn primary" id="mQuizGo">${done ? (Q.i === TASKS.length - 1 ? 'See my score' : 'Next challenge') : 'Check'}</button></div></article>`;
  $('#mQuizGo').addEventListener('click', () => {
    if (done) { Q.i++; if (Q.i < TASKS.length) quizAsk(); else renderQuiz(); return; }
    if (t.check()) { if (Q.marks[Q.i] === undefined) Q.marks[Q.i] = 1; Q.state = 'right'; Q.msg = t.yes; }
    else { Q.marks[Q.i] = 0; Q.msg = t.hint; }
    renderQuiz();
  });
}
function quizAsk() {
  const Q = S.quiz;
  Q.state = 'ask'; Q.msg = ''; S.follow = false;
  TASKS[Q.i].setup(); syncControls(); renderQuiz();
}

// ------------------------------------------------------------------ start when first shown
LAB.on.matter = () => {
  if (!window.THREE) { $('#mHint').textContent = 'The 3D library did not load. Check your connection and reload.'; return; }
  if (!started) { started = true; try { init(); } catch (e) { console.error(e); $('#mHint').textContent = 'This browser could not start 3D graphics.'; } }
  else resize();
};
if (LAB.active === 'matter') LAB.on.matter();

// ------------------------------------------------------------------ for the model-first look (focus-matter.js)
function toScreen(v, out) {
  const s = $('#mStage'); _p.set(v.x, v.y, v.z).project(camera);
  out.x = (_p.x * 0.5 + 0.5) * s.clientWidth; out.y = (-_p.y * 0.5 + 0.5) * s.clientHeight; out.ok = _p.z < 1;
  return out;
}
// the molecule under a point of the stage, the one nearest to the eye; slop (pixels) makes small ones easier to hit with a finger
function pickAt(x, y, slop) {
  const s = $('#mStage'), w = s.clientWidth, h = s.clientHeight, f = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
  let best = -1, bd = 1e9;
  for (let i = 0; i < N; i++) {
    const d = _p.set(px[i], py[i], pz[i]).distanceTo(camera.position);
    _p.project(camera);
    const r = Math.max((0.45 * f) / d, slop || 0), dx = (_p.x * 0.5 + 0.5) * w - x, dy = (-_p.y * 0.5 + 0.5) * h - y;
    if (_p.z < 1 && dx * dx + dy * dy < r * r && d < bd) { bd = d; best = i; }
  }
  return best;
}
function followOne(i, on) { FOLLOW = i; S.follow = !!on; trailBuf = []; syncControls(); }

// test hooks
window.matterLab = { S, N, st, stateOf, energyAt, setTemp, setEnergy, setMode, TASKS, E: { E1, E2, E3, E4, EMAX },
  TOUR, TITLE, tourGo, phase: phaseName, reset: resetIce, toScreen, pick: pickAt, follow: followOne, curve: drawChart,
  pos: (i, out) => { out.x = px[i]; out.y = py[i]; out.z = pz[i]; return out; },
  ready: () => !!renderer, get cam() { return cam; }, get tgt() { return tgt; }, get who() { return FOLLOW; }, box: { BW, BH },
  redraw: () => { if (renderer) readouts(); },
  step: () => { const n = performance.now(); last = n - 16; const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; try { tick(n); } finally { window.requestAnimationFrame = raf; } } };
})();
