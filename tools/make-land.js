// Shrinks Natural Earth 50m land (public domain) into a small outline for the globe texture.
//   node tools/make-land.js <path to ne_50m_land.geojson>   ->  src/land.js
const fs = require('fs'), path = require('path');
const src = process.argv[2];
const gj = JSON.parse(fs.readFileSync(src, 'utf8'));
const EPS = 0.28, MIN_AREA = 0.9;
function dp(pts, eps) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let md = 0, mi = -1;
    const ax = pts[a][0], ay = pts[a][1], bx = pts[b][0], by = pts[b][1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      const t = l2 ? Math.max(0, Math.min(1, ((pts[i][0] - ax) * dx + (pts[i][1] - ay) * dy) / l2)) : 0;
      const d = Math.hypot(pts[i][0] - ax - dx * t, pts[i][1] - ay - dy * t);
      if (d > md) { md = d; mi = i; }
    }
    if (md > eps) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const rings = [];
let before = 0;
for (const f of gj.features) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of polys) {
    const ring = poly[0]; before += ring.length;        // outer ring only (lakes are not needed at this size)
    let area = 0;
    for (let i = 0; i < ring.length - 1; i++) area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
    if (Math.abs(area) / 2 < MIN_AREA) continue;
    const s = dp(ring, EPS);
    if (s.length < 4) continue;
    const out = []; let px = 0, py = 0;
    for (const [x, y] of s) { const qx = Math.round(x * 10), qy = Math.round(y * 10); if (out.length && qx === px && qy === py) continue; out.push(qx - px, qy - py); px = qx; py = qy; }
    rings.push(out);
  }
}
const pts = rings.reduce((n, r) => n + r.length / 2, 0);
const js = '/* Land outlines from Natural Earth (public domain), simplified. Each ring: x0,y0 then deltas, in tenths of a degree. */\nwindow.LAND = ' + JSON.stringify(rings) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'src', 'land.js'), js);
console.log(`${before} points -> ${pts} in ${rings.length} rings, ${(js.length / 1024).toFixed(1)} KB`);
