/* Open Heart Lab: scene, heartbeat, blood flow, labels, tour and quiz. Needs THREE (r128) and HG (geo.js). */
(function () {
'use strict';
const HG = window.HG, P = HG.PART;
const $ = (s, r) => (r || document).querySelector(s);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ------------------------------------------------------------------ content
const PARTS = {
  [P.RA]: { name: 'Right atrium', kind: 'Chamber', blood: 'poor', does: 'Collects blood coming back from the body.',
    text: 'Blood returns here after delivering oxygen to the body. The right atrium holds it for a moment, then squeezes it down into the right ventricle.',
    fact: 'A tiny patch of cells in this wall is your natural pacemaker. It sends the signal that starts every heartbeat.' },
  [P.RV]: { name: 'Right ventricle', kind: 'Chamber', blood: 'poor', does: 'Pumps blood to the lungs.',
    text: 'The right ventricle pushes oxygen-poor blood up into the pulmonary artery. The lungs are close by, so this wall can be thinner than the left one. Cut the heart open and compare them.',
    fact: 'Both ventricles pump the same amount of blood with each beat. Only the pressure is different.' },
  [P.LA]: { name: 'Left atrium', kind: 'Chamber', blood: 'rich', does: 'Collects fresh blood from the lungs.',
    text: 'Oxygen-rich blood arrives through the four pulmonary veins. The left atrium passes it down into the left ventricle.',
    fact: 'Left and right are named from the owner’s point of view. That is why the left atrium is on your right when you face the heart.' },
  [P.LV]: { name: 'Left ventricle', kind: 'Chamber', blood: 'rich', does: 'Pumps blood to the whole body.',
    text: 'The strongest chamber. It has to push blood all the way to your brain and your toes, so its wall is about three times thicker than the right ventricle’s.',
    fact: 'The tip of this ventricle taps against your chest. That is the beat you can feel on the left side.' },
  [P.SVC]: { name: 'Superior vena cava', kind: 'Vein', blood: 'poor', does: 'Brings blood back from the upper body.',
    text: 'One of the two largest veins. It carries oxygen-poor blood down from your head and arms into the right atrium.',
    fact: 'Superior simply means upper. Its partner below is the inferior, or lower, vena cava.' },
  [P.IVC]: { name: 'Inferior vena cava', kind: 'Vein', blood: 'poor', does: 'Brings blood back from the lower body.',
    text: 'It carries oxygen-poor blood up from your legs and belly into the right atrium.',
    fact: 'This is the widest vein you have, about as wide as your thumb.' },
  [P.PA]: { name: 'Pulmonary artery', kind: 'Artery', blood: 'poor', does: 'Carries blood to the lungs.',
    text: 'It leaves the right ventricle and splits in two, one branch for each lung. Arteries carry blood away from the heart, so this is an artery even though its blood is low in oxygen.',
    fact: 'Pulmonary comes from the Latin word for lung.' },
  [P.PV]: { name: 'Pulmonary veins', kind: 'Veins', blood: 'rich', does: 'Bring fresh blood back from the lungs.',
    text: 'Four veins, two from each lung, carry oxygen-rich blood into the left atrium. Veins carry blood toward the heart.',
    fact: 'These are the only veins in your body that carry oxygen-rich blood.' },
  [P.AO]: { name: 'Aorta', kind: 'Artery', blood: 'rich', does: 'Carries blood out to the body.',
    text: 'The largest artery. All the blood for your body leaves through it. Three branches on top of the arch go to your head and arms, and the rest curves down behind the heart.',
    fact: 'The aorta is about as wide as a garden hose.' },
  [P.TV]: { name: 'Tricuspid valve', kind: 'Valve', blood: 'poor', does: 'One-way door into the right ventricle.',
    text: 'Three flaps between the right atrium and the right ventricle. They open to let blood down and shut when the ventricle squeezes.',
    fact: 'In a real heart, thin cords hold the flaps so they cannot flip backwards. People call them heart strings.' },
  [P.PUV]: { name: 'Pulmonary valve', kind: 'Valve', blood: 'poor', does: 'One-way door out to the lungs.',
    text: 'Three pocket-shaped flaps at the exit of the right ventricle. They let blood out to the lungs and stop it sliding back.',
    fact: 'When this valve and the aortic valve snap shut, you hear the second heart sound: dub.' },
  [P.MV]: { name: 'Mitral valve', kind: 'Valve', blood: 'rich', does: 'One-way door into the left ventricle.',
    text: 'The door between the left atrium and the left ventricle. It has two flaps, so it is also called the bicuspid valve.',
    fact: 'It is named after a mitre, a bishop’s hat, because of its shape.' },
  [P.AOV]: { name: 'Aortic valve', kind: 'Valve', blood: 'rich', does: 'One-way door out to the body.',
    text: 'Three flaps at the exit of the left ventricle. They open when the ventricle squeezes and close to stop blood falling back from the aorta.',
    fact: 'It opens and closes about 100,000 times a day.' },
  [P.SEPT]: { name: 'Septum', kind: 'Wall', blood: null, does: 'Keeps the two sides apart.',
    text: 'The muscular wall between the left and right ventricles. It stops oxygen-rich and oxygen-poor blood from mixing.',
    fact: 'Because of this wall, your heart works as two pumps side by side.' }
};
const GROUPS = [
  ['Chambers', [P.RA, P.RV, P.LA, P.LV]],
  ['Blood vessels', [P.SVC, P.IVC, P.PA, P.PV, P.AO]],
  ['Valves and wall', [P.TV, P.PUV, P.MV, P.AOV, P.SEPT]]
];
const ALL = GROUPS.flatMap(g => g[1]);
const isValve = p => p >= P.TV;

const TOUR = [
  { title: 'Back from the body', sel: [P.SVC, P.IVC], cam: [-0.2, 0.1, 2.3], hero: ['R', 'start', 'ra'],
    text: 'This drop of blood has been around the body and given away most of its oxygen. It returns through the two largest veins, one from above and one from below.' },
  { title: 'Right atrium', sel: [P.RA], cam: [-0.5, 0.1, 0.82], hero: ['R', 'vein', 'av'],
    text: 'Both veins empty into the right atrium. Blood gathers here while the door below is shut.' },
  { title: 'Tricuspid valve', sel: [P.TV], cam: [-0.3, 0.05, 0.7], hero: ['R', 'ra', 'low'],
    text: 'The atrium squeezes and the tricuspid valve opens. Watch its three flaps. They only swing one way.' },
  { title: 'Right ventricle', sel: [P.RV], cam: [0.0, -0.05, 0.75], hero: ['R', 'av', 'sl'],
    text: 'Now the right ventricle squeezes. The tricuspid valve snaps shut behind the blood, so the only way out is up.' },
  { title: 'Off to the lungs', sel: [P.PUV, P.PA], cam: [0.2, 0.15, 1.7], hero: ['R', 'sl', 'end'],
    text: 'Out through the pulmonary valve and into the pulmonary artery, which splits toward the two lungs.' },
  { title: 'In the lungs', sel: [], cam: [0.3, 0.1, 2.0], hero: ['lung'],
    text: 'In the finest vessels of the lungs the blood lets go of carbon dioxide and picks up oxygen. Watch the oxygen fly in: the cell turns bright red.' },
  { title: 'Back to the heart', sel: [P.PV, P.LA], cam: [0.7, 0.15, 1.5], hero: ['L', 'start', 'av'],
    text: 'Four pulmonary veins bring the fresh blood into the left atrium.' },
  { title: 'Mitral valve', sel: [P.MV], cam: [0.6, 0.05, 0.72], hero: ['L', 'ra', 'low'],
    text: 'Down through the mitral valve, the only heart valve with two flaps instead of three.' },
  { title: 'Left ventricle', sel: [P.LV], cam: [0.4, -0.05, 0.75], hero: ['L', 'av', 'sl'],
    text: 'The thick left ventricle gives the hardest squeeze of all. Compare its wall with the right ventricle’s.' },
  { title: 'Out to the body', sel: [P.AOV, P.AO], cam: [0.0, 0.1, 3.4], hero: ['L', 'sl', 'end'],
    text: 'Through the aortic valve, into the aorta and off to your head, arms, belly and legs. There the blood hands over its oxygen and heads back to the right atrium. At rest the whole trip takes about a minute. Then it starts again.' }
];

const QUIZ = [
  { q: 'Which chamber pumps blood to the whole body?', a: P.LV, view: 'whole' },
  { q: 'Which chamber receives blood coming back from the body?', a: P.RA, view: 'whole' },
  { q: 'Which chamber pumps blood to the lungs?', a: P.RV, view: 'whole' },
  { q: 'Which chamber receives oxygen-rich blood from the lungs?', a: P.LA, view: 'whole' },
  { q: 'Click the aorta.', a: P.AO, view: 'whole' },
  { q: 'Which vessel carries oxygen-poor blood to the lungs?', a: P.PA, view: 'whole' },
  { q: 'Which vessels bring oxygen-rich blood back from the lungs?', a: P.PV, view: 'whole' },
  { q: 'Which vein brings blood back from your head and arms?', a: P.SVC, view: 'whole' },
  { q: 'Which vein brings blood back from your legs?', a: P.IVC, view: 'whole' },
  { q: 'Which wall keeps oxygen-rich and oxygen-poor blood apart?', a: P.SEPT, view: 'cut' },
  { q: 'Which valve sits between the left atrium and the left ventricle?', a: P.MV, view: 'glass' },
  { q: 'Which valve stops blood falling back from the aorta?', a: P.AOV, view: 'glass' },
  { q: 'Which valve sits between the right atrium and the right ventricle?', a: P.TV, view: 'glass' },
  { q: 'Which valve opens to let blood leave for the lungs?', a: P.PUV, view: 'glass' }
];
const QUIZ_LEN = 8;

// ------------------------------------------------------------------ state
const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = {
  mode: 'explore', view: 'glass', cutZ: 0.3, cutNow: 6, labels: true, oxy: true,
  playing: !reduced, bpm: 70, slow: false, sound: false, phase: 0.62, body: false,
  sel: 0, sel2: 0, hover: 0, tour: 0, quiz: null, touched: false
};
const B = { sV: 0, sA: 0, oAV: 1, oSL: 0 };
let ui = null;                                  // the new-look interface (focus.js) takes over picking, labels and captions while it is on
let driver = null;                              // the game takes over the beat while a level is running   // squeeze of ventricles / atria, valve openness

function beatAt(ph) {
  const sV = ss(0.12, 0.30, ph) * (1 - ss(0.40, 0.58, ph));
  const a = x => ss(-0.02, 0.05, x) * (1 - ss(0.07, 0.15, x));
  B.sV = sV; B.sA = Math.max(a(ph), a(ph - 1)) - 0.4 * sV;
  B.oAV = clamp(1 - ss(0.11, 0.14, ph) + ss(0.50, 0.55, ph), 0, 1);
  B.oSL = ss(0.16, 0.20, ph) * (1 - ss(0.42, 0.46, ph));
}
const PHASES = [
  [0, 0.12, 'The atria squeeze and top up the ventricles.'],
  [0.12, 0.47, 'The ventricles squeeze. Blood leaves for the lungs and the body.'],
  [0.47, 1, 'The heart relaxes and fills up again.']
];

// ------------------------------------------------------------------ boot
// let the loading text paint between steps; the timer keeps a background tab from stalling on a paused animation frame
const frame = () => new Promise(r => { let done = false; const go = () => { if (!done) { done = true; setTimeout(r, 0); } }; requestAnimationFrame(go); setTimeout(go, 150); });
let M;
(async function boot() {
  buildPanel();
  if (!window.THREE) { $('#loadText').textContent = 'The 3D library did not load. Check your connection and reload.'; return; }
  M = HG.create();
  const n = M.stages.length;
  for (let i = 0; i < n; i++) {
    $('#loadText').textContent = M.stages[i][0];
    $('#loadBar').style.width = Math.round((i + 0.3) / n * 100) + '%';
    await frame();
    M.stages[i][1]();
  }
  $('#loadBar').style.width = '100%';
  await frame();
  try { init3D(); } catch (e) { console.error(e); $('#loadText').textContent = 'This browser could not start 3D graphics.'; return; }
  $('#loading').hidden = true;
})();

// ------------------------------------------------------------------ 3D
let renderer, scene, camera, clip, U, UG, wallMesh, capMesh, castR, castL, pickMesh, wallPart;
let valves = [], cells, hero, paths = [], anchors = {};
const TARGET = { x: 0.2, y: 2.1, z: -0.4 };
const cam = { th: -0.3, ph: 0.08, zoom: 1, tth: -0.3, tph: 0.08, tzoom: 1, base: 34 };
const lin = hex => new THREE.Color(hex).convertSRGBToLinear();

const COL = {
  [P.RA]: ['#b8625c', '#5f8ae6'], [P.RV]: ['#a34a41', '#3d6cd9'], [P.LA]: ['#bf6c62', '#ea6e5f'], [P.LV]: ['#9b3f37', '#d4433a'],
  [P.AO]: ['#d7a595', '#ee5b4b'], [P.PA]: ['#b3a6c6', '#7099ee'], [P.SVC]: ['#7a74a6', '#4a78de'], [P.IVC]: ['#7a74a6', '#4a78de'],
  [P.PV]: ['#c9928c', '#f3826f'], [P.SEPT]: ['#9b3f37', '#b9686a']
};
const LINING = { 1: ['#74262a', '#27489c'], 2: ['#8c2a26', '#9c2723'] };
const BLOOD = { R: ['#7d1f25', '#2f62cc'], L: ['#d63a2f', '#d6453d'] };
const CELL = { R: ['#b8454c', '#9dbcff'], L: ['#ff6a58', '#ffa493'] };

const V_PARS = `
attribute vec3 aW; attribute float aDepth; attribute float aPart; attribute vec3 aColA; attribute vec3 aColB;
uniform vec3 uBeat; uniform float uOxy; uniform vec3 uVC; uniform vec3 uVAx; uniform vec3 uRAC; uniform vec3 uLAC;
uniform float uSel; uniform float uSel2; uniform float uHover;
varying float vHi; varying float vHov; varying vec3 vCol; varying vec3 vWP;
vec3 heartDeform(vec3 p, vec3 w, float depth) {
  float s = uBeat.x * w.x;
  vec3 d = p - uVC;
  float al = dot(d, uVAx);
  vec3 rad = d - uVAx * al;
  float ang = s * 0.10 * clamp(al / 5.0, 0.0, 1.2);
  rad = rad * cos(ang) + cross(uVAx, rad) * sin(ang);
  p = uVC + uVAx * al * (1.0 - 0.07 * s) + rad * (1.0 - s * (0.10 + 0.13 * depth));
  p = uRAC + (p - uRAC) * (1.0 - uBeat.y * w.y * (0.07 + 0.06 * depth));
  p = uLAC + (p - uLAC) * (1.0 - uBeat.z * w.z * (0.07 + 0.06 * depth));
  return p;
}`;
const V_MAIN = `
transformed = heartDeform(transformed, aW, aDepth);
vWP = position;
vHi = max(step(abs(aPart - uSel), 0.5), step(abs(aPart - uSel2), 0.5)); vHov = step(abs(aPart - uHover), 0.5);
vCol = mix(aColA, aColB, uOxy);`;
const F_PARS = `
uniform float uSel; uniform float uSel2; uniform float uHover; uniform vec3 uHiCol; uniform float uTime; uniform float uGlass; uniform vec3 uCap; uniform float uDim;
uniform float uCut; uniform vec3 uLVa; uniform vec3 uLVb; uniform vec3 uRVa; uniform vec3 uRVb; uniform vec3 uCNa; uniform vec3 uCNb;
varying float vHi; varying float vHov; varying vec3 vCol; varying vec3 vWP;
float sdRC(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a; float l2 = dot(ba, ba); float rr = r1 - r2; float a2 = l2 - rr * rr; float il2 = 1.0 / l2;
  vec3 pa = p - a; float y = dot(pa, ba); float z = y - l2;
  vec3 q = pa * l2 - ba * y; float x2 = dot(q, q); float y2 = y * y * l2; float z2 = z * z * l2;
  float k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}`;
// on the cut surface, the septum is found from the shapes themselves (same rule as partAt in geo.js)
const F_SEPT = `
vec3 rd = normalize(vWP - cameraPosition);
vec3 pc = cameraPosition + rd * ((uCut - cameraPosition.z) / rd.z);
float lv = sdRC(pc, uLVa, uLVb, 2.55, 1.15);
float sL = lv + 0.95;
float tR = min(max(sdRC(pc, uRVa, uRVb, 2.2, 1.0) + 0.45, -lv), max(sdRC(pc, uCNa, uCNb, 1.05, 0.74), -lv));
float sept = step(-0.08, sL) * step(-0.08, tR) * step(sL + tR, 1.25);
pSel = mix(pSel, max(step(abs(uSel - 10.0), 0.5), step(abs(uSel2 - 10.0), 0.5)), sept);
pHov = mix(pHov, step(abs(uHover - 10.0), 0.5), sept);`;
const fCol = cap => `
float pSel = vHi; float pHov = vHov;${cap ? F_SEPT : ''}
float hk = max(pSel * (0.5 + 0.12 * sin(uTime * 5.0)), pHov * 0.28);
vec3 hcol = mix(${cap ? 'uCap' : 'vCol'}, uHiCol, hk);
float dm = uDim * (1.0 - pSel) * (1.0 - pHov);
hcol = mix(hcol, vec3(dot(hcol, vec3(0.3, 0.5, 0.2))) * 0.8 + 0.1, 0.85 * dm);
diffuseColor.rgb = hcol;`;
const F_EMI = `
float fres = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5);
totalEmissiveRadiance += hcol * (0.10 * fres) + uHiCol * (pSel * 0.16) + mix(hcol, vec3(1.0), 0.55) * (0.55 * fres * uGlass);
diffuseColor.a = mix(diffuseColor.a, min(1.0, diffuseColor.a + 0.85 * fres + 0.95 * hk), uGlass);
diffuseColor.a *= 1.0 - 0.55 * dm;`;

function patch(mat, kind) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uGlass: UG });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + V_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + V_MAIN);
    if (kind !== 'cast') {
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + F_PARS).replace('#include <color_fragment>', fCol(kind === 'cap'));
      if (kind === 'wall') sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + F_EMI);
    }
  };
  mat.customProgramCacheKey = () => 'heart-' + kind;
  return mat;
}

