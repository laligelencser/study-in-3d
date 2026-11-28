/* Heart geometry: anatomy as signed-distance shapes, meshed with surface nets.
   Coordinates: x = viewer's right (the heart owner's LEFT), y = up, z = toward the viewer (front of the chest).
   No dependencies, so the same file runs in the page and in the Node test (tools/test-geo.js). */
(function (root) {
'use strict';

const PART = { RA: 1, RV: 2, LA: 3, LV: 4, AO: 5, PA: 6, SVC: 7, IVC: 8, PV: 9, SEPT: 10, TV: 11, PUV: 12, MV: 13, AOV: 14 };

// ---------- small vector helpers (plain arrays)
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.sqrt(dot(a, a));
const norm = a => mul(a, 1 / len(a));
const along = (a, d, t) => add(a, mul(d, t));
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function smin(a, b, k) {
  const m = a < b ? a : b;
  if (k <= 0) return m;
  const h = k - Math.abs(a - b);
  return h <= 0 ? m : m - (h * h) / (4 * k);
}
function smax(a, b, k) { return -smin(-a, -b, k); }

// ---------- signed-distance primitives, returned as closures f(x, y, z)
function sdEllipsoid(c, r) {
  const cx = c[0], cy = c[1], cz = c[2], ix = 1 / r[0], iy = 1 / r[1], iz = 1 / r[2];
  const mr = Math.min(r[0], r[1], r[2]);
  const f = (x, y, z) => {
    const px = (x - cx) * ix, py = (y - cy) * iy, pz = (z - cz) * iz;
    const k0 = Math.sqrt(px * px + py * py + pz * pz);
    if (k0 < 1e-5) return -mr;
    const qx = px * ix, qy = py * iy, qz = pz * iz;
    const k1 = Math.sqrt(qx * qx + qy * qy + qz * qz);
    return (k0 * (k0 - 1)) / k1;
  };
  f.bb = [cx - r[0], cy - r[1], cz - r[2], cx + r[0], cy + r[1], cz + r[2]];
  return f;
}

function sdRoundCone(a, b, r1, r2) {
  const ax = a[0], ay = a[1], az = a[2];
  const bax = b[0] - ax, bay = b[1] - ay, baz = b[2] - az;
  const l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const sgn = rr < 0 ? -1 : rr > 0 ? 1 : 0;
  let f;
  if (a2 <= 1e-9) {
    const big = r1 >= r2 ? [a, r1] : [b, r2];
    f = (x, y, z) => Math.hypot(x - big[0][0], y - big[0][1], z - big[0][2]) - big[1];
  } else {
    f = (x, y, z) => {
      const pax = x - ax, pay = y - ay, paz = z - az;
      const yy = pax * bax + pay * bay + paz * baz, zz = yy - l2;
      const qx = pax * l2 - bax * yy, qy = pay * l2 - bay * yy, qz = paz * l2 - baz * yy;
      const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2;
      const k = sgn * rr * rr * x2;
      if ((zz < 0 ? -1 : 1) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
      if ((yy < 0 ? -1 : 1) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
      return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
    };
  }
  f.bb = [
    Math.min(a[0] - r1, b[0] - r2), Math.min(a[1] - r1, b[1] - r2), Math.min(a[2] - r1, b[2] - r2),
    Math.max(a[0] + r1, b[0] + r2), Math.max(a[1] + r1, b[1] + r2), Math.max(a[2] + r1, b[2] + r2)
  ];
  return f;
}

// Catmull-Rom centreline through control points, with a radius per point.
function spline(P, R, per) {
  const n = P.length, pts = [], rads = [];
  const Rs = Array.isArray(R) ? R : P.map(() => R);
  const get = i => (i < 0 ? sub(mul(P[0], 2), P[1]) : i >= n ? sub(mul(P[n - 1], 2), P[n - 2]) : P[i]);
  for (let i = 0; i < n - 1; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t, q = [0, 0, 0];
      for (let c = 0; c < 3; c++) {
        q[c] = 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3);
      }
      pts.push(q); rads.push(Rs[i] + (Rs[i + 1] - Rs[i]) * t);
    }
  }
  pts.push(P[n - 1].slice()); rads.push(Rs[n - 1]);
  return { pts, rads };
}

// A tube along a spline. dr shrinks the radius (for the lumen). caps: {start, end} cut the end flat (an open vessel).
function tubeFn(sp, dr, caps) {
  const segs = [], n = sp.pts.length;
  let maxR = 0;
  for (let i = 0; i < n - 1; i++) segs.push(sdRoundCone(sp.pts[i], sp.pts[i + 1], sp.rads[i] + dr, sp.rads[i + 1] + dr));
  for (let i = 0; i < n; i++) maxR = Math.max(maxR, sp.rads[i] + dr);
  const ns = segs.length;
  const s0 = sp.pts[0], sT = norm(sub(sp.pts[0], sp.pts[1]));
  const e0 = sp.pts[n - 1], eT = norm(sub(sp.pts[n - 1], sp.pts[n - 2]));
  const cs = !!(caps && caps.start), ce = !!(caps && caps.end);
  // the flat cut only acts near its own end, so it cannot slice another stretch of the same vessel
  const rs = Math.pow(2.5 * (sp.rads[0] + dr), 2), re = Math.pow(2.5 * (sp.rads[n - 1] + dr), 2);
  const f = (x, y, z) => {
    let d = 1e9;
    for (let i = 0; i < ns; i++) { const s = segs[i](x, y, z); if (s < d) d = s; }
    if (cs) {
      const ux = x - s0[0], uy = y - s0[1], uz = z - s0[2];
      if (ux * ux + uy * uy + uz * uz < rs) { const e = ux * sT[0] + uy * sT[1] + uz * sT[2]; if (e > d) d = e; }
    }
    if (ce) {
      const ux = x - e0[0], uy = y - e0[1], uz = z - e0[2];
      if (ux * ux + uy * uy + uz * uz < re) { const e = ux * eT[0] + uy * eT[1] + uz * eT[2]; if (e > d) d = e; }
    }
    return d;
  };
  const bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const p of sp.pts) for (let c = 0; c < 3; c++) { bb[c] = Math.min(bb[c], p[c] - maxR); bb[c + 3] = Math.max(bb[c + 3], p[c] + maxR); }
  f.bb = bb;
  return f;
}

function unionBB(list) {
  const bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const f of list) for (let c = 0; c < 3; c++) { bb[c] = Math.min(bb[c], f.bb[c]); bb[c + 3] = Math.max(bb[c + 3], f.bb[c + 3]); }
  return bb;
}
// min of several shapes, skipped quickly when the point is far outside their box
function group(list, pad) {
  const bb = unionBB(list), n = list.length;
  const x0 = bb[0] - pad, y0 = bb[1] - pad, z0 = bb[2] - pad, x1 = bb[3] + pad, y1 = bb[4] + pad, z1 = bb[5] + pad;
  const f = (x, y, z) => {
    if (x < x0 || x > x1 || y < y0 || y > y1 || z < z0 || z > z1) return 99;
    let d = 1e9;
    for (let i = 0; i < n; i++) { const s = list[i](x, y, z); if (s < d) d = s; }
    return d;
  };
  f.bb = bb;
  return f;
}
function withBB(f, bb) { f.bb = bb; return f; }

