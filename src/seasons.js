/* Tilted Earth Lab: the Earth going round the Sun, with a tilt, a date and a pin you can move.
   Needs THREE (r128), window.LAND (land.js) and window.LAB (shell.js).
   Scene axes: the orbit lies flat (x, z), y is "up" out of the orbit. The axis leans toward -z. */
(function () {
'use strict';
const root = document.getElementById('earthApp'), LAB = window.LAB;
if (!root || !LAB) return;
const $ = s => root.querySelector(s);
const DEG = Math.PI / 180, REAL_TILT = 23.4, R_ORBIT = 12;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TR = s => (window.LANG ? window.LANG.t(s) : s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ------------------------------------------------------------------ calendar and Sun
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MLEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const doyOf = (m, d) => MLEN.slice(0, m).reduce((a, x) => a + x, 0) + d;
function dateOf(doy) {
  let d = ((Math.round(doy) - 1) % 365 + 365) % 365;
  for (let m = 0; m < 12; m++) { if (d < MLEN[m]) return (d + 1) + ' ' + MONTHS[m]; d -= MLEN[m]; }
  return '';
}
// Where the Sun is for a day of 2025 (a 365-day year): direction along the orbit, distance, and how far north it stands.
function sunAt(doy, tilt) {
  const n = 9132 + (doy - 1);                                   // days since 1 January 2000, noon
  const g = (357.529 + 0.98560028 * n) * DEG;
  const lam = (((280.459 + 0.98564736 * n + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) % 360 + 360) % 360) * DEG;
  return { lam, r: 1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g), dec: Math.asin(Math.sin(tilt * DEG) * Math.sin(lam)) };
}
function dayHours(lat, dec) {
  const x = -Math.tan(clamp(lat, -89.9, 89.9) * DEG) * Math.tan(dec);
  return x >= 1 ? 0 : x <= -1 ? 24 : (2 * Math.acos(x)) / DEG / 15;
}
const hm = h => { if (h <= 0) return 'no daylight'; if (h >= 24) return '24 hours'; const m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'; };
function seasons(lam, tilt) {
  if (tilt < 1) return ['no seasons', 'no seasons'];
  const q = Math.floor((lam / DEG + 0.6) / 90) % 4;
  return [['spring', 'summer', 'autumn', 'winter'][q], ['autumn', 'winter', 'spring', 'summer'][q]];
}

// ------------------------------------------------------------------ warmth: a simple model of how warm each latitude is
// Sunshine reaching flat ground over a whole day, mixed with the yearly average (land and sea warm up and cool down slowly)
// and read a month late, because the warmest weeks come after the longest day. Same for every longitude: no land or sea.
const LAG = 30;
function sunshine(lat, A) {
  const p = clamp(lat, -89.9, 89.9) * DEG, d = A.dec, x = -Math.tan(p) * Math.tan(d);
  const h0 = x >= 1 ? 0 : x <= -1 ? Math.PI : Math.acos(x);
  return 1361 / (A.r * A.r) / Math.PI * (h0 * Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.sin(h0));
}
const warmth = (mean, now) => -45 + 0.18 * (0.65 * mean + 0.35 * now);
const yearCache = new Map();
function yearOf(lat, tilt) {                                    // yearly mean sunshine, and the coldest and warmest of the year
  const key = lat.toFixed(2) + '|' + tilt.toFixed(1);
  let y = yearCache.get(key);
  if (y) return y;
  const q = [];
  for (let d = 1; d <= 365; d += 3) q.push(sunshine(lat, sunAt(d, tilt)));
  const mean = q.reduce((a, b) => a + b, 0) / q.length;
  y = { mean, min: warmth(mean, Math.min(...q)), max: warmth(mean, Math.max(...q)) };
  if (yearCache.size > 6000) yearCache.clear();
  yearCache.set(key, y);
  return y;
}
const tempAt = (lat, doy, tilt) => warmth(yearOf(lat, tilt).mean, sunshine(lat, sunAt(doy - LAG, tilt)));
// cold purple and blue through pale to yellow, orange and red
const HEAT = [[-40, [70, 40, 150]], [-20, [45, 105, 215]], [-5, [140, 205, 240]], [5, [225, 240, 225]], [15, [242, 214, 74]], [25, [240, 138, 44]], [35, [212, 42, 30]], [50, [122, 12, 28]]];
function heatColor(t) {
  if (t <= HEAT[0][0]) return HEAT[0][1];
  for (let i = 1; i < HEAT.length; i++) if (t <= HEAT[i][0]) {
    const [t0, a] = HEAT[i - 1], [t1, b] = HEAT[i], k = (t - t0) / (t1 - t0);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  return HEAT[HEAT.length - 1][1];
}

// ------------------------------------------------------------------ content
const PLACES = [['Tromsø', 69.65, 18.96], ['Amsterdam', 52.37, 4.9], ['Budapest', 47.5, 19.04], ['Singapore', 1.35, 103.82], ['Sydney', -33.87, 151.21], ['Ushuaia', -54.8, -68.3]];
const TOUR = [
  { title: 'A leaning planet', doy: doyOf(2, 20), view: 'close', place: 1,
    text: 'The Earth spins around its axis, an imaginary rod through the North and South Poles. That axis leans over by 23.4 degrees. Drag the model around: the lean never changes direction.' },
  { title: 'June: the north leans in', doy: 172, view: 'close', place: 1,
    text: 'In June the northern half leans toward the Sun. Look at the circle through Amsterdam: most of it is yellow, in sunlight, so the day is long. The Sun also stands high, so its light hits the ground steeply and warms it more.' },
  { title: 'December: the north leans away', doy: 355, view: 'close', place: 1,
    text: 'Half a year later the Earth is on the other side of the Sun. The axis still points the same way, so now the north leans away. Amsterdam spends most of each spin in the dark. In Sydney it is summer.' },
  { title: 'March and September', doy: 79, view: 'close', place: 1,
    text: 'Twice a year neither half leans toward the Sun. On these days, the equinoxes, day and night are about 12 hours each everywhere on Earth.' },
  { title: 'The whole year at once', view: 'orbit', run: true, place: 1,
    text: 'Watch the year run. All the way round the orbit the axis keeps pointing the same way. That is why each half of the Earth gets its turn to lean toward the Sun.' },
  { title: 'It is not about distance', doy: 3, view: 'orbit', place: 1,
    text: 'Many people think summer comes when the Earth is closer to the Sun. Check the distance in the Explore tab: the Earth is closest in early January, in the middle of the northern winter.' },
  { title: 'Try it: no tilt', doy: 355, view: 'close', place: 1,
    text: 'Slide the tilt down to zero. Day length stops changing and the seasons disappear. Then try a bigger tilt and see what happens to an Amsterdam winter.' }
];
const dayNow = () => dayHours(S.lat, sunAt(S.doy, S.tilt).dec);
const TASKS = [
  { q: 'Set the date to Amsterdam’s longest day of the year.', setup() { setPlace(1); setDate(doyOf(2, 1)); },
    check: () => S.tilt > 5 && Math.abs(Math.round(S.doy) - 172) <= 12,
    yes: () => 'Around 21 June the north leans furthest toward the Sun, so Amsterdam gets its longest day.',
    hint: () => 'Not yet. Amsterdam now gets ' + hm(dayNow()) + ' of daylight. Move the date and watch the yellow part of its circle grow.' },
  { q: 'Make it summer in Sydney.', setup() { setPlace(4); setDate(doyOf(6, 1)); },
    check: () => S.tilt > 5 && (S.doy >= 335 || S.doy <= 79),
    yes: () => 'From December to February the south leans toward the Sun. Sydney has summer while Amsterdam has winter.',
    hint: () => 'Not yet. It is summer when your half of the Earth leans toward the Sun. Sydney is in the southern half.' },
  { q: 'Find a date when day and night are the same length everywhere on Earth.', setup() { setPlace(1); setDate(doyOf(0, 15)); },
    check: () => Math.abs(sunAt(S.doy, S.tilt).dec / DEG) < 1.6,
    yes: () => (S.tilt < 4 ? 'Clever. With almost no tilt, every day of the year is like that.' : 'This is an equinox. It happens twice a year, around 20 March and 22 September.'),
    hint: () => 'Not yet. Look for a date when neither half leans toward the Sun. The daylight curve crosses the 12-hour line there.' },
  { q: 'It is 21 June. Move your pin to a place where the Sun does not set today.', setup() { setPlace(1); setDate(172); },
    check: () => dayNow() >= 24,
    yes: () => 'Inside the Arctic Circle the whole daily circle stays in sunlight in June. People call it the midnight sun.',
    hint: () => 'Not yet. Find a place whose whole circle stays on the sunlit side as the Earth spins. Click the globe to move your pin.' },
  { q: 'It is 21 December. Move your pin to a place where it is summer.', setup() { setPlace(1); setDate(355); },
    check: () => S.lat < -5 && sunAt(S.doy, S.tilt).dec / DEG < -12,
    yes: () => 'In December the southern half leans toward the Sun, so places south of the equator have summer.',
    hint: () => 'Not yet. Which half of the Earth leans toward the Sun in December? Click the globe to move your pin there.' },
  { q: 'Make the seasons disappear.', setup() { setPlace(1); setDate(172); },
    check: () => S.tilt <= 1,
    yes: () => 'With no tilt, neither half ever leans toward the Sun. Every place would get 12 hours of light every day of the year.',
    hint: () => 'Not yet. Changing the date will not do it. What is the one thing that causes the seasons?' }
];

// ------------------------------------------------------------------ state
const now0 = new Date();
const S = {
  mode: 'explore', view: 'close', doy: doyOf(now0.getMonth(), now0.getDate()), tilt: REAL_TILT,
  lat: PLACES[1][1], lon: PLACES[1][2], place: 1, spin: 0, spinning: true, running: false, names: true,
  hour: 12, lit: true, tour: 0, quiz: null, touched: false, heat: false
};
const pinName = () => (S.place >= 0 ? PLACES[S.place][0] : 'Your pin');
const pinWhere = () => Math.abs(S.lat).toFixed(0) + '°' + (S.lat >= 0 ? 'N' : 'S') + ', ' + Math.abs(S.lon).toFixed(0) + '°' + (S.lon >= 0 ? 'E' : 'W');

// ------------------------------------------------------------------ 3D
let renderer, scene, camera, earth, tiltG, spinG, globe, ring, pin, rays, beads, marks, stars, heatTex, started = false;
let V, cam;                                       // scratch vectors and camera state, created once THREE is known to exist
let ui = null;                                    // the model-first look (focus-seasons.js) takes over taps and some drags while it is on
const tags = {};

function earthTexture() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const sea = x.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, '#2b5f9e'); sea.addColorStop(0.5, '#2f79c4'); sea.addColorStop(1, '#2b5f9e');
  x.fillStyle = sea; x.fillRect(0, 0, W, H);
  // land coloured by latitude: ice, forest, desert belts, rainforest
  const land = x.createLinearGradient(0, 0, 0, H);
  for (const [lat, col] of [[90, '#f3f6f7'], [72, '#f3f6f7'], [62, '#9fae8f'], [48, '#5e9b54'], [34, '#8fa45c'], [26, '#cdb277'], [16, '#b9a868'], [8, '#3f9247'], [-6, '#2f8a3e'], [-16, '#7fa04e'], [-25, '#c9aa6a'], [-36, '#6f9d52'], [-52, '#8b9c7c'], [-62, '#f3f6f7'], [-90, '#f3f6f7']]) land.addColorStop((90 - lat) / 180, col);
  x.fillStyle = land;
  for (const r of window.LAND || []) {
    x.beginPath();
    let px = 0, py = 0;
    for (let i = 0; i < r.length; i += 2) {
      px += r[i]; py += r[i + 1];
      const sx = (px / 10 + 180) / 360 * W, sy = (90 - py / 10) / 180 * H;
      i ? x.lineTo(sx, sy) : x.moveTo(sx, sy);
    }
    x.closePath(); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

function init() {
  V = { sun: new THREE.Vector3(1, 0, 0), a: new THREE.Vector3(), b: new THREE.Vector3(), q: new THREE.Quaternion(), tgt: new THREE.Vector3() };
  cam = { th: Math.PI / 2 - 0.4, ph: 0.16, zoom: 1, tth: Math.PI / 2 - 0.4, tph: 0.16, tzoom: 1, dist: 8, goal: 8, near: 1 };
  const canvas = $('#eGl');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, 0.1, 700);

  // the Sun
  const gc = document.createElement('canvas'); gc.width = gc.height = 256;
  const gx = gc.getContext('2d'), gr = gx.createRadialGradient(128, 128, 24, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,205,70,0.95)'); gr.addColorStop(0.4, 'rgba(255,185,55,0.4)'); gr.addColorStop(1, 'rgba(255,170,40,0)');
  gx.fillStyle = gr; gx.fillRect(0, 0, 256, 256);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false }));
  glow.scale.set(9.5, 9.5, 1);
  scene.add(glow, new THREE.Mesh(new THREE.SphereGeometry(1.7, 40, 24), new THREE.MeshBasicMaterial({ color: 0xffc93c })));

  // Far-off stars that stay put. Close up the camera turns with the Earth, so they drift past: something fixed to measure the Earth's journey against.
  const dc = document.createElement('canvas'); dc.width = dc.height = 32;
  const dx = dc.getContext('2d'); dx.fillStyle = '#fff'; dx.beginPath(); dx.arc(16, 16, 14, 0, 7); dx.fill();
  const dotTex = new THREE.CanvasTexture(dc), pr = renderer.getPixelRatio();
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  stars = new THREE.Group(); stars.renderOrder = -1; scene.add(stars);
  for (const [n, px, op] of [[1500, 2.6, 0.55], [480, 3.8, 0.7], [110, 5.4, 0.85]]) {
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const y = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - y * y) * 320; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = y * 320; p[i * 3 + 2] = Math.sin(a) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    stars.add(new THREE.Points(g, new THREE.PointsMaterial({ map: dotTex, size: px * pr, sizeAttenuation: false, transparent: true, opacity: op, alphaTest: 0.2, depthWrite: false })));
  }

  // the orbit, with a bead for the first day of each month and a small mark every five days
  const op = [];
  for (let i = 0; i <= 256; i++) { const a = (i / 256) * Math.PI * 2; op.push(new THREE.Vector3(Math.cos(a) * R_ORBIT, 0, Math.sin(a) * R_ORBIT)); }
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(op), new THREE.LineBasicMaterial({ color: 0x8796a5 })));
  beads = new THREE.Group(); marks = new THREE.Group(); scene.add(beads, marks);
  const bead = new THREE.SphereGeometry(0.11, 12, 8), beadMat = new THREE.MeshBasicMaterial({ color: 0x8796a5 });
  const box = $('#eLabels');
  const tag = (key, text, cls) => { const e = document.createElement('span'); e.className = 'tag ' + (cls || ''); e.textContent = text; e.hidden = true; box.appendChild(e); tags[key] = { el: e, p: new THREE.Vector3() }; return tags[key]; };
  for (let m = 0; m < 12; m++) {
    const lam = sunAt(doyOf(m, 1), REAL_TILT).lam, b = new THREE.Mesh(bead, beadMat);
    b.position.set(-Math.cos(lam) * R_ORBIT, 0, Math.sin(lam) * R_ORBIT); beads.add(b);
    tag('m' + m, MONTHS[m].slice(0, 3)).b = b.position;
    for (let d = 6; d < 28; d += 5) {
      const l = sunAt(doyOf(m, d), REAL_TILT).lam, k = new THREE.Mesh(bead, beadMat);
      k.position.set(-Math.cos(l) * R_ORBIT, 0, Math.sin(l) * R_ORBIT); marks.add(k);
    }
  }
  tag('sun', 'Sun').p.set(0, 2.3, 0);
  tag('pole', 'North Pole', 'pole');
  tag('pin', '', 'pill pin');
  tag('g0', '', 'pill goal'); tag('g1', '', 'pill goal');

  // the Earth: position on the orbit -> lean of the axis -> daily spin
  earth = new THREE.Group(); tiltG = new THREE.Group(); spinG = new THREE.Group();
  scene.add(earth); earth.add(tiltG); tiltG.add(spinG);
  // one column of colours, south pole at the bottom: how warm each latitude is today
  heatTex = new THREE.DataTexture(new Uint8Array(256 * 4), 1, 256, THREE.RGBAFormat);
  heatTex.magFilter = heatTex.minFilter = THREE.LinearFilter;
  globe = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
    uniforms: { map: { value: earthTexture() }, sunDir: { value: V.sun }, heatMap: { value: heatTex }, heat: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform sampler2D heatMap; uniform float heat; uniform vec3 sunDir; varying vec2 vUv; varying vec3 vN; void main(){ float d = dot(normalize(vN), sunDir); float day = smoothstep(-0.05, 0.08, d); vec3 tex = texture2D(map, vUv).rgb; vec3 hc = texture2D(heatMap, vec2(0.5, vUv.y)).rgb; float lum = dot(tex, vec3(0.3, 0.5, 0.2)); vec3 base = mix(tex, hc * (0.72 + 0.4 * lum), 0.82 * heat); vec3 night = base * mix(vec3(0.13, 0.16, 0.28), vec3(0.5), heat); gl_FragColor = vec4(mix(night, base * (0.6 + 0.55 * clamp(d, 0.0, 1.0)), day), 1.0); }'
  }));
  spinG.add(globe);
  // the circle your pin travels in one day: yellow where it is in sunlight, dark blue where it is night
  ring = new THREE.Mesh(new THREE.TorusGeometry(1.008, 0.016, 8, 200), new THREE.ShaderMaterial({
    uniforms: { sunDir: { value: V.sun }, center: { value: earth.position } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 sunDir; uniform vec3 center; varying vec3 vW; void main(){ float d = dot(normalize(vW - center), sunDir); gl_FragColor = vec4(mix(vec3(0.05, 0.09, 0.30), vec3(1.0, 0.80, 0.12), step(0.0, d)), 1.0); }'
  }));
  ring.rotation.x = Math.PI / 2; spinG.add(ring);
  const eq = new THREE.Mesh(new THREE.TorusGeometry(1.004, 0.005, 6, 160), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
  eq.rotation.x = Math.PI / 2; spinG.add(eq);
  pin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide }));
  pin.add(halo); spinG.add(pin);
  const axMat = new THREE.MeshBasicMaterial({ color: 0xe2572b });
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 3.3, 8), axMat), tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 12), axMat);
  tip.position.y = 1.72; tiltG.add(axis, tip);
  // sunlight arriving at the Earth
  rays = new THREE.Group();
  for (const y of [-1, -0.5, 0, 0.5, 1]) rays.add(new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(3.3, y, 0), 1.6, 0xf0a400, 0.3, 0.15));
  scene.add(rays);

  bindStage(canvas); bindDock(); buildPanel();
  new ResizeObserver(resize).observe($('#eStage'));
  setPlace(1); setView('close'); syncControls();
  resize();
  requestAnimationFrame(tick);
}