// the same squeeze as the shader, for things animated on the CPU (blood cells, valves)
const DF = M0 => M0.A.deform;
function deformPoint(v, w, depth) {
  const D = DF(M), c = D.VC, ax = D.VAx, s = B.sV * w[0];
  let dx = v.x - c[0], dy = v.y - c[1], dz = v.z - c[2];
  const al = dx * ax[0] + dy * ax[1] + dz * ax[2];
  let rx = dx - ax[0] * al, ry = dy - ax[1] * al, rz = dz - ax[2] * al;
  const ang = s * 0.10 * clamp(al / 5, 0, 1.2), ca = Math.cos(ang), sa = Math.sin(ang);
  const cx = ax[1] * rz - ax[2] * ry, cy = ax[2] * rx - ax[0] * rz, cz = ax[0] * ry - ax[1] * rx;
  rx = rx * ca + cx * sa; ry = ry * ca + cy * sa; rz = rz * ca + cz * sa;
  const kl = al * (1 - 0.07 * s), kr = 1 - s * (0.10 + 0.13 * depth);
  let x = c[0] + ax[0] * kl + rx * kr, y = c[1] + ax[1] * kl + ry * kr, z = c[2] + ax[2] * kl + rz * kr;
  const ka = 1 - B.sA * w[1] * (0.07 + 0.06 * depth);
  x = D.RAC[0] + (x - D.RAC[0]) * ka; y = D.RAC[1] + (y - D.RAC[1]) * ka; z = D.RAC[2] + (z - D.RAC[2]) * ka;
  const kb = 1 - B.sA * w[2] * (0.07 + 0.06 * depth);
  x = D.LAC[0] + (x - D.LAC[0]) * kb; y = D.LAC[1] + (y - D.LAC[1]) * kb; z = D.LAC[2] + (z - D.LAC[2]) * kb;
  return v.set(x, y, z);
}