// ---------- the anatomy
function anatomy() {
  // ventricles: two egg shapes, the left one bigger and thicker
  const LV0 = [1.1, -0.6, -0.4], LV1 = [2.5, -3.9, 0.3];
  const RV0 = [-1.3, -0.3, 0.9], RV1 = [0.9, -3.1, 1.1];
  const CON0 = [-0.6, 0.5, 1.8], PVC = [0.8, 2.4, 2.3];      // outflow cone of the right ventricle, up to the pulmonary valve
  const RAc = [-2.5, 2.4, 0.2], RAr = [1.9, 2.0, 1.8];
  const LAc = [2.2, 2.6, -0.8], LAr = [2.1, 1.6, 1.7];
  const T_LV = 0.95, T_RV = 0.45, T_AT = 0.3;

  // directions from each ventricle up to its inflow valve (T, M) and to the aortic valve (A)
  const dirT = norm(sub([-2.9, 2.3, 0.1], RV0)), dirM = norm([1.7, 2.5, -0.7]), dirA = norm(sub([-0.4, 2.0, 0.4], LV0));
  const Tc = along(RV0, dirT, 1.7), Mc = along(LV0, dirM, 1.9), Av = along(LV0, dirA, 2.5);

  const coneLV = sdRoundCone(LV0, LV1, 2.55, 1.15);
  const coneRV = sdRoundCone(RV0, RV1, 2.2, 1.0);
  const coneCon = sdRoundCone(CON0, PVC, 1.5, 1.0);
  const ellRA = sdEllipsoid(RAc, RAr), ellLA = sdEllipsoid(LAc, LAr);
  const aurR = sdEllipsoid([-1.45, 3.4, 1.35], [1.05, 0.7, 0.65]);
  const aurL = sdEllipsoid([3.55, 3.3, 0.45], [0.95, 0.65, 0.7]);

  const V = {};
  function vessel(name, P, R, wall, caps) {
    const sp = spline(P, R, 5);
    V[name] = { outer: tubeFn(sp, 0, caps), lumen: tubeFn(sp, -wall, null), sp, P };
  }
  const AO_P = [along(LV0, dirA, 1.9), Av, [-0.45, 3.2, 0.5], [-0.6, 5.0, 0.35], [0.1, 6.6, -0.5], [1.4, 6.95, -1.6], [2.5, 6.0, -2.7], [2.85, 4.3, -3.3], [2.9, 2.7, -3.5]];
  vessel('ao', AO_P, [1, 1, 1, 0.98, 0.95, 0.92, 0.88, 0.85, 0.85], 0.22, { end: true });
  vessel('b1', [[0.1, 6.6, -0.5], [-0.1, 7.9, -0.45], [-0.35, 9.2, -0.4]], 0.5, 0.17, { end: true });
  vessel('b2', [[0.75, 6.9, -1.05], [0.85, 8.2, -1.15], [0.9, 9.4, -1.2]], 0.42, 0.17, { end: true });
  vessel('b3', [[1.4, 6.95, -1.6], [1.75, 8.1, -1.85], [2.0, 9.2, -2.0]], 0.42, 0.17, { end: true });
  const PT_P = [along(PVC, norm(sub(CON0, PVC)), 0.5), PVC, [1.25, 3.6, 1.7], [1.5, 4.75, 0.5]];
  vessel('pt', PT_P, [1.0, 0.97, 0.93, 0.9], 0.2, null);
  vessel('rpa', [[1.5, 4.75, 0.5], [0.5, 4.75, -0.9], [-0.8, 4.65, -1.55], [-2.6, 4.5, -1.6], [-4.4, 4.4, -1.4]], [0.7, 0.62, 0.62, 0.62, 0.62], 0.18, { end: true });
  vessel('lpa', [[1.5, 4.75, 0.5], [2.7, 5.05, -0.2], [3.9, 5.1, -0.8], [5.1, 5.05, -1.1]], [0.7, 0.62, 0.62, 0.62], 0.18, { end: true });
  vessel('svc', [[-2.9, 7.8, -0.1], [-2.87, 5.5, -0.03], [-2.75, 3.7, 0.1], [-2.6, 3.0, 0.15]], 0.75, 0.2, { start: true });
  vessel('ivc', [[-3.0, -2.8, -1.4], [-3.0, -1.0, -1.2], [-2.8, 0.9, -0.5], [-2.7, 1.5, -0.2]], 0.8, 0.2, { start: true });
  vessel('pv1', [[5.2, 3.5, -1.5], [3.9, 3.2, -1.1], [3.3, 3.05, -1.0]], 0.47, 0.17, { start: true });
  vessel('pv2', [[5.2, 2.0, -1.9], [3.9, 2.2, -1.3], [3.3, 2.3, -1.1]], 0.47, 0.17, { start: true });
  vessel('pv3', [[-4.6, 3.3, -2.5], [-1.5, 3.25, -2.4], [0.7, 3.1, -1.6], [1.3, 3.0, -1.3]], 0.47, 0.17, { start: true });
  vessel('pv4', [[-4.6, 2.0, -2.7], [-1.5, 2.0, -2.6], [0.7, 2.1, -1.8], [1.3, 2.2, -1.4]], 0.47, 0.17, { start: true });

  // fibrous rings that carry the two inflow valves, so the wall stays thick around their openings
  const ringM = sdRoundCone(along(LV0, dirM, 1.2), along(LV0, dirM, 2.8), 1.1, 1.1);
  const ringT = sdRoundCone(along(RV0, dirT, 1.3), along(RV0, dirT, 2.7), 1.25, 1.25);
  // outer hull, as smooth-unioned shapes: [shape, blend]
  const outer = [
    [coneLV, 0], [coneRV, 0.45], [coneCon, 0.4], [ellRA, 0.45], [ellLA, 0.45], [aurR, 0.3], [aurL, 0.3], [ringM, 0.35], [ringT, 0.35],
    [V.ao.outer, 0.3], [V.b1.outer, 0.12], [V.b2.outer, 0.12], [V.b3.outer, 0.12],
    [V.pt.outer, 0.3], [V.rpa.outer, 0.15], [V.lpa.outer, 0.15],
    [V.svc.outer, 0.25], [V.ivc.outer, 0.25],
    [V.pv1.outer, 0.2], [V.pv2.outer, 0.2], [V.pv3.outer, 0.2], [V.pv4.outer, 0.2]
  ];

  // outer groups, used to decide which named part a point belongs to
  const G = {};
  G[PART.RA] = group([ellRA, aurR], 1.5);
  G[PART.RV] = group([coneRV, coneCon], 1.5);
  G[PART.LA] = group([ellLA, aurL], 1.5);
  G[PART.LV] = group([coneLV], 1.5);
  G[PART.AO] = group([V.ao.outer, V.b1.outer, V.b2.outer, V.b3.outer], 1.5);
  G[PART.PA] = group([V.pt.outer, V.rpa.outer, V.lpa.outer], 1.5);
  G[PART.SVC] = group([V.svc.outer], 1.5);
  G[PART.IVC] = group([V.ivc.outer], 1.5);
  G[PART.PV] = group([V.pv1.outer, V.pv2.outer, V.pv3.outer, V.pv4.outer], 1.5);

  // cavities (blood spaces)
  const cLV = withBB((x, y, z) => coneLV(x, y, z) + T_LV, coneLV.bb);
  const lvot = sdRoundCone(along(LV0, dirA, 1.0), Av, 0.65, 0.65);            // outflow tract: left ventricle -> aortic valve
  const neckM = sdRoundCone(along(LV0, dirM, 1.2), along(LV0, dirM, 2.8), 0.7, 0.7);
  const neckT = sdRoundCone(along(RV0, dirT, 1.3), along(RV0, dirT, 2.7), 0.85, 0.85);
  const aoL = group([V.ao.lumen, V.b1.lumen, V.b2.lumen, V.b3.lumen], 1.5);
  const cRVmain = withBB((x, y, z) => smax(coneRV(x, y, z) + T_RV, -coneLV(x, y, z), 0.25), coneRV.bb);
  const conRaw = sdRoundCone(CON0, PVC, 1.05, 0.74);
  const cCon = withBB((x, y, z) => Math.max(conRaw(x, y, z), -coneLV(x, y, z)), conRaw.bb);
  const paL = group([V.pt.lumen, V.rpa.lumen, V.lpa.lumen], 1.5);
  const cRA = withBB((x, y, z) => ellRA(x, y, z) + T_AT, ellRA.bb);
  const cLA = withBB((x, y, z) => ellLA(x, y, z) + T_AT, ellLA.bb);
  const pvL = group([V.pv1.lumen, V.pv2.lumen, V.pv3.lumen, V.pv4.lumen], 1.5);

  const VLf = (x, y, z) => Math.min(cLV(x, y, z), lvot(x, y, z), aoL(x, y, z));
  const VRf = (x, y, z) => Math.min(cRVmain(x, y, z), cCon(x, y, z), paL(x, y, z));
  const neckMx = withBB((x, y, z) => Math.max(neckM(x, y, z), 0.15 - Math.min(lvot(x, y, z), aoL(x, y, z))), neckM.bb);

  // valves: centre, flow direction, opening radius, number of flaps
  const aoT = norm(sub(AO_P[2], AO_P[0])), ptT = norm(sub(PT_P[2], PT_P[0]));
  const valves = [
    { part: PART.TV, c: Tc, ax: mul(dirT, -1), R: 0.85, n: 3, open: 1.15 },
    { part: PART.MV, c: Mc, ax: mul(dirM, -1), R: 0.7, n: 2, open: 1.15 },
    { part: PART.AOV, c: along(Av, aoT, 0.3), ax: aoT, R: 0.78, n: 3, open: 1.35 },
    { part: PART.PUV, c: along(PVC, ptT, 0.25), ax: ptT, R: 0.74, n: 3, open: 1.35 }
  ];

  // blood paths (centrelines through the cavities)
  const RVp = [along(RV0, dirT, 2.3), Tc, [-1.6, 0.2, 0.9], [-1.1, -1.3, 1.4], [-0.5, -1.9, 1.7], [-0.3, -0.6, 2.0], [0.1, 1.2, 2.05], PVC, [1.25, 3.6, 1.7], [1.5, 4.75, 0.5]];
  const svcIn = [[-2.9, 7.7, -0.1], [-2.87, 5.5, -0.03], [-2.75, 3.7, 0.1], [-2.5, 2.7, 0.2]];
  const ivcIn = [[-3.0, -2.7, -1.4], [-3.0, -1.0, -1.2], [-2.8, 0.9, -0.5], [-2.6, 1.9, 0.0]];
  const rpaOut = [[0.5, 4.75, -0.9], [-0.8, 4.65, -1.55], [-2.6, 4.5, -1.6], [-4.3, 4.4, -1.4]];
  const lpaOut = [[2.7, 5.05, -0.2], [3.9, 5.1, -0.8], [5.0, 5.05, -1.1]];
  const LVp = [along(LV0, dirM, 2.4), Mc, [1.6, -0.2, -0.6], [1.9, -1.9, -0.2], [1.2, -1.5, -0.15], [0.8, -0.1, -0.2], along(LV0, dirA, 1.7), Av, [-0.45, 3.2, 0.5], [-0.6, 5.0, 0.35], [0.1, 6.6, -0.5]];
  const pv1In = [[5.1, 3.5, -1.5], [3.9, 3.2, -1.1], [2.7, 2.8, -0.9]];
  const pv2In = [[5.1, 2.0, -1.9], [3.9, 2.2, -1.3], [2.7, 2.4, -0.95]];
  const pv3In = [[-4.5, 3.3, -2.5], [-1.5, 3.25, -2.4], [0.7, 3.1, -1.6], [1.9, 2.8, -1.0]];
  const pv4In = [[-4.5, 2.0, -2.7], [-1.5, 2.0, -2.6], [0.7, 2.1, -1.8], [1.9, 2.4, -1.0]];
  const descOut = [[1.4, 6.95, -1.6], [2.5, 6.0, -2.7], [2.85, 4.3, -3.3], [2.9, 2.85, -3.5]];
  const b1Out = [[-0.1, 7.9, -0.45], [-0.35, 9.1, -0.4]];
  const b2Out = [[0.75, 6.9, -1.05], [0.85, 8.2, -1.15], [0.9, 9.3, -1.2]];
  const b3Out = [[1.4, 6.95, -1.6], [1.75, 8.1, -1.85], [2.0, 9.1, -2.0]];
  const paths = [
    { name: 'svc-rpa', side: 'R', pts: [...svcIn, ...RVp, ...rpaOut] },
    { name: 'svc-lpa', side: 'R', pts: [...svcIn, ...RVp, ...lpaOut] },
    { name: 'ivc-rpa', side: 'R', pts: [...ivcIn, ...RVp, ...rpaOut] },
    { name: 'ivc-lpa', side: 'R', pts: [...ivcIn, ...RVp, ...lpaOut] },
    { name: 'pv1-desc', side: 'L', pts: [...pv1In, ...LVp, ...descOut] },
    { name: 'pv2-desc', side: 'L', pts: [...pv2In, ...LVp, ...descOut] },
    { name: 'pv3-desc', side: 'L', pts: [...pv3In, ...LVp, ...descOut] },
    { name: 'pv4-b1', side: 'L', pts: [...pv4In, ...LVp, ...b1Out] },
    { name: 'pv1-b2', side: 'L', pts: [...pv1In, ...LVp, ...b2Out] },
    { name: 'pv3-b3', side: 'L', pts: [...pv3In, ...LVp, ...b3Out] }
  ];

  const apex = [2.9, -5.0, 0.5], VC = [0.75, 0.6, -0.3];
  return {
    LV0, LV1, RV0, RV1, CON0, RAc, LAc, Tc, Mc, Av, PVC, T_LV, T_RV,
    coneLV, coneRV, coneCon, ellRA, ellLA, outer, G, V,
    cLV, lvot, neckM, neckMx, neckT, aoL, cRVmain, cCon, paL, cRA, cLA, pvL, VLf, VRf,
    valves, paths,
    deform: { VC, VAx: norm(sub(apex, VC)), RAC: RAc, LAC: LAc },
    // where labels point: outer = [centre, direction to look from]; inner = a point inside the cavity
    anchors: {
      [PART.RA]: { outer: [[[-2.6, 2.4, 0.2], [-0.5, 0.1, 0.85]], [[-2.6, 2.4, 0.2], [-0.6, 0, -0.8]]], inner: [-2.5, 2.3, 0.2], r: 1.4 },
      [PART.RV]: { outer: [[[-0.8, -1.2, 1.2], [-0.2, -0.1, 1]], [[-0.8, -1.2, 1.2], [-0.9, -0.4, 0.2]]], inner: [-1.1, -0.9, 1.3], r: 1.3 },
      [PART.LA]: { outer: [[[2.9, 2.5, -0.8], [0.9, 0.0, 0.45]], [[2.4, 2.6, -0.9], [0.2, 0, -1]]], inner: [2.3, 2.6, -0.8], r: 1.3 },
      [PART.LV]: { outer: [[[1.9, -2.2, -0.2], [0.35, -0.1, 1]], [[1.9, -2.2, -0.2], [0.2, -0.1, -1]]], inner: [1.6, -1.0, -0.4], r: 1.4 },
      [PART.AO]: { outer: [[[-0.55, 4.5, 0.4], [-0.2, 0, 1]], [[0.75, 6.9, -1.05], [0.1, 0.5, 0.85]], [[2.8, 4.6, -3.2], [0.2, 0, -1]]], inner: [-0.55, 4.5, 0.4], r: 0.78 },
      [PART.PA]: { outer: [[[1.2, 3.5, 1.75], [0.35, 0, 1]], [[3.9, 5.1, -0.8], [0.2, 0.4, 0.9]], [[-3.4, 4.45, -1.5], [0, 0.2, -1]]] },
      [PART.SVC]: { outer: [[[-2.88, 6.4, -0.05], [-0.3, 0, 1]], [[-2.88, 6.4, -0.05], [-0.3, 0, -1]]], inner: [-2.88, 6.2, -0.05], r: 0.55 },
      [PART.IVC]: { outer: [[[-3.0, -1.9, -1.3], [-0.5, 0, 0.85]], [[-3.0, -1.9, -1.3], [-0.3, 0, -1]]] },
      [PART.PV]: { outer: [[[4.6, 3.37, -1.3], [0.2, 0.3, 1]], [[4.6, 2.1, -1.75], [0.1, 0, -1]], [[-3.4, 3.3, -2.45], [0, 0.1, -1]]] },
      [PART.SEPT]: { inner: [0.45, -1.7, 0.5], r: 1.2, zmin: -0.6, zmax: 0.9 },
      [PART.TV]: { inner: Tc, r: 0.85 },
      [PART.MV]: { inner: Mc, r: 0.7 },
      [PART.AOV]: { inner: along(Av, aoT, 0.3), r: 0.78 },
      [PART.PUV]: { inner: along(PVC, ptT, 0.25), r: 0.74 }
    }
  };
}

