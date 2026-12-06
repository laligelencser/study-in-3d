/* Body Defence Lab (#immune): draws the immune model of immune-sim.js. A slab of skin with a wound and a splinter in it, the
   tissue under the skin cut open so the cells can be seen, a blood vessel along the bottom and a lymph node on the right
   (in a real body it is some centimetres away; here it sits next to the wound so both fit in one picture).
   The same picture stands for the lining of the airways when the germs are breathed in (sim.S.site), and there is a second
   scale: the whole body (immune-body.js), which shows the same model from far away. S.scale says which one is on screen.
   This file only draws and lets the camera move. Everything that is said and every control is in focus-immune.js. */
(function () {
'use strict';
const LAB = window.LAB, IMM = window.IMM, root = document.getElementById('immuneApp');
if (!LAB || !IMM || !root) return;
const $ = s => root.querySelector(s);
const G = IMM.GEO, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const DAY = 3.2;                                                          // seconds one day takes at normal speed
const S = { run: true, speed: 1, touched: false, follow: null, hot: null, hotPlace: '', view: 'all', scale: 'body', bview: 'body', demo: '', demoType: 0 };
const sim = IMM.create();
const COL = { germ: [0x6cb043, 0x9a63d6, 0xe0489a, 0xe8502a], ab: [0x2e8b2e, 0x7a3fc0, 0xb82a78, 0xb8391a], K: 0x27408f, epi: 0xf3c1b0, epiN: 0xb5677a, mac: 0xf2a65e, macN: 0xa9562a, neu: 0xece7f6, neuN: 0x6b4fa3, dead: 0xb9b0a2,
  dc: 0xe6c343, B: 0x2fa69d, T: 0x4f78d6, lymN: 0x1d3f55, rbc: 0xd2453f, sig: 0xffd21f, halo: 0xf0a400, dim: 0xdcc6c0 };
const RAD = { germ: 0.2, piece: 0.14, mac: 0.55, neu: 0.3, dc: 0.4, B: 0.27, T: 0.24, K: 0.25, kt: 0.25, epi: 0.32, ab: 0.13, rbc: 0.2 }, GR = [0.3, 0.21, 0.24, 0.15];
const VIEWS_B = { body: { x: 0, y: 4.0, zoom: 1 }, chest: { x: 0, y: 5.3, zoom: 0.62 } };
// on a phone the controls take the top and the bottom of the stage: the figure is smaller and stands between them
const VIEWS_BN = { body: { x: 0, y: 4.3, zoom: 1 }, chest: { x: 0, y: 5.6, zoom: 0.62 } };
const VIEWS = { all: { x: -0.2, y: -0.35, zoom: 1 }, wound: { x: -3.1, y: 0.2, zoom: 0.6 }, node: { x: 5.3, y: 0.35, zoom: 0.4 }, vessel: { x: -2.6, y: -1.4, zoom: 0.62 } };
const VIEWS_N = { all: { x: -2.2, y: -0.35, zoom: 1 }, wound: { x: -3.1, y: 0.2, zoom: 0.8 }, node: { x: 5.3, y: 0.2, zoom: 0.5 }, vessel: { x: -2.6, y: -1.2, zoom: 0.85 } };

let renderer, scene, camera, cam, tgt, tgtT, lim, body, skinG, airG, fade = 0, started = false, narrow = false, clock = 0;
const CAMS = {}, swept = [];
const listeners = [], B = {}, places = [], rbcs = [], sigs = [], glyphs = [];
let TEX, ring, glow, vessel, wall;
let dummy, Q, Q2, V, C, C2, AX;

// ------------------------------------------------------------------ building blocks
function batch(geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false;
  m.setColorAt(0, C.set(0xffffff)); m.count = 0; scene.add(m);                // the colours are made at full size, so before the count goes to zero
  return { m, i: 0, cap: n };
}
function put(b, x, y, z, sx, sy, sz, q, col) {
  if (b.i >= b.cap) return;
  dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); if (q) dummy.quaternion.copy(q); else dummy.quaternion.identity();
  dummy.updateMatrix(); b.m.setMatrixAt(b.i, dummy.matrix); if (col) b.m.setColorAt(b.i, col); b.i++;
}
function done(b) { b.m.count = b.i; b.m.instanceMatrix.needsUpdate = true; if (b.m.instanceColor) b.m.instanceColor.needsUpdate = true; b.i = 0; }
function merge(list) {                                                    // several shapes as one (three.js r128 has no helper for it in the core)
  const pos = [], nor = [];
  for (const g of list) { const n = g.toNonIndexed(); pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}
// what a caption is talking about keeps its colour; everything else fades toward the tissue
function tint(hex, a) { C.setHex(hex); if (S.hot && !S.hot(a)) C.lerp(C2.setHex(COL.dim), 0.72); return C; }
function spin(id, t, rate) { AX.set(Math.sin(id * 12.9898), Math.sin(id * 78.233), Math.sin(id * 37.719)).normalize(); return Q.setFromAxisAngle(AX, id * 1.7 + t * rate); }

// small pictures: the piece of a germ (its "badge") and the catchers of the B cells. A catcher fits one badge only.
function picture(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; draw(x);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function badge(x, kind, col) {                                            // 0 triangle, 1 square, 2 circle, 3 zigzag; drawn around (48, 40)
  x.beginPath();
  if (kind === 0) { x.moveTo(48, 12); x.lineTo(76, 60); x.lineTo(20, 60); x.closePath(); }
  else if (kind === 1) { x.rect(24, 14, 48, 46); }
  else if (kind === 2) { x.arc(48, 36, 26, 0, 6.3); }
  else { x.moveTo(20, 60); x.lineTo(20, 26); x.lineTo(34, 44); x.lineTo(48, 14); x.lineTo(62, 44); x.lineTo(76, 26); x.lineTo(76, 60); x.closePath(); }
  if (col) { x.fillStyle = col; x.fill(); x.lineWidth = 5; x.strokeStyle = '#1b2a33'; x.stroke(); }
}
function textures() {
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  TEX = { piece: [], catcher: [] };
  for (let k = 0; k < 4; k++) TEX.piece.push(picture(x => badge(x, k, hex(COL.germ[k]))));
  // a catcher: a cup on a stem, with a hollow the shape of the badge it fits (turned upside down, so the badge drops in)
  for (let k = 0; k < 4; k++) TEX.catcher.push(picture(x => {
    x.fillStyle = '#ffffff'; x.strokeStyle = '#1b2a33'; x.lineWidth = 5;
    x.beginPath(); x.rect(40, 62, 16, 30); x.fill(); x.stroke();
    x.beginPath(); x.rect(10, 6, 76, 62); x.fill(); x.stroke();
    x.save(); x.translate(0, 74); x.scale(1, -1); badge(x, k); x.fillStyle = '#1b2a33'; x.fill(); x.restore();
  }));
  TEX.ring = picture(x => { x.strokeStyle = '#f0a400'; x.lineWidth = 7; x.beginPath(); x.arc(48, 48, 40, 0, 6.3); x.stroke(); });
}

// ------------------------------------------------------------------ the scene
function init() {
  const canvas = $('#iGl');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 300);
  dummy = new THREE.Object3D(); Q = new THREE.Quaternion(); Q2 = new THREE.Quaternion(); V = new THREE.Vector3(); C = new THREE.Color(); C2 = new THREE.Color(); AX = new THREE.Vector3();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a6f6a, 0.95));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6); sun.position.set(3, 8, 9); scene.add(sun);
  CAMS.site = { cam: { th: 0.22, ph: 0.16, zoom: 1, tth: 0.22, tph: 0.16, tzoom: 1, dist: 40 }, tgt: new THREE.Vector3(VIEWS.all.x, VIEWS.all.y, 0), lim: { th: 1.05, p0: -0.12, p1: 0.85, z0: 0.25, z1: 1.3, box: [-9, 8, -4, 3.2, -3, 3] } };
  CAMS.body = { cam: { th: 0, ph: 0.04, zoom: 1, tth: 0, tph: 0.04, tzoom: 1, dist: 40 }, tgt: new THREE.Vector3(0, VIEWS_B.body.y, 0), lim: { th: 1.4, p0: -0.15, p1: 0.5, z0: 0.22, z1: 1.2, box: [-2.6, 2.6, 0.6, 7.9, -1.5, 1.5] } };
  for (const k in CAMS) CAMS[k].tgtT = CAMS[k].tgt.clone();
  ({ cam, tgt, tgtT, lim } = CAMS[S.scale]);
  textures();
  body = window.IMMBODY.build({ sim, COL, ring: TEX.ring });
  skinG = new THREE.Group(); airG = new THREE.Group(); scene.add(skinG); scene.add(airG);
  const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7 }, o));
  const place = (mesh, name) => { mesh.userData.place = name; places.push(mesh); scene.add(mesh); return mesh; };

  // the tissue: a back wall and a floor, so the cells have something to be in front of
  const wc = document.createElement('canvas'); wc.width = 512; wc.height = 256;
  const wx = wc.getContext('2d'), gr = wx.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#f6d5cc'); gr.addColorStop(1, '#eab3aa'); wx.fillStyle = gr; wx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 260; i++) { wx.fillStyle = `rgba(190,110,105,${0.05 + Math.random() * 0.07})`; wx.beginPath(); wx.ellipse(Math.random() * 512, Math.random() * 256, 6 + Math.random() * 12, 4 + Math.random() * 7, Math.random() * 3, 0, 6.3); wx.fill(); }
  wall = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 6.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(wc) }));
  wall.position.set(-0.1, -0.75, -1.5); scene.add(wall);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.3, 3), std(0xd99b93)); floor.position.set(-0.1, -3.95, 0); scene.add(floor);
  // the skin, broken at the wound, and the splinter that broke it
  const W = G.WOUND.x, skinMat = std(0xecbb9d), topMat = std(0xd9a07e);
  for (const [x0, x1] of [[-7.8, W - 0.38], [W + 0.38, 3.35]]) {
    const s = place(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.62, 3), skinMat), 'skin'); s.position.set((x0 + x1) / 2, 2.41, 0);
    const t = place(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.14, 3), topMat), 'skin'); t.position.set((x0 + x1) / 2, 2.79, 0); skinG.add(s); skinG.add(t);
  }
  const sore = place(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.2, 3), std(0xb84a44)), 'wound'); sore.position.set(W, 2.12, 0);
  const splinter = place(new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.16), std(0x7a5533)), 'wound'); splinter.position.set(W + 0.12, 2.9, 0.2); splinter.rotation.z = -0.32; skinG.add(sore); skinG.add(splinter);
  // the same tissue as the lining of the airways: a layer of mucus over the cells (the cells themselves are drawn every frame, see draw)
  const mucus = place(new THREE.Mesh(new THREE.BoxGeometry(11.15, 0.2, 3), std(0xc9d98c, { transparent: true, opacity: 0.5, depthWrite: false })), 'mucus'); mucus.position.set(-2.225, 3.08, 0); airG.add(mucus);
  const under = new THREE.Mesh(new THREE.BoxGeometry(11.15, 0.06, 3), std(0xd99b93)); under.position.set(-2.225, 2.09, 0); airG.add(under);
  // redness round the wound while the alarm is on
  glow = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xd8342c, transparent: true, opacity: 0, depthWrite: false }));
  glow.scale.set(3.4, 2.2, 0.4); glow.position.set(W, 0.6, -1.4); scene.add(glow);
  // the blood vessel: a pipe cut open along its length
  const pipe = new THREE.CylinderGeometry(G.VR, G.VR, G.VX1 - G.VX0, 28, 1, true, Math.PI / 2, Math.PI); pipe.rotateZ(Math.PI / 2);
  vessel = place(new THREE.Mesh(pipe, std(0xd9666b, { side: THREE.DoubleSide })), 'vessel');
  vessel.position.set((G.VX0 + G.VX1) / 2, G.VY, 0);
  // the lymph node (a bowl, open to the front), the lymph vessel that leads to it and the way from it into the blood
  const N = G.NODE, R = G.NR;
  const node = place(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20, Math.PI, Math.PI), std(0xdccfe8, { side: THREE.DoubleSide })), 'node');
  node.scale.set(R.x, R.y, R.z); node.position.set(N.x, N.y, N.z);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 48), std(0xa893c4)); rim.scale.set(R.x, R.y, 1); rim.position.set(N.x, N.y, N.z); place(rim, 'node');
  const tube = (pts, r, color, name, opacity) => place(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))), 24, r, 10),
    std(color, { transparent: true, opacity, depthWrite: false })), name);
  tube([[G.LS.x - 0.5, G.LS.y - 0.25, 0], [G.LS.x, G.LS.y, 0], [3.4, 0.95, 0], [N.x - R.x + 0.1, N.y, 0]], 0.26, 0xc9d78a, 'lymph', 0.5);
  tube([[N.x, N.y - R.y + 0.1, 0], [N.x, -1.6, 0], [N.x, G.VY + 0.35, 0]], 0.2, 0xd9666b, 'vessel', 0.5);
  // a dashed line: the node is not really this close
  const dash = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(3.35, 3.0, -1.49), new THREE.Vector3(3.35, -2.0, -1.49)]), new THREE.LineDashedMaterial({ color: 0xb98f88, dashSize: 0.16, gapSize: 0.12 }));
  dash.computeLineDistances(); scene.add(dash);

  // the cells
  const ball = (r, w, h) => new THREE.SphereGeometry(r, w || 20, h || 14), inst = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.5 }, o));
  B.germ = [batch(ball(1, 14, 10), inst(), IMM.CAP + 4), batch(new THREE.IcosahedronGeometry(1, 0), inst({ flatShading: true }), IMM.CAP + 4)];
  // the bacterium that is breathed in: two balls stuck together. The virus: a small ball with knobs all over it
  const knobs = [ball(0.66, 12, 8)], PHI = 1.618;
  for (const p of [[0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI], [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0], [PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, 1], [-PHI, 0, -1]]) knobs.push(ball(0.2, 6, 5).translate(p[0] * 0.44, p[1] * 0.44, p[2] * 0.44));
  B.germ.push(batch(merge([ball(0.6, 12, 8).translate(-0.48, 0, 0), ball(0.6, 12, 8).translate(0.48, 0, 0)]), inst(), IMM.CAP + 12), batch(merge(knobs), inst(), IMM.CAP + 70));
  B.epi = batch(new THREE.BoxGeometry(0.56, 0.6, 2.8), inst(), 16); B.epiN = batch(ball(1, 10, 8), inst(), 16);
  B.cil = batch(new THREE.BoxGeometry(0.035, 0.24, 0.035).translate(0, 0.12, 0), inst(), 200);
  B.mac = batch(ball(1, 24, 16), inst({ transparent: true, opacity: 0.8 }), 8); B.macN = batch(ball(1, 14, 10), inst(), 8);
  B.neu = batch(ball(1), inst(), 40); B.neuN = batch(ball(1, 10, 8), inst(), 120);
  const spikes = [ball(0.62, 18, 12)];
  for (let i = 0; i < 9; i++) {
    const c = new THREE.ConeGeometry(0.2, 0.75, 8); c.translate(0, 0.72, 0);
    const a = i * 2.4, u = -0.8 + (i / 8) * 1.6; c.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.acos(u), a, 0, 'YXZ')));
    spikes.push(c);
  }
  B.dc = batch(merge(spikes), inst(), 4);
  B.lym = batch(ball(1), inst(), 90); B.lymN = batch(ball(1, 12, 8), inst(), 90);
  B.halo = batch(new THREE.TorusGeometry(1, 0.09, 8, 28), new THREE.MeshBasicMaterial(), 20);
  const y = new THREE.Shape([[-0.13, -1], [0.13, -1], [0.13, -0.08], [0.78, 0.84], [0.52, 1], [0, 0.3], [-0.52, 1], [-0.78, 0.84], [-0.13, -0.08]].map(p => new THREE.Vector2(p[0], p[1])));
  B.ab = batch(new THREE.ShapeGeometry(y), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 700);
  B.rbc = batch(ball(1, 16, 10), inst(), 50);
  B.sig = batch(ball(1, 8, 6), new THREE.MeshBasicMaterial(), 90);
  for (let i = 0; i < 44; i++) rbcs.push({ kind: 'rbc', id: 9000 + i, x: G.VX0 + Math.random() * (G.VX1 - G.VX0), y: G.VY + (Math.random() - 0.5) * 0.6, z: -Math.random() * 0.4, v: 2.2 + Math.random() });
  for (let i = 0; i < 46; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.piece[0], transparent: true, depthWrite: false, depthTest: false })); s.visible = false; s.renderOrder = 5; scene.add(s); glyphs.push(s); }
  ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.ring, transparent: true, depthTest: false })); ring.visible = false; ring.renderOrder = 9; scene.add(ring);

  bindStage(canvas);
  new ResizeObserver(resize).observe($('#iStage'));
  resize();
  requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ drawing one frame