function geoFrom(m, colors) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
  g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  g.setAttribute('aW', new THREE.BufferAttribute(m.w, 3));
  g.setAttribute('aDepth', new THREE.BufferAttribute(m.depth, 1));
  if (colors) {
    const n = m.part.length, a = new Float32Array(n * 3), b = new Float32Array(n * 3), cache = {};
    const get = hex => cache[hex] || (cache[hex] = lin(hex));
    for (let i = 0; i < n; i++) {
      const pair = m.side[i] ? LINING[m.side[i]] : (COL[m.part[i]] || COL[P.LV]);
      const ca = get(pair[0]), cb = get(pair[1]);
      a[i * 3] = ca.r; a[i * 3 + 1] = ca.g; a[i * 3 + 2] = ca.b;
      b[i * 3] = cb.r; b[i * 3 + 1] = cb.g; b[i * 3 + 2] = cb.b;
    }
    g.setAttribute('aPart', new THREE.BufferAttribute(m.part, 1));
    g.setAttribute('aColA', new THREE.BufferAttribute(a, 3));
    g.setAttribute('aColB', new THREE.BufferAttribute(b, 3));
  }
  g.computeVertexNormals();
  return g;
}

function init3D() {
  const canvas = $('#gl'), D = M.A.deform;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.localClippingEnabled = true;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 1, 900);
  scene.add(camera);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x47525e, 0.62));
  const key = new THREE.DirectionalLight(0xffffff, 0.85); key.position.set(-6, 9, 12); camera.add(key);
  const fill = new THREE.DirectionalLight(0xbfd4ff, 0.3); fill.position.set(9, -3, 6); camera.add(fill);

  clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 6);
  U = {
    uBeat: { value: new THREE.Vector3() }, uOxy: { value: 1 }, uTime: { value: 0 },
    uSel: { value: -1 }, uSel2: { value: -1 }, uHover: { value: -1 }, uDim: { value: 0 }, uHiCol: { value: lin('#ffc233') }, uCap: { value: lin('#e6a596') },
    uCut: { value: 6 }, uLVa: { value: new THREE.Vector3(...M.A.LV0) }, uLVb: { value: new THREE.Vector3(...M.A.LV1) }, uRVa: { value: new THREE.Vector3(...M.A.RV0) }, uRVb: { value: new THREE.Vector3(...M.A.RV1) },
    uCNa: { value: new THREE.Vector3(...M.A.CON0) }, uCNb: { value: new THREE.Vector3(...M.A.PVC) },
    uVC: { value: new THREE.Vector3(...D.VC) }, uVAx: { value: new THREE.Vector3(...D.VAx) },
    uRAC: { value: new THREE.Vector3(...D.RAC) }, uLAC: { value: new THREE.Vector3(...D.LAC) }
  };
  UG = { value: 0 };

  const wallGeo = geoFrom(M.wall, true);
  wallPart = M.wall.part;
  wallMesh = new THREE.Mesh(wallGeo, patch(new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0, clippingPlanes: [clip] }), 'wall'));
  wallMesh.frustumCulled = false; wallMesh.renderOrder = 3;
  capMesh = new THREE.Mesh(wallGeo, patch(new THREE.MeshBasicMaterial({ side: THREE.BackSide, clippingPlanes: [clip] }), 'cap'));
  capMesh.frustumCulled = false; capMesh.visible = false;
  const castMat = hex => patch(new THREE.MeshStandardMaterial({ color: lin(hex), roughness: 0.35, transparent: true, opacity: 0.62, depthWrite: false, clippingPlanes: [clip] }), 'cast');
  castR = new THREE.Mesh(geoFrom(M.castR, false), castMat(BLOOD.R[1]));
  castL = new THREE.Mesh(geoFrom(M.castL, false), castMat(BLOOD.L[1]));
  castR.frustumCulled = castL.frustumCulled = false; castR.visible = castL.visible = false; castR.renderOrder = castL.renderOrder = 1;
  scene.add(wallMesh, capMesh, castR, castL);
  pickMesh = new THREE.Mesh(wallGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));

  valves = M.A.valves.map(makeValve);
  paths = M.A.paths.map(buildPath);
  makeCells();
  makeHero();
  makeAnchors();
  makeLabels();
  bindStage(canvas);
  bindDock();
  new ResizeObserver(resize).observe($('#stage'));
  resize();
  setView(S.view); setBody(true, 1.3); cam.zoom = cam.tzoom; applyOxy(); renderInfo();
  beatAt(S.phase);
  requestAnimationFrame(tick);
}

