/* The heart as a pump you can run by hand. A small blood-flow model: two elastic bags (atria, ventricles),
   two sets of one-way doors, an elastic artery and a body that uses oxygen. Both sides of the heart beat
   together, so one side is simulated and shown on both.
   Volumes in mL, pressures in mmHg, time in seconds. No dependencies: runs in the page and in tools/test-pump.js. */
(function (root) {
'use strict';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const H = 0.002;                                   // simulation step (the outflow dynamics need small steps)
const G_AV = 65, G_SL = 60, C_ART = 1.3;           // door conductances (mL/s per mmHg), artery stretchiness (mL per mmHg)
const BACK_AV = 0.04, BACK_SL = 0.03, BACK_WIDE = 0.2; // a door open the wrong way leaks a little at first, then swings wide
const FULL_BEAT = 55, WEAK_BEAT = 35, FUEL_BEATS = 10;              // mL pumped in one beat: a full beat, a half-empty one

const LEVELS = [
  { id: 'squeeze', title: 'Squeeze', goal: 'Hold to squeeze the ventricles. Let go so they can fill again.',
    controls: 'v', seconds: 40, Qv: 100, R: 1.1, D: 60, autoValves: true },
  { id: 'team', title: 'Teamwork', goal: 'Tap the atria just before each ventricle squeeze to top the ventricles up.',
    controls: 'av', seconds: 40, Qv: 105, R: 1.1, D: 81, autoValves: true },
  { id: 'valves', title: 'Broken valves', goal: 'The heart beats by itself, but its valves are stuck. Work them by hand.',
    controls: 'io', seconds: 45, Qv: 100, R: 1.1, D: 32, autoValves: false, autoBeat: 42, sys: 0.42 },
  { id: 'pace', title: 'Pacemaker', goal: 'One tap is one heartbeat. Keep up as the body starts to move.',
    controls: 'p', seconds: 62, Qv: 100, R: 1.1, D: 75, autoValves: true, paced: true,
    phases: [
      // an active body sends more blood back (Qv), opens its vessels (R), needs more (D) and drives the heart harder (drive)
      { at: 0, name: 'resting', Qv: 100, R: 1.1, D: 75, maxPace: 105, drive: 1, pVen: 11 },
      { at: 12, name: 'walking', Qv: 160, R: 0.75, D: 125, maxPace: 135, drive: 1.15, pVen: 14 },
      { at: 24, name: 'running', Qv: 270, R: 0.45, D: 215, maxPace: 175, drive: 1.35, pVen: 18 },
      { at: 38, name: 'sprinting', Qv: 370, R: 0.33, D: 300, maxPace: 215, drive: 1.55, pVen: 22 },
      { at: 50, name: 'resting again', Qv: 100, R: 1.1, D: 75, maxPace: 105, drive: 1, pVen: 11 }
    ] }
];

function create(level) {
  const L = typeof level === 'number' ? LEVELS[level] : level;
  const s = {
    level: L, Qv: L.Qv, R: L.R, D: L.D, maxPace: L.maxPace || 110, drive: L.drive || 1, pVen: L.pVen || 11, autoValves: L.autoValves !== false, paced: !!L.paced, phase: L.phases ? L.phases[0].name : '',
    t: 0, vA: 70, vV: 115, pArt: 85, aA: 0, aV: 0,
    inV: 0, cmdAV: 0, cmdSL: 0,                    // what the player is holding: ventricle squeeze, inflow doors, outflow doors
    oAV: 1, oSL: 0, pA: 0, pV: 0, qIn: 0, qAV: 0, qSL: 0, qBody: 0,
    out: 0, backAV: 0, backSL: 0, oxy: 72,
    events: [],
    stats: { time: 0, green: 0, beats: 0, full: 0, weak: 0, best: 0, leak: 0, kicks: 0, wasted: 0, early: 0 }
  };
  let pulseA = 0, kick = 0, kickOn = false, ej = 0, ejOn = false, leakAV = 0, leakSL = 0, avWas = 1, slWas = 0;
  let wrongAV = 0, wrongSL = 0;
  let vAt = -1, vEnd = -1, refr = 0, lastTap = -9, nextAuto = 0.6, grace = 3;
  s.fuel = 100;                                    // energy of the heart muscle itself (used in the pacemaker level)

  // a short squeeze of the atria
  s.squeezeAtria = () => { if (pulseA > 0) return; pulseA = 0.13; kick = 0; kickOn = true; };
  // the pacemaker fires: atria now, ventricles a moment later. Returns false while the muscle is still busy.
  s.fire = () => {
    const gap = clamp(s.t - lastTap, 0.3, 1.2); lastTap = s.t;
    if (s.t < refr) { s.stats.early++; s.events.push({ type: 'early' }); return false; }
    // faster pace, shorter squeeze: the heart does this by itself
    const delay = clamp(0.05 + 0.1 * gap, 0.08, 0.14), sys = s.level.sys || clamp(0.11 + 0.21 * gap, 0.17, 0.3) / Math.pow(s.drive, 0.6);
    pulseA = 0; s.squeezeAtria(); vAt = s.t + delay; vEnd = vAt + sys; refr = s.t + 0.24;
    if (s.paced) s.fuel = Math.max(0, s.fuel - 100 / FUEL_BEATS);
    return true;
  };
  s.busy = () => s.t < refr;

  function sub() {
    const h = H;
    if (s.paced || s.level.autoBeat) s.inV = s.t >= vAt && s.t < vEnd ? 1 : 0;
    // muscle follows its signal with a little lag
    const tA = pulseA > 0 ? 1 : 0; pulseA -= h;
    s.aA += (tA - s.aA) * (1 - Math.exp(-h / (tA > s.aA ? 0.03 : 0.06)));
    s.aV += (s.inV - s.aV) * (1 - Math.exp(-h * s.drive / (s.inV > s.aV ? 0.11 : 0.07)));
    // pressures
    const pA = s.vA / 12 + Math.pow(Math.max(0, s.vA - 130), 2) * 0.01 + s.aA * 7;
    const pVp = Math.max(0, s.vV - 40) / 16 + Math.pow(Math.max(0, s.vV - 140), 2) * 0.02;
    const gAV = G_AV * s.drive * s.drive, strength = 2.5 * s.drive * (s.paced && s.fuel < 35 ? 0.45 + 0.55 * s.fuel / 35 : 1);       // a muscle out of energy squeezes weakly
    const w = s.aV * s.aV;                           // squared, so a relaxing muscle lets go completely and filling can start
    const pV = (1 - w) * pVp + w * Math.max(pVp, strength * Math.max(0, s.vV - 15));
    s.pA = pA; s.pV = pV;
    // doors: real ones are pushed open and shut by the blood itself; broken ones do what the player says
    let qAV, qSL;
    if (s.autoValves) {
      qAV = gAV * Math.max(0, pA - pV); qSL = G_SL * Math.max(0, pV - s.pArt);
      s.oAV += ((pA - pV > -0.5 && s.aV < 0.3 ? 1 : 0) - s.oAV) * (1 - Math.exp(-h / 0.02));
      s.oSL += ((pV > s.pArt ? 1 : 0) - s.oSL) * (1 - Math.exp(-h / 0.02));
    } else {
      s.oAV += (s.cmdAV - s.oAV) * (1 - Math.exp(-h / 0.03));
      s.oSL += (s.cmdSL - s.oSL) * (1 - Math.exp(-h / 0.03));
      qAV = s.oAV * gAV * (pA - pV); qSL = s.oSL * G_SL * (pV - s.pArt);
      wrongAV = qAV < 0 ? wrongAV + h : 0; wrongSL = qSL < 0 ? wrongSL + h : 0;
      if (qAV < 0) qAV = Math.max(-600, qAV * (BACK_AV + BACK_WIDE * clamp((wrongAV - 0.12) / 0.25, 0, 1)));
      if (qSL < 0) qSL = Math.max(-600, qSL * (BACK_SL + BACK_WIDE * clamp((wrongSL - 0.12) / 0.25, 0, 1)));
    }
    const qIn = clamp((s.Qv / (s.pVen / 2)) * (s.pVen - pA), -500, 2.5 * s.Qv);
    const qBody = s.pArt / s.R;
    s.vA = Math.max(5, s.vA + (qIn - qAV) * h);
    s.vV = Math.max(10, s.vV + (qAV - qSL) * h);
    s.pArt = Math.max(5, s.pArt + ((qSL - qBody) / C_ART) * h);
    s.qIn = qIn; s.qAV = qAV; s.qSL = qSL; s.qBody = qBody;
    if (qSL > 0) s.out += qSL * h; else s.backSL -= qSL * h;
    if (qAV < 0) s.backAV -= qAV * h;
    s.oxy = clamp(s.oxy + 22 * ((qBody - s.D) / s.D) * h, 0, 100);
    if (s.paced) s.fuel = Math.min(100, s.fuel + (s.maxPace / 60) * (100 / FUEL_BEATS) * h);  // it refuels between beats, faster when the body is active

    // things worth telling the player about
    if (kickOn) {
      kick += s.oAV * gAV * s.aA * 7 * h * (s.autoValves ? (pA > pV ? 1 : 0) : 1);
      if (pulseA < -0.06) { kickOn = false; const ok = kick >= 6; s.stats[ok ? 'kicks' : 'wasted']++; s.events.push({ type: ok ? 'kick' : 'wasted', ml: kick }); }
    }
    if (qSL > 20 && !ejOn) { ejOn = true; ej = 0; }
    if (ejOn) {
      if (qSL > 0) ej += qSL * h;
      if (qSL < 2 && s.oSL < 0.5 || (s.autoValves && qSL <= 0)) {
        ejOn = false;
        if (ej > 8) {
          const st = s.stats; st.beats++; st.best = Math.max(st.best, ej);
          if (ej >= FULL_BEAT) st.full++; else if (ej < WEAK_BEAT) { st.weak++; s.oxy = Math.max(0, s.oxy - 2); }   // a half-empty beat costs energy and moves little
          s.events.push({ type: 'beat', ml: ej });
        }
      }
    }
    if (qAV < -5) leakAV -= qAV * h; else if (leakAV > 0) { if (leakAV > 6) { s.stats.leak += leakAV; s.oxy = Math.max(0, s.oxy - Math.max(0, leakAV - 30) * 0.1); s.events.push({ type: 'leak', door: 'in', ml: leakAV }); } leakAV = 0; }
    if (qSL < -5) leakSL -= qSL * h; else if (leakSL > 0) { if (leakSL > 6) { s.stats.leak += leakSL; s.oxy = Math.max(0, s.oxy - Math.max(0, leakSL - 30) * 0.1); s.events.push({ type: 'leak', door: 'out', ml: leakSL }); } leakSL = 0; }
    if (avWas >= 0.5 && s.oAV < 0.5 && s.aV > 0.15) s.events.push({ type: 'lub' });
    if (slWas >= 0.5 && s.oSL < 0.5) s.events.push({ type: 'dub' });
    avWas = s.oAV; slWas = s.oSL;
    s.t += h;
  }

  // advance the game clock; returns true when the level is over
  s.step = dt => {
    const n = Math.max(1, Math.round(dt / H));
    for (let i = 0; i < n; i++) {
      if (s.level.autoBeat && s.t >= nextAuto) { nextAuto += 60 / s.level.autoBeat; s.fire(); }
      if (s.level.phases) {
        let p = s.level.phases[0];
        for (const q of s.level.phases) if (s.t >= q.at) p = q;
        if (p.name !== s.phase) { s.phase = p.name; s.Qv = p.Qv; s.R = p.R; s.D = p.D; s.maxPace = p.maxPace; s.drive = p.drive; s.pVen = p.pVen; s.events.push({ type: 'phase', name: p.name }); }
      }
      sub();
      if (s.t > grace) { s.stats.time += H; if (s.oxy >= 60) s.stats.green += H; }
    }
    return s.t >= s.level.seconds;
  };
  s.score = () => Math.round(100 * s.stats.green / Math.max(0.001, s.stats.time));
  s.stars = () => { const p = s.score(); return p >= 88 ? 3 : p >= 65 ? 2 : p >= 40 ? 1 : 0; };
  s.litresPerMinute = () => ((s.out - s.backSL) / Math.max(1, s.t)) * 0.06;   // what really reached the body
  return s;
}

root.HP = { LEVELS, create, FULL_BEAT, WEAK_BEAT };
})(typeof window !== 'undefined' ? window : globalThis);