let gi = 0;
function glyph(tex, x, y, z, size, a) {
  if (gi >= glyphs.length) return;
  const s = glyphs[gi++]; s.visible = true; s.material.map = tex; s.material.opacity = S.hot && !S.hot(a) ? 0.3 : 1; s.position.set(x, y, z); s.scale.set(size, size, 1);
}
function draw(t) {
  const st = sim.S, cq = camera.quaternion;
  gi = 0;
  for (const g of st.germs) {
    let k = 1;
    if (g.held) { if (!g._e0) g._e0 = g.held.eat || 0.01; k = clamp(g.held.eat / g._e0, 0.2, 1) * 0.85; }
    spin(g.id, t, 0.5);
    if (g.type === 0) put(B.germ[0], g.x, g.y, g.z, 0.3 * k, 0.15 * k, 0.15 * k, Q, tint(COL.germ[0], g));
    else { const r = GR[g.type] * k; put(B.germ[g.type], g.x, g.y, g.z, r, r, r, Q, tint(COL.germ[g.type], g)); }
    const cr = g.type === 3 ? 0.24 : 0.33;
    if (g.coat && !g.held) for (let j = 0; j < 3; j++) {                  // antibodies stuck to it, arms toward the germ
      const a = g.id + j * 2.094 + t * 0.3;
      V.set(Math.cos(a) * cr, Math.sin(a) * cr, 0).applyQuaternion(cq);
      Q2.setFromAxisAngle(AX.set(0, 0, 1), a + Math.PI / 2); Q2.premultiply(cq);
      put(B.ab, g.x + V.x, g.y + V.y, g.z + V.z, 0.15, 0.15, 0.15, Q2, tint(COL.ab[g.type], g));
    }
  }
  for (const p of st.pieces) glyph(TEX.piece[p.type], p.x, p.y, p.z, 0.2 * clamp(p.life * 2, 0.3, 1), p);
  // the lining of the airways: cells side by side with waving hairs (cilia) on top. A cell taken over by the virus changes colour and has viruses in it
  const airway = st.site === 'airway';
  skinG.visible = !airway; airG.visible = airway;
  if (airway) {
    for (const c of st.epi) {
      const inf = c.state === 'inf', dead = c.state === 'dead', sy = dead ? 0.2 + 0.8 * clamp(c.t / IMM.P.regrow, 0, 1) : 1;
      tint(dead ? COL.dead : COL.epi, c); if (inf) C.lerp(C2.setHex(COL.germ[3]), 0.3 + 0.12 * Math.sin(t * 4 + c.id));
      put(B.epi, c.x, 2.11 + 0.3 * sy, 0, 1, sy, 1, null, C);
      if (inf) for (let j = 0; j < 3; j++) put(B.germ[3], c.x + (j - 1) * 0.15, 2.32 + 0.1 * Math.sin(t * 3 + j * 2 + c.id), 1.43, 0.075, 0.075, 0.075, null, tint(COL.germ[3], c));
      else if (!dead) put(B.epiN, c.x, 2.3, 1.38, 0.1, 0.12, 0.06, null, tint(COL.epiN, c));
      if (dead) continue;
      tint(0xe9a99a, c);
      for (let j = 0; j < 12; j++) { Q2.setFromAxisAngle(AX.set(0, 0, 1), 0.45 * Math.sin(t * 5 + c.x * 1.3 + ((j / 3) | 0))); put(B.cil, c.x + ((j % 3) - 1) * 0.17, 2.71, -1.05 + ((j / 3) | 0) * 0.7, 1, 1, 1, Q2, C); }
    }
    // what the mucus has caught is carried away by the hairs
    for (const s of swept) { const r = GR[s.type] * 0.9; put(B.germ[s.type], s.x, s.y, s.z, r, r, r, null, tint(COL.germ[s.type], s)); }
  }
  for (const m of st.macs) {
    const w = 0.07, a = t * 2 + m.id, big = m.meal ? 1.12 : 1;
    put(B.mac, m.x, m.y, m.z, RAD.mac * big * (1 + w * Math.sin(a)), RAD.mac * big * (1 + w * Math.sin(a * 1.3 + 2)), RAD.mac * big * (1 + w * Math.cos(a * 0.9)), null, tint(COL.mac, m));
    put(B.macN, m.x - 0.16, m.y - 0.12, m.z - 0.12, 0.2, 0.17, 0.17, null, tint(COL.macN, m));
  }
  for (const n of st.neus) {
    let r = RAD.neu, sx = 1, sy = 1, col = COL.neu;
    if (n.state === 'dead') { r *= clamp(1 - n.t / 0.9, 0.3, 1); col = COL.dead; }
    else if (n.state === 'out') { sx = 0.55; sy = 1.6; }                  // squeezing through the wall of the vessel
    put(B.neu, n.x, n.y, n.z, r * sx, r * sy, r * sx, null, tint(col, n));
    if (n.state !== 'dead') { spin(n.id, t, 0.4); for (let j = 0; j < 3; j++) { V.set(Math.cos(j * 2.1) * 0.13, Math.sin(j * 2.1) * 0.13, 0.05).applyQuaternion(Q); put(B.neuN, n.x + V.x * sx, n.y + V.y, n.z + V.z, 0.1, 0.1, 0.1, null, tint(COL.neuN, n)); } }
  }
  for (const d of st.dcs) {
    spin(d.id, t, 0.25); put(B.dc, d.x, d.y, d.z, RAD.dc, RAD.dc, RAD.dc, Q, tint(COL.dc, d));
    if (d.load >= 0) glyph(TEX.piece[d.load], d.x, d.y + 0.62, d.z + 0.1, d.state === 'show' ? 0.5 : 0.3, d);
  }
  for (const c of st.lyms) {
    const isB = c.kind === 'B', asleep = c.state === 'rest';
    let r = isB ? RAD.B : RAD.T, sx = 1;
    if (c.state === 'awake') r *= 1.12 + 0.08 * Math.sin(t * 5 + c.id);
    else if (c.state === 'clone') r *= 0.82; else if (c.state === 'plasma') { r *= 1.1; sx = 1.3; }
    tint(isB ? COL.B : c.kind === 'K' ? COL.K : COL.T, c); if (asleep) C.lerp(C2.setHex(0xcfd6d8), 0.5);
    put(B.lym, c.x, c.y, c.z, r * sx, r, r, null, C);
    put(B.lymN, c.x + 0.04, c.y - 0.03, c.z + 0.02, r * 0.52, r * 0.52, r * 0.52, null, tint(COL.lymN, c));
    if (c.state === 'memory') put(B.halo, c.x, c.y, c.z, r * 1.5, r * 1.5, r * 1.5, cq, tint(COL.halo, c));
    if (isB) glyph(TEX.catcher[c.type], c.x, c.y + r + 0.2, c.z + 0.05, c.clone ? 0.24 : 0.34, c);
  }
  for (const k of st.kts) {                                               // killer T cells on their way, and at work
    const gone = k.state === 'dead', r = RAD.kt * (gone ? clamp(1 - k.t / 0.9, 0.3, 1) : k.state === 'kill' ? 1.1 + 0.1 * Math.sin(t * 9) : 1);
    put(B.lym, k.x, k.y, k.z, r, r, r, null, tint(gone ? COL.dead : COL.K, k));
    if (!gone) put(B.lymN, k.x + 0.04, k.y - 0.03, k.z + 0.02, r * 0.52, r * 0.52, r * 0.52, null, tint(COL.lymN, k));
  }
  for (const a of st.abs) { Q2.setFromAxisAngle(AX.set(0, 0, 1), a.id * 2.3 + t * 1.5); Q2.premultiply(cq); put(B.ab, a.x, a.y, a.z, 0.13, 0.13, 0.13, Q2, tint(COL.ab[a.type], a)); }
  for (const r of rbcs) { spin(r.id, t, 0.8); put(B.rbc, r.x, r.y, r.z, 0.2, 0.09, 0.2, Q, tint(COL.rbc, r)); }
  C.setHex(COL.sig);
  for (const s of sigs) put(B.sig, s.x, s.y, s.z, 0.055, 0.055, 0.055, null, C);
  for (const k of ['mac', 'macN', 'neu', 'neuN', 'dc', 'lym', 'lymN', 'halo', 'ab', 'rbc', 'sig', 'epi', 'epiN', 'cil']) done(B[k]);
  for (const b of B.germ) done(b);
  for (let i = gi; i < glyphs.length; i++) glyphs[i].visible = false;
  // the one that is being followed
  const f = S.follow && alive(S.follow) ? S.follow : null;
  ring.visible = !!f;
  if (f) { const r = (RAD[f.kind] || 0.3) * 3.1; ring.position.set(f.x, f.y, f.z); ring.scale.set(r, r, 1); }
  // the alarm: the vessel widens and the tissue round the germs turns red
  const al = clamp(st.alarm / 10, 0, 1), wide = 1 + 0.2 * al;
  vessel.scale.set(1, wide, wide);
  glow.material.opacity += (0.22 * al - glow.material.opacity) * 0.05;
  if (st.germs.length) glow.position.x += (sim.centroid(-1) - glow.position.x) * 0.03;
  for (const m of places) if (m.material.emissive) m.material.emissive.setHex(S.hotPlace && m.userData.place === S.hotPlace ? 0x553300 : 0);
}
function alive(a) {
  const st = sim.S, k = a.kind;
  if (k === 'germ') return !a.dead;
  if (k === 'rbc') return true;
  const list = k === 'mac' ? st.macs : k === 'neu' ? st.neus : k === 'dc' ? st.dcs : k === 'ab' ? st.abs : k === 'piece' ? st.pieces : k === 'kt' ? st.kts : k === 'epi' ? st.epi : st.lyms;
  return list.indexOf(a) >= 0;
}
function animate(dt) {
  const st = sim.S, days = S.run ? (dt * S.speed) / DAY : 0;
  for (const r of rbcs) { r.x -= r.v * dt * (S.run ? 1 : 0.15); if (r.x < G.VX0 + 0.2) r.x = G.VX1 - 0.2; }
  // alarm signals: yellow dots that leave the eaters and drift down to the blood vessel
  if (S.run && st.alarm > 0.3 && sigs.length < 80 && Math.random() < st.alarm * dt * 2.2) {
    const from = st.macs[(Math.random() * st.macs.length) | 0];
    sigs.push({ x: from.x, y: from.y, z: from.z, vx: (Math.random() - 0.5) * 1.6, vy: -0.6 - Math.random(), vz: (Math.random() - 0.5) * 0.6, life: 1.6 });
  }
  for (let i = sigs.length - 1; i >= 0; i--) { const s = sigs[i]; s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.life <= 0 || s.y < G.VY) sigs.splice(i, 1); }
  for (let i = swept.length - 1; i >= 0; i--) { swept[i].x -= dt * (S.run ? 1.1 : 0); if (swept[i].x < -7.7 || st.site !== 'airway') swept.splice(i, 1); }
  if (days) sim.step(days);
  if (st.events.length) {
    const evs = st.events.splice(0);
    for (const e of evs) {
      // most of what is breathed in sticks in the mucus and is swept away; only some get through
      if (e.ev === 'enter' && e.type > 1) for (let i = 0; i < 7; i++) swept.push({ kind: 'swept', type: e.type, x: G.WOUND.x + (Math.random() - 0.5) * 2.6, y: 3.08 + (Math.random() - 0.5) * 0.08, z: (Math.random() - 0.5) * 2.2 });
      for (const fn of listeners) fn(e);
    }
  }
}