function setPin(lat, lon, place) {
  S.lat = clamp(lat, -89, 89); S.lon = lon; S.place = place;
  if (!ring) return;
  const c = Math.cos(S.lat * DEG), s = Math.sin(S.lat * DEG), k = Math.max(0.04, c);
  ring.scale.set(k, k, 1); ring.position.y = s * 1.008;
  pin.position.set(c * Math.cos(S.lon * DEG), s, -c * Math.sin(S.lon * DEG)).multiplyScalar(1.012);
  for (const b of root.querySelectorAll('#ePlaces .chip')) b.classList.toggle('on', +b.dataset.place === S.place);
  dirty = true;
}
const setPlace = i => setPin(PLACES[i][1], PLACES[i][2], i);
function setDate(doy) { S.doy = doy; S.running = false; syncControls(); dirty = true; }
function setView(v) {
  S.view = v;
  for (const b of root.querySelectorAll('#eViewSeg button')) b.setAttribute('aria-pressed', String(b.dataset.view === v));
  if (!cam) return;
  if (v === 'orbit') { cam.tth = 0.45; cam.tph = 0.62; } else { cam.tth = Math.PI / 2 - 0.4; cam.tph = 0.16; }
  cam.tzoom = 1; fit();
}
function fit() {
  const t = Math.tan((camera.fov * DEG) / 2);
  cam.goal = S.view === 'orbit' ? Math.max(11.8 / t, 15.2 / (t * camera.aspect)) : Math.max(2.15 / t, 1.9 / (t * camera.aspect));
}