// ---------- grid fields
function makeGrid(min, max, h) {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1;
  return { x0: min[0], y0: min[1], z0: min[2], h, nx, ny, nz, n: nx * ny * nz };
}
function field(g, v) { const f = new Float32Array(g.n); f.fill(v); return f; }
function raster(g, F, fn, k, margin) {
  const bb = fn.bb, h = g.h;
  const i0 = Math.max(0, Math.floor((bb[0] - margin - g.x0) / h)), i1 = Math.min(g.nx - 1, Math.ceil((bb[3] + margin - g.x0) / h));
  const j0 = Math.max(0, Math.floor((bb[1] - margin - g.y0) / h)), j1 = Math.min(g.ny - 1, Math.ceil((bb[4] + margin - g.y0) / h));
  const k0 = Math.max(0, Math.floor((bb[2] - margin - g.z0) / h)), k1 = Math.min(g.nz - 1, Math.ceil((bb[5] + margin - g.z0) / h));
  for (let kk = k0; kk <= k1; kk++) {
    const z = g.z0 + kk * h;
    for (let j = j0; j <= j1; j++) {
      const y = g.y0 + j * h, base = g.nx * (j + g.ny * kk);
      for (let i = i0; i <= i1; i++) {
        const d = fn(g.x0 + i * h, y, z), o = base + i;
        F[o] = smin(F[o], d, k);
      }
    }
  }
}
function sample(g, F, x, y, z) {
  const fx = clamp((x - g.x0) / g.h, 0, g.nx - 1.001), fy = clamp((y - g.y0) / g.h, 0, g.ny - 1.001), fz = clamp((z - g.z0) / g.h, 0, g.nz - 1.001);
  const i = fx | 0, j = fy | 0, k = fz | 0, tx = fx - i, ty = fy - j, tz = fz - k;
  const nx = g.nx, nxy = g.nx * g.ny, o = i + nx * j + nxy * k;
  const a = F[o] + (F[o + 1] - F[o]) * tx, b = F[o + nx] + (F[o + nx + 1] - F[o + nx]) * tx;
  const c = F[o + nxy] + (F[o + nxy + 1] - F[o + nxy]) * tx, d = F[o + nxy + nx] + (F[o + nxy + nx + 1] - F[o + nxy + nx]) * tx;
  const e = a + (b - a) * ty, f = c + (d - c) * ty;
  return e + (f - e) * tz;
}

