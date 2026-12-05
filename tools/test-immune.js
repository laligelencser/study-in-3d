// Runs the immune model (src/immune-sim.js) without a browser and prints how each story ends.   node tools/test-immune.js [-v]
// What should hold, for a bacterium in a wound (germ 0), a bacterium that is breathed in (2) and a virus that is breathed in (3):
// a first infection makes the body ill and is cleared in about 7 to 10 days; the same germ a second time stays far below the
// "ill" line and is gone in about 3 days; after a vaccine the first real infection goes like a second one.
require('../src/immune-sim.js');
const IMM = globalThis.IMM, verbose = process.argv.includes('-v'), DT = +process.env.DT || 1 / 192;   // one frame of the page at normal speed is 1/192 of a day
function run(sim, until, max, trace, type) {
  const t0 = sim.S.day; let out = null, next = 0;
  while (sim.S.day - t0 < max) {
    sim.step(DT);
    for (const e of sim.S.events.splice(0)) { if (trace) trace.push(e.ev + (e.type === undefined ? '' : e.type) + '@' + (e.day - t0).toFixed(1)); if (e.ev === until && (type === undefined || e.type === type)) out = e; }
    if (verbose && trace && sim.S.day - t0 >= next) { next += 0.5; console.log('   day', (sim.S.day - t0).toFixed(1), 'germs', sim.S.germs.length, 'cells', sim.infected(), 'neu', sim.S.neus.length, 'ab', sim.S.abs.length, 'kt', sim.S.kts.length, 'alarm', sim.S.alarm.toFixed(1), sim.S.resp.map(r => r.phase).join('/')); }
    if (out) return out;
  }
  return null;
}
const stat = a => { a = a.slice().sort((x, y) => x - y); return a[0].toFixed(1) + ' .. ' + a[a.length >> 1].toFixed(1) + ' .. ' + a[a.length - 1].toFixed(1); };
const rows = {};
const add = (k, e) => { (rows[k] = rows[k] || []).push(e); };
const NAME = ['wound', 'wound2', 'air', 'virus'];
for (let seed = 1; seed <= 24; seed++) {
  for (const g of [0, 2, 3]) {
    // a body meets the germ, forgets nothing, and meets it again
    const sim = IMM.create(seed * 7 + g), trace = seed === 1 ? [] : null;
    sim.infect(g);
    add(NAME[g] + ' first', run(sim, 'clear', 30, trace, g));
    if (trace) console.log(NAME[g], 'first:', trace.join(' '));
    run(sim, 'memory', 8, null, g);
    sim.step(3); sim.S.events.length = 0;
    if (!sim.infect(g)) console.log('seed', seed, NAME[g], 'could not come in again');
    const tr2 = seed === 1 ? [] : null;
    add(NAME[g] + ' second', run(sim, 'clear', 30, tr2, g));
    if (tr2) console.log(NAME[g], 'second:', tr2.join(' '));
  }
  for (const g of [1, 3]) {
    // vaccine first, then the germ
    const sim = IMM.create(seed * 13 + g), v0 = sim.S.day;
    sim.vaccinate(g);
    const m = run(sim, 'memory', 20, null, g);
    add(NAME[g] + ' vaccine learnt', m ? { days: m.day - v0, peak: 0 } : null);
    sim.step(1); sim.S.events.length = 0;
    if (!sim.infect(g)) console.log('seed', seed, NAME[g], 'could not come in after the vaccine');
    add(NAME[g] + ' after vaccine', run(sim, 'clear', 30, null, g));
  }
  // a body meets germ 1 with only germ 0 remembered
  const s2 = IMM.create(seed + 100); s2.remember(0, true); s2.infect(1);
  add('other germ', run(s2, 'clear', 30));
}
for (const k in rows) {
  const r = rows[k], ok = r.filter(Boolean);
  console.log(k.padEnd(22), 'cleared', ok.length + '/' + r.length, ' days', ok.length ? stat(ok.map(e => e.days)) : '-', ' peak', ok.length ? stat(ok.map(e => e.peak)) : '-', ' ill', ok.filter(e => e.ill).length);
}