// place everything for the current date, tilt and spin
function apply() {
  const A = sunAt(S.doy, S.tilt);
  V.sun.set(Math.cos(A.lam), 0, -Math.sin(A.lam));              // direction from the Earth to the Sun
  earth.position.copy(V.sun).multiplyScalar(-R_ORBIT);
  tiltG.rotation.x = -S.tilt * DEG; spinG.rotation.y = S.spin;
  rays.position.copy(earth.position); rays.quaternion.setFromUnitVectors(V.a.set(1, 0, 0), V.sun);
  const close = S.view === 'close';
  rays.visible = close;
  // the orbit marks are drawn smaller close up, where they pass right by the camera
  if (beads.userData.close !== close) { beads.userData.close = close; for (const b of beads.children) b.scale.setScalar(close ? 0.55 : 1); for (const k of marks.children) k.scale.setScalar(close ? 0.26 : 0.42); }
  earth.scale.setScalar(S.view === 'orbit' ? 1.7 : 1);
  // sunlight direction in the Earth's own frame gives the clock time at the pin
  V.q.copy(tiltG.quaternion).multiply(spinG.quaternion).invert();
  V.b.copy(V.sun).applyQuaternion(V.q);
  const lonSub = Math.atan2(-V.b.z, V.b.x) / DEG;
  S.hour = (((12 + (S.lon - lonSub) / 15) % 24) + 24) % 24;
  S.lit = V.b.dot(V.a.copy(pin.position).normalize()) > 0;
  return A;
}