// ---------- surface nets: one vertex per surface cell, one quad per sign-changing grid edge
function surfaceNets(g, F) {
  const nx = g.nx, ny = g.ny, nz = g.nz, nxy = nx * ny, h = g.h;
  const cx = nx - 1, cy = ny - 1, cz = nz - 1;
  const cell = new Int32Array(cx * cy * cz).fill(-1);
  const pos = [];
  const CO = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1];
  const EA = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3], EB = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7];
  const v = new Float64Array(8);
  let nv = 0;
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) {
    let o = nx * (j + ny * k);
    for (let i = 0; i < cx; i++, o++) {
      let mask = 0;
      for (let c = 0; c < 8; c++) { v[c] = F[o + CO[c]]; if (v[c] < 0) mask |= 1 << c; }
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, cnt = 0;
      for (let e = 0; e < 12; e++) {
        const a = EA[e], b = EB[e], va = v[a], vb = v[b];
        if ((va < 0) === (vb < 0)) continue;
        const t = va / (va - vb);
        const ax = a & 1, ay = (a >> 1) & 1, az = (a >> 2) & 1, bx = b & 1, by = (b >> 1) & 1, bz = (b >> 2) & 1;
        sx += ax + (bx - ax) * t; sy += ay + (by - ay) * t; sz += az + (bz - az) * t; cnt++;
      }
      pos.push(g.x0 + (i + sx / cnt) * h, g.y0 + (j + sy / cnt) * h, g.z0 + (k + sz / cnt) * h);
      cell[i + cx * (j + cy * k)] = nv++;
    }
  }
  const idx = [];
  const cidx = (i, j, k) => cell[i + cx * (j + cy * k)];
  function quad(a, b, c, d, flip) {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) { const t = b; b = d; d = t; }
    const d1 = dist2(a, c), d2 = dist2(b, d);
    if (d1 <= d2) idx.push(a, b, c, a, c, d); else idx.push(a, b, d, b, c, d);
  }
  function dist2(a, b) { const x = pos[a * 3] - pos[b * 3], y = pos[a * 3 + 1] - pos[b * 3 + 1], z = pos[a * 3 + 2] - pos[b * 3 + 2]; return x * x + y * y + z * z; }
  for (let k = 1; k < cz; k++) for (let j = 1; j < cy; j++) for (let i = 1; i < cx; i++) {
    const o = i + nx * j + nxy * k, s = F[o] < 0;
    if ((F[o + 1] < 0) !== s) quad(cidx(i, j - 1, k - 1), cidx(i, j, k - 1), cidx(i, j, k), cidx(i, j - 1, k), !s);
    if ((F[o + nx] < 0) !== s) quad(cidx(i - 1, j, k - 1), cidx(i - 1, j, k), cidx(i, j, k), cidx(i, j, k - 1), !s);
    if ((F[o + nxy] < 0) !== s) quad(cidx(i - 1, j - 1, k), cidx(i, j - 1, k), cidx(i, j, k), cidx(i - 1, j, k), !s);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

// ---------- the model
function create(opts) {
  opts = opts || {};
  const A = anatomy();
  const g = makeGrid([-5.3, -5.7, -4.9], [5.9, 10.0, 3.9], opts.h || 0.105);
  const M = { A, PART, grid: g, O: null, CR: null, CL: null, wall: null, castR: null, castL: null };

  const FAR = 9;
  M.cavAt = (x, y, z) => Math.min(sample(g, M.CR, x, y, z), sample(g, M.CL, x, y, z));
  M.sideAt = (x, y, z) => (sample(g, M.CR, x, y, z) < sample(g, M.CL, x, y, z) ? 1 : 2);
  M.outerAt = (x, y, z) => sample(g, M.O, x, y, z);
  M.wallAt = (x, y, z) => Math.max(M.outerAt(x, y, z), -M.cavAt(x, y, z));

  // how strongly a point follows each pumping motion: [ventricles, right atrium, left atrium]
  M.weightsAt = (x, y, z) => {
    const dv = smin(A.coneLV(x, y, z), Math.min(A.coneRV(x, y, z), A.coneCon(x, y, z)), 0.4);
    return [1 - sstep(0, 1.6, dv), 1 - sstep(0, 1.0, A.ellRA(x, y, z)), 1 - sstep(0, 1.0, A.ellLA(x, y, z))];
  };

  // which named part is at this point. lining: 0 = in the wall or on the outside, 1 = right blood space, 2 = left blood space
  const OUT = [PART.RA, PART.RV, PART.LA, PART.LV, PART.AO, PART.PA, PART.SVC, PART.IVC, PART.PV];
  M.partAt = (x, y, z, lining) => {
    let part = 0, best = 1e9;
    if (lining === 1) {
      const vr = A.VRf(x, y, z), ex = 0.3 - vr;
      const c = [
        [PART.RV, Math.min(A.cRVmain(x, y, z), A.cCon(x, y, z), A.neckT(x, y, z))],
        [PART.PA, A.paL(x, y, z)],
        [PART.RA, Math.max(A.cRA(x, y, z), ex)],
        [PART.SVC, Math.max(A.V.svc.lumen(x, y, z), ex)],
        [PART.IVC, Math.max(A.V.ivc.lumen(x, y, z), ex)]
      ];
      for (const [p, d] of c) if (d < best) { best = d; part = p; }
    } else if (lining === 2) {
      const vl = A.VLf(x, y, z), ex = 0.3 - vl;
      const c = [
        [PART.LV, Math.min(A.cLV(x, y, z), A.lvot(x, y, z), A.neckMx(x, y, z))],
        [PART.AO, A.aoL(x, y, z)],
        [PART.LA, Math.max(A.cLA(x, y, z), ex)],
        [PART.PV, Math.max(A.pvL(x, y, z), ex)]
      ];
      for (const [p, d] of c) if (d < best) { best = d; part = p; }
    } else {
      for (const p of OUT) { const d = A.G[p](x, y, z); if (d < best) { best = d; part = p; } }
    }
    if (part === PART.LV || part === PART.RV) {
      // the septum is the slab of wall between the two ventricle cavities
      const lv = A.coneLV(x, y, z), sL = lv + A.T_LV;
      const tR = Math.min(Math.max(A.coneRV(x, y, z) + A.T_RV, -lv), A.cCon(x, y, z));
      if (sL > -0.08 && tR > -0.08 && sL + tR < 1.25) part = PART.SEPT;
    }
    return part;
  };

  function attrs(mesh, isWall) {
    const n = mesh.pos.length / 3;
    const part = new Float32Array(n), w = new Float32Array(n * 3), depth = new Float32Array(n), side = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const x = mesh.pos[i * 3], y = mesh.pos[i * 3 + 1], z = mesh.pos[i * 3 + 2];
      const ww = M.weightsAt(x, y, z);
      w[i * 3] = ww[0]; w[i * 3 + 1] = ww[1]; w[i * 3 + 2] = ww[2];
      if (isWall) {
        const o = M.outerAt(x, y, z), cr = sample(g, M.CR, x, y, z), cl = sample(g, M.CL, x, y, z);
        const lin = o + Math.min(cr, cl) < 0 ? (cr < cl ? 1 : 2) : 0;
        side[i] = lin; depth[i] = clamp(-o / 0.9, 0, 1); part[i] = M.partAt(x, y, z, lin);
      } else { depth[i] = 1; }
    }
    mesh.part = part; mesh.w = w; mesh.depth = depth; mesh.side = side;
    return mesh;
  }

  M.stages = [
    ['Shaping the four chambers', () => {
      M.O = field(g, FAR);
      for (const [f, k] of A.outer) raster(g, M.O, f, k, k + 0.35);
    }],
    ['Hollowing out the blood spaces', () => {
      const n = g.n;
      const VL = field(g, FAR), AL = field(g, FAR), VR = field(g, FAR), AR = field(g, FAR);
      for (const f of [A.cLV, A.lvot, A.V.ao.lumen, A.V.b1.lumen, A.V.b2.lumen, A.V.b3.lumen]) raster(g, VL, f, 0.04, 0.75);
      for (const f of [A.cLA, A.V.pv1.lumen, A.V.pv2.lumen, A.V.pv3.lumen, A.V.pv4.lumen]) raster(g, AL, f, 0.04, 0.5);
      for (const f of [A.cRVmain, A.cCon, A.V.pt.lumen, A.V.rpa.lumen, A.V.lpa.lumen]) raster(g, VR, f, 0.04, 0.75);
      for (const f of [A.cRA, A.V.svc.lumen, A.V.ivc.lumen]) raster(g, AR, f, 0.04, 0.5);
      // atria keep a 0.3 floor above the ventricles; the valve openings are punched through afterwards
      for (let i = 0; i < n; i++) {
        VL[i] = Math.min(VL[i], Math.max(AL[i], 0.3 - VL[i]));
        VR[i] = Math.min(VR[i], Math.max(AR[i], 0.3 - VR[i]));
      }
      raster(g, VL, A.neckMx, 0.06, 0.4);
      raster(g, VR, A.neckT, 0.06, 0.4);
      // left and right blood never meet: keep at least 0.35 of wall between them
      for (let i = 0; i < n; i++) VR[i] = Math.max(VR[i], 0.35 - VL[i]);
      M.CL = VL; M.CR = VR;
    }],
    ['Growing the muscle wall', () => {
      const n = g.n, W = new Float32Array(n);
      for (let i = 0; i < n; i++) W[i] = Math.max(M.O[i], -Math.min(M.CR[i], M.CL[i]));
      M.wall = attrs(surfaceNets(g, W), true);
    }],
    ['Filling it with blood', () => {
      const n = g.n, W = new Float32Array(n);
      for (let i = 0; i < n; i++) W[i] = Math.max(M.CR[i], M.O[i]) + 0.07;
      M.castR = attrs(surfaceNets(g, W), false);
      for (let i = 0; i < n; i++) W[i] = Math.max(M.CL[i], M.O[i]) + 0.07;
      M.castL = attrs(surfaceNets(g, W), false);
    }]
  ];
  return M;
}

