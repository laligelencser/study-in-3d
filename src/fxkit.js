/* The model-first interface, shared parts. The model fills the window; what you can change sits on the model, and the
   only text on screen is one short caption tied to what is being looked at. A subject builds its own look from these:

   const K = FX.create({ name, root, stage, toScreen, active })
     name       the subject's route ('seasons'), used for the way back to the classic page
     root       the subject's .app element; stage its .stage element
     toScreen   (point {x,y,z}, out) -> out {x, y, ok}: stage pixels of a point of the model
     active     () -> true while this subject is showing and its model has started
     classic    false for a subject that has no classic page (then the menu has no way back to one)
   K.enter() / K.leave()            switch the look on and off (adds .focus to root)
   K.el                             the overlay; append the subject's own on-model controls to it
   an anchor function may carry side(A) and gap(A): which side of its point the caption stands on, and how far from it
   K.place(el, point, opt)          keep el on the model at point() every frame; opt { dx, dy, ax, ay (percent), pad }
   K.show(html, anchor) / K.hide()  the caption; anchor() gives the point it belongs to, or null for "nowhere in particular"
   K.onAct(fn)                      fn(act, el) for clicks on [data-act] inside the caption ('close' is always there)
   K.go([{ label, primary, click }])   the buttons in the corner (hidden while a caption thread is running)
   K.menu([[label, get, set]])      the few switches that are about the whole model
   K.tasks({ list, endTitle, endText, backLabel, enter, leave })   tasks done on the model (see runTasks below)
   K.frame(fn)                      fn(now, w, h) every frame while the look is on
   The Hungarian texts of a subject are added with LANG.add (lang.js). */