let heatKey = '';
function paintHeat() {
  globe.material.uniforms.heat.value = S.heat ? 1 : 0;
  $('#eLegend').hidden = !S.heat;
  if (!S.heat) return;
  const key = Math.round(S.doy) + '|' + S.tilt.toFixed(1);
  if (key === heatKey) return;
  heatKey = key;
  const px = heatTex.image.data;
  for (let i = 0; i < 256; i++) {
    const c = heatColor(tempAt(-90 + (180 * (i + 0.5)) / 256, Math.round(S.doy), S.tilt));
    px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = 255;
  }
  heatTex.needsUpdate = true;
}

let last = 0, dirty = true, shown = '';
function tick(now) {
  if (LAB.active !== 'seasons') { last = now; requestAnimationFrame(tick); return; }
  const dt = clamp((now - last) / 1000 || 0.016, 0, 0.05); last = now;
  if (S.running) { S.doy += dt * 12; if (S.doy >= 366) S.doy -= 365; $('#eDate').value = Math.round(S.doy); dirty = true; }
  if (S.spinning) S.spin = (S.spin + dt * Math.PI * 2 / 10) % (Math.PI * 2);
  const A = apply();
  paintHeat();
  if (G) gameStep(dt);
  placeCamera(dt);
  renderer.render(scene, camera);
  updateTags();
  if (dirty) { dirty = false; readouts(A); }
  requestAnimationFrame(tick);
}

let starTick = 0;
function placeCamera(dt) {
  if (starTick++ % 90 === 0) { const c = getComputedStyle(document.documentElement).getPropertyValue('--ink-2').trim() || '#4b5d6a'; for (const s of stars.children) s.material.color.set(c); }
  const k = dt ? 1 - Math.exp(-dt * 6) : 1;
  cam.th += (cam.tth - cam.th) * k; cam.ph += (cam.tph - cam.ph) * k; cam.zoom += (cam.tzoom - cam.zoom) * k; cam.dist += (cam.goal - cam.dist) * k;
  // Close up, the camera rides along with the Earth and keeps the Sun on the same side,
  // so changing the date swings the axis toward or away from the Sun instead of swinging the view round.
  cam.near += ((S.view === 'close' ? 1 : 0) - cam.near) * k;
  V.tgt.copy(earth.position).multiplyScalar(cam.near);
  const th = cam.th + cam.near * Math.atan2(V.sun.x, V.sun.z);
  const d = cam.dist * cam.zoom, cp = Math.cos(cam.ph);
  camera.position.set(V.tgt.x + d * Math.sin(th) * cp, V.tgt.y + d * Math.sin(cam.ph), V.tgt.z + d * Math.cos(th) * cp);
  camera.lookAt(V.tgt);
}