// ------------------------------------------------------------------ camera, frames, stage
function placeCamera(dt) {
  const k = dt ? 1 - Math.exp(-dt * 5) : 1;
  cam.th += (cam.tth - cam.th) * k; cam.ph += (cam.tph - cam.ph) * k; cam.zoom += (cam.tzoom - cam.zoom) * k; tgt.lerp(tgtT, k);
  const d = cam.dist * cam.zoom, c = Math.cos(cam.ph);
  camera.position.set(tgt.x + d * Math.sin(cam.th) * c, tgt.y + d * Math.sin(cam.ph), tgt.z + d * Math.cos(cam.th) * c);
  camera.lookAt(tgt);
}
function frame(dt) {
  clock += dt; animate(dt); placeCamera(dt);
  if (fade > 0) { fade = Math.max(0, fade - dt * 4); renderer.domElement.style.opacity = (1 - fade * fade).toFixed(2); }
  if (S.scale === 'body') { body.update(dt, clock, S); renderer.render(body.scene, camera); }
  else { draw(clock); renderer.render(scene, camera); }
}
let last = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (LAB.active !== 'immune') { last = now; return; }
  const dt = clamp((now - last) / 1000 || 0.016, 0, 0.05); last = now;
  frame(dt);
}
// a view belongs to a scale: 'body' and 'chest' to the whole body, the others to the close-up
function view(name, quick) {
  const b = !!VIEWS_B[name], c = CAMS[b ? 'body' : 'site'];
  if (b) S.bview = name; else S.view = name;
  if (!c) return;
  const v = b ? (narrow ? VIEWS_BN : VIEWS_B)[name] : (narrow ? VIEWS_N : VIEWS)[name] || VIEWS.all;
  c.tgtT.set(v.x, v.y, 0); c.cam.tzoom = v.zoom;
  if (quick) { c.tgt.copy(c.tgtT); c.cam.zoom = c.cam.tzoom; }
}
// the whole body ('body'), or the place where the germs are, seen close ('site')
function scale(name, quick) {
  const was = S.scale; S.scale = name;
  if (!CAMS[name]) return;
  ({ cam, tgt, tgtT, lim } = CAMS[name]);
  if (was !== name && !quick) fade = 1;
}
function resize() {
  const s = $('#iStage'), w = s.clientWidth, h = s.clientHeight;
  if (!w || !h || !renderer) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const t = Math.tan((camera.fov * Math.PI) / 360), was = narrow;
  narrow = w < 700;
  // a phone shows the tissue or the lymph node, not both: the picture is too wide for a tall window
  CAMS.site.cam.dist = Math.max(4.3 / t, (narrow ? 5.6 : 8.5) / (t * camera.aspect));
  CAMS.body.cam.dist = Math.max((narrow ? 6.1 : 4.9) / t, 2.5 / (t * camera.aspect));
  if (was !== narrow || !last) { view(S.view, true); view(S.bview, true); }
  frame(0);
}
// moving the camera: the point it looks at slides across the picture, but never off the model
const keepIn = () => { const b = lim.box; tgtT.set(clamp(tgtT.x, b[0], b[1]), clamp(tgtT.y, b[2], b[3]), clamp(tgtT.z, b[4], b[5])); };
const perPx = () => (2 * cam.dist * cam.tzoom * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, $('#iStage').clientHeight);
function pan(dx, dy) {                                  // drag by dx, dy pixels: what is under the mouse goes with it
  const s = perPx(), e = camera.matrixWorld.elements;
  tgtT.x -= (e[0] * dx - e[4] * dy) * s; tgtT.y -= (e[1] * dx - e[5] * dy) * s; tgtT.z -= (e[2] * dx - e[6] * dy) * s;
  keepIn();
}
function zoomAt(f, x, y) {                              // zoom by f around a point of the picture, so that point stays under the mouse
  const z = clamp(cam.tzoom * f, lim.z0, lim.z1); f = z / cam.tzoom;
  const r = $('#iStage').getBoundingClientRect();
  if (x != null) pan((x - r.left - r.width / 2) * (f - 1), (y - r.top - r.height / 2) * (f - 1));
  cam.tzoom = z;
}
function bindStage(canvas) {
  const pts = new Map(); let pinch = 0, mid = null, moving = false;
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  const touched = () => { if (!S.touched) { S.touched = true; $('#iHint').classList.add('gone'); } };
  canvas.addEventListener('pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    pts.set(e.pointerId, [e.clientX, e.clientY]); touched();
    // the left button turns the model; the right or middle one, or the left with Shift held, moves it
    moving = e.pointerType === 'mouse' && (e.button === 1 || e.button === 2 || e.shiftKey);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    canvas.classList.add('grabbing');
  });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { if (moving) pan(dx, dy); else { cam.tth = clamp(cam.tth - dx * 0.006, -lim.th, lim.th); cam.tph = clamp(cam.tph + dy * 0.006, lim.p0, lim.p1); } }
    else if (pts.size === 2) {                          // two fingers: spread to zoom, slide to move
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (mid) pan(m[0] - mid[0], m[1] - mid[1]);
      if (pinch && d) zoomAt(pinch / d, m[0], m[1]);
      pinch = d; mid = m;
    }
  });
  const up = e => { pts.delete(e.pointerId); mid = null; pinch = 0; if (!pts.size) { moving = false; canvas.classList.remove('grabbing'); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); touched(); zoomAt(Math.exp(e.deltaY * 0.0012), e.clientX, e.clientY); }, { passive: false });
}

