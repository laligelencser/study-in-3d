// Checks the generated heart: closed mesh, the two blood circuits never meet, valves are the only doors,
// and every blood path stays inside a cavity.   node tools/test-geo.js
require('../src/geo.js');
const HG = globalThis.HG, P = HG.PART;
const names = Object.fromEntries(Object.entries(P).map(([k, v]) => [v, k]));
let fails = 0;
const ok = (c, msg) => { console.log((c ? '  ok   ' : '  FAIL ') + msg); if (!c) fails++; };

const M = HG.create();
for (const [label, fn] of M.stages) { const t = Date.now(); fn(); console.log(`${label}: ${Date.now() - t} ms`); }
const g = M.grid;
console.log(`grid ${g.nx}x${g.ny}x${g.nz} = ${g.n} nodes`);

function meshCheck(name, m) {
  const nv = m.pos.length / 3, nt = m.idx.length / 3;
  const edges = new Map();
  let vol = 0;
  for (let t = 0; t < nt; t++) {
    const a = m.idx[t * 3], b = m.idx[t * 3 + 1], c = m.idx[t * 3 + 2];
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { const key = u < v ? u * 4194304 + v : v * 4194304 + u; edges.set(key, (edges.get(key) || 0) + 1); }
    const p = i => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]];
    const A = p(a), B = p(b), C = p(c);
    vol += (A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6;
  }
  let open = 0, multi = 0;
  for (const n of edges.values()) { if (n === 1) open++; else if (n > 2) multi++; }
  console.log(`${name}: ${nv} verts, ${nt} tris, volume ${vol.toFixed(1)}`);
  ok(open === 0, `${name} has no open edges (${open})`);
  ok(multi < nt * 0.002, `${name} non-manifold edges are rare (${multi})`);
  ok(vol > 0, `${name} faces point outward`);
}
meshCheck('wall', M.wall); meshCheck('castR', M.castR); meshCheck('castL', M.castL);

// part census
const count = {};
for (let i = 0; i < M.wall.part.length; i++) count[M.wall.part[i]] = (count[M.wall.part[i]] || 0) + 1;
console.log('parts:', Object.entries(count).map(([k, v]) => `${names[k] || k}:${v}`).join(' '));
for (const p of [P.RA, P.RV, P.LA, P.LV, P.AO, P.PA, P.SVC, P.IVC, P.PV, P.SEPT]) ok((count[p] || 0) > 300, `${names[p]} has surface`);

// flood fill helpers on the grid
const node = (x, y, z) => { const i = Math.round((x - g.x0) / g.h), j = Math.round((y - g.y0) / g.h), k = Math.round((z - g.z0) / g.h); return i + g.nx * (j + g.ny * k); };
function flood(F, start, blocked) {
  const seen = new Uint8Array(g.n), q = [start];
  if (!(F[start] < 0)) return seen;
  seen[start] = 1;
  const nb = [1, -1, g.nx, -g.nx, g.nx * g.ny, -g.nx * g.ny];
  while (q.length) {
    const o = q.pop();
    for (const d of nb) { const n = o + d; if (n < 0 || n >= g.n || seen[n] || !(F[n] < 0) || (blocked && blocked[n])) continue; seen[n] = 1; q.push(n); }
  }
  return seen;
}
function discBlock(valves) {
  const b = new Uint8Array(g.n);
  for (const v of valves) {
    const R = v.R * 1.08 + 0.12;
    for (let k = 0; k < g.nz; k++) for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
      const x = g.x0 + i * g.h - v.c[0], y = g.y0 + j * g.h - v.c[1], z = g.z0 + k * g.h - v.c[2];
      const a = x * v.ax[0] + y * v.ax[1] + z * v.ax[2];
      if (Math.abs(a) > 0.12) continue;
      const r2 = x * x + y * y + z * z - a * a;
      if (r2 < R * R) b[i + g.nx * (j + g.ny * k)] = 1;
    }
  }
  return b;
}
const A = M.A, val = Object.fromEntries(A.valves.map(v => [v.part, v]));
const pt = { RA: [-2.5, 2.6, 0.2], RV: [-1.1, -0.9, 1.3], PA: [3.9, 5.1, -0.8], PAr: [-2.6, 4.5, -1.6], SVC: [-2.87, 5.5, -0.03], IVC: [-3.0, -1.0, -1.2],
  LA: [2.3, 2.7, -0.8], LV: [1.6, -1.0, -0.4], AO: [2.85, 4.3, -3.3], AOb: [0.85, 8.2, -1.15], PV1: [4.5, 3.35, -1.3], PV3: [-3.0, 3.28, -2.45] };
const N = Object.fromEntries(Object.entries(pt).map(([k, p]) => [k, node(...p)]));