function updateTags() {
  const st = $('#eStage'), w = st.clientWidth, h = st.clientHeight;
  const put = (t, on, dy) => {
    if (on) { V.a.copy(t.p).project(camera); on = V.a.z < 1 && Math.abs(V.a.x) < 1.05 && Math.abs(V.a.y) < 1.05; }
    if (!on) { if (!t.el.hidden) t.el.hidden = true; return; }
    t.el.hidden = false;
    t.el.style.transform = 'translate(' + ((V.a.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-V.a.y * 0.5 + 0.5) * h + dy).toFixed(1) + 'px) translate(-50%,-50%)';
  };
  const far = S.view === 'orbit';
  // month names: outside the orbit in the far view, under their bead close up (and out of the way while the Earth passes)
  for (let m = 0; m < 12; m++) {
    const t = tags['m' + m];
    t.p.copy(t.b).multiplyScalar(far ? 1.09 : 1);
    let on = S.names;
    if (on && !far) {                                // not while its bead is inside or behind the Earth
      V.b.copy(t.b).sub(camera.position); const len = V.b.length(); V.b.divideScalar(len);
      const along = V.a.copy(earth.position).sub(camera.position).dot(V.b), off = Math.sqrt(Math.max(0, V.a.lengthSq() - along * along));
      on = !(off < 1.25 && len > along - 1.3);
    }
    put(t, on, far ? 0 : 13);
  }
  put(tags.sun, S.names && far, 0);
  tiltG.updateWorldMatrix(true, false);
  tags.pole.p.set(0, 1.95, 0).applyMatrix4(tiltG.matrixWorld);
  put(tags.pole, S.names && !far, 0);
  spinG.updateWorldMatrix(true, false);
  tags.pin.p.copy(pin.position).applyMatrix4(spinG.matrixWorld);
  // hide the pin label while the pin is on the far side of the globe
  const facing = V.b.copy(tags.pin.p).sub(earth.position).normalize().dot(V.a.copy(camera.position).sub(earth.position).normalize()) > 0.05;
  const hh = Math.floor(S.hour), mm = Math.floor((S.hour - hh) * 60);
  const text = pinName() + (far ? '' : ' · ' + String(hh).padStart(2, '0') + ':' + String(mm - (mm % 10)).padStart(2, '0') + (S.lit ? ' · day' : ' · night'));
  if (text !== shown) { shown = text; tags.pin.el.textContent = text; }
  put(tags.pin, facing && !G, far ? -16 : -22);
  // the places the current goal is about, with how warm they are right now
  for (let i = 0; i < 2; i++) {
    const t = tags['g' + i], pl = G && G.g.places[i];
    if (!pl) { put(t, false, 0); continue; }
    const c = Math.cos(pl.lat * DEG);
    t.p.set(c * Math.cos(pl.lon * DEG), Math.sin(pl.lat * DEG), -c * Math.sin(pl.lon * DEG)).multiplyScalar(1.012).applyMatrix4(spinG.matrixWorld);
    const deg = Math.round(tempAt(pl.lat, Math.round(S.doy), S.tilt)) + ' °C', key = pl.name + deg;
    if (t.el._t !== key) { t.el._t = key; t.el.innerHTML = `<span>${esc(pl.name)}</span> <b>${deg}</b>`; }
    const face = V.b.copy(t.p).sub(earth.position).normalize().dot(V.a.copy(camera.position).sub(earth.position).normalize()) > 0.1;
    put(t, face, 0);
  }
}

// ------------------------------------------------------------------ readouts
function notice(A) {
  const dec = A.dec / DEG, lam = A.lam / DEG, d = Math.round(S.doy);
  if (S.tilt < 1) return 'With no tilt the Sun stays above the equator. Every place gets 12 hours of daylight all year, and the seasons are gone.';
  if (d >= 355 || d <= 14) return 'The Earth is closest to the Sun in early January, in the middle of the northern winter. So distance cannot be what causes the seasons.';
  if (Math.abs(dec) < 3) return 'Neither half leans toward the Sun right now. Day and night are almost the same length everywhere.';
  if (dec > S.tilt - 5) return 'The northern half leans toward the Sun. It gets longer days and steeper sunlight, so it warms up. The southern half gets the opposite.';
  if (dec < -S.tilt + 5) return 'The southern half leans toward the Sun, so it is summer there. The northern half gets short days and low, weak sunlight.';
  return lam < 90 || lam > 270 ? 'Days are getting longer in the north and shorter in the south.' : 'Days are getting shorter in the north and longer in the south.';
}
function readouts(A) {
  const dec = A.dec / DEG, [n, s] = seasons(A.lam, S.tilt), hours = dayHours(S.lat, A.dec), alt = 90 - Math.abs(S.lat - dec);
  const set = (id, t) => { const e = $(id); if (e && e._t !== t) { e._t = t; e.textContent = t; } };
  set('#eDateNum', dateOf(S.doy)); set('#eTiltNum', S.tilt.toFixed(1) + '°');
  set('#eDateBig', dateOf(S.doy)); set('#eNorth', n); set('#eSouth', s);
  set('#ePinName', 'Daylight at ' + (S.place >= 0 ? pinName() : 'your pin'));
  set('#eDay', hours <= 0 ? 'none' : hours >= 24 ? '24 hours' : 'about ' + hm(hours));
  set('#eNoon', hours <= 0 ? 'below the horizon' : Math.round(alt) + '° high');
  set('#eDist', (A.r * 149.6).toFixed(1) + ' million km');
  set('#eTemp', '≈ ' + Math.round(tempAt(S.lat, Math.round(S.doy), S.tilt)) + ' °C');
  set('#eNotice', notice(A));
  set('#eChartText', pinName() + (S.place < 0 ? ' (' + pinWhere() + ')' : '') + ' on ' + dateOf(S.doy) + ': ' + (hours <= 0 ? 'the Sun does not rise.' : hours >= 24 ? 'the Sun does not set.' : 'about ' + hm(hours) + ' of daylight.'));
  drawChart();
}
let chartCtx, cW = 0, cH = 0;
function sizeChart() {
  const c = $('#eChart'), r = Math.min(window.devicePixelRatio || 1, 2);
  cW = c.clientWidth; cH = c.clientHeight; if (!cW) return;
  c.width = Math.round(cW * r); c.height = Math.round(cH * r);
  chartCtx = c.getContext('2d'); chartCtx.setTransform(r, 0, 0, r, 0, 0);
}
function drawChart() {
  if (!chartCtx || !cW) return;
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  const c = chartCtx, w = cW, h = cH, px = d => ((d - 1) / 364) * w, py = hr => h - 3 - (hr / 24) * (h - 6);
  c.clearRect(0, 0, w, h);
  c.strokeStyle = v('--line'); c.lineWidth = 1; c.fillStyle = v('--ink-2'); c.font = '10px sans-serif'; c.textBaseline = 'top';
  for (let m = 0; m < 12; m++) { const x = px(doyOf(m, 1)); if (m) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } if (w > 260) c.fillText(TR(MONTHS[m].slice(0, 3))[0].toUpperCase(), x + 3, 2); }
  c.setLineDash([4, 4]); c.strokeStyle = v('--ink-2'); c.beginPath(); c.moveTo(0, py(12)); c.lineTo(w, py(12)); c.stroke(); c.setLineDash([]);
  c.textBaseline = 'bottom'; c.textAlign = 'right'; c.fillText(TR('12 h'), w - 3, py(12) - 1); c.textAlign = 'left';
  c.beginPath(); c.moveTo(0, h);
  for (let d = 1; d <= 365; d += 2) c.lineTo(px(d), py(dayHours(S.lat, sunAt(d, S.tilt).dec)));
  c.lineTo(w, h); c.closePath(); c.globalAlpha = 0.22; c.fillStyle = v('--hi'); c.fill(); c.globalAlpha = 1;
  c.beginPath();
  for (let d = 1; d <= 365; d += 2) { const y = py(dayHours(S.lat, sunAt(d, S.tilt).dec)); d === 1 ? c.moveTo(px(d), y) : c.lineTo(px(d), y); }
  c.strokeStyle = v('--hi'); c.lineWidth = 2; c.stroke();
  const dd = clamp(S.doy, 1, 365);
  c.fillStyle = v('--rich'); c.beginPath(); c.arc(px(dd), py(dayHours(S.lat, sunAt(dd, S.tilt).dec)), 4.5, 0, 7); c.fill();
}