// ---- valves: n flaps, each a fan that folds downstream when it opens
function makeValve(def) {
  const NS = 8, NT = 12, n = def.n, R = def.R * 0.96;   // just inside the opening, so no flap pokes into the wall
  const ax = new THREE.Vector3(...def.ax).normalize(), c0 = new THREE.Vector3(...def.c);
  const u = new THREE.Vector3(1, 0, 0); if (Math.abs(ax.x) > 0.9) u.set(0, 1, 0);
  u.cross(ax).normalize();
  const v = new THREE.Vector3().crossVectors(ax, u);
  const pos = new Float32Array(n * NS * NT * 3), idx = [];
  for (let c = 0; c < n; c++) for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NT - 1; j++) {
    const a = c * NS * NT + i * NT + j, b = a + 1, d = a + NT, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(c0.clone(), R * 2);
  const mat = new THREE.MeshStandardMaterial({ color: lin('#f4e7d4'), roughness: 0.6, side: THREE.DoubleSide, clippingPlanes: [clip] });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const w = M.weightsAt(def.c[0], def.c[1], def.c[2]), tmp = new THREE.Vector3(), base = lin('#f4e7d4');
  const semilunar = def.part === P.AOV || def.part === P.PUV;
  return {
    part: def.part, mesh, mat, c0,
    update() {
      const o = semilunar ? B.oSL : B.oAV, phi = o * def.open, cp = Math.cos(phi), sp = Math.sin(phi);
      const span = (Math.PI * 2) / n - 0.06;
      let q = 0;
      for (let c = 0; c < n; c++) {
        const th0 = (c + 0.25) * (Math.PI * 2) / n;
        for (let i = 0; i < NS; i++) {
          const s = i / (NS - 1), d = R * s, sag = 0.2 * R * Math.sin(Math.PI * s) * (1 - o);
          const r = R - d * cp, a = d * sp - sag;
          for (let j = 0; j < NT; j++) {
            const th = th0 + (j / (NT - 1) - 0.5) * span, ct = Math.cos(th) * r, st = Math.sin(th) * r;
            pos[q++] = c0.x + u.x * ct + v.x * st + ax.x * a;
            pos[q++] = c0.y + u.y * ct + v.y * st + ax.y * a;
            pos[q++] = c0.z + u.z * ct + v.z * st + ax.z * a;
          }
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
      deformPoint(tmp.copy(c0), w, 0.5);
      mesh.position.copy(tmp).sub(c0);
      const on = S.sel === def.part || S.sel2 === def.part, hov = S.hover === def.part;
      const k = on ? 0.75 + 0.12 * Math.sin(U.uTime.value * 5) : hov ? 0.3 : 0;
      mat.color.copy(base).lerp(U.uHiCol.value, k); mat.emissive.copy(U.uHiCol.value).multiplyScalar(k * 0.35);
    }
  };
}

// ---- blood paths and cells
function buildPath(def) {
  const curve = new THREE.CatmullRomCurve3(def.pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal');
  const N = 260, pts = curve.getSpacedPoints(N), fr = curve.computeFrenetFrames(N, false);
  const rad = new Float32Array(N + 1), dep = new Float32Array(N + 1), w = [];
  for (let i = 0; i <= N; i++) {
    const p = pts[i];
    const cav = M.cavAt(p.x, p.y, p.z);
    rad[i] = clamp(-cav * 0.7, 0.05, 1.0);
    dep[i] = clamp((cav - M.outerAt(p.x, p.y, p.z)) / 0.9, 0, 1);
    w.push(M.weightsAt(p.x, p.y, p.z));
  }
  const near = q => { let b = 0, bd = 1e9; for (let i = 0; i <= N; i++) { const d = pts[i].distanceToSquared(q); if (d < bd) { bd = d; b = i; } } return b / N; };
  const val = part => new THREE.Vector3(...M.A.valves.find(v => v.part === part).c);
  const right = def.side === 'R', A = M.A;
  const mark = {
    start: 0, end: 1,
    av: near(val(right ? P.TV : P.MV)), sl: near(val(right ? P.PUV : P.AOV)),
    low: near(new THREE.Vector3(...(right ? [-0.5, -1.9, 1.7] : [1.9, -1.9, -0.2])))
  };
  mark.ra = Math.max(0, mark.av - 2.2 / curve.getLength());
  mark.vein = Math.max(0, mark.av - 4.2 / curve.getLength());
  return { name: def.name, side: def.side, N, pts, nrm: fr.normals, bin: fr.binormals, rad, dep, w, L: curve.getLength(), mark, A };
}
const _p = new THREE.Vector3(), _w = [0, 0, 0];
function pathPoint(pa, u, ox, oy, out) {
  const f = clamp(u, 0, 1) * pa.N, i = Math.min(pa.N - 1, f | 0), t = f - i;
  const a = pa.pts[i], b = pa.pts[i + 1], r = pa.rad[i] + (pa.rad[i + 1] - pa.rad[i]) * t;
  const n = pa.nrm[i], bn = pa.bin[i];
  out.set(a.x + (b.x - a.x) * t + (n.x * ox + bn.x * oy) * r, a.y + (b.y - a.y) * t + (n.y * ox + bn.y * oy) * r, a.z + (b.z - a.z) * t + (n.z * ox + bn.z * oy) * r);
  const wa = pa.w[i], wb = pa.w[i + 1];
  _w[0] = wa[0] + (wb[0] - wa[0]) * t; _w[1] = wa[1] + (wb[1] - wa[1]) * t; _w[2] = wa[2] + (wb[2] - wa[2]) * t;
  return deformPoint(out, _w, pa.dep[i] + (pa.dep[i + 1] - pa.dep[i]) * t);
}
function flowSpeed(pa, u) {
  if (driver) return driver.flow(pa, u);
  const m = pa.mark;
  if (u < m.av) { let f = 0.5 + 0.55 * B.oAV; if (B.oAV < 0.5) f *= clamp((m.av - u) * pa.L / 1.4, 0.04, 1); return f; }
  if (u < m.sl) {
    let f = Math.max(0.95 * B.oAV, 2.4 * B.oSL, 0.05);
    if (B.oSL < 0.5) f *= clamp((m.sl - u) * pa.L / 1.6, 0.03, 1);
    return f;
  }
  return 0.35 + 2.0 * B.oSL;
}
// ---- oxygen joining the blood in the lungs: small bright specks that fly into each cell, which turns red as they land
let o2Tex = null;
function oxygenTexture() {
  if (o2Tex) return o2Tex;
  // a small "+O₂" tag: pale pill, dark outline and text, so it reads on dark and light pages
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), w = 112, h = 54, l = 8, t = 37, r = h / 2;
  x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath();
  x.fillStyle = '#e9fbff'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#0b2a4a'; x.stroke();
  x.fillStyle = '#0b2a4a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 38px system-ui, -apple-system, sans-serif'; x.fillText('+O', 56, 65);
  x.font = '700 24px system-ui, -apple-system, sans-serif'; x.fillText('2', 92, 76);
  return (o2Tex = new THREE.CanvasTexture(c));
}
const O2_MAX = 80, O2_PER_CELL = 1, O2_FLIGHT = 0.6;   // flight time in beats
function makeOxygen(parent) {
  const pos = new Float32Array(O2_MAX * 3);
  for (let i = 1; i < pos.length; i += 3) pos[i] = -9999;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 28 * renderer.getPixelRatio(), map: oxygenTexture(), transparent: true, depthWrite: false, sizeAttenuation: false }));
  pts.frustumCulled = false; pts.renderOrder = 12; parent.add(pts);
  const fly = [], _p = new THREE.Vector3();
  return {
    // n specks start around the cell and land on it; land(cell) runs as each one arrives. false when the pool is full.
    send(cell, n, land) {
      if (fly.length + n > O2_MAX) return false;
      for (let j = 0; j < n; j++) {
        const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(1.2 + Math.random() * 0.8);
        fly.push({ t: -j * 0.12, from: cell.pos.clone().add(dir), cell, land });
      }
      return true;
    },
    clear() { fly.length = 0; },
    update(dBeats) {
      for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; f.t += dBeats; if (f.t >= O2_FLIGHT) { fly.splice(i, 1); f.land(f.cell); } }
      for (let i = 0; i < O2_MAX; i++) {
        const o = i * 3, f = fly[i];
        if (!f || f.t < 0) { pos[o + 1] = -9999; continue; }
        const q = f.t / O2_FLIGHT;
        _p.copy(f.from).lerp(f.cell.pos, q * q);                 // drift, then dart in
        pos[o] = _p.x; pos[o + 1] = _p.y; pos[o + 2] = _p.z;
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}

const NCELL = 540;
function makeCells() {
  const geo = new THREE.SphereGeometry(0.12, 10, 7); geo.scale(1, 0.45, 1);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.4, clippingPlanes: [clip] }), NCELL);
  mesh.frustumCulled = false;
  const rIdx = paths.map((p, i) => (p.side === 'R' ? i : -1)).filter(i => i >= 0), lIdx = paths.map((p, i) => (p.side === 'L' ? i : -1)).filter(i => i >= 0);
  const list = [];
  for (let i = 0; i < NCELL; i++) {
    const right = i % 2 === 0, pool = right ? rIdx : lIdx;
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
    list.push({ right, pool, p: pool[(Math.random() * pool.length) | 0], u: Math.random(), ox: Math.cos(a) * r, oy: Math.sin(a) * r,
      ax: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.4 });
  }
  scene.add(mesh);
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  cells = {
    mesh, list,
    recolor() {
      for (let i = 0; i < NCELL; i++) { col.copy(lin(CELL[list[i].right ? 'R' : 'L'][S.oxy ? 1 : 0])); mesh.setColorAt(i, col); }
      mesh.instanceColor.needsUpdate = true;
    },
    update(dBeats, time) {
      for (let i = 0; i < NCELL; i++) {
        const c = list[i], pa = paths[c.p];
        c.u += flowSpeed(pa, c.u) * 2.9 * dBeats / pa.L;
        if (c.u >= 1) { c.u = 0; c.p = c.pool[(Math.random() * c.pool.length) | 0]; } else if (c.u < 0) c.u = 0;
        pathPoint(paths[c.p], c.u, c.ox, c.oy, dummy.position);
        dummy.quaternion.setFromAxisAngle(c.ax, c.ph + time * c.sp);
        const fade = Math.min(1, c.u / 0.03, (1 - c.u) / 0.03);
        dummy.scale.setScalar(Math.max(0.001, fade));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  cells.recolor();
}

// ---- the one blood cell the tour follows
function makeHero() {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), new THREE.MeshBasicMaterial({ depthTest: false, transparent: true }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 14), new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, opacity: 0.28 }));
  mesh.renderOrder = 20; halo.renderOrder = 19; mesh.add(halo); mesh.visible = false; scene.add(mesh);
  // in the lungs, oxygen specks fly in from around the cell while it turns red
  const specks = [0, 1, 2].map(j => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: oxygenTexture(), depthTest: false, transparent: true }));
    s.renderOrder = 21; s.visible = false; scene.add(s);
    return { s, a: j * 2.094 + 0.4, y: (j - 1) * 0.5, at: j / 2 };
  });
  const _from = new THREE.Vector3();
  const lung = new THREE.CatmullRomCurve3([[5.0, 5.05, -1.1], [6.6, 5.2, -1.2], [7.6, 4.3, -1.3], [6.6, 3.5, -1.5], [5.1, 3.5, -1.5]].map(p => new THREE.Vector3(...p)));
  const cPoor = () => lin(S.oxy ? '#2f62cc' : '#7d1f25'), cRich = () => lin(S.oxy ? '#e0453c' : '#e23a2e');
  hero = {
    mesh, t: 0,
    update(dt) {
      if (S.mode !== 'tour') { mesh.visible = false; for (const p of specks) p.s.visible = false; return; }
      const step = TOUR[S.tour], h = step.hero;
      mesh.visible = true;
      this.t = (this.t + dt / 3.4) % 1;
      const k = clamp(this.t / 0.86, 0, 1);
      let c;
      const ll = bodyLoops.find(l => l.def.name === 'lungL1');
      if (h[0] === 'lung' && ll) { loopPoint(ll, k, 0, 0, mesh.position); c = cPoor().lerp(cRich(), ss(ll.uT - 0.08, ll.uT + 0.08, k)); }
      else if (h[0] === 'lung') { lung.getPointAt(k, mesh.position); c = cPoor().lerp(cRich(), ss(0.3, 0.7, k)); }
      else {
        const pa = paths.find(p => p.side === h[0]), a = pa.mark[h[1]], b = pa.mark[h[2]];
        pathPoint(pa, a + (b - a) * k, 0, 0, mesh.position);
        c = h[0] === 'R' ? cPoor() : cRich();
      }
      const big = Math.max(1, camera.position.distanceTo(mesh.position) / 24);
      mesh.scale.setScalar(big);
      mesh.material.color.copy(c); halo.material.color.copy(c);
      const fade = Math.min(1, this.t / 0.06, (1 - this.t) / 0.1);
      mesh.material.opacity = fade; halo.material.opacity = 0.28 * fade;
      // specks: each one flies for a short stretch of the loop, the last lands as the colour change ends
      const uT = h[0] === 'lung' ? (ll ? ll.uT : 0.5) : -1;
      let glow = 0;
      for (const p of specks) {
        const t0 = uT - 0.22 + p.at * 0.18, q = uT < 0 ? -1 : (k - t0) / 0.14;
        p.s.visible = q > 0 && q < 1;
        if (!p.s.visible) { if (q >= 1 && q < 1.25) glow = Math.max(glow, 1 - (q - 1) / 0.25); continue; }
        const r = 2.2 * (1 - q * q), a = p.a + q * 1.2;
        _from.set(Math.cos(a) * r, p.y * (1 - q), Math.sin(a) * r);
        p.s.position.copy(mesh.position).addScaledVector(_from, big);
        p.s.scale.setScalar(1.15 * big * (1 - 0.3 * q));
        p.s.material.opacity = Math.min(1, q * 6) * fade;
      }
      halo.material.opacity = (0.28 + 0.35 * glow) * fade;
      halo.scale.setScalar(1 + 0.25 * glow);
    }
  };
}