// ---------- the rest of the body: a figure, two lungs, and the loops the blood travels outside the heart.
// Same units as the heart (1 unit is a little over 1 cm). Schematic: one artery and one vein per limb.
function body(M) {
  const A = M.A, X0 = -1.2;                        // the heart sits a little to its owner's left of the midline
  const E = (c, r) => sdEllipsoid([c[0] + X0, c[1], c[2]], r);
  const C = (a, b, r1, r2) => sdRoundCone([a[0] + X0, a[1], a[2]], [b[0] + X0, b[1], b[2]], r1, r2);
  const shapes = [
    E([0, 35.5, 0.5], [6.8, 8.6, 7.8]), C([0, 21, -0.8], [0, 29, 0], 4.8, 4.4),                 // head, neck
    C([-12.5, 17, -1], [12.5, 17, -1], 5.6, 5.6),                                                // shoulders
    E([0, 6, -1], [15.2, 16.5, 9.6]), E([0, -3, -1], [14.6, 14, 9.4]), E([0, -17, -0.8], [13.2, 15, 8.8]), E([0, -35, -1], [14.6, 9.5, 9])   // chest, belly, hips
  ];
  for (const s of [-1, 1]) {
    shapes.push(C([s * 17.5, 16, -1], [s * 20, -6, -0.2], 4.4, 3.6), C([s * 20, -6, -0.2], [s * 21.5, -28, 1.8], 3.5, 2.6), E([s * 22.1, -34.5, 2.5], [2.3, 5.2, 3.4]));   // arm, hand
    shapes.push(C([s * 7.5, -40, -1], [s * 7.5, -78, -0.6], 7.2, 4.7), C([s * 7.5, -78, -0.6], [s * 7.5, -109, -1], 4.5, 2.9), E([s * 7.5, -113.5, 2.6], [3.3, 2.6, 6.6]));   // leg, foot
  }
  const g = makeGrid([-30, -121, -13], [28, 47, 13], 0.9), F = field(g, 9);
  for (const f of shapes) raster(g, F, f, 2.4, 4.4);
  const figure = surfaceNets(g, F);

  // lungs wrap around the heart: keep them clear of every heart surface
  function lung(c, r) {
    const e = sdEllipsoid(c, r), h = 0.45;
    const lg = makeGrid([c[0] - r[0] - 1, c[1] - r[1] - 1, c[2] - r[2] - 1], [c[0] + r[0] + 1, c[1] + r[1] + 1, c[2] + r[2] + 1], h), LF = field(lg, 9);
    raster(lg, LF, withBB((x, y, z) => Math.max(e(x, y, z), 1.2 - M.outerAt(x, y, z)), e.bb), 0, 1);
    return surfaceNets(lg, LF);
  }
  const lungs = [lung([-9.4, 4.5, -1.5], [5.4, 11, 7.2]), lung([7.4, 4.8, -1.5], [5.0, 10.5, 7.2])];

  // loops: out of the heart along an artery, through the finest vessels (turn), back along a vein
  const last = n => A.V[n].P[A.V[n].P.length - 1], first = n => A.V[n].P[0];
  const svc = first('svc'), ivc = first('ivc'), ao = last('ao');
  const mir = p => [2 * X0 - p[0], p[1], p[2]];
  const armOut = [[-9, 15.6, -1.4], [-17.4, 15.2, -1.2], [-20.4, 4, -0.6], [-20.6, -6, 0], [-22.0, -28, 1.8], [-22.6, -34.5, 2.4]];
  const armTurn = [-23.4, -36.3, 2.6];
  const armBack = [[-24.2, -34.5, 2.4], [-23.6, -28, 2.0], [-22.2, -6, 0.6], [-21.9, 4, 0], [-19, 16.6, -0.3]];
  const legOut = [[-5.5, -42, -3], [-8.2, -58, -1.2], [-8.2, -80, -0.8], [-8.3, -106, -1], [-8.4, -112.5, 1.5]];
  const legTurn = [-8.8, -113.5, 4];
  const legBack = [[-9.5, -112.6, 2.2], [-9.5, -108.5, -0.3], [-9.5, -106, -0.6], [-9.4, -80, 0.4], [-9.3, -58, 0], [-6.8, -42, -2]];
  const trunkDown = [[2.2, -6, -4.6], [0.2, -20, -5.2], [-0.8, -34, -4.8]], trunkUp = [[-2.6, -34, -4], [-3.2, -20, -4.4], [-3.2, -8, -3]];
  const loops = [
    { name: 'head', kind: 'body', r0: 0.42, r1: 0.75, turn: [-1.2, 38.5, 0.5],
      pts: [last('b2'), [0.6, 14, -1.5], [0.3, 22, -1.0], [0.6, 29, -0.5], [1.5, 35, 0.5], [-1.2, 38.5, 0.5], [-3.9, 35, 0.5], [-3.6, 29, 0], [-3.3, 22, 0], [-3.1, 14, 0], svc] },
    { name: 'armR', kind: 'body', r0: 0.5, r1: 0.75, turn: armTurn,
      pts: [last('b1'), [-2.6, 13, -0.9], ...armOut, armTurn, ...armBack, [-10, 17.2, 0], [-5.5, 13.5, 0.2], [-3.3, 10.5, 0], svc] },
    { name: 'armL', kind: 'body', r0: 0.42, r1: 0.75, turn: mir(armTurn),
      pts: [last('b3'), [3.6, 12.6, -2], ...armOut.map(mir), mir(armTurn), ...armBack.map(mir), [8, 17.4, 0.4], [2, 14.6, 1.0], [-1.6, 12, 0.6], [-2.8, 9.8, 0.1], svc] },
    { name: 'legR', kind: 'body', r0: 0.85, r1: 0.8, turn: legTurn, pts: [ao, ...trunkDown, ...legOut, legTurn, ...legBack, ...trunkUp, ivc] },
    { name: 'legL', kind: 'body', r0: 0.85, r1: 0.8, turn: mir(legTurn), pts: [ao, ...trunkDown, ...legOut.map(mir), mir(legTurn), ...legBack.map(mir), ...trunkUp, ivc] },
    { name: 'lungR1', kind: 'lung', r0: 0.62, r1: 0.47, turn: [-12.5, 11, -1.5],
      pts: [last('rpa'), [-7, 6, -1.5], [-10.5, 9.5, -1.5], [-12.5, 11, -1.5], [-13.2, 8.5, -2], [-10.5, 5.5, -2.4], [-7, 3.8, -2.5], first('pv3')] },
    { name: 'lungR2', kind: 'lung', r0: 0.62, r1: 0.47, turn: [-10.4, -4.4, -2],
      pts: [last('rpa'), [-7, 4.2, -1], [-10, 1.5, -0.8], [-11.6, -2, -1.2], [-10.4, -4.4, -2], [-8.6, -2.8, -2.6], [-7, 0.8, -2.8], first('pv4')] },
    { name: 'lungL1', kind: 'lung', r0: 0.62, r1: 0.47, turn: [10, 11.4, -1.5],
      pts: [last('lpa'), [7, 6.6, -1.2], [9, 10, -1.4], [10, 11.4, -1.5], [11, 9, -2], [9, 6, -2.2], [7, 4.2, -1.8], first('pv1')] },
    { name: 'lungL2', kind: 'lung', r0: 0.62, r1: 0.47, turn: [9.2, -4.4, -2],
      pts: [last('lpa'), [7.4, 4.6, -0.6], [9.4, 1.5, -0.6], [10.4, -2, -1.2], [9.2, -4.4, -2], [7.6, -2.8, -2.6], [7, 0.8, -2.4], first('pv2')] }
  ];
  const tags = [
    ['Head and brain', [X0, 46.5, 0.5]], ['Right arm', [X0 - 27, -12, 0]], ['Left arm', [X0 + 27, -12, 0]],
    ['Right lung', [-13.5, 16.5, 2]], ['Left lung', [11.5, 16.5, 2]], ['Belly and legs', [X0, -62, 6]]
  ];
  return { figure, lungs, loops, tags, inside: (x, y, z) => sample(g, F, x, y, z) };
}

root.HG = { PART, create, body, util: { add, sub, mul, dot, len, norm, along, clamp, sstep } };
})(typeof window !== 'undefined' ? window : globalThis);