(function () {
'use strict';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const X_BTN = '<button type="button" class="fx-x" data-act="close" aria-label="Close"><span data-noi18n aria-hidden="true">&times;</span></button>';

function create(o) {
  const stage = o.stage, root = o.root;
  const el = document.createElement('div');
  el.className = 'fx'; el.hidden = true;
  el.innerHTML = `<svg class="fx-lead" aria-hidden="true"><path></path><circle r="4.5"></circle></svg>
    <article class="fx-cap" aria-live="polite" hidden></article>
    <div class="fx-go"></div>
    <button type="button" class="fx-more" aria-label="Settings" aria-expanded="false" hidden><span data-noi18n aria-hidden="true">&#8943;</span></button>
    <div class="fx-menu" hidden></div>`;
  stage.appendChild(el);
  const q = s => el.querySelector(s);
  const lead = q('.fx-lead'), cap = q('.fx-cap'), goBox = q('.fx-go'), more = q('.fx-more'), menuEl = q('.fx-menu');
  const K = { el, cap, on: false, narrow: false, esc, X_BTN, thread: false };
  const A = { x: 0, y: 0, ok: false };
  const box = { x: 0, y: 0, w: 290, h: 120, side: 0, placed: false };
  let anchor = null, acts = [], frames = [], placed = [], items = null, runner = null;

  // ---- caption
  K.show = (html, at) => {
    cap.innerHTML = X_BTN + html; anchor = at || null;
    cap.hidden = false; box.w = cap.offsetWidth; box.h = cap.offsetHeight; el.classList.add('busy');
  };
  K.hide = () => { cap.hidden = true; anchor = null; lead.style.display = 'none'; box.placed = false; el.classList.remove('busy'); };
  K.setAnchor = at => { anchor = at || null; };
  K.unplace = () => { box.placed = false; };
  K.onAct = fn => { acts.push(fn); };
  new ResizeObserver(() => { if (!cap.hidden) box.h = cap.offsetHeight; }).observe(cap);
  cap.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (runner && runner.act(act)) return;
    for (const fn of acts) if (fn(act, b) === true) return;
    if (act === 'close') K.hide();
  });

  // ---- things kept on the model
  K.place = (node, point, opt) => { const it = Object.assign({ node, point, dx: 0, dy: 0, ax: -50, ay: -50, pad: 40, x: 0, y: 0, hw: 60, hh: 22 }, opt); placed.push(it); return it; };

  // ---- corner buttons
  K.go = list => {
    goBox.innerHTML = '';
    for (const g of list) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn' + (g.primary ? ' primary' : ''); b.textContent = g.label;
      b.addEventListener('click', () => { closeMenu(); g.click(); });
      goBox.appendChild(b);
    }
  };
  K.setThread = v => { K.thread = !!v; goBox.hidden = K.thread; el.classList.toggle('thread', K.thread); };

  // ---- menu
  function renderMenu() {
    menuEl.innerHTML = items.map((it, i) => `<button type="button" class="tog" data-i="${i}" aria-pressed="${!!it[1]()}">${esc(it[0])}</button>`).join('') +
      (o.classic === false ? '' : '<button type="button" class="fx-link" data-classic>Classic view</button>');
  }
  function closeMenu() { if (menuEl.hidden) return; menuEl.hidden = true; more.setAttribute('aria-expanded', 'false'); }
  K.closeMenu = closeMenu;
  K.menu = list => { items = list; more.hidden = false; };
  more.addEventListener('click', () => {
    if (!menuEl.hidden) { closeMenu(); return; }
    renderMenu(); menuEl.hidden = false; more.setAttribute('aria-expanded', 'true');
  });
  menuEl.addEventListener('click', e => {
    if (e.target.closest('[data-classic]')) { location.hash = o.name + '-classic'; return; }
    const b = e.target.closest('[data-i]');
    if (!b) return;
    const it = items[+b.dataset.i]; it[2](!it[1]()); renderMenu();
  });
  document.addEventListener('keydown', e => {
    if (!K.on || e.key !== 'Escape' || !o.active()) return;
    if (!menuEl.hidden) closeMenu(); else if (runner && runner.state()) runner.end(); else if (K.escape && K.escape()) return; else if (!cap.hidden) { for (const fn of acts) if (fn('close', null) === true) return; K.hide(); }
  });

  // ---- tasks: each one is done on the model; a wrong try is told why not, the right one why
  //   list: [{ title, need, enter(), leave(), done, solved(value), steps: [{ ask, enter(), anchor, ok (array or value => bool), yes (text or value => text),
  //            miss: value => text, gate: () => text or '', watch: () => bool }] }]
  //   need goes to the overlay as data-need, so the subject's styles can leave only the control that task uses on the model.
  //   The subject calls tasks.pick(value) when the learner acts on the model (taps something); watch() steps are polled.
  K.tasks = cfg => {
    const list = cfg.list;
    let t = null;
    const dots = () => `<ol class="dots" aria-hidden="true">${list.map((_, k) => `<li class="${t.marks[k] || (k === t.i && !t.end ? 'now' : '')}"></li>`).join('')}</ol>`;
    const val = (v, x) => (typeof v === 'function' ? v(x) : v);
    function draw() {
      const T = list[t.i], st = T.steps[t.s], n = list.length;
      const say = t.say ? `<p class="verdict ${t.kind}">${esc(t.say)}</p>` : '';
      const body = t.solved ? say + (T.done ? `<p>${esc(T.done)}</p>` : '') : t.kind === 'good' ? say + `<p>${esc(st.ask)}</p>` : `<p>${esc(st.ask)}</p>` + say;
      K.show(`<p class="kicker">Task ${t.i + 1} of ${n}</p><h2>${esc(T.title)}</h2>${body}${dots()}
        ${t.solved ? `<div class="row"><button type="button" class="btn primary" data-act="tnext">${t.i === n - 1 ? 'Finish' : 'Next task'}</button></div>` : ''}`, t.anchor);
    }
    function stepEnter() { const st = list[t.i].steps[t.s]; t.anchor = st.anchor || null; if (st.enter) st.enter(); draw(); }
    function enterTask() {
      const T = list[t.i];
      Object.assign(t, { s: 0, missed: false, solved: false, say: '', kind: '', t0: 0, end: false, anchor: null });
      el.dataset.need = T.need || ''; box.placed = false;
      if (cfg.enter) cfg.enter(T);
      if (T.enter) T.enter();
      stepEnter();
    }
    function leaveTask() { const T = t && list[t.i]; if (T && !t.end) { if (T.leave) T.leave(); if (cfg.leave) cfg.leave(T); } }
    function solve(value) {
      const T = list[t.i];
      t.solved = true; t.marks[t.i] = t.missed ? 'done' : 'good';
      if (T.solved) T.solved(value);
      draw();
    }
    const R = runner = {
      state: () => t,
      start() { closeMenu(); t = { i: 0, marks: [] }; el.classList.add('task'); K.setThread(true); enterTask(); },
      end() {
        if (!t) return;
        leaveTask(); t = null; el.classList.remove('task'); el.dataset.need = ''; K.setThread(false); K.hide();
        if (cfg.end) cfg.end();
      },
      setAnchor(at) { if (t) { t.anchor = at || null; K.setAnchor(t.anchor); } },
      pick(value) {
        if (!t || t.solved || t.end) return false;
        const T = list[t.i], st = T.steps[t.s];
        if (st.watch || !st.ok) return false;
        const gate = st.gate && st.gate();
        if (gate) { t.say = gate; t.kind = ''; draw(); return true; }
        const ok = typeof st.ok === 'function' ? st.ok(value) : st.ok.includes(value);
        if (ok) {
          t.say = val(st.yes, value); t.kind = 'good';
          if (t.s < T.steps.length - 1) { t.s++; stepEnter(); } else solve(value);
        } else { t.missed = true; t.say = st.miss ? st.miss(value) : ''; t.kind = 'bad'; draw(); }
        return true;
      },
      watch(now) {
        if (!t || t.solved || t.end) return;
        const st = list[t.i].steps[t.s];
        if (!st.watch) return;
        if (!st.watch()) { t.t0 = 0; return; }
        if (!t.t0) t.t0 = now;
        if (now - t.t0 > (st.hold || 700)) {
          t.say = val(st.yes); t.kind = 'good';
          if (t.s < list[t.i].steps.length - 1) { t.s++; t.t0 = 0; stepEnter(); } else solve();
        }
      },
      act(act) {
        if (!t) return false;
        if (act === 'close') { R.end(); return true; }
        if (act === 'tagain') { leaveTask(); t = { i: 0, marks: [] }; enterTask(); return true; }
        if (act !== 'tnext') return false;
        leaveTask();
        if (t.i < list.length - 1) { t.i++; enterTask(); return true; }
        t.end = true; el.dataset.need = ''; box.placed = false;
        if (cfg.finish) cfg.finish();
        const first = t.marks.filter(m => m === 'good').length;
        K.show(`<p class="kicker">Tasks</p><h2>${esc(cfg.endTitle)}</h2><p>${esc(cfg.endText)}</p><p class="note">Solved first time: ${first} of ${list.length}</p>${dots()}
          <div class="row"><button type="button" class="btn" data-act="tagain">Start again</button><button type="button" class="btn primary" data-act="close">${esc(cfg.backLabel)}</button></div>`, null);
        return true;
      }
    };
    return R;
  };

  // ---- every frame: keep things on the model
  K.frame = fn => { frames.push(fn); };
  const put = (node, x, y, how) => { node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` + (how || ''); };
  function layout(now) {
    const w = stage.clientWidth, h = stage.clientHeight, narrow = w < 700;
    K.narrow = narrow; el.classList.toggle('narrow', narrow);
    if (runner) runner.watch(now);
    for (const fn of frames) fn(now, w, h);
    // on a phone the caption is docked at the bottom, so on-model controls stay above it
    const floor = narrow && !cap.hidden && box.placed ? box.y - 8 : h;
    const need = el.dataset.need || '';
    for (const it of placed) {
      const p = it.point();
      if (!p || it.node.hidden) continue;
      o.toScreen(p, A);
      it.x = clamp(A.x + it.dx, it.pad + it.hw, w - it.pad - it.hw); it.y = clamp(A.y + it.dy, it.pad, Math.min(h, floor) - it.pad);
      put(it.node, it.x, it.y, ` translate(${it.ax}%, ${it.ay}%)`);
      const cy = it.y + (it.ay === -50 ? 0 : it.hh);
      const hit = !cap.hidden && !narrow && it.x + it.hw > box.x && it.x - it.hw < box.x + box.w && cy + it.hh > box.y && cy - it.hh < box.y + box.h;
      it.node.classList.toggle('under', hit && !(it.need && it.need === need) && !it.keep);
    }
    if (cap.hidden) return;
    const cw = narrow ? w - 16 : 290;
    if (box.w !== cw) { cap.style.width = cw + 'px'; box.w = cw; box.h = cap.offsetHeight; }
    const a = anchor ? anchor() : null;
    let seen = false;
    if (a) { o.toScreen(a, A); seen = A.ok && A.x > 0 && A.x < w && A.y > 0 && A.y < h; }
    let tx, ty;
    if (narrow) { tx = 8; ty = h - box.h - 8; }
    else if (seen) {
      // the anchor may say which side the caption stands on (side: -1 left of it, 1 right) and how far away (gap), so that it does not cover what it is about
      const side = anchor.side ? anchor.side(A) : 0, gap = anchor.gap ? anchor.gap(A) : 110;
      if (side) box.side = side;
      else if (!box.side || (box.side < 0 ? A.x > w / 2 + 70 : A.x < w / 2 - 70)) box.side = A.x < w / 2 ? -1 : 1;
      tx = box.side < 0 ? Math.max(12, A.x - gap - box.w) : Math.min(w - 12 - box.w, A.x + gap);
      ty = clamp(A.y - 54, 56, Math.max(56, h - box.h - 70));
    } else if (box.placed && anchor) { tx = box.x; ty = box.y; }
    else { tx = 16; ty = Math.max(56, h - box.h - 16); }
    if (!box.placed) { box.x = tx; box.y = ty; box.placed = true; }
    box.x += (tx - box.x) * 0.25; box.y += (ty - box.y) * 0.25;
    put(cap, box.x, box.y);
    if (!seen) { lead.style.display = 'none'; return; }
    let ex, ey;
    // on a phone the caption is docked at the bottom: only a short tail points down to it, so the line does not run across the controls under the model
    if (narrow) { ex = A.x; ey = Math.min(A.y + 30, box.y); }
    else { ex = A.x < box.x ? box.x : box.x + box.w; ey = clamp(A.y, box.y + 22, box.y + box.h - 22); }
    lead.style.display = '';
    lead.firstElementChild.setAttribute('d', `M${A.x.toFixed(1)} ${A.y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`);
    lead.lastElementChild.setAttribute('cx', A.x.toFixed(1)); lead.lastElementChild.setAttribute('cy', A.y.toFixed(1));
  }
  K.layout = () => layout(performance.now());
  K.box = box;
  (function loop(now) { requestAnimationFrame(loop); if (K.on && o.active()) layout(now); })(0);

  K.enter = () => { if (K.on) return; K.on = true; root.classList.add('focus'); el.hidden = false; };
  K.leave = () => {
    if (!K.on) return;
    if (runner) runner.end();
    K.on = false; root.classList.remove('focus'); el.hidden = true; closeMenu(); K.hide();
  };
  return K;
}
window.FX = { create, esc, clamp };
})();