// ---- the body around the heart: a see-through figure, the lungs, and the loops the blood travels outside the heart
let bodyGroup = null, bodyLoops = [], bodyCells = null, bodyTags = [], ghostMat = null, ghostTick = 0;
const maxZoom = () => (S.body ? 10 : 1.7);
function meshFrom(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setIndex(new THREE.BufferAttribute(m.idx, 1)); g.computeVertexNormals();
  return g;
}
function makeLoop(def) {
  const curve = new THREE.CatmullRomCurve3(def.pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal');
  const L = curve.getLength(), N = Math.max(40, Math.round(L / 0.55)), RS = 8;
  const P = curve.getSpacedPoints(N), fr = curve.computeFrenetFrames(N, false);
  const turn = new THREE.Vector3(...def.turn);
  let uT = 0.5, bd = 1e9;
  for (let i = 0; i <= N; i++) { const d = P[i].distanceToSquared(turn); if (d < bd) { bd = d; uT = i / N; } }
  // wide where it joins the heart, hair-thin at the turn
  const rad = u => { const w = Math.sin(Math.PI * u); return (def.r0 + (def.r1 - def.r0) * u) * (1 - w) + 0.17 * w; };
  const pos = new Float32Array((N + 1) * RS * 3), col = new Float32Array((N + 1) * RS * 3), idx = [];
  for (let i = 0; i <= N; i++) {
    const r = rad(i / N), n = fr.normals[i], b = fr.binormals[i];
    for (let j = 0; j < RS; j++) {
      const a = (j / RS) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r, o = (i * RS + j) * 3;
      pos[o] = P[i].x + n.x * c + b.x * s; pos[o + 1] = P[i].y + n.y * c + b.y * s; pos[o + 2] = P[i].z + n.z * c + b.z * s;
      if (i < N) { const p = i * RS + j, q = i * RS + (j + 1) % RS; idx.push(p, q, p + RS, q, q + RS, p + RS); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, transparent: true, opacity: 0.36, depthWrite: false }));
  mesh.renderOrder = 0; mesh.frustumCulled = false;
  return { def, L, N, RS, P, nrm: fr.normals, bin: fr.binormals, uT, rad, mesh, col, lung: def.kind === 'lung' };
}
function loopPoint(lp, u, ox, oy, out) {
  const f = clamp(u, 0, 1) * lp.N, i = Math.min(lp.N - 1, f | 0), t = f - i, a = lp.P[i], b = lp.P[i + 1], r = lp.rad(u) * 0.5, n = lp.nrm[i], bn = lp.bin[i];
  return out.set(a.x + (b.x - a.x) * t + (n.x * ox + bn.x * oy) * r, a.y + (b.y - a.y) * t + (n.y * ox + bn.y * oy) * r, a.z + (b.z - a.z) * t + (n.z * ox + bn.z * oy) * r);
}
function buildBody() {
  const D = HG.body(M);
  bodyGroup = new THREE.Group(); bodyGroup.visible = false; scene.add(bodyGroup);
  ghostMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uCol: { value: new THREE.Color(0x607585) } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uCol; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); gl_FragColor = vec4(uCol, 0.035 + 0.6 * f); }'
  });
  const fig = new THREE.Mesh(meshFrom(D.figure), ghostMat); fig.renderOrder = 8; fig.frustumCulled = false; bodyGroup.add(fig);
  for (const l of D.lungs) {
    const m = new THREE.Mesh(meshFrom(l), new THREE.MeshStandardMaterial({ color: lin('#e39aa6'), roughness: 0.7, transparent: true, opacity: 0.2, depthWrite: false }));
    m.renderOrder = 6; bodyGroup.add(m);
  }
  bodyLoops = D.loops.map(makeLoop);
  for (const lp of bodyLoops) bodyGroup.add(lp.mesh);
  // blood cells in the loops, shared out by length
  const total = bodyLoops.reduce((a, l) => a + l.L, 0), NB = 420, list = [];
  for (const [k, lp] of bodyLoops.entries()) {
    const n = Math.max(10, Math.round(NB * lp.L / total));
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()); list.push({ i: list.length, k, u: Math.random(), ox: Math.cos(a) * r, oy: Math.sin(a) * r, ph: Math.random() * 6.28, was: -1, pend: 0, pos: new THREE.Vector3() }); }
  }
  const geo = new THREE.SphereGeometry(0.12, 8, 6); geo.scale(1, 0.45, 1);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.4 }), list.length);
  mesh.frustumCulled = false; bodyGroup.add(mesh);
  bodyCells = { mesh, list, dummy: new THREE.Object3D(), ax: new THREE.Vector3(0.3, 0.8, 0.5).normalize(), o2: makeOxygen(bodyGroup) };
  const box = $('#labels');
  bodyTags = D.tags.map(([text, p]) => { const el = document.createElement('span'); el.className = 'tag pill'; el.textContent = text; el.hidden = true; box.appendChild(el); return { el, p: new THREE.Vector3(...p) }; });
  recolorBody();
}
// arteries red and veins blue in the body; the other way round between heart and lungs
function recolorBody() {
  const k = S.oxy ? 1 : 0, rich = lin(['#c4625a', '#ee5b4b'][k]), poor = lin(['#7a74a6', '#4a78de'][k]), c = new THREE.Color();
  for (const lp of bodyLoops) {
    for (let i = 0; i <= lp.N; i++) {
      const m = ss(lp.uT - 0.06, lp.uT + 0.06, i / lp.N);
      c.copy(lp.lung ? poor : rich).lerp(lp.lung ? rich : poor, m);
      for (let j = 0; j < lp.RS; j++) { const o = (i * lp.RS + j) * 3; lp.col[o] = c.r; lp.col[o + 1] = c.g; lp.col[o + 2] = c.b; }
    }
    lp.mesh.geometry.attributes.color.needsUpdate = true;
  }
  for (const cell of bodyCells.list) { cell.was = -1; cell.pend = 0; }
  bodyCells.o2.clear();
}
function updateBody(dBeats, time) {
  const bc = bodyCells, d = bc.dummy, k = S.oxy ? 1 : 0, col = new THREE.Color();
  const rich = lin(CELL.L[k]), poor = lin(CELL.R[k]);
  let dirty = false;
  const landed = cell => { if (--cell.pend === 0 && cell.was === 1) { bc.mesh.setColorAt(cell.i, col.copy(rich)); bc.mesh.instanceColor.needsUpdate = true; } };
  for (let i = 0; i < bc.list.length; i++) {
    const c = bc.list[i], lp = bodyLoops[c.k];
    // a pulse on the artery side, a steady stream coming back
    c.u += (c.u < lp.uT ? 3 + 9 * B.oSL : 5) * dBeats * 0.9 / lp.L;
    if (c.u >= 1) c.u -= 1;
    const side = c.u < lp.uT ? 0 : 1;
    loopPoint(lp, c.u, c.ox, c.oy, d.position); c.pos.copy(d.position);
    if (side !== c.was) {
      const fresh = lp.lung && side === 1 && c.was === 0;      // just reached the finest lung vessels
      c.was = side; c.pend = 0;
      if (fresh && bc.o2.send(c, O2_PER_CELL, landed)) c.pend = O2_PER_CELL;
      else { col.copy((side === 0) === lp.lung ? poor : rich); bc.mesh.setColorAt(i, col); dirty = true; }
    }
    d.quaternion.setFromAxisAngle(bc.ax, c.ph + time);
    d.scale.setScalar(Math.min(1, c.u / 0.02, (1 - c.u) / 0.02, 0.45 + lp.rad(c.u) * 1.6));
    d.updateMatrix(); bc.mesh.setMatrixAt(i, d.matrix);
  }
  bc.o2.update(dBeats);
  bc.mesh.instanceMatrix.needsUpdate = true;
  if (dirty && bc.mesh.instanceColor) bc.mesh.instanceColor.needsUpdate = true;
  if (++ghostTick % 90 === 1) ghostMat.uniforms.uCol.value.set(getComputedStyle(document.documentElement).getPropertyValue('--ink-2').trim() || '#607585');
}
function updateBodyTags() {
  if (!bodyTags.length) return;
  const st = $('#stage'), w = st.clientWidth, h = st.clientHeight, show = S.body && S.labels && !driver && S.mode !== 'quiz';
  for (const t of bodyTags) {
    let on = show;
    if (on) { _proj.copy(t.p).project(camera); on = _proj.z < 1 && Math.abs(_proj.x) < 0.94 && Math.abs(_proj.y) < 0.94; }
    if (!on) { if (!t.el.hidden) t.el.hidden = true; continue; }
    t.el.hidden = false;
    t.el.style.transform = 'translate(' + ((_proj.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-_proj.y * 0.5 + 0.5) * h).toFixed(1) + 'px) translate(-50%,-50%)';
  }
}
function setBody(on, zoom) {
  if (on && !bodyGroup) buildBody();
  S.body = !!on;
  if (bodyGroup) bodyGroup.visible = S.body;
  $('#tBody').setAttribute('aria-pressed', String(S.body));
  if (zoom !== false) cam.tzoom = S.body ? (zoom || 2.4) : Math.min(cam.tzoom, 1);
}