// ------------------------------------------------------------------ pointer
function resize() {
  const st = $('#eStage'), w = st.clientWidth, h = st.clientHeight;
  if (!w || !h || !renderer) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  fit(); sizeChart();
  const A = apply(); placeCamera(0); renderer.render(scene, camera); readouts(A);
}
function pickGlobe(cx, cy) {
  const rect = renderer.domElement.getBoundingClientRect();
  const rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1), camera);
  const hit = rc.ray.intersectSphere(new THREE.Sphere(earth.position, earth.scale.x), new THREE.Vector3());
  if (!hit) return false;
  V.q.copy(tiltG.quaternion).multiply(spinG.quaternion).invert();
  hit.sub(earth.position).applyQuaternion(V.q).normalize();
  setPin(Math.asin(clamp(hit.y, -1, 1)) / DEG, Math.atan2(-hit.z, hit.x) / DEG, -1);
  return true;
}
function bindStage(canvas) {
  const pts = new Map(); let moved = 0, pinch = 0;
  const touched = () => { if (!S.touched) { S.touched = true; $('#eHint').classList.add('gone'); } };
  canvas.addEventListener('pointerdown', e => {
    touched();
    if (ui && ui.grab && ui.grab(e)) return;                     // the look moves something on the model with this pointer
    canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    canvas.classList.add('grabbing');
  });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { moved += Math.abs(dx) + Math.abs(dy); cam.tth -= dx * 0.0075; cam.tph = clamp(cam.tph + dy * 0.0075, -1.3, 1.45); }
    else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) cam.tzoom = clamp(cam.tzoom * pinch / d, 0.45, 1.8);
      pinch = d; moved += 10;
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId); canvas.classList.remove('grabbing');
    if (e.type === 'pointerup' && moved < 6 && pts.size === 0) { if (ui && ui.pick) ui.pick(e.clientX, e.clientY); else pickGlobe(e.clientX, e.clientY); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); touched(); cam.tzoom = clamp(cam.tzoom * Math.exp(e.deltaY * 0.0012), 0.45, 1.8); }, { passive: false });
}