let mixed = 0;
for (let i = 0; i < g.n; i++) if (M.CR[i] < 0 && M.CL[i] < 0) mixed++;
ok(mixed === 0, `right and left blood spaces never overlap (${mixed})`);
const fr = flood(M.CR, N.RA), fl = flood(M.CL, N.LA);
for (const k of ['RV', 'PA', 'PAr', 'SVC', 'IVC']) ok(fr[N[k]] === 1, `right circuit: RA connects to ${k}`);
for (const k of ['LV', 'AO', 'AOb', 'PV1', 'PV3']) ok(fl[N[k]] === 1, `left circuit: LA connects to ${k}`);
const frT = flood(M.CR, N.RA, discBlock([val[P.TV]]));
ok(frT[N.RV] === 0, 'closed tricuspid valve seals RA from RV');
const frP = flood(M.CR, N.RV, discBlock([val[P.TV], val[P.PUV]]));
ok(frP[N.PA] === 0 && frP[N.RA] === 0, 'closed pulmonary + tricuspid valves seal the RV');
const flM = flood(M.CL, N.LA, discBlock([val[P.MV]]));
ok(flM[N.LV] === 0 && flM[N.AO] === 0, 'closed mitral valve seals LA from LV and aorta');
const flA = flood(M.CL, N.LV, discBlock([val[P.MV], val[P.AOV]]));
ok(flA[N.AO] === 0 && flA[N.LA] === 0, 'closed aortic + mitral valves seal the LV');

// wall thickness around the chambers (ignore the open vessel ends)
let thin = 0, thinEx = null;
for (let k = 0; k < g.nz; k++) for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
  const o = i + g.nx * (j + g.ny * k);
  if (Math.min(M.CR[o], M.CL[o]) < 0 && M.O[o] > -0.1) {
    const x = g.x0 + i * g.h, y = g.y0 + j * g.h, z = g.z0 + k * g.h;
    if (y > -2.2 && y < 2.0 && x > -4.2 && x < 4.6 && !(x < -2.2 && y < -0.3)) { thin++; thinEx = thinEx || [x, y, z]; }
  }
}
ok(thin === 0, `no paper-thin chamber wall (${thin}${thinEx ? ' e.g. ' + thinEx.map(v => v.toFixed(2)) : ''})`);

// blood paths stay inside their cavity
for (const path of A.paths) {
  const F = path.side === 'R' ? M.CR : M.CL;
  let worst = -9, at = null, total = 0, out = 0;
  for (let s = 0; s < path.pts.length - 1; s++) for (let t = 0; t < 10; t++) {
    const a = path.pts[s], b = path.pts[s + 1], u = t / 10;
    const p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    const d = F[node(...p)]; total++;
    if (d > -0.05) out++;
    if (d > worst) { worst = d; at = p; }
  }
  ok(out <= 2, `path ${path.name} stays in blood (${out}/${total} outside, worst ${worst.toFixed(2)} at ${at.map(v => v.toFixed(2))})`);
}

// valve openings match the flap size
for (const v of A.valves) {
  const F = v.part === P.TV || v.part === P.PUV ? M.CR : M.CL;
  const ax = v.ax, u = HG.util.norm(Math.abs(ax[0]) < 0.8 ? [0, ax[2], -ax[1]] : [-ax[2], 0, ax[0]]);
  const w = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
  let rmin = 9, rmax = 0;
  for (let a = 0; a < 16; a++) {
    const c = Math.cos(a * Math.PI / 8), s = Math.sin(a * Math.PI / 8); let r = 0;
    while (r < 2 && F[node(v.c[0] + (u[0] * c + w[0] * s) * r, v.c[1] + (u[1] * c + w[1] * s) * r, v.c[2] + (u[2] * c + w[2] * s) * r)] < 0) r += 0.03;
    rmin = Math.min(rmin, r); rmax = Math.max(rmax, r);
  }
  ok(rmax <= v.R * 1.08 + 0.08 && rmin > v.R * 0.7, `${names[v.part]} opening radius ${rmin.toFixed(2)}..${rmax.toFixed(2)} fits flap radius ${v.R}`);
}

// the body around the heart
{
  const t = Date.now(), D = HG.body(M);
  console.log('body: ' + (Date.now() - t) + ' ms');
  meshCheck('figure', D.figure); meshCheck('lung R', D.lungs[0]); meshCheck('lung L', D.lungs[1]);
  for (const [name, m] of [['lung R', D.lungs[0]], ['lung L', D.lungs[1]]]) {
    let near = 9;
    for (let i = 0; i < m.pos.length; i += 3) near = Math.min(near, M.outerAt(m.pos[i], m.pos[i + 1], m.pos[i + 2]));
    ok(near > 0.25, name + ' stays clear of the heart (closest ' + near.toFixed(2) + ')');
  }
  const ends = { b1: 'end', b2: 'end', b3: 'end', ao: 'end', rpa: 'end', lpa: 'end', svc: 'start', ivc: 'start', pv1: 'start', pv2: 'start', pv3: 'start', pv4: 'start' };
  const endPts = Object.entries(ends).map(([n, w]) => { const P = A.V[n].P; return w === 'end' ? P[P.length - 1] : P[0]; });
  const isEnd = p => endPts.some(e => Math.hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]) < 1e-6);
  for (const lp of D.loops) {
    ok(isEnd(lp.pts[0]) && isEnd(lp.pts[lp.pts.length - 1]), 'loop ' + lp.name + ' starts and ends on open heart vessels');
    let worst = -9, at = null;
    for (let s = 0; s < lp.pts.length - 1; s++) for (let k = 0; k < 8; k++) {
      const a = lp.pts[s], b = lp.pts[s + 1], u = k / 8, p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
      const d = D.inside(p[0], p[1], p[2]); if (d > worst) { worst = d; at = p; }
    }
    ok(worst < -0.25, 'loop ' + lp.name + ' stays inside the body (shallowest ' + worst.toFixed(2) + ' at ' + at.map(v => v.toFixed(1)) + ')');
  }
}

console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
process.exit(fails ? 1 : 0);