// ---- picking
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(cx, cy) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const cut = S.view === 'cut' && S.cutNow < 4, o = ray.ray.origin, d = ray.ray.direction;
  let vHit = null;
  if (S.view !== 'whole') for (const v of valves) {
    for (const h of ray.intersectObject(v.mesh)) {
      if (cut && h.point.z > S.cutNow) continue;
      if (!vHit || h.distance < vHit.d) vHit = { d: h.distance, part: v.part };
      break;
    }
  }
  if (vHit && S.view === 'glass') return vHit.part;
  let wHit = null;
  for (const h of ray.intersectObject(pickMesh)) {
    if (cut && h.point.z > S.cutNow + 1e-3) continue;
    if (cut && h.face.normal.dot(d) > 0) {
      // a back face seen through the cut: the ray is inside the wall, so take the part at the cut surface
      const t = (S.cutNow - o.z) / d.z;
      wHit = { d: t, part: M.partAt(o.x + d.x * t, o.y + d.y * t, S.cutNow, 0) };
    } else wHit = { d: h.distance, part: wallPart[h.face.a] };
    break;
  }
  if (vHit && (!wHit || vHit.d < wHit.d)) return vHit.part;
  return wHit ? wHit.part : 0;
}

// ---- label anchors
function makeAnchors() {
  const rc = new THREE.Raycaster();
  for (const part of ALL) {
    const def = M.A.anchors[part], a = { outer: [], inner: def.inner ? new THREE.Vector3(...def.inner) : null, r: def.r || 0, zmin: def.zmin, zmax: def.zmax };
    for (const [c, dir] of def.outer || []) {
      const n = new THREE.Vector3(...dir).normalize(), from = new THREE.Vector3(...c).addScaledVector(n, 14);
      rc.set(from, n.clone().negate());
      const hits = rc.intersectObject(pickMesh);
      const h = hits.find(x => wallPart[x.face.a] === part) || hits[0];
      if (h) a.outer.push({ p: h.point.clone(), n });
    }
    anchors[part] = a;
  }
}
const _toCam = new THREE.Vector3(), _a = new THREE.Vector3();
function anchorFor(part) {
  const a = anchors[part], cutting = S.view === 'cut' && S.cutNow < 4;
  _toCam.copy(camera.position).sub(TARGET).normalize();
  if (a.inner && S.view === 'glass' && part !== P.SEPT && !a.outer.length) return _a.copy(a.inner);
  if (a.inner && S.view === 'glass' && part <= P.LV) return _a.copy(a.inner);
  if (a.inner && cutting && _toCam.z > 0.15 && a.inner.z - a.r < S.cutNow) {
    let z = Math.min(a.inner.z, S.cutNow);
    if (a.zmin !== undefined) { if (S.cutNow < a.zmin || S.cutNow > a.zmax + 0.6) return null; z = clamp(S.cutNow, a.zmin, a.zmax); }
    return _a.set(a.inner.x, a.inner.y, z);
  }
  let best = null, bd = 0.12;
  for (const o of a.outer) {
    if (cutting && o.p.z > S.cutNow - 0.05) continue;
    const d = o.n.dot(_toCam);
    if (d > bd) { bd = d; best = o; }
  }
  return best ? _a.copy(best.p) : null;
}

// ---- labels with leader lines, like a textbook plate
let labelEls = {}, labelW = {};
function makeLabels() {
  const box = $('#labels'), svg = $('#leaders'), NS = 'http://www.w3.org/2000/svg';
  for (const part of ALL) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lbl'; b.id = 'lbl' + part; b.textContent = PARTS[part].name; b.hidden = true;
    b.addEventListener('click', () => onPick(part, true));
    b.addEventListener('pointerenter', () => { S.hover = part; });
    b.addEventListener('pointerleave', () => { if (S.hover === part) S.hover = 0; });
    box.appendChild(b);
    const g = document.createElementNS(NS, 'g'), path = document.createElementNS(NS, 'path'), dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', 3); g.appendChild(path); g.appendChild(dot); g.style.display = 'none'; svg.appendChild(g);
    labelEls[part] = { b, g, path, dot };
  }
  measureLabels(); setTimeout(measureLabels, 0);                // again once the names are in the chosen language
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureLabels);
}
function measureLabels() {
  for (const part of ALL) { if (!labelEls[part]) continue; const b = labelEls[part].b, was = b.hidden; b.hidden = false; labelW[part] = b.offsetWidth; b.hidden = was; }
}
const _proj = new THREE.Vector3();
function toScreen(v, out) {
  const st = $('#stage'); _proj.set(v.x, v.y, v.z).project(camera);
  out.x = (_proj.x * 0.5 + 0.5) * st.clientWidth; out.y = (-_proj.y * 0.5 + 0.5) * st.clientHeight; out.ok = _proj.z < 1;
  return out;
}
function updateLabels() {
  const st = $('#stage'), w = st.clientWidth, h = st.clientHeight;
  const show = S.labels && S.mode !== 'quiz' && !driver && !ui && !(S.body && cam.zoom > 1.45);
  const left = [], right = [];
  for (const part of ALL) {
    const el = labelEls[part];
    let a = show ? anchorFor(part) : null;
    if (a) {
      _proj.copy(a).project(camera);
      if (_proj.z > 1 || Math.abs(_proj.x) > 0.98 || Math.abs(_proj.y) > 0.98) a = null;
    }
    if (!a) { if (!el.b.hidden) { el.b.hidden = true; el.g.style.display = 'none'; } continue; }
    const it = { part, x: (_proj.x * 0.5 + 0.5) * w, y: (-_proj.y * 0.5 + 0.5) * h };
    (it.x < w / 2 ? left : right).push(it);
  }
  const lay = (list, isLeft) => {
    list.sort((p, q) => p.y - q.y);
    const gap = 25, top = 40, bot = h - 46;
    let y = top;
    for (const it of list) { it.ly = Math.max(it.y, y); y = it.ly + gap; }
    let over = list.length ? list[list.length - 1].ly - bot : 0;
    for (let i = list.length - 1; i >= 0 && over > 0; i--) {
      list[i].ly = Math.min(list[i].ly, bot - (list.length - 1 - i) * gap);
      if (list[i].ly < top) list[i].ly = top;
    }
    for (const it of list) {
      const el = labelEls[it.part], lw = labelW[it.part] || 100;
      const lx = isLeft ? 10 : w - 10 - lw;
      el.b.hidden = false;
      el.b.style.transform = `translate(${lx.toFixed(1)}px, ${(it.ly - 11).toFixed(1)}px)`;
      const on = S.sel === it.part || S.sel2 === it.part || S.hover === it.part;
      el.b.classList.toggle('on', on);
      el.g.setAttribute('class', on ? 'on' : '');
      const ex = isLeft ? lx + lw + 4 : lx - 4, kx = isLeft ? ex + 12 : ex - 12;
      el.path.setAttribute('d', `M${ex.toFixed(1)} ${it.ly.toFixed(1)}L${kx.toFixed(1)} ${it.ly.toFixed(1)}L${it.x.toFixed(1)} ${it.y.toFixed(1)}`);
      el.dot.setAttribute('cx', it.x.toFixed(1)); el.dot.setAttribute('cy', it.y.toFixed(1));
      el.g.style.display = '';
    }
  };
  lay(left, true); lay(right, false);
}

// ---- camera and pointer
function resize() {
  const st = $('#stage'), w = st.clientWidth, h = st.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const t = Math.tan((camera.fov * Math.PI) / 360);
  cam.base = Math.max(16.6 / 2 / t, 12.4 / 2 / (t * camera.aspect)) * 1.04;
  measureLabels();
  sizeEcg();
  // resizing clears both canvases, so repaint at once instead of waiting for the next frame
  if (cells) { placeCamera(0); renderer.render(scene, camera); drawEcg(); }
}
function placeCamera(dt) {
  const k = 1 - Math.exp(-dt * 7);
  cam.th += (cam.tth - cam.th) * k; cam.ph += (cam.tph - cam.ph) * k; cam.zoom += (cam.tzoom - cam.zoom) * k;
  const d = cam.base * cam.zoom, cp = Math.cos(cam.ph);
  camera.position.set(TARGET.x + d * Math.sin(cam.th) * cp, TARGET.y + d * Math.sin(cam.ph), TARGET.z + d * Math.cos(cam.th) * cp);
  camera.lookAt(TARGET.x, TARGET.y, TARGET.z);
}
function flyTo(th, ph, zoom) {
  // take the short way round
  let d = th - cam.tth; d = ((d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  cam.tth += d; cam.tph = ph; if (zoom) cam.tzoom = zoom;
}
let hoverAt = null;
function bindStage(canvas) {
  const pts = new Map(); let moved = 0, pinch = 0;
  const touched = () => { if (!S.touched) { S.touched = true; $('#hint').classList.add('gone'); } };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; touched();
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    canvas.classList.add('grabbing');
  });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') hoverAt = [e.clientX, e.clientY]; return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy);
      cam.tth -= dx * 0.0075; cam.tph = clamp(cam.tph + dy * 0.0075, -1.3, 1.3);
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) cam.tzoom = clamp(cam.tzoom * pinch / d, 0.35, maxZoom());
      pinch = d; moved += 10;
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId); canvas.classList.remove('grabbing');
    if (e.type === 'pointerup' && moved < 6 && pts.size === 0) onPick(pick(e.clientX, e.clientY), false);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { hoverAt = null; if (S.hover) S.hover = 0; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); touched(); cam.tzoom = clamp(cam.tzoom * Math.exp(e.deltaY * 0.0012), 0.35, maxZoom()); }, { passive: false });
}

// ---- views
function setView(v) {
  S.view = v;
  for (const b of document.querySelectorAll('#viewSeg button')) b.setAttribute('aria-pressed', String(b.dataset.view === v));
  $('#cutWrap').classList.toggle('off', v !== 'cut'); $('#cutDepth').disabled = v !== 'cut';
  applyView();
}
function applyView() {
  const glass = S.view === 'glass', m = wallMesh.material;
  if (m.transparent !== glass) { m.transparent = glass; m.depthWrite = !glass; m.needsUpdate = true; }
  m.opacity = glass ? 0.1 : 1; UG.value = glass ? 1 : 0;
  castR.visible = castL.visible = glass;
}
function applyOxy() {
  U.uOxy.value = S.oxy ? 1 : 0;
  castR.material.color.copy(lin(BLOOD.R[S.oxy ? 1 : 0])); castL.material.color.copy(lin(BLOOD.L[S.oxy ? 1 : 0]));
  cells.recolor();
  if (bodyGroup) recolorBody();
}
function setSel(a, b) { S.sel = a || 0; S.sel2 = b || 0; U.uSel.value = a || -1; U.uSel2.value = b || -1; }