// ------------------------------------------------------------------ interface
function syncControls() {
  $('#eDate').value = Math.round(S.doy); $('#eTilt').value = S.tilt;
  $('#eRun').setAttribute('aria-pressed', String(S.running)); $('#eSpin').setAttribute('aria-pressed', String(S.spinning)); $('#eNames').setAttribute('aria-pressed', String(S.names)); $('#eHeat').setAttribute('aria-pressed', String(S.heat));
  dirty = true;
}
function bindDock() {
  for (const b of root.querySelectorAll('#eViewSeg button')) b.addEventListener('click', () => setView(b.dataset.view));
  $('#eSpin').addEventListener('click', () => { S.spinning = !S.spinning; syncControls(); });
  $('#eNames').addEventListener('click', () => { S.names = !S.names; syncControls(); });
  $('#eHeat').addEventListener('click', () => { S.heat = !S.heat; syncControls(); });
  $('#eRun').addEventListener('click', () => { S.running = !S.running; syncControls(); });
  $('#eDate').addEventListener('input', e => { S.doy = +e.target.value; S.running = false; $('#eRun').setAttribute('aria-pressed', 'false'); dirty = true; });
  $('#eTilt').addEventListener('input', e => { S.tilt = +e.target.value; dirty = true; });
  $('#eTiltReset').addEventListener('click', () => { S.tilt = REAL_TILT; syncControls(); });
  for (const t of root.querySelectorAll('#eTabs button')) t.addEventListener('click', () => setMode(t.dataset.mode));
}
function buildPanel() {
  $('#eCard').innerHTML = `<p class="kicker">On the model right now</p><h2 id="eDateBig"></h2>
    <dl class="facts">
      <div><dt>Northern half</dt><dd id="eNorth"></dd></div>
      <div><dt>Southern half</dt><dd id="eSouth"></dd></div>
      <div><dt id="ePinName">Daylight at your pin</dt><dd id="eDay"></dd></div>
      <div><dt>Sun at midday there</dt><dd id="eNoon"></dd></div>
      <div><dt>Warmth there (model)</dt><dd id="eTemp"></dd></div>
      <div><dt>Distance to the Sun</dt><dd id="eDist"></dd></div>
    </dl>
    <p class="fact plain"><b>Notice:</b> <span id="eNotice"></span></p>`;
  $('#ePlaces').innerHTML = `<div class="pgroup"><h3>Put your pin on</h3><div class="chips">${PLACES.map((p, i) =>
    `<button type="button" class="chip" id="ePlace${i}" data-place="${i}">${esc(p[0])}</button>`).join('')}</div></div>
    <p class="note">Or click anywhere on the globe. The circle through your pin is the path it travels in one day: yellow in sunlight, dark blue at night.</p>
    <div class="pgroup"><h3>Things to try</h3><ul class="try"><li>Drag the date through a whole year and watch the yellow part of the circle grow and shrink.</li><li>Put the pin on Tromsø, then on Singapore, and compare the daylight curves.</li><li>Set the tilt to zero. Then set it to 45 degrees.</li></ul></div>`;
  $('#ePlaces').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) setPlace(+b.dataset.place); });
}
function setMode(mode) {
  if (S.mode === 'play' && mode !== 'play') leaveGame();
  S.mode = mode;
  for (const t of root.querySelectorAll('#eTabs button')) t.setAttribute('aria-selected', String(t.dataset.mode === mode));
  $('#eExplore').hidden = mode !== 'explore'; $('#eTour').hidden = mode !== 'tour'; $('#eQuiz').hidden = mode !== 'quiz'; $('#ePlay').hidden = mode !== 'play';
  if (mode === 'play') enterGame();
  if (mode === 'tour') tourGo(0);
  if (mode === 'quiz') { S.quiz = null; renderQuiz(); }
  if (mode === 'explore') { S.running = false; syncControls(); }
}
function tourGo(i) {
  S.tour = clamp(i, 0, TOUR.length - 1);
  const st = TOUR[S.tour];
  S.tilt = REAL_TILT; S.running = !!st.run; S.spinning = true;
  if (st.doy !== undefined) S.doy = st.doy;
  setPlace(st.place); setView(st.view); syncControls();
  $('#eTour').innerHTML = `<article class="card" aria-live="polite">
      <p class="kicker">Step ${S.tour + 1} of ${TOUR.length}</p><h2>${esc(st.title)}</h2><p>${esc(st.text)}</p>
      <ol class="dots" aria-hidden="true">${TOUR.map((_, k) => `<li class="${k < S.tour ? 'done' : k === S.tour ? 'now' : ''}"></li>`).join('')}</ol>
      <div class="row"><button type="button" class="btn" id="eTourPrev" ${S.tour ? '' : 'disabled'}>Back</button>
      <button type="button" class="btn primary" id="eTourNext">${S.tour === TOUR.length - 1 ? 'Start again' : 'Next step'}</button></div>
    </article>
    <p class="note">Every control still works while you read. Change the date or the tilt and see for yourself.</p>`;
  $('#eTourPrev').addEventListener('click', () => tourGo(S.tour - 1));
  $('#eTourNext').addEventListener('click', () => tourGo(S.tour === TOUR.length - 1 ? 0 : S.tour + 1));
}
function renderQuiz() {
  const box = $('#eQuiz'), Q = S.quiz;
  if (!Q) {
    box.innerHTML = `<article class="card"><p class="kicker">Check yourself</p><h2>Can you make it happen?</h2>
      <p>${TASKS.length} challenges. You answer by changing the model: move the date, the tilt or your pin, then press Check.</p>
      <div class="row"><button type="button" class="btn primary" id="eQuizStart">Start the challenges</button></div></article>`;
    $('#eQuizStart').addEventListener('click', () => { S.quiz = { i: 0, marks: [], state: 'ask', msg: '' }; quizAsk(); });
    return;
  }
  const dots = `<ol class="dots" aria-hidden="true">${TASKS.map((_, k) => `<li class="${Q.marks[k] === 1 ? 'good' : Q.marks[k] === 0 ? 'bad' : k === Q.i ? 'now' : ''}"></li>`).join('')}</ol>`;
  if (Q.i >= TASKS.length) {
    const s = Q.marks.filter(m => m === 1).length, n = TASKS.length;
    const line = s === n ? 'Every one first time. You can explain the seasons better than most adults.' : s >= n - 2 ? 'Nearly all first time. One more round should do it.' : 'A good start. Walk through Why seasons? again, then have another go.';
    box.innerHTML = `<article class="card" aria-live="polite"><p class="kicker">Result</p><p class="score">${s} / ${n}</p><p>${line}</p>${dots}
      <div class="row"><button type="button" class="btn primary" id="eQuizStart">Try again</button><button type="button" class="btn" id="eQuizExplore">Back to exploring</button></div></article>`;
    $('#eQuizStart').addEventListener('click', () => { S.quiz = { i: 0, marks: [], state: 'ask', msg: '' }; quizAsk(); });
    $('#eQuizExplore').addEventListener('click', () => setMode('explore'));
    return;
  }
  const t = TASKS[Q.i], done = Q.state === 'right';
  const fb = done ? `<p class="verdict good">That does it.</p><p>${esc(Q.msg)}</p>` : Q.msg ? `<p class="verdict bad">${esc(Q.msg)}</p>` : '';
  box.innerHTML = `<article class="card" aria-live="polite"><p class="kicker">Challenge ${Q.i + 1} of ${TASKS.length}</p><h2>${esc(t.q)}</h2>${fb}${dots}
    <div class="row"><button type="button" class="btn primary" id="eQuizGo">${done ? (Q.i === TASKS.length - 1 ? 'See my score' : 'Next challenge') : 'Check'}</button></div></article>`;
  $('#eQuizGo').addEventListener('click', () => {
    if (done) { Q.i++; if (Q.i < TASKS.length) quizAsk(); else renderQuiz(); return; }
    if (t.check()) { if (Q.marks[Q.i] === undefined) Q.marks[Q.i] = 1; Q.state = 'right'; Q.msg = t.yes(); }
    else { Q.marks[Q.i] = 0; Q.msg = t.hint(); }
    renderQuiz();
  });
}
function quizAsk() {
  const Q = S.quiz;
  Q.state = 'ask'; Q.msg = ''; S.tilt = REAL_TILT; S.spinning = true;
  TASKS[Q.i].setup(); setView('close'); syncControls(); renderQuiz();
}

// ------------------------------------------------------------------ game: only the tilt is yours, the year runs by itself
const BUD = { name: 'Budapest', lat: 47.5, lon: 19.04 }, TRO = { name: 'Tromsø', lat: 69.65, lon: 18.96 };
const NPOLE = { name: 'North Pole', lat: 89, lon: 0 }, EQ = { name: 'Singapore', lat: 1.35, lon: 103.82 };
const yr = pl => yearOf(pl.lat, S.tilt);
const GOALS = [
  { task: 'Make the seasons disappear.', goal: 'Summer and winter in Budapest should be the same temperature.', start: REAL_TILT, places: [BUD],
    check: () => yr(BUD).max - yr(BUD).min < 3,
    why: 'With no tilt the Sun stands over the equator all year. Neither half of the Earth ever leans toward it, so every day is as warm as any other.' },
  { task: 'Make the North Pole hotter than the equator.', goal: 'Look at the warmest day of the year at each place.', start: 0, places: [NPOLE, EQ],
    check: () => yr(NPOLE).max > yr(EQ).max,
    why: 'With a big tilt the pole faces the Sun all day in summer, and the Sun does not set for months. All that sunshine heats it up even more than the equator.' },
  { task: 'Give Budapest a winter without frost.', goal: 'Its coldest day should stay above 0 °C, but it should still have seasons.', start: 45, places: [BUD],
    check: () => yr(BUD).min > 0 && yr(BUD).max - yr(BUD).min >= 5,
    why: 'With less tilt the winter half turns away from the Sun less: shorter nights and a higher Sun, so the winter is milder. The summer gets cooler too.' },
  { task: 'Make summer in Tromsø hotter than in Budapest.', goal: 'Tromsø is far up in the north, inside the Arctic Circle.', start: 10, places: [TRO, BUD],
    check: () => yr(TRO).max > yr(BUD).max,
    why: 'The bigger the tilt, the further summer sunshine reaches toward the poles. In the far north the Sun then shines day and night, so it can get warmer than further south.' },
  { task: 'Find the real Earth again.', goal: 'Budapest: about −4 °C on its coldest days and about 20 °C on its warmest.', start: 45, places: [BUD],
    check: () => Math.abs(yr(BUD).min + 4) <= 1.5 && Math.abs(yr(BUD).max - 20) <= 1.5,
    why: 'You found the real tilt of the Earth, about 23.4 degrees. That lean gives Budapest its cold winters and warm summers.' }
];
let G = null, gBefore = null;

