// Runs the immune model (src/immune-sim.js) without a browser and prints how each story ends.   node tools/test-immune.js [-v]
// What should hold: a first infection makes the body ill and is cleared in about 7 to 10 days; the same germ a second time
// stays far below the "ill" line and is gone in about 3 days; after a vaccine the first real infection goes like a second one.
require('../src/immune-sim.js');
const IMM = globalThis.IMM, verbose = process.argv.includes('-v');
function run(sim, until, max, trace, type) {
  const t0 = sim.S.day; let out = null, next = 0;
  while (sim.S.day - t0 < max) {
    sim.step(1 / 60);
    for (const e of sim.S.events.splice(0)) { if (trace) trace.push(e.ev + '@' + (e.day - t0).toFixed(1)); if (e.ev === until && (type === undefined || e.type === type)) out = e; }
    if (verbose && trace && sim.S.day - t0 >= next) { next += 0.5; console.log('   day', (sim.S.day - t0).toFixed(1), 'germs', sim.S.germs.length, 'neu', sim.S.neus.length, 'ab', sim.S.abs.length, 'alarm', sim.S.alarm.toFixed(1), sim.S.resp.map(r => r.phase).join('/')); }
    if (out) return out;
  }
  return null;
}
const stat = a => { a = a.slice().sort((x, y) => x - y); return a[0].toFixed(1) + ' .. ' + a[a.length >> 1].toFixed(1) + ' .. ' + a[a.length - 1].toFixed(1); };
const rows = { first: [], second: [], vacc: [], other: [] };
for (let seed = 1; seed <= 24; seed++) {
  const sim = IMM.create(seed), trace = seed === 1 ? [] : null;
  sim.infect(0);
  const a = run(sim, 'clear', 30, trace);
  if (trace) console.log('first infection:', trace.join(' '));
  run(sim, 'memory', 6);
  sim.step(3);
  sim.S.events.length = 0;
  sim.infect(0);
  const tr2 = seed === 1 ? [] : null;
  const b = run(sim, 'clear', 30, tr2);
  if (tr2) console.log('second infection:', tr2.join(' '));
  // the other germ: vaccine first, then the germ
  const v0 = sim.S.day;
  sim.vaccinate(1);
  const m = run(sim, 'memory', 20, null, 1);
  const tv = m ? m.day - v0 : NaN;
  sim.step(1); sim.S.events.length = 0;
  sim.infect(1);
  const c = run(sim, 'clear', 30);
  // a fresh body meets germ 1 with only germ 0 remembered
  const s2 = IMM.create(seed + 100); s2.remember(0, true); s2.infect(1);
  const d = run(s2, 'clear', 30);
  rows.first.push(a); rows.second.push(b); rows.vacc.push(c); rows.other.push(d);
  if (verbose) console.log(seed, [a, b, c, d].map(e => (e ? e.days.toFixed(1) + 'd peak ' + e.peak + (e.ill ? ' ILL' : '') : 'never')).join(' | '), 'vaccine learnt in', tv.toFixed(1), 'days');
}
for (const k in rows) {
  const r = rows[k], ok = r.filter(Boolean);
  console.log(k.padEnd(7), 'cleared', ok.length + '/' + r.length, ' days', ok.length ? stat(ok.map(e => e.days)) : '-', ' peak', ok.length ? stat(ok.map(e => e.peak)) : '-', ' ill', ok.filter(e => e.ill).length);
}