// ---- frame loop
let last = 0, toastTimer = 0, lastHover = 0;
function tick(now) {
  if (window.LAB && window.LAB.active !== 'heart') { last = now; requestAnimationFrame(tick); return; }
  const dt = clamp((now - last) / 1000 || 0.016, 0, 0.05); last = now;
  const time = now / 1000;
  if (!S.touched && S.mode === 'explore' && !reduced) cam.tth = -0.3 + 0.22 * Math.sin(time * 0.35);
  let dBeats;
  if (driver) { driver.step(dt, B); dBeats = dt * 1.17; }
  else {
    dBeats = S.playing ? dt * (S.bpm / 60) * (S.slow ? 0.2 : 1) : 0;
    const before = S.phase;
    S.phase = (S.phase + dBeats) % 1;
    beatAt(S.phase);
    if (dBeats) { crossed(before, S.phase, 0.125) && thump(false); crossed(before, S.phase, 0.44) && thump(true); }
  }
  U.uBeat.value.set(B.sV, B.sA, B.sA); U.uTime.value = time;
  U.uHover.value = S.hover && !isValve(S.hover) ? S.hover : -1;
  // with the new look, everything but the chosen part steps back
  U.uDim.value += ((ui && ui.dim !== false && S.sel ? 1 : 0) - U.uDim.value) * (1 - Math.exp(-dt * 8));
  castR.material.opacity = castL.material.opacity = 0.62 - 0.26 * U.uDim.value;

  const target = S.view === 'cut' ? S.cutZ : 6;
  S.cutNow += (target - S.cutNow) * (1 - Math.exp(-dt * (target > S.cutNow ? 5 : 9)));
  if (Math.abs(target - S.cutNow) < 0.002) S.cutNow = target;
  clip.constant = S.cutNow; U.uCut.value = S.cutNow; capMesh.visible = S.cutNow < 4.5;

  placeCamera(dt);
  for (const v of valves) v.update();
  cells.update(dBeats, time);
  hero.update(dt);
  if (S.body && bodyGroup) updateBody(dBeats, time);
  renderer.render(scene, camera);
  updateLabels();
  updateBodyTags();
  if (!driver) drawEcg();
  if (hoverAt && now - lastHover > 45) {
    lastHover = now;
    const h = (S.mode === 'tour' && !(ui && ui.hover)) || S.mode === 'play' ? 0 : pick(hoverAt[0], hoverAt[1]);
    hoverAt = null; S.hover = h; renderer.domElement.classList.toggle('pointing', !!h);
  }
  requestAnimationFrame(tick);
}
const crossed = (a, b, x) => (a <= b ? a < x && b >= x : a < x || b >= x);

// ---- heart sounds: lub when the atrial valves shut, dub when the outflow valves shut
let actx = null;
function thump(dub) {
  if (!S.sound || !actx) return;
  const t = actx.currentTime, dur = dub ? 0.11 : 0.16, g = actx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(dub ? 0.5 : 0.8, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(actx.destination);
  for (const [type, mul] of [['sine', 1], ['triangle', 2]]) {
    const o = actx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime((dub ? 120 : 90) * mul, t); o.frequency.exponentialRampToValueAtTime((dub ? 62 : 46) * mul, t + dur);
    o.connect(g); o.start(t); o.stop(t + dur + 0.03);
  }
}

// ---- one-beat monitor
let ecgCtx, ecgW = 0, ecgH = 0;
const ecgY = p => {
  const g = (c, s, a) => a * Math.exp(-((p - c) * (p - c)) / (2 * s * s));
  return g(0.035, 0.022, 0.13) + g(0.116, 0.008, -0.1) + g(0.131, 0.009, 1) + g(0.148, 0.009, -0.22) + g(0.4, 0.045, 0.28);
};
function sizeEcg() {
  const c = $('#ecg'), r = Math.min(window.devicePixelRatio || 1, 2);
  ecgW = c.clientWidth; ecgH = c.clientHeight;
  if (!ecgW) return;
  c.width = Math.round(ecgW * r); c.height = Math.round(ecgH * r);
  ecgCtx = c.getContext('2d'); ecgCtx.setTransform(r, 0, 0, r, 0, 0);
}
let lastPhaseIdx = -1;
function drawEcg() {
  if (!ecgCtx || !ecgW) return;
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  const c = ecgCtx, w = ecgW, h = ecgH, idx = Math.max(0, PHASES.findIndex(p => S.phase >= p[0] && S.phase < p[1]));
  c.clearRect(0, 0, w, h);
  c.globalAlpha = 0.16; c.fillStyle = v('--hi'); c.fillRect(PHASES[idx][0] * w, 0, (PHASES[idx][1] - PHASES[idx][0]) * w, h); c.globalAlpha = 1;
  c.strokeStyle = v('--line'); c.lineWidth = 1;
  for (const p of PHASES.slice(1)) { c.beginPath(); c.moveTo(p[0] * w, 0); c.lineTo(p[0] * w, h); c.stroke(); }
  const y = p => h * 0.78 - ecgY(p) * h * 0.62;
  c.strokeStyle = v('--ink-2'); c.lineWidth = 1.4; c.beginPath();
  for (let x = 0; x <= w; x += 1.5) { const p = x / w; x ? c.lineTo(x, y(p)) : c.moveTo(x, y(p)); }
  c.stroke();
  c.fillStyle = v('--rich'); c.beginPath(); c.arc(S.phase * w, y(S.phase), 4, 0, 7); c.fill();
  if (idx !== lastPhaseIdx) { lastPhaseIdx = idx; const kids = $('#phaseName').children; for (let k = 0; k < kids.length; k++) kids[k].classList.toggle('on', k === idx); }
}

// ------------------------------------------------------------------ interface
function toast(msg, ms) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms || 3600);
}
function bindDock() {
  $('#phaseName').innerHTML = PHASES.map(p => '<span>' + esc(p[2]) + '</span>').join('');
  for (const b of document.querySelectorAll('#viewSeg button')) b.addEventListener('click', () => setView(b.dataset.view));
  const cut = $('#cutDepth');
  const setCut = () => { S.cutZ = 3.2 - (cut.value / 100) * 5.6; };
  cut.addEventListener('input', setCut); setCut();
  const tog = (id, fn) => $(id).addEventListener('click', e => { const b = e.currentTarget, on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); fn(on, b); });
  tog('#tLabels', on => { S.labels = on; });
  $('#tBody').addEventListener('click', () => setBody(!S.body));
  tog('#tOxy', on => {
    S.oxy = on; applyOxy();
    if (!on) toast('Real colours. Blood is never blue: oxygen-poor blood is dark red. Books use blue so you can tell the two apart.', 6000);
  });
  const play = $('#tPlay');
  const showPlay = () => { play.textContent = S.playing ? 'Pause' : 'Play'; play.setAttribute('aria-pressed', String(!S.playing)); };
  play.addEventListener('click', () => { S.playing = !S.playing; showPlay(); }); showPlay();
  tog('#tSlow', on => { S.slow = on; });
  tog('#tSound', on => {
    S.sound = on;
    if (on) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) { S.sound = false; } }
  });
  const bpm = $('#bpm');
  const setBpm = () => {
    S.bpm = +bpm.value; $('#bpmNum').textContent = S.bpm;
    const b = S.bpm;
    $('#bpmWord').textContent = (b < 55 ? 'asleep' : b < 85 ? 'resting' : b < 115 ? 'walking' : b < 150 ? 'cycling' : b < 175 ? 'running' : 'sprinting') + ', about ' + (b * 0.07).toFixed(1) + ' litres a minute';
  };
  bpm.addEventListener('input', setBpm); setBpm();
  for (const t of document.querySelectorAll('#tabs button')) t.addEventListener('click', () => setMode(t.dataset.mode));
}

function buildPanel() {
  const list = $('#partList');
  list.innerHTML = GROUPS.map(([title, ids]) => `<div class="pgroup"><h3>${esc(title)}</h3><div class="chips">${ids.map(id =>
    `<button type="button" class="chip ${PARTS[id].blood || ''}" id="chip${id}" data-part="${id}">${esc(PARTS[id].name)}</button>`).join('')}</div></div>`).join('');
  list.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b && renderer) onPick(+b.dataset.part, true); });
  list.addEventListener('pointerover', e => { const b = e.target.closest('.chip'); if (b) S.hover = +b.dataset.part; });
  list.addEventListener('pointerout', e => { if (e.target.closest('.chip')) S.hover = 0; });
  renderInfo();
}
function renderInfo() {
  const card = $('#infoCard'), p = PARTS[S.sel];
  for (const b of document.querySelectorAll('#partList .chip')) b.classList.toggle('on', +b.dataset.part === S.sel);
  if (!p || S.mode !== 'explore') {
    card.innerHTML = `<p class="kicker">Start here</p><h2>Pick any part of the heart</h2>
      <p>Click it on the model or choose a name below.</p>
      <ul class="try"><li>Cut the heart open and drag the depth slider.</li><li>Push the heartbeat up to a sprint, or switch on slow motion.</li><li>Switch on Body to see where every vessel leads, then zoom out.</li><li>Turn off textbook colours to see what a heart really looks like.</li></ul>
      <div class="row"><button type="button" class="btn primary" id="goPlay">Play: Be the Heart</button></div>`;
    $('#goPlay').addEventListener('click', () => setMode('play'));
    return;
  }
  const blood = p.blood ? `<span class="blood ${p.blood}">${p.blood === 'rich' ? 'Oxygen-rich blood' : 'Oxygen-poor blood'}</span>` : '';
  card.innerHTML = `<p class="kicker"><span>${esc(p.kind)}</span>${blood}</p><h2>${esc(p.name)}</h2>
    <p class="does">${esc(p.does)}</p><p>${esc(p.text)}</p><p class="fact"><b>Did you know?</b> ${esc(p.fact)}</p>`;
}