function gpanel(html) { $('#ePlay').innerHTML = html; }
function lockDock(on) {
  $('#eRun').disabled = on; $('#eDate').disabled = on; $('#eTiltReset').disabled = on; $('#eTilt').disabled = false;
}
function enterGame() {
  gBefore = { heat: S.heat, running: S.running, tilt: S.tilt };
  S.heat = true; G = null; setView('close'); syncControls(); gIntro();
}
function leaveGame() {
  G = null; lockDock(false);
  if (gBefore) { S.heat = gBefore.heat; S.running = gBefore.running; S.tilt = gBefore.tilt; }
  syncControls();
}
function gIntro() {
  G = null; lockDock(false);
  gpanel(`<article class="card"><p class="kicker">Game</p><h2>Tilt the Earth</h2>
      <p>The colours on the globe show how warm each part of the Earth is. The year runs by itself. Your only control is the tilt: change it and watch the warmth move around the Earth.</p>
      <p class="note">${GOALS.length} goals. Each one can be reached with the tilt slider alone.</p>
      <div class="row"><button type="button" class="btn primary" id="gsStart">Start</button></div></article>
    <div class="legendcard"><span>cold</span><i class="heatbar"></i><span>hot</span></div>`);
  $('#gsStart').addEventListener('click', () => gStart(0));
}
function gStart(k) {
  const g = GOALS[k];
  G = { k, g, state: 'run', hold: 0, rowKey: '' };
  S.tilt = g.start; S.running = true; S.spinning = true;
  lockDock(true); syncControls();
  gpanel(`<article class="card gs" aria-live="polite"><p class="kicker">Challenge ${k + 1} of ${GOALS.length}</p>
      <h2>${esc(g.task)}</h2><p class="note">${esc(g.goal)}</p>
      <ul class="targets" id="gsTargets"></ul>
      <div id="gsWin" hidden><p class="verdict good">That does it.</p><p>${esc(g.why)}</p>
        <div class="row"><button type="button" class="btn primary" id="gsNext">${k + 1 < GOALS.length ? 'Next goal' : 'See the end'}</button></div></div>
      <div class="row" id="gsRun"><button type="button" class="btn" id="gsQuit">Stop</button></div></article>
    <p class="note">Move the tilt slider under the Earth. The places are marked on the globe.</p>`);
  $('#gsQuit').addEventListener('click', gIntro);
  $('#gsNext').addEventListener('click', () => (k + 1 < GOALS.length ? gStart(k + 1) : gEnd()));
  gRows(true);
}
function gRows(force) {
  const doy = Math.round(S.doy);
  const rows = G.g.places.map(pl => { const y = yr(pl); return { pl, lo: Math.round(y.min), hi: Math.round(y.max), now: Math.round(tempAt(pl.lat, doy, S.tilt)) }; });
  const key = rows.map(r => r.lo + ',' + r.hi + ',' + r.now).join('|') + G.state;
  if (!force && key === G.rowKey) return;
  G.rowKey = key;
  $('#gsTargets').innerHTML = rows.map(r => `<li class="${G.state === 'won' ? 'ok' : ''}"><span class="tplace">${esc(r.pl.name)}</span>
      <span class="tyear"><span class="tcell"><i aria-hidden="true">❄️</i><span>coldest</span> <b>${r.lo} °C</b></span><span class="tcell"><i aria-hidden="true">☀️</i><span>warmest</span> <b>${r.hi} °C</b></span><span class="tcell"><span>now</span> <b>${r.now} °C</b></span></span>
      <span class="tok">${G.state === 'won' ? '✓' : ''}</span></li>`).join('');
}
function gameStep(dt) {
  if (!G || !$('#gsTargets')) return;
  if (G.state === 'run') {
    G.hold = G.g.check() ? G.hold + dt : 0;
    if (G.hold > 0.6) {
      G.state = 'won'; S.running = false; syncControls();
      $('#gsWin').hidden = false; $('#gsRun').hidden = true; $('.card.gs').classList.add('won');
    }
  }
  gRows(false);
}
function gEnd() {
  G = null; lockDock(false); S.tilt = REAL_TILT; S.running = true; syncControls();
  gpanel(`<article class="card" aria-live="polite"><p class="kicker">Game</p><h2>All ${GOALS.length} goals done</h2>
      <p>The tilt decides how strong the seasons are. No tilt, no seasons. A small tilt gives mild winters and cool summers. A big tilt gives hot summers even at the poles and harsh winters everywhere else.</p>
      <div class="row"><button type="button" class="btn primary" id="gsAgain">Play again</button><button type="button" class="btn" id="gsExplore">Back to exploring</button></div></article>`);
  $('#gsAgain').addEventListener('click', () => gStart(0));
  $('#gsExplore').addEventListener('click', () => setMode('explore'));
}

// ------------------------------------------------------------------ start when first shown
LAB.on.seasons = () => {
  if (!window.THREE) { $('#eHint').textContent = 'The 3D library did not load. Check your connection and reload.'; return; }
  if (!started) { started = true; try { init(); } catch (e) { console.error(e); $('#eHint').textContent = 'This browser could not start 3D graphics.'; } }
  else resize();
};
if (LAB.active === 'seasons') LAB.on.seasons();

// test hooks
window.earthLab = { S, sunAt, dayHours, tempAt, yearOf, GOALS, get G() { return G; }, get heatTex() { return heatTex; }, get globe() { return globe; }, setMode, setView, setPlace, setDate, pickGlobe, TASKS, redraw: () => { dirty = true; },
  // for the model-first look: the parts of the scene it puts its controls on, and the texts and helpers it shares with this page
  ready: () => !!rays, get three() { return { camera, earth, tiltG, spinG, pin }; }, get cam() { return cam; }, setUi: u => { ui = u; },
  PLACES, TOUR, REAL_TILT, dateOf, doyOf, hm, seasonsOf: seasons, pinName, pinWhere, setPin, sync: syncControls,
  step: () => { const n = performance.now(); last = n - 16; const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; try { tick(n); } finally { window.requestAnimationFrame = raf; } } };
})();
