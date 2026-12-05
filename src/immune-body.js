/* The whole body for the immune system (#immune): a see-through figure with the organs that take part in the defence, and what
   travels between them. It draws the same model as the close-up (immune-sim.js), only from far away: where the germs are, the
   alarm signals going to the bone marrow and the brain, neutrophils coming back in the blood, the messenger on its way to the
   nearest lymph node, antibodies and killer T cells spreading with the blood, and the memory cells that stay afterwards.
   immune.js owns the camera and the frame; this file builds the scene and moves the dots. */
(function () {
'use strict';
function build(o) {
  const THREE = window.THREE, IMM = window.IMM, sim = o.sim, COL = o.COL, G = IMM.GEO;
  const scene = new THREE.Scene(), places = [], shell = [], mats = {};
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rs = a => (Math.random() * 2 - 1) * a;
  const UPV = new THREE.Vector3(0, 1, 0), SPH = new THREE.SphereGeometry(1, 24, 16);
  const v3 = p => new THREE.Vector3(p[0], p[1], p[2] || 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xa39a96, 0.95));
  const sun = new THREE.DirectionalLight(0xffffff, 0.5); sun.position.set(2, 6, 9); scene.add(sun);
  const mat = (place, color, opt) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.65 }, opt)); (mats[place] = mats[place] || []).push(m); return m; };
  const add = (mesh, place) => { if (place) { mesh.userData.place = place; (place === 'skin' ? shell : places).push(mesh); } scene.add(mesh); return mesh; };
  const ball = (p, s, m, place) => { const b = new THREE.Mesh(SPH, m); b.position.copy(v3(p)); b.scale.set(s[0], s[1] === undefined ? s[0] : s[1], s[2] === undefined ? s[0] : s[2]); return add(b, place); };
  const limb = (a, b, r0, r1, m, place) => {
    const A = v3(a), d = v3(b).sub(A), len = d.length(), c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 18, 1), m);
    c.position.copy(A).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(UPV, d.normalize()); return add(c, place);
  };
  const curve = pts => { const c = new THREE.CatmullRomCurve3(pts.map(v3)); c.len = c.getLength(); return c; };
  const tube = (c, r, m, place) => add(new THREE.Mesh(new THREE.TubeGeometry(c, 48, r, 8), m), place);

  // ---- the figure: skin you can see through
  const SKIN = new THREE.Color(0xe8bca3), FEVER = new THREE.Color(0xf0714d);
  const skin = mat('skin', 0xe8bca3, { transparent: true, opacity: 0.3, depthWrite: false });
  const bone = mat('marrow', 0xf3ead9);
  ball([0, 7.36, 0], [0.5, 0.6, 0.55], skin, 'skin'); ball([0, 7.26, 0.55], [0.07, 0.1, 0.08], skin, 'skin');
  limb([0, 6.4, 0], [0, 6.95, 0], 0.24, 0.2, skin, 'skin');
  const prof = [[0.02, 3.12], [0.5, 3.18], [0.84, 3.4], [0.9, 3.8], [0.78, 4.3], [0.8, 4.7], [0.92, 5.3], [1.0, 5.9], [0.95, 6.32], [0.5, 6.55], [0.02, 6.6]].map(p => new THREE.Vector2(p[0], p[1]));
  add(new THREE.Mesh(new THREE.LatheGeometry(prof, 36), skin), 'skin').scale.z = 0.56;
  for (const s of [-1, 1]) {
    const sh = [s * 1.02, 6.2, 0], el = [s * 1.42, 4.75, 0], wr = [s * 1.68, 3.5, 0.05], hip = [s * 0.42, 3.5, 0], kn = [s * 0.46, 1.85, 0.02], an = [s * 0.46, 0.3, 0];
    limb(sh, el, 0.2, 0.16, skin, 'skin'); limb(el, wr, 0.155, 0.11, skin, 'skin'); ball(sh, [0.2], skin, 'skin'); ball([s * 1.76, 3.12, 0.08], [0.13, 0.26, 0.08], skin, 'skin');
    limb(hip, kn, 0.34, 0.2, skin, 'skin'); limb(kn, an, 0.19, 0.12, skin, 'skin'); ball([s * 0.48, 0.1, 0.2], [0.16, 0.1, 0.34], skin, 'skin');
    // bones: blood cells are made in the marrow inside them
    limb(hip, kn, 0.085, 0.07, bone, 'marrow'); limb(kn, an, 0.06, 0.05, bone, 'marrow'); limb(sh, el, 0.06, 0.05, bone, 'marrow'); limb(el, wr, 0.045, 0.035, bone, 'marrow');
    ball([s * 0.3, 3.86, -0.05], [0.33, 0.25, 0.13], bone, 'marrow');
  }
  limb([0, 3.75, -0.2], [0, 6.75, -0.2], 0.075, 0.06, bone, 'marrow');
  // the ribs and the breastbone are only hinted at, so that what lies behind them can be seen and tapped
  const ribM = mat('ribs', 0xf3ead9, { transparent: true, opacity: 0.45, depthWrite: false });
  add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.05), ribM)).position.set(0, 5.72, 0.37);
  for (let i = 0; i < 5; i++) { const r = add(new THREE.Mesh(new THREE.TorusGeometry(0.66 + i * 0.02, 0.02, 6, 36), ribM)); r.rotation.x = Math.PI / 2; r.scale.set(1, 0.6, 1); r.position.set(0, 6.08 - i * 0.26, 0); }

  // ---- the organs
  const H = [0.12, 5.3, 0.12];
  const air = mat('airway', 0x9fcde8), lung = mat('airway', 0xf2a3b3, { transparent: true, opacity: 0.6, depthWrite: false });
  tube(curve([[0, 7.22, 0.5], [0, 7.05, 0.3], [0, 6.8, 0.2], [0, 6.4, 0.14], [0, 6.05, 0.12]]), 0.07, air, 'airway');
  for (const s of [-1, 1]) { tube(curve([[0, 6.05, 0.12], [s * 0.18, 5.9, 0.1], [s * 0.36, 5.7, 0.08]]), 0.05, air, 'airway'); ball([s * 0.43, 5.5, 0.04], [0.33, 0.62, 0.25], lung, 'airway'); }
  const heart = ball(H, [0.2, 0.24, 0.18], mat('blood', 0xc5383c), 'blood');
  const thy = mat('thymus', 0xf0b062); ball([-0.07, 5.98, 0.27], [0.09, 0.17, 0.07], thy, 'thymus'); ball([0.07, 5.98, 0.27], [0.09, 0.17, 0.07], thy, 'thymus');
  ball([0.56, 4.85, -0.02], [0.16, 0.26, 0.13], mat('spleen', 0x8d4a6c), 'spleen').rotation.z = 0.4;
  const ton = mat('tonsil', 0xd77fa3); ball([-0.11, 6.92, 0.2], [0.055], ton, 'tonsil'); ball([0.11, 6.92, 0.2], [0.055], ton, 'tonsil');
  ball([0, 7.52, -0.02], [0.4, 0.3, 0.44], mat('brain', 0xe9b3c0, { transparent: true, opacity: 0.55, depthWrite: false }), 'brain');
  const stat = mat('brain', 0xd9778f); ball([0, 7.4, 0.1], [0.085], stat, 'brain');
  const NODES = { neckR: [-0.21, 6.6, 0.17], neckL: [0.21, 6.6, 0.17], axR: [-0.8, 5.95, 0.12], axL: [0.8, 5.95, 0.12], ab1: [-0.1, 4.55, 0.12], ab2: [0.12, 4.2, 0.12], grR: [-0.36, 3.62, 0.2], grL: [0.36, 3.62, 0.2] }, nodeMesh = {};
  for (const k in NODES) nodeMesh[k] = ball(NODES[k], [0.085, 0.07, 0.06], mat('nodes', 0xb49bd6), 'nodes');

  // ---- the roads: blood (red) from the heart to everywhere, lymph (green) from everywhere to the veins near the heart
  const bloodM = mat('blood', 0xc94f4f, { transparent: true, opacity: 0.8 }), lymphM = mat('lymph', 0xb5c95f);
  const bHead = curve([H, [0.06, 5.95, 0.08], [0.09, 6.6, 0.1], [0.1, 7.3, 0.1]]), bArm = {}, bLeg = {}, lArmA = {}, lArmB = {}, lLegA = {}, lLegB = {}, lNeckA = {}, lNeckB = {}, jHeart = {};
  tube(bHead, 0.028, bloodM, 'blood');
  for (const s of [-1, 1]) {
    const J = [s * 0.2, 6.3, 0.12], ax = NODES[s < 0 ? 'axR' : 'axL'], gr = NODES[s < 0 ? 'grR' : 'grL'], nk = NODES[s < 0 ? 'neckR' : 'neckL'];
    bArm[s] = curve([H, [0.05, 5.95, 0.08], [s * 0.55, 6.22, 0.05], [s * 0.93, 6.08, 0.04], [s * 1.31, 4.75, 0.06], [s * 1.58, 3.5, 0.1], [s * 1.72, 3.1, 0.12]]);   // beside the bones, not on them: each can be tapped
    bLeg[s] = curve([H, [0.02, 4.8, -0.05], [0, 3.95, -0.02], [s * 0.27, 3.5, 0.05], [s * 0.3, 1.85, 0.08], [s * 0.36, 0.35, 0.05]]);
    lArmA[s] = curve([[s * 1.8, 3.1, 0.02], [s * 1.77, 3.5, 0], [s * 1.53, 4.75, -0.02], [s * 1.13, 5.85, 0.05], ax]);
    lArmB[s] = curve([ax, [s * 0.6, 6.2, 0.12], J]);
    lLegA[s] = curve([[s * 0.56, 0.35, 0], [s * 0.6, 1.85, 0], [s * 0.6, 3.0, 0.08], gr]);
    lLegB[s] = curve([gr, NODES[s < 0 ? 'ab1' : 'ab2'], [0.08, 5.0, -0.08], [0.14, 5.9, 0], [0.2, 6.3, 0.12]]);
    lNeckA[s] = curve([[s * 0.04, 6.82, 0.2], [s * 0.12, 6.72, 0.19], nk]);
    lNeckB[s] = curve([nk, [s * 0.23, 6.45, 0.14], J]);
    jHeart[s] = curve([J, [s * 0.1, 5.9, 0.12], H]);
    tube(bArm[s], 0.028, bloodM, 'blood'); tube(bLeg[s], 0.028, bloodM, 'blood');
    for (const c of [lArmA[s], lArmB[s], lLegA[s], lLegB[s], lNeckB[s], jHeart[s]]) tube(c, 0.02, lymphM, 'lymph');
  }
  // the two ways in: the wound on the hand, and the nose and mouth
  const SITE = {
    skin: { p: [-1.74, 3.1, 0.12], blood: bArm[-1], bu: 1, lymA: lArmA[-1], lymB: lArmB[-1], jh: jHeart[-1], node: 'axR' },
    airway: { p: [0.02, 6.8, 0.2], blood: bHead, bu: 0.7, lymA: lNeckA[-1], lymB: lNeckB[-1], jh: jHeart[-1], node: 'neckR' }
  };
  const ARM = [-1.2, 5.6, 0.18];                                       // where a vaccine is given
  ball([-1.74, 3.1, 0.17], [0.045], new THREE.MeshBasicMaterial({ color: 0xb84a44 }));
  const spl = add(new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.3, 0.025), new THREE.MeshBasicMaterial({ color: 0x7a5533 }))); spl.position.set(-1.8, 3.2, 0.22); spl.rotation.z = 0.5;
  const glow = ball(SITE.skin.p, [0.2], new THREE.MeshBasicMaterial({ color: 0xe0332a, transparent: true, opacity: 0, depthWrite: false }));

  // ---- dots that travel along the roads
  const parts = [], C = new THREE.Color(), dummy = new THREE.Object3D(), P0 = new THREE.Vector3();
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial(), 640);
  dots.frustumCulled = false; dots.setColorAt(0, C.set(0xffffff)); dots.count = 0; scene.add(dots);
  const rings = [];
  for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: o.ring, transparent: true, depthTest: false })); s.visible = false; s.scale.set(0.15, 0.15, 1); s.renderOrder = 6; scene.add(s); rings.push(s); }
  const blood = [];
  for (let i = 0; i < 30; i++) blood.push({ c: [bHead, bArm[-1], bArm[1], bLeg[-1], bLeg[1]][i % 5], u: Math.random(), d: i % 2 ? 1 : -1 });
  const leg = (c, a, b) => ({ c, a, b });
  function send(route, col, size, sp) { if (parts.length < 460) parts.push({ route, k: 0, u: route[0].a, col, size, sp, ox: rs(0.025), oy: rs(0.025), oz: rs(0.02) }); }
  let n = 0;
  function dot(p, r, col, dim) { if (n >= 640) return; dummy.position.copy(p); dummy.scale.setScalar(r); dummy.updateMatrix(); dots.setMatrixAt(n, dummy.matrix); C.setHex(col); if (dim) C.lerp(SKIN, 0.6); dots.setColorAt(n, C); n++; }
  const D1 = Math.hypot(G.LS.x - G.WOUND.x, G.LS.y - 1), D2 = Math.hypot(G.DOCK.x - G.LS.x, G.DOCK.y - G.LS.y);
  const acc = { sig: 0, neu: 0, ab: 0, kt: 0 };
  let al = 0, fev = 0, swell = 0, demoU = 0;

  function update(dt, t, L) {
    const S = sim.S, site = SITE[S.site], load = sim.load(), demo = L.demo || '', live = L.run || !!demo, pdt = live ? dt : 0, k = Math.min(1, dt * 3);
    const toHeart = leg(site.blood, site.bu, 0), fromHeart = leg(site.blood, 0, site.bu), feverish = load >= IMM.ILL * 0.6 || demo === 'fever';
    al += (clamp(Math.max(S.alarm / 8, demo === 'marrow' ? 0.8 : 0), 0, 1) - al) * k;
    fev += (clamp(demo === 'fever' ? 1 : (load / IMM.ILL - 0.55) / 0.7, 0, 1) - fev) * k;
    const busy = S.resp.some(r => r.phase !== 'idle') || demo === 'travel' || demo === 'spread';
    swell += ((busy ? 1 : 0) - swell) * k;
    // alarm signals to the bone marrow (and, with fever, to the brain); neutrophils back from the marrow
    if (live && (S.alarm > 0.3 || demo === 'marrow' || demo === 'fever')) {
      acc.sig += dt * (2 + 6 * al);
      while (acc.sig >= 1) { acc.sig--; const s = Math.random() < 0.5 ? -1 : 1; send(feverish && Math.random() < 0.45 ? (S.site === 'airway' ? [leg(bHead, 0.7, 1)] : [toHeart, leg(bHead, 0, 1)]) : [toHeart, leg(bLeg[s], 0, 0.72)], COL.sig, 0.03, 3); }
    }
    if (live && (S.calling || demo === 'marrow')) { acc.neu += dt * 5; while (acc.neu >= 1) { acc.neu--; send([leg(bLeg[Math.random() < 0.5 ? -1 : 1], 0.55 + Math.random() * 0.2, 0), fromHeart], COL.neu, 0.042, 2.4); } }
    // antibodies: from the lymph node into the blood, and with the blood to every part of the body
    for (let g = 0; g < IMM.NT; g++) {
      if (!live || !(S.resp[g].phase === 'plasma' || (demo === 'spread' && g === L.demoType))) continue;
      acc.ab += dt * 10;
      while (acc.ab >= 1) { acc.ab--; const r = Math.random(), out = r < 0.3 ? fromHeart : leg([bArm[-1], bArm[1], bLeg[-1], bLeg[1], bHead][(r * 50) % 5 | 0], 0, 1); send([leg(site.lymB, 0, 1), leg(site.jh, 0, 1), out], COL.ab[g], 0.032, 2.6); }
    }
    if (live && S.kts.some(c => c.state === 'out' || c.state === 'down' || c.state === 'flow')) { acc.kt += dt * 4; while (acc.kt >= 1) { acc.kt--; send([leg(site.lymB, 0, 1), leg(site.jh, 0, 1), fromHeart], COL.K, 0.05, 2.4); } }

    n = 0;
    for (const b of blood) { b.u += b.d * pdt * (0.9 + fev * 0.5) / b.c.len; if (b.u > 1) { b.u = 1; b.d = -1; } else if (b.u < 0) { b.u = 0; b.d = 1; } b.c.getPoint(b.u, P0); dot(P0, 0.03, COL.rbc); }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i], R = p.route[p.k], dir = R.b > R.a ? 1 : -1;
      p.u += dir * p.sp * pdt / R.c.len;
      if ((p.u - R.b) * dir >= 0) { if (++p.k >= p.route.length) { parts.splice(i, 1); continue; } p.u = p.route[p.k].a; }
      const Q = p.route[p.k]; Q.c.getPoint(clamp(p.u, 0, 1), P0); P0.x += p.ox; P0.y += p.oy; P0.z += p.oz + 0.03; dot(P0, p.size, p.col);
    }
    // the messenger on its way to the nearest lymph node, with its piece of the germ
    demoU = demo === 'travel' ? (demoU + dt * 0.35) % 1.25 : 0;
    const carry = (u, type) => { site.lymA.getPoint(clamp(u, 0, 1), P0); P0.z += 0.04; dot(P0, 0.07, COL.dc); P0.y += 0.09; dot(P0, 0.035, COL.germ[type]); };
    for (const d of S.dcs) {
      if (d.state !== 'carry' && d.state !== 'show' && d.state !== 'back') continue;
      const toLS = Math.hypot(G.LS.x - d.x, G.LS.y - d.y), toDock = Math.hypot(G.DOCK.x - d.x, G.DOCK.y - d.y);
      let u = d.state === 'show' ? 1 : 1 - ((d.state === 'carry') === !!d.leg ? toDock : toLS + D2) / (D1 + D2);
      if (S.site === 'skin' && d.load >= 0 && !sim.count(d.load)) u = 0.72 + 0.28 * u;        // from a vaccine: it starts at the upper arm
      if (!demo) carry(u, Math.max(0, d.load));
    }
    if (demo === 'travel') carry(Math.min(1, demoU), L.demoType || 0);
    // the germs, where they are
    const gp = v3(site.p), cnt = Math.min(30, Math.ceil(load / 5));
    let gi = 0;
    for (let g = 0; g < IMM.NT; g++) {
      const share = load ? (sim.count(g) + (g === IMM.VIRUS ? IMM.P.cellW * sim.infected() : 0)) / load : 0;
      for (let j = Math.round(share * cnt); j > 0; j--, gi++) { const a = gi * 2.4 + t * 0.6, r = 0.05 + 0.2 * ((gi * 0.618) % 1) * Math.min(1, 0.5 + load / 120); P0.set(gp.x + Math.cos(a) * r, gp.y + Math.sin(a) * r * 1.2, gp.z + 0.06 + 0.04 * Math.sin(gi)); dot(P0, 0.03, COL.germ[g]); }
    }
    glow.position.copy(gp); glow.scale.setScalar(0.12 + 0.2 * Math.min(1, load / 120) + 0.06 * al); glow.material.opacity += ((load ? 0.24 : 0) + 0.16 * al - glow.material.opacity) * k;
    // the pieces of a vaccine, in the upper arm
    if (S.site === 'skin') for (let j = 0; j < S.pieces.length; j++) { P0.set(ARM[0] + Math.cos(j * 2.4) * 0.09, ARM[1] + Math.sin(j * 2.4) * 0.12, ARM[2] + 0.05); dot(P0, 0.028, COL.germ[S.pieces[j].type]); }
    // memory cells: in every lymph node and in the spleen, one dot with a gold ring for each germ the body remembers
    let ri = 0;
    const keepers = Object.keys(NODES).map(q => NODES[q]).concat([[0.56, 4.85, 0.12]]);
    for (let g = 0; g < IMM.NT; g++) {
      if (!S.resp[g].memory && !(demo === 'settle' && g === L.demoType)) continue;
      for (const q of keepers) { P0.set(q[0] + Math.cos(g * 1.57 + 0.8) * 0.12, q[1] + Math.sin(g * 1.57 + 0.8) * 0.1, q[2] + 0.08); dot(P0, 0.036, COL.germ[g]); if (ri < rings.length) { const s = rings[ri++]; s.visible = true; s.position.copy(P0); } }
    }
    for (let i = ri; i < rings.length; i++) rings[i].visible = false;
    dots.count = n; dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true;
    // what the body itself does: the marrow works harder, the nearest node swells, the brain turns the heat up
    skin.color.copy(SKIN).lerp(FEVER, fev * 0.75); skin.opacity = 0.3 + 0.12 * fev;
    const hb = 1 + 0.07 * Math.sin(t * (5 + 3 * fev)); heart.scale.set(0.2 * hb, 0.24 * hb, 0.18 * hb);
    for (const q in nodeMesh) { const on = q === site.node ? swell : 0, m = nodeMesh[q]; m.scale.set(0.085 * (1 + 0.9 * on), 0.07 * (1 + 0.9 * on), 0.06 * (1 + 0.9 * on)); m.material.emissive.setRGB(0.35 * on, 0.2 * on, 0.5 * on); }
    for (const place in mats) {
      const hot = L.hotPlace === place || (place === 'ribs' && L.hotPlace === 'marrow');
      for (const m of mats[place]) {
        if (hot) m.emissive.setHex(0x664000);
        else if (place === 'marrow' || place === 'ribs') m.emissive.setRGB(0.55 * al, 0.06 * al, 0.05 * al);
        else if (m === stat) m.emissive.setRGB(0.8 * fev, 0.25 * fev, 0);
        else if (place !== 'nodes') m.emissive.setHex(0);
        else if (L.hotPlace === 'nodes') m.emissive.setHex(0x664000);
      }
    }
  }
  function reset() { parts.length = 0; acc.sig = acc.neu = acc.ab = acc.kt = 0; }
  // points of the body that the page hangs its buttons, names and captions on
  const pt = p => ({ x: p[0], y: p[1], z: p[2] || 0 });
  const BONES = [];
  for (const s of [-1, 1]) for (const [a, b] of [[[s * 0.42, 3.5], [s * 0.46, 1.85]], [[s * 0.46, 1.85], [s * 0.46, 0.3]], [[s * 1.02, 6.2], [s * 1.42, 4.75]], [[s * 1.42, 4.75], [s * 1.68, 3.5]], [[s * 0.1, 3.86], [s * 0.55, 3.86]]])
    for (let i = 0; i <= 6; i++) BONES.push(pt([a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6, 0]));
  const NP = {}; for (const q in NODES) NP[q] = pt(NODES[q]);
  const P = { airway: pt([0.55, 5.55, 0.25]), groin: pt(NODES.grL), forearm: pt([1.55, 4.1, 0.1]), hand: pt(SITE.skin.p), throat: pt(SITE.airway.p), nose: pt([0, 7.26, 0.6]), arm: pt(ARM), top: pt([0, 8.0, 0]), feet: pt([0, 0, 0.2]), marrow: pt([-0.44, 2.7, 0.1]), marrow2: pt([0.44, 2.7, 0.1]), thymus: pt([0, 5.98, 0.3]),
    spleen: pt([0.56, 4.85, 0.12]), heart: pt([0.12, 5.3, 0.3]), brain: pt([0, 7.45, 0.2]), lung: pt([0.5, 5.4, 0.25]), tonsil: pt([0.11, 6.92, 0.25]), skin: pt([1.4, 4.75, 0.16]),
    lymph: pt([-1.48, 4.75, 0]), blood: pt([0.4, 1.85, 0.1]), nodes: pt(NODES.axL), node: name => pt(NODES[SITE[name].node]), neck: pt(NODES.neckL), groin: pt(NODES.grL), site: name => pt(SITE[name].p) };
  // which lymph node is that? (for the tasks)
  const nodeAt = p => { let best = '', bd = 0.3; for (const q in NODES) { const d = Math.hypot(NODES[q][0] - p.x, NODES[q][1] - p.y); if (d < bd) { bd = d; best = q; } } return best; };
  return { scene, places, shell, update, reset, P, nodeAt, nodes: NP, bones: BONES };
}
window.IMMBODY = { build };
})();