// reveal a part that is hidden in the current view, and turn the camera to it when asked
function reveal(part, turn) {
  if (isValve(part) && S.view !== 'glass') {
    const a = anchors[part];
    if (!(S.view === 'cut' && a.inner.z - a.r < S.cutZ && a.inner.z + a.r > S.cutZ - 1.2)) { setView('glass'); toast('Switched to see-through so the valve shows.'); }
  } else if (part === P.SEPT && S.view !== 'cut') { setView('cut'); toast('Opened the heart so you can see the septum.'); }
  if (!turn) return;
  const a = anchors[part];
  if (a.outer.length && !(a.inner && S.view !== 'whole')) { const n = a.outer[0].n; flyTo(Math.atan2(n.x, n.z), clamp(Math.asin(n.y) * 0.6, -0.4, 0.6)); }
  else flyTo(a.inner && a.inner.x > 0.5 ? 0.35 : -0.25, 0.08);
}
function onPick(part, fromList) {
  S.touched = true; $('#hint').classList.add('gone');
  if (ui) { ui.pick(part, fromList); return; }
  if (S.mode === 'tour' || S.mode === 'play') return;
  if (S.mode === 'quiz') { quizAnswer(part); return; }
  if (!part) { if (!fromList) { setSel(0); renderInfo(); } return; }
  setSel(part === S.sel && !fromList ? 0 : part);
  if (S.sel) reveal(part, fromList);
  renderInfo();
}

function setMode(mode) {
  if (!renderer) return;
  const was = S.mode;
  S.mode = mode; S.touched = true; $('#hint').classList.add('gone');
  if (was === 'play' && mode !== 'play' && window.heartGame) window.heartGame.leave();
  for (const t of document.querySelectorAll('#tabs button')) t.setAttribute('aria-selected', String(t.dataset.mode === mode));
  $('#modeExplore').hidden = mode !== 'explore'; $('#modeTour').hidden = mode !== 'tour'; $('#modeQuiz').hidden = mode !== 'quiz'; $('#modePlay').hidden = mode !== 'play';
  U.uHiCol.value.copy(lin('#ffc233'));
  setSel(0);
  if (mode === 'explore') { setView('glass'); setBody(true, 1.3); flyTo(-0.3, 0.08, 1.3); renderInfo(); }
  if (mode === 'tour') { setView('glass'); setBody(true, false); tourGo(0); }
  if (mode === 'quiz') { S.quiz = null; setBody(false); setView('whole'); flyTo(-0.2, 0.08, 1); renderQuiz(); }
  if (mode === 'play') { setView('glass'); setBody(true, false); flyTo(0, 0.06, 1.8); if (window.heartGame) window.heartGame.enter(); }
}

// ---- tour
function tourGo(i) {
  S.tour = clamp(i, 0, TOUR.length - 1);
  const st = TOUR[S.tour];
  setSel(st.sel[0], st.sel[1]); hero.t = 0;
  flyTo(st.cam[0], st.cam[1], st.cam[2]);
  $('#modeTour').innerHTML = `<article class="card" aria-live="polite">
      <p class="kicker">Stop ${S.tour + 1} of ${TOUR.length}</p><h2>${esc(st.title)}</h2><p>${esc(st.text)}</p>
      <ol class="dots" aria-hidden="true">${TOUR.map((_, k) => `<li class="${k < S.tour ? 'done' : k === S.tour ? 'now' : ''}"></li>`).join('')}</ol>
      <div class="row"><button type="button" class="btn" id="tourPrev" ${S.tour ? '' : 'disabled'}>Back</button>
      <button type="button" class="btn primary" id="tourNext">${S.tour === TOUR.length - 1 ? 'Start again' : 'Next stop'}</button></div>
    </article>
    <p class="note">Follow the glowing blood cell. Slow motion makes the valves easier to watch.</p>`;
  $('#tourPrev').addEventListener('click', () => tourGo(S.tour - 1));
  $('#tourNext').addEventListener('click', () => tourGo(S.tour === TOUR.length - 1 ? 0 : S.tour + 1));
}

// ---- quiz
function renderQuiz() {
  const box = $('#modeQuiz'), Q = S.quiz;
  if (!Q) {
    box.innerHTML = `<article class="card"><p class="kicker">Check yourself</p><h2>Can you find it on the heart?</h2>
      <p>${QUIZ_LEN} questions. Answer by clicking the right part on the model. The names are hidden, but you can still turn the heart and change the view.</p>
      <div class="row"><button type="button" class="btn primary" id="quizStart">Start the quiz</button></div></article>`;
    $('#quizStart').addEventListener('click', quizStart);
    return;
  }
  const dots = `<ol class="dots" aria-hidden="true">${Q.items.map((_, k) => `<li class="${Q.marks[k] === 1 ? 'good' : Q.marks[k] === 0 ? 'bad' : k === Q.i ? 'now' : ''}"></li>`).join('')}</ol>`;
  if (Q.i >= Q.items.length) {
    const s = Q.marks.filter(m => m === 1).length, n = Q.items.length;
    const line = s === n ? 'Every one first time. You know your way around a heart.' : s >= n - 2 ? 'Nearly all of them. One more round should do it.' : 'A good start. Explore the parts you missed, then try again.';
    box.innerHTML = `<article class="card" aria-live="polite"><p class="kicker">Result</p><p class="score">${s} / ${n}</p><p>${line}</p>${dots}
      <div class="row"><button type="button" class="btn primary" id="quizStart">Try again</button><button type="button" class="btn" id="quizExplore">Back to exploring</button></div></article>`;
    $('#quizStart').addEventListener('click', quizStart);
    $('#quizExplore').addEventListener('click', () => setMode('explore'));
    return;
  }
  const it = Q.items[Q.i];
  let fb = '';
  if (Q.state === 'right') fb = `<p class="verdict good">Correct.</p><p>${esc(PARTS[it.a].name)}: ${esc(PARTS[it.a].does)}</p>`;
  else if (Q.state === 'shown') fb = `<p class="verdict bad">It is the ${esc(PARTS[it.a].name.toLowerCase())}, now glowing on the model.</p><p>${esc(PARTS[it.a].does)}</p>`;
  else if (Q.wrong) fb = `<p class="verdict bad">That is the ${esc(PARTS[Q.wrong].name.toLowerCase())}. Try again.</p>`;
  const done = Q.state === 'right' || Q.state === 'shown';
  box.innerHTML = `<article class="card" aria-live="polite"><p class="kicker">Question ${Q.i + 1} of ${Q.items.length}</p><h2>${esc(it.q)}</h2>${fb}${dots}
    <div class="row">${done ? `<button type="button" class="btn primary" id="quizNext">${Q.i === Q.items.length - 1 ? 'See my score' : 'Next question'}</button>` : '<span class="note">Click the part on the model.</span>'}</div></article>`;
  if (done) $('#quizNext').addEventListener('click', quizNext);
}
function quizStart() {
  const pool = QUIZ.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  S.quiz = { items: pool.slice(0, QUIZ_LEN), i: 0, marks: [], state: 'ask', wrong: 0, tries: 0 };
  quizAsk();
}
function quizAsk() {
  const Q = S.quiz, it = Q.items[Q.i];
  Q.state = 'ask'; Q.wrong = 0; Q.tries = 0; setSel(0); U.uHiCol.value.copy(lin('#ffc233'));
  if (S.view !== it.view) setView(it.view);
  renderQuiz();
}
function quizAnswer(part) {
  const Q = S.quiz;
  if (!Q || Q.state !== 'ask' || !part || Q.i >= Q.items.length) return;
  const it = Q.items[Q.i];
  if (part === it.a) {
    if (Q.marks[Q.i] === undefined) Q.marks[Q.i] = 1;
    Q.state = 'right'; U.uHiCol.value.copy(lin('#35d08a')); setSel(part);
  } else {
    Q.marks[Q.i] = 0; Q.tries++; Q.wrong = part;
    if (Q.tries >= 2) { Q.state = 'shown'; U.uHiCol.value.copy(lin('#ffc233')); setSel(it.a); reveal(it.a, true); }
    else { U.uHiCol.value.copy(lin('#ff5a4a')); setSel(part); setTimeout(() => { if (S.quiz === Q && Q.state === 'ask') setSel(0); }, 900); }
  }
  renderQuiz();
}
function quizNext() { S.quiz.i++; if (S.quiz.i >= S.quiz.items.length) { setSel(0); renderQuiz(); } else quizAsk(); }

// test hooks
function enableSound() {
  S.sound = true;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) { S.sound = false; }
  $('#tSound').setAttribute('aria-pressed', String(S.sound));
}
window.heartLab = { PARTS, TOUR, setSel, reveal, tourGo, anchorFor, toScreen, setUi: u => { ui = u; }, ready: () => !!hero, S, B, pick, setMode, setView, onPick, cam, setBody, relabel: () => measureLabels(), flyTo, toast, thump, enableSound, setDriver: d => { driver = d; }, step: () => { const n = performance.now(); last = n - 16; const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; try { tick(n); } finally { window.requestAnimationFrame = raf; } }, get M() { return M; }, get anchors() { return anchors; } };
})();
