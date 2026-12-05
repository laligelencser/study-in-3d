/* The immune model: who is where and what each cell does, with no drawing in it. immune.js draws it, focus-immune.js puts the
   controls on it, and tools/test-immune.js runs it without a browser to check the numbers.

   A slab of skin with a wound, the tissue under it, a blood vessel below and a lymph node to the right. Time is in days.
   Germs (two kinds, 0 and 1) get in through the wound and divide. Three lines of defence answer:
     1. macrophages live in the tissue, eat germs one by one and raise the alarm;
     2. the alarm calls neutrophils out of the blood: many and fast, but each eats only a few germs and dies;
     3. a dendritic cell carries a piece of the germ to the lymph node, the one B cell whose catcher fits it wakes up, copies
        itself for days and its copies make antibodies. Antibodies stick to the germs: a coated germ cannot divide and is eaten
        at once. A few copies stay as memory cells, so the same germ is answered in a day or two the next time.
   A vaccine is pieces of a germ without the germ: the third line learns it, and nothing has to be fought. */
(function (G) {
'use strict';
const GEO = {
  X0: -7, X1: 3, Y0: -1.9, Y1: 2.1, Z: 1.3,                       // the tissue the cells move in
  WOUND: { x: -3.2, y: 2.1, z: 0 }, VACC: { x: 0.9, y: 2.1, z: 0 },
  VY: -2.75, VR: 0.6, VX0: -7.6, VX1: 7.6,                        // the blood vessel runs along x
  LS: { x: 2.3, y: 0.5, z: 0 },                                   // where the lymph vessel leaves the tissue
  NODE: { x: 5.5, y: 0.6, z: 0 }, NR: { x: 1.6, y: 1.35, z: 1.1 },
  DOCK: { x: 4.45, y: 0.6, z: 0.25 }, NEXIT: { x: 5.5, y: -0.95, z: 0 }
};
const ILL = 60, CAP = 150;
const P = {
  enter: 10, divide: 0.5, germSpeed: 1.1,                          // germs let in, days between two divisions (when not crowded)
  macSpeed: 4.2, macSense: 2.6, macEat: 0.4,
  neuRate: 0.8, neuMaxRate: 6, neuMax: 22, neuSpeed: 6, neuEat: 0.2, neuMeals: 2, neuLife: 2.5, alarmHalf: 0.8,
  dcSpeed: 4, dcCarry: 7, dcSense: 4.5,
  find: 0.5, findFast: 0.12, grow: 3.4, growFast: 0.6, clones: 12, abRate: 100, abFast: 120, abMax: 160, patrol: 18, calm: 1,
  abFlow: 30, abSpeed: 9, abLife: 1, pieceLife: 3
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function create(seed) {
  let s = (seed == null ? (Math.random() * 2147483647) | 0 : seed) >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rs = a => (rnd() * 2 - 1) * a;
  let uid = 1;
  const S = { day: 0, alarm: 0, calling: false, credit: 0, waitPick: false, germs: [], pieces: [], macs: [], neus: [], dcs: [], abs: [], lyms: [], resp: [], ep: [], events: [] };
  const emit = (ev, o) => { S.events.push(Object.assign({ ev, day: S.day }, o)); if (S.events.length > 60) S.events.shift(); };
  const count = t => { let n = 0; for (const g of S.germs) if (g.type === t) n++; return n; };

  function reset() {
    S.day = 0; S.alarm = 0; S.calling = false; S.credit = 0;
    S.germs = []; S.pieces = []; S.neus = []; S.abs = []; S.events = []; S.ep = [null, null];
    S.macs = [[-4.6, 0.9, 0.5], [-2.0, 0.5, -0.6], [-5.4, -0.8, -0.3], [-0.7, -0.6, 0.6], [-3.3, -1.0, 0.2]].map(h => ({ id: uid++, kind: 'mac', x: h[0], y: h[1], z: h[2], hx: h[0], hy: h[1], hz: h[2], target: null, meal: null, eat: 0, ate: 0 }));
    S.dcs = [[-1.5, 1.2, 0.4], [-5.1, 0.3, -0.5]].map(h => ({ id: uid++, kind: 'dc', x: h[0], y: h[1], z: h[2], hx: h[0], hy: h[1], hz: h[2], state: 'idle', load: -1, t: 0, target: null }));
    // the lymph node: B cells with four kinds of catcher (only kinds 0 and 1 fit a germ of this model) and a few helper T cells
    const N = GEO.NODE, R = GEO.NR;
    const at = (a, r, z) => ({ x: N.x + Math.cos(a) * R.x * r, y: N.y + Math.sin(a) * R.y * r, z });
    S.lyms = [];
    [2, 0, 3, 1, 2, 3].forEach((type, i) => { const p = at(0.55 + i * 1.047, 0.62, i % 2 ? 0.25 : -0.2); S.lyms.push({ id: uid++, kind: 'B', type, x: p.x, y: p.y, z: p.z, hx: p.x, hy: p.y, hz: p.z, state: 'rest', clone: false }); });
    [0, 1, 2].forEach(i => { const p = at(0.2 + i * 2.09, 0.2, 0.1); S.lyms.push({ id: uid++, kind: 'T', type: -1, x: p.x, y: p.y, z: p.z, hx: p.x, hy: p.y, hz: p.z, state: 'rest', clone: false }); });
    S.resp = [0, 1].map(() => ({ phase: 'idle', t: 0, memory: false, picked: false, calm: 0, credit: 0, patrol: 0, fast: false }));
  }

  // ---- moving
  function go(a, tx, ty, tz, sp, dt) {
    const dx = tx - a.x, dy = ty - a.y, dz = tz - a.z, d = Math.hypot(dx, dy, dz);
    if (d < 1e-6) return 0;
    const m = Math.min(1, (sp * dt) / d); a.x += dx * m; a.y += dy * m; a.z += dz * m;
    return d * (1 - m);
  }
  function wander(a, sp, dt, tau) {
    if (a.wx === undefined || a.wy === undefined || a.wz === undefined || rnd() < dt / tau) { const th = rnd() * 6.283, u = rs(1), r = Math.sqrt(1 - u * u); a.wx = r * Math.cos(th); a.wy = u * 0.8; a.wz = r * Math.sin(th) * 0.6; }
    a.x += a.wx * sp * dt; a.y += a.wy * sp * dt; a.z += a.wz * sp * dt;
  }
  // things of one kind do not sit inside each other: each pair closer than d moves apart a little
  function apart(list, d, k, pad) {
    for (let i = 0; i < list.length; i++) {
      const a = list[i]; if (a.held) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j]; if (b.held) continue;
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, q = dx * dx + dy * dy + dz * dz;
        if (q >= d * d) continue;
        const r = Math.sqrt(q) || 1e-3, m = Math.min(1, k) * (d - r) * 0.5 / r;
        a.x -= dx * m; a.y -= dy * m; a.z -= dz * m; b.x += dx * m; b.y += dy * m; b.z += dz * m;
      }
      keep(a, pad);
    }
  }
  function keep(a, pad) {
    const x0 = GEO.X0 + pad, x1 = GEO.X1 - pad, y0 = GEO.Y0 + pad, y1 = GEO.Y1 - pad, z1 = GEO.Z - pad;
    if (a.x < x0) { a.x = x0; a.wx = Math.abs(a.wx || 0); } else if (a.x > x1) { a.x = x1; a.wx = -Math.abs(a.wx || 0); }
    if (a.y < y0) { a.y = y0; a.wy = Math.abs(a.wy || 0); } else if (a.y > y1) { a.y = y1; a.wy = -Math.abs(a.wy || 0); }
    if (a.z < -z1) { a.z = -z1; a.wz = Math.abs(a.wz || 0); } else if (a.z > z1) { a.z = z1; a.wz = -Math.abs(a.wz || 0); }
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  function centroid(t) {
    let x = 0, n = 0;
    for (const g of S.germs) if (g.type === t || t < 0) { x += g.x; n++; }
    return n ? x / n : GEO.WOUND.x;
  }

  // ---- germs
  function germ(type, x, y, z) { return { id: uid++, kind: 'germ', type, x, y, z, coat: 0, inc: 0, div: P.divide * (0.5 + rnd() * 0.7), held: null, hunter: null, dead: false }; }
  function infect(type, n) {
    const W = GEO.WOUND, had = S.resp[type].memory;
    for (let i = 0; i < (n || P.enter); i++) { const g = germ(type, W.x + rs(0.35), W.y - 0.15 - rnd() * 0.5, W.z + rs(0.5)); g.wx = rs(0.6); g.wy = -1; g.wz = rs(0.4); S.germs.push(g); }
    if (!S.ep[type]) S.ep[type] = { t0: S.day, peak: 0, ill: false, fast: had, ate: false, sample: false, coat: false };
    emit('enter', { type });
  }
  function vaccinate(type) {
    const V = GEO.VACC;
    for (let i = 0; i < 9; i++) S.pieces.push({ id: uid++, kind: 'piece', type, x: V.x + rs(0.5), y: V.y - 0.5 - rnd() * 0.9, z: V.z + rs(0.6), life: P.pieceLife * (0.8 + rnd() * 0.4) });
    emit('vaccine', { type });
  }
  function kill(g) { g.dead = true; const i = S.germs.indexOf(g); if (i >= 0) S.germs.splice(i, 1); }
  function germs(dt) {
    const born = [], room = Math.max(0, 1 - S.germs.length / CAP);          // crowded germs divide more slowly: food runs short
    for (const g of S.germs) {
      if (g.held) continue;
      wander(g, g.coat ? P.germSpeed * 0.3 : P.germSpeed, dt, 0.45); keep(g, 0.2);
      if (g.coat) continue;                                              // a coated germ cannot divide
      g.div -= dt * room;
      if (g.div <= 0) { g.div = P.divide * (0.75 + rnd() * 0.5); if (S.germs.length + born.length < CAP) born.push(germ(g.type, g.x + rs(0.25), g.y + rs(0.25), g.z + rs(0.25))); }
    }
    for (const b of born) S.germs.push(b);
    apart(S.germs, 0.44, 6 * dt, 0.2);
    for (let i = S.pieces.length - 1; i >= 0; i--) { const p = S.pieces[i]; p.life -= dt; wander(p, 0.5, dt, 0.5); keep(p, 0.2); if (p.life <= 0) S.pieces.splice(i, 1); }
  }

  // ---- the eaters. hunt() returns true when a meal has just been finished
  function hunt(c, dt, sp, sense, eatT) {
    if (c.meal) {
      c.eat -= dt; c.meal.x = c.x; c.meal.y = c.y; c.meal.z = c.z;
      if (c.eat <= 0) { const g = c.meal; c.meal = null; kill(g); return true; }
      return false;
    }
    let t = c.target;
    if (t && (t.dead || (t.held && t.held !== c))) t = c.target = null;
    if (!t || rnd() < dt * 5) {
      let best = null, bd = 1e9;
      for (const g of S.germs) {
        if (g.held || (g.hunter && g.hunter !== c && !g.hunter.gone)) continue;
        const d = dist(c, g) / (g.coat ? 3 : 1);                         // a coated germ is found from far away
        if (d < sense && d < bd) { bd = d; best = g; }
      }
      if (best !== t) { if (t && t.hunter === c) t.hunter = null; t = c.target = best; if (t) t.hunter = c; }
    }
    if (!t) return false;
    if (go(c, t.x, t.y, t.z, sp, dt) < (c.kind === 'mac' ? 0.5 : 0.36)) { c.meal = t; t.held = c; c.target = null; c.easy = t.coat > 0; c.eat = c.easy ? eatT * 0.15 : eatT; }
    return false;
  }
  function eaters(dt) {
    for (const m of S.macs) {
      if (hunt(m, dt, P.macSpeed, P.macSense, P.macEat)) { m.ate++; S.alarm = Math.min(14, S.alarm + 1); mark('ate', 'eat', { cell: m.id }); }
      else if (!m.meal && !m.target) { go(m, m.hx, m.hy, m.hz, 0.8, dt); wander(m, 0.25, dt, 0.6); keep(m, 0.5); }
    }
    apart(S.macs, 1.0, 4 * dt, 0.5);
    // the alarm fades; while it is loud, neutrophils squeeze out of the vessel under the germs
    S.alarm *= Math.pow(0.5, dt / P.alarmHalf);
    if (S.alarm > 1.5 && S.germs.length) {
      S.credit += Math.min(P.neuMaxRate, P.neuRate * S.alarm) * dt;
      while (S.credit >= 1) {
        S.credit--;
        if (S.neus.length >= P.neuMax) continue;
        const x = clamp(centroid(-1) + rs(1.6), GEO.X0 + 0.4, GEO.X1 - 0.4);
        S.neus.push({ id: uid++, kind: 'neu', x, y: GEO.VY + 0.2, z: rs(0.3), state: 'out', t: 0, target: null, meal: null, eat: 0, left: P.neuMeals, life: P.neuLife * (0.8 + rnd() * 0.4) });
        if (!S.calling) { S.calling = true; emit('alarm', {}); }
      }
    } else if (S.alarm < 0.4 && !S.neus.length) S.calling = false;
    for (let i = S.neus.length - 1; i >= 0; i--) {
      const n = S.neus[i];
      if (n.state === 'dead') { n.t += dt; if (n.t > 0.9) { n.gone = true; S.neus.splice(i, 1); } continue; }
      if (n.state === 'out') { n.t += dt; n.y += (GEO.Y0 + 0.25 - n.y) * Math.min(1, dt * 14); if (n.t > 0.12) n.state = 'hunt'; continue; }
      n.life -= dt;
      if (hunt(n, dt, P.neuSpeed, 30, P.neuEat)) { if (!n.easy) n.left--; S.alarm = Math.min(14, S.alarm + 0.25); }   // a coated germ is easy to swallow: it does not wear the cell out
      else if (!n.meal && !n.target) { wander(n, 1.2, dt, 0.3); keep(n, 0.3); }
      if (!n.meal && (n.left <= 0 || n.life <= 0)) { if (n.target && n.target.hunter === n) n.target.hunter = null; n.state = 'dead'; n.t = 0; n.gone = true; }
    }
  }
  function mark(flag, ev, o) {                                           // the first time something happens in an infection
    for (let t = 0; t < 2; t++) { const e = S.ep[t]; if (e && !e[flag]) { e[flag] = true; emit(ev, Object.assign({ type: t }, o)); } }
  }

  // ---- the messenger: a dendritic cell takes a piece of what it finds to the lymph node
  function wanted(t) {
    if (S.resp[t].phase !== 'idle') return false;
    for (const d of S.dcs) if (d.load === t || (d.state === 'fetch' && d.want === t)) return false;
    return true;
  }
  function messengers(dt) {
    for (const d of S.dcs) {
      if (d.state === 'idle') {
        let best = null, bd = P.dcSense;
        for (const list of [S.germs, S.pieces]) for (const g of list) { if (!wanted(g.type)) continue; const k = dist(d, g); if (k < bd) { bd = k; best = g; } }
        if (best) { d.state = 'fetch'; d.target = best; d.want = best.type; }
        else { go(d, d.hx, d.hy, d.hz, 0.8, dt); wander(d, 0.3, dt, 0.6); keep(d, 0.5); }
      } else if (d.state === 'fetch') {
        const g = d.target;
        if (!g || g.dead || (g.kind === 'piece' && g.life <= 0)) { d.state = 'idle'; d.target = null; d.want = -1; continue; }
        if (go(d, g.x, g.y, g.z, P.dcSpeed, dt) < 0.6) { d.load = g.type; d.state = 'carry'; d.leg = 0; d.target = null; d.want = -1; emit('sample', { type: g.type, cell: d.id }); }
      } else if (d.state === 'carry') {
        const to = d.leg ? GEO.DOCK : GEO.LS;
        if (go(d, to.x, to.y, to.z, P.dcCarry, dt) < 0.05) {
          if (!d.leg) d.leg = 1;
          else { d.state = 'show'; d.t = 0; const r = S.resp[d.load]; if (r.phase === 'idle') { r.phase = 'show'; r.t = 0; r.picked = false; r.fast = r.memory; } emit('present', { type: d.load, cell: d.id }); }
        }
      } else if (d.state === 'show') {
        const r = S.resp[d.load];
        if (r.phase !== 'show') { d.t += dt; if (d.t > 0.5) { d.state = 'back'; d.load = -1; d.leg = 0; } }
      } else if (d.state === 'back') {
        const to = d.leg ? { x: d.hx, y: d.hy, z: d.hz } : GEO.LS;
        if (go(d, to.x, to.y, to.z, P.dcCarry, dt) < 0.05) { if (!d.leg) d.leg = 1; else d.state = 'idle'; }
      }
    }
  }

  // ---- the lymph node: the B cell that fits wakes up, copies itself, and its copies make antibodies
  const fitting = t => S.lyms.filter(c => c.kind === 'B' && c.type === t);
  function wake(t) {
    for (const c of fitting(t)) if (c.state === 'rest' || c.state === 'memory') c.state = 'awake';
    const b = fitting(t)[0];
    let best = null, bd = 1e9;
    for (const c of S.lyms) if (c.kind === 'T' && c.state === 'rest') { const d = dist(c, b); if (d < bd) { bd = d; best = c; } }
    if (best) { best.state = 'awake'; best.buddy = b; best.type = t; }
  }
  function clone(t) {
    const all = fitting(t), b = all[(rnd() * all.length) | 0], N = GEO.NODE, R = GEO.NR;
    const c = { id: uid++, kind: 'B', type: t, x: b.x, y: b.y, z: b.z, state: 'clone', clone: true };
    // somewhere near its parent, inside the node
    let far = -1;
    for (let k = 0; k < 24; k++) {
      const th = rnd() * 6.283, u = Math.sqrt(rnd()) * 0.84, hx = N.x + Math.cos(th) * u * R.x, hy = N.y + Math.sin(th) * u * R.y;
      let near = 9;
      for (const o of S.lyms) near = Math.min(near, Math.hypot(o.hx - hx, o.hy - hy));
      near -= Math.hypot(hx - b.x, hy - b.y) * 0.12;                      // other things equal, nearer to its parent
      if (near > far) { far = near; c.hx = hx; c.hy = hy; }
    }
    c.hz = clamp(b.z + rs(0.4), -0.4, 0.6);
    S.lyms.push(c);
  }
  function spawnAb(t, from, state) {
    const a = { id: uid++, kind: 'ab', type: t, x: from.x, y: from.y, z: from.z, state: state || 'out', target: null, life: P.abLife, exitX: 0 };
    S.abs.push(a);
  }
  function respond(dt) {
    for (let t = 0; t < 2; t++) {
      const r = S.resp[t], n = count(t);
      if (r.phase === 'show') {
        if (S.waitPick && !r.picked) continue;                            // a task: the learner finds the B cell that fits
        r.t += dt;
        if (r.picked || r.t >= (r.fast ? P.findFast : P.find)) { r.phase = 'expand'; r.t = 0; wake(t); emit('match', { type: t, fast: r.fast }); }
      } else if (r.phase === 'expand') {
        r.t += dt;
        const D = r.fast ? P.growFast : P.grow, want = Math.min(P.clones, Math.pow(2, Math.floor((4 * r.t) / D)));
        let have = fitting(t).length;
        while (have < want) { clone(t); have++; }
        if (r.t >= D) { r.phase = 'plasma'; r.t = 0; r.calm = 0; r.credit = 0; for (const c of fitting(t)) c.state = 'plasma'; emit('antibodies', { type: t, fast: r.fast }); }
      } else if (r.phase === 'plasma') {
        r.t += dt; r.calm = n ? 0 : r.calm + dt;
        if (n || r.t < 1) r.credit += (r.fast ? P.abFast : P.abRate) * dt;
        const cells = fitting(t);
        while (r.credit >= 1) { r.credit--; if (S.abs.length < P.abMax) spawnAb(t, cells[(rnd() * cells.length) | 0]); }
        if (r.calm >= P.calm && r.t >= 1) {
          // it is over: most copies die, a few stay for years as memory cells
          r.phase = 'idle'; r.memory = true;
          let kept = 0;
          S.lyms = S.lyms.filter(c => { if (c.kind !== 'B' || c.type !== t) return true; if (!c.clone) { c.state = 'memory'; return true; } if (kept < 2) { kept++; c.state = 'memory'; return true; } return false; });
          for (const c of S.lyms) if (c.kind === 'T' && c.type === t) { c.state = 'rest'; c.type = -1; c.buddy = null; }
          emit('memory', { type: t });
        }
      }
      // antibodies left over from the last time still drift in the blood: a few reach the germs at once
      if (r.memory && n && r.phase !== 'plasma') { r.patrol += P.patrol * dt; while (r.patrol >= 1) { r.patrol--; spawnAb(t, { x: GEO.VX1 - 0.4, y: GEO.VY, z: rs(0.2) }, 'flow'); } }
    }
    for (const c of S.lyms) {
      if (c.kind === 'T' && c.buddy) go(c, c.buddy.x - 0.42, c.buddy.y + 0.2, c.buddy.z + 0.1, 2.5, dt);
      else if (c.hx !== undefined) go(c, c.hx, c.hy, c.hz, 1.5, dt);
    }
  }
  function antibodies(dt) {
    const E = GEO.NEXIT;
    for (let i = S.abs.length - 1; i >= 0; i--) {
      const a = S.abs[i];
      if (a.state === 'out') { if (go(a, E.x, E.y, E.z, 12, dt) < 0.05) a.state = 'down'; }
      else if (a.state === 'down') { if (go(a, E.x, GEO.VY, a.z * 0.3, 12, dt) < 0.05) a.state = 'flow'; }
      else if (a.state === 'flow') {
        if (!a.exitX) a.exitX = clamp(centroid(a.type) + rs(1.5), GEO.X0 + 0.5, GEO.X1 - 0.5);
        a.x -= P.abFlow * dt; a.y += (GEO.VY - a.y) * Math.min(1, dt * 20);
        if (a.x <= a.exitX) { a.x = a.exitX; a.state = 'up'; }
      } else if (a.state === 'up') { if (go(a, a.exitX, GEO.Y0 + 0.3, a.z, 8, dt) < 0.05) a.state = 'seek'; }
      else {
        let t = a.target;
        if (t && (t.dead || t.held)) { t.inc = Math.max(0, t.inc - 1); t = a.target = null; }
        if (!t) {
          let bd = 1e9;
          for (const g of S.germs) { if (g.type !== a.type || g.held || g.coat + g.inc >= 1) continue; const d = dist(a, g); if (d < bd) { bd = d; t = g; } }
          if (t) { a.target = t; t.inc++; }
        }
        if (t) {
          if (go(a, t.x, t.y, t.z, P.abSpeed, dt) < 0.3) { t.coat++; t.inc = Math.max(0, t.inc - 1); S.abs.splice(i, 1); const e = S.ep[a.type]; if (e && !e.coat) { e.coat = true; emit('arrive', { type: a.type, germ: t.id }); } }
        } else { a.life -= dt; wander(a, 1.5, dt, 0.3); keep(a, 0.2); if (a.life <= 0) S.abs.splice(i, 1); }
      }
    }
  }

  // ---- one step of time (days)
  function tick(dt) {
    S.day += dt;
    germs(dt); eaters(dt); messengers(dt); respond(dt); antibodies(dt);
    const total = S.germs.length;
    for (let t = 0; t < 2; t++) {
      const e = S.ep[t]; if (!e) continue;
      const n = count(t);
      if (n > e.peak) e.peak = n;
      if (!e.ill && total >= ILL) { e.ill = true; emit('ill', { type: t }); }
      if (!n && S.day - e.t0 > 0.15) { S.ep[t] = null; emit('clear', { type: t, days: S.day - e.t0, peak: e.peak, ill: e.ill, fast: e.fast }); }
    }
  }
  function step(dt) { let left = dt; while (left > 1e-9) { const h = Math.min(left, 0.02); tick(h); left -= h; } }
  // the learner points at a B cell while the messenger shows its piece: true when its catcher fits
  function choose(cell) {
    for (let t = 0; t < 2; t++) { const r = S.resp[t]; if (r.phase === 'show' && !r.picked && cell && cell.kind === 'B' && cell.type === t) { r.picked = true; return true; } }
    return false;
  }
  // a body that has already met a germ (for the tasks)
  function remember(t, on) {
    const r = S.resp[t]; r.memory = !!on; r.phase = 'idle';
    S.lyms = S.lyms.filter(c => !(c.kind === 'B' && c.type === t && c.clone));
    for (const c of fitting(t)) c.state = on ? 'memory' : 'rest';
    if (on) { clone(t); clone(t); for (const c of fitting(t)) c.state = 'memory'; }
  }
  reset();
  return { S, step, reset, infect, vaccinate, choose, remember, count, centroid, rnd };
}
G.IMM = { create, GEO, P, ILL, CAP };
})(typeof window !== 'undefined' ? window : globalThis);