// ------------------------------------------------------------------ for the look: where things are on the screen, and what is under a tap
function toScreen(p, out) {
  const s = $('#iStage'); V.set(p.x, p.y, p.z).project(camera);
  out.x = (V.x * 0.5 + 0.5) * s.clientWidth; out.y = (-V.y * 0.5 + 0.5) * s.clientHeight; out.ok = V.z < 1;
  return out;
}
let RC, ND;
function pick(cx, cy, slop) {
  if (!renderer) return null;
  const r = renderer.domElement.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, w = r.width, h = r.height;
  const f = h / (2 * Math.tan((camera.fov * Math.PI) / 360)), st = sim.S;
  if (!RC) { RC = new THREE.Raycaster(); ND = new THREE.Vector2(); }
  RC.setFromCamera(ND.set((x / w) * 2 - 1, 1 - (y / h) * 2), camera);
  if (S.scale === 'body') {
    // the small organs win over the big ones they lie in or behind
    let hit = null, hd = 1e9;
    for (const q of RC.intersectObjects(body.places)) { const p = q.object.userData.place, d = q.distance - (p === 'airway' || p === 'brain' || p === 'marrow' ? 0 : 0.6); if (d < hd) { hd = d; hit = q; } }
    if (hit && hit.object.userData.place === 'nodes') return { place: 'nodes', node: body.nodeAt(hit.point), x: hit.point.x, y: hit.point.y, z: hit.point.z, body: true };
    // lymph nodes and bones are small from this far: a tap next to one counts
    const near = (list, name, far) => {
      let bestQ = null, bq = far * far;
      for (const q in list) { const p = list[q]; V.set(p.x, p.y, p.z).project(camera); const dx = (V.x * 0.5 + 0.5) * w - x, dy = (-V.y * 0.5 + 0.5) * h - y; if (dx * dx + dy * dy < bq) { bq = dx * dx + dy * dy; bestQ = q; } }
      return bestQ === null ? null : { place: name, node: bestQ, x: list[bestQ].x, y: list[bestQ].y, z: list[bestQ].z, body: true };
    };
    const small = hit && hit.object.userData.place !== 'airway' && hit.object.userData.place !== 'brain' && hit.object.userData.place !== 'marrow';
    const n1 = small ? null : near(body.nodes, 'nodes', Math.max(slop || 0, 9)) || (hit ? null : near(body.bones, 'marrow', Math.max(slop || 0, 7)));
    if (n1) return n1;
    hit = hit || RC.intersectObjects(body.shell)[0];
    return hit ? { place: hit.object.userData.place, x: hit.point.x, y: hit.point.y, z: hit.point.z, body: true } : null;
  }
  let best = null, bd = 1e9;
  for (const list of [st.macs, st.neus, st.dcs, st.lyms, st.kts, st.germs, st.pieces, st.abs, st.site === 'airway' ? st.epi : [], rbcs]) for (const a of list) {
    if (a.held) continue;
    const d = V.set(a.x, a.y, a.z).distanceTo(camera.position);
    V.project(camera);
    const rad = Math.max(((RAD[a.kind] || 0.25) * f) / d, (slop || 0) * (a.kind === 'ab' || a.kind === 'rbc' ? 0.6 : 1)), dx = (V.x * 0.5 + 0.5) * w - x, dy = (-V.y * 0.5 + 0.5) * h - y;
    // small things in front win over big things behind them only when the tap is really on them
    const score = (dx * dx + dy * dy) / (rad * rad);
    if (V.z < 1 && score < 1 && score + d * 0.002 < bd) { bd = score + d * 0.002; best = a; }
  }
  if (best) return { cell: best };
  if (!RC) { RC = new THREE.Raycaster(); ND = new THREE.Vector2(); }
  RC.setFromCamera(ND.set((x / w) * 2 - 1, 1 - (y / h) * 2), camera);
  const hit = RC.intersectObjects(places.filter(m => m.parent.visible))[0];
  if (hit) return { place: hit.object.userData.place, x: hit.point.x, y: hit.point.y, z: hit.point.z };
  // the open tissue itself: a tap on the back wall, left of the dashed line and under the skin
  const back = RC.intersectObject(wall)[0];
  return back && back.point.x < 3.3 && back.point.y < G.Y1 && back.point.y > G.Y0 ? { place: 'tissue', x: back.point.x, y: back.point.y, z: 0 } : null;
}
function reset() { sim.reset(); sigs.length = 0; swept.length = 0; S.follow = null; if (body) body.reset(); }

LAB.on.immune = () => {
  if (!window.THREE) { $('#iHint').textContent = 'The 3D library did not load. Check your connection and reload.'; return; }
  if (!started) { started = true; try { init(); } catch (e) { console.error(e); $('#iHint').textContent = 'This browser could not start 3D graphics.'; } }
  else resize();
};
if (LAB.active === 'immune') LAB.on.immune();

window.immuneLab = { sim, S, G, RAD, COL, DAY, toScreen, pick, view, scale, reset, alive, rbcs, get body() { return body; },
  onEvent: fn => { listeners.push(fn); }, ready: () => started && !!renderer, get cam() { return cam; }, get narrow() { return narrow; },
  step: n => { for (let i = 0; i < (n || 1); i++) frame(1 / 60); } };
})();
