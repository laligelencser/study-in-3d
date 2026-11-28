// Balance harness for the game: scripted players run each level, so star thresholds can be checked without playing.
//   node tools/test-pump.js
require('../src/pump.js');
const HP = globalThis.HP;
const DT = 1 / 60;
function play(level, bot) {
  const s = HP.create(level);
  let done = false;
  while (!done) { bot(s); done = s.step(DT); s.events.length = 0; }
  const st = s.stats;
  return `${String(s.score()).padStart(3)}% ${'*'.repeat(s.stars()).padEnd(3)} ${s.litresPerMinute().toFixed(1)} L/min, beats ${st.beats} (full ${st.full}, weak ${st.weak}), best ${st.best.toFixed(0)} mL, leak ${st.leak.toFixed(0)} mL, kicks ${st.kicks}/${st.kicks + st.wasted}, early ${st.early}`;
}
const row = (name, txt) => console.log('  ' + name.padEnd(46) + txt);
const cyc = (s, period) => (s.t % period);

console.log('Level 1  Squeeze (hold ventricles)');
for (const [T, h] of [[0.85, 0.3], [0.85, 0.12], [0.85, 0.6], [0.6, 0.25], [0.4, 0.15], [0.3, 0.1], [1.4, 0.3], [2.0, 0.3], [1.0, 0.9]])
  row(`every ${T}s, hold ${h}s (${Math.round(60 / T)} bpm)`, play(0, s => { s.inV = cyc(s, T) < h ? 1 : 0; }));
row('never squeeze', play(0, s => { s.inV = 0; }));
row('hold forever', play(0, s => { s.inV = 1; }));

console.log('Level 2  Teamwork (atria tap, then ventricles)');
const team = (T, h, lead) => s => { const c = cyc(s, T); s.inV = c >= lead && c < lead + h ? 1 : 0; if (lead !== null && c < DT * 1.01) s.squeezeAtria(); };
row('0.85s, atria 0.14s before', play(1, team(0.85, 0.3, 0.14)));
row('0.85s, no atria', play(1, s => { s.inV = cyc(s, 0.85) < 0.3 ? 1 : 0; }));
row('0.85s, atria during ventricle squeeze', play(1, s => { const c = cyc(s, 0.85); s.inV = c < 0.3 ? 1 : 0; if (c >= 0.1 && c < 0.1 + DT * 1.01) s.squeezeAtria(); }));
row('0.7s, atria 0.14s before', play(1, team(0.7, 0.27, 0.14)));
row('0.7s, no atria', play(1, s => { s.inV = cyc(s, 0.7) < 0.27 ? 1 : 0; }));
row('1.1s, atria 0.14s before', play(1, team(1.1, 0.3, 0.14)));
row('0.5s, atria 0.1s before', play(1, team(0.5, 0.2, 0.1)));

console.log('Level 3  Broken valves (heart beats itself)');
const valves = (lagOpen, lagClose) => {
  let sinceSq = 9, sinceRel = 9, was = 0;
  return s => {
    const sq = s.inV > 0.5; sinceSq = sq ? (was ? sinceSq + DT : 0) : 9; sinceRel = !sq ? (!was ? sinceRel + DT : 0) : 9; was = sq;
    const systole = sq ? sinceSq >= lagOpen : sinceRel < lagClose;      // the player reacts a little late
    s.cmdSL = systole ? 1 : 0; s.cmdAV = systole ? 0 : 1;
  };
};
row('perfect timing', play(2, valves(0, 0)));
row('reacts 0.1s late', play(2, valves(0.1, 0.1)));
row('reacts 0.15s late', play(2, valves(0.15, 0.15)));
row('reacts 0.2s late', play(2, valves(0.2, 0.2)));
row('0.1s early (anticipates)', play(2, (() => { const b = valves(0, 0); return s => { b(s); const period = 60 / 42, c = (s.t - 0.6 + period * 10) % period; const sysNow = c > 0.14 - 0.1 && c < 0.14 + 0.42 - 0.1; s.cmdSL = sysNow ? 1 : 0; s.cmdAV = sysNow ? 0 : 1; }; })()));
row('reacts 0.3s late', play(2, valves(0.3, 0.3)));
row('both always open', play(2, s => { s.cmdAV = 1; s.cmdSL = 1; }));
row('both always shut', play(2, s => { s.cmdAV = 0; s.cmdSL = 0; }));
row('inflow always open, outflow timed', play(2, s => { s.cmdAV = 1; s.cmdSL = s.inV > 0.5 ? 1 : 0; }));
row('outflow always open, inflow timed', play(2, s => { s.cmdSL = 1; s.cmdAV = s.inV > 0.5 ? 0 : 1; }));
row('swapped (wrong way round)', play(2, s => { s.cmdAV = s.inV > 0.5 ? 1 : 0; s.cmdSL = s.inV > 0.5 ? 0 : 1; }));

console.log('Level 4  Pacemaker (tap = one beat), fixed pace through all phases');
for (const bpm of [45, 60, 75, 100, 130, 160, 190, 230]) {
  let next = 0;
  row(`${bpm} bpm all the way`, play(3, s => { if (s.t >= next) { next += 60 / bpm; s.fire(); } }));
}
const adaptive = table => { let next = 0; return s => { if (s.t >= next) { next = s.t + 60 / (table[s.phase] || 70); s.fire(); } }; };
row('good player: 70/100/145/185/70', play(3, adaptive({ resting: 70, walking: 100, running: 145, sprinting: 185, 'resting again': 70 })));
row('a bit slow: 65/90/125/165/65', play(3, adaptive({ resting: 65, walking: 90, running: 125, sprinting: 165, 'resting again': 65 })));
row('too slow: 60/75/100/130/60', play(3, adaptive({ resting: 60, walking: 75, running: 100, sprinting: 130, 'resting again': 60 })));
row('panicker: 190 always', play(3, adaptive({ resting: 190, walking: 190, running: 190, sprinting: 190, 'resting again': 190 })));

// what each phase of level 4 needs: steady output at a given pace
console.log('Level 4  steady output (mL/s) by phase and pace; the body needs D');
for (const ph of HP.LEVELS[3].phases.slice(0, 4)) {
  let line = `  ${ph.name.padEnd(10)} needs ${String(ph.D).padStart(3)}: `;
  for (const bpm of [50, 70, 90, 110, 130, 150, 170, 190, 210, 235]) {
    const s = HP.create(Object.assign({}, HP.LEVELS[3], ph, { phases: null, seconds: 14 }));
    let next = 0, out0 = 0, b0 = 0;
    while (!s.step(DT)) { if (s.t >= next) { next += 60 / bpm; s.fire(); } if (s.t < 6) { out0 = s.out; b0 = s.stats.beats; } s.events.length = 0; }
    const q = (s.out - out0) / (s.t - 6), sv = (s.out - out0) / Math.max(1, s.stats.beats - b0);
    line += `${bpm}:${q.toFixed(0)}(${sv.toFixed(0)}) `;
  }
  console.log(line);
}
