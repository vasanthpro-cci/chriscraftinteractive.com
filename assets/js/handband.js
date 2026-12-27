/* HandBand page. The sounds are recordings of the app's own instruments, loaded the first time something is played. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id), all = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- sound ---------- */
  let ac = null, out = null; const files = new Map();
  function wake() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ac = new AC(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 6; lim.attack.value = .003; lim.release.value = .15;
      out = ac.createGain(); out.gain.value = .9; out.connect(lim); lim.connect(ac.destination);
    }
    if (ac.state !== "running") ac.resume().catch(() => {});
    return true;
  }
  const load = name => {
    if (!files.has(name)) files.set(name, fetch(`/assets/handband/sound/${name}.mp3?v=1`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); })
      .then(b => new Promise((y, n) => ac.decodeAudioData(b, y, n)))
      .then(buf => { // some browsers keep the silence an MP3 starts with
        const d = buf.getChannelData(0), most = Math.min(d.length, buf.sampleRate * .12); let i = 0; while (i < most && Math.abs(d[i]) < .004) i++;
        return { buf, lead: i < most ? Math.max(0, i / buf.sampleRate - .002) : 0 };
      }).catch(e => { files.delete(name); throw e; }));
    return files.get(name);
  };
  const say = (text) => { const h = $("hb-hint"); if (h) h.textContent = text; };
  // one instrument is one file, with its notes at even distances
  const SET = {
    drums: { n: 4, step: 1.5, gain: 1 }, guitar: { n: 6, step: 2, gain: 1.25, solo: true }, bass: { n: 5, step: 1.4, gain: .8, solo: true },
    violin: { n: 9, step: 1.4, gain: .95, solo: true }, piano: { n: 8, step: 2, gain: .9 }, lead: { n: 9, step: 1.2, gain: .7, solo: true }
  };
  const last = {};
  async function note(id, n) {
    if (!wake()) return; const s = SET[id], mine = last[id + "#"] = (last[id + "#"] || 0) + 1, asked = performance.now();
    let f; try { f = await load("note-" + id); } catch { say("The sound could not load. Check your connection."); return; }
    if (s.solo && mine !== last[id + "#"] || performance.now() - asked > 1500) return; // too late to feel like an answer
    const t = ac.currentTime, src = ac.createBufferSource(), g = ac.createGain(); src.buffer = f.buf; g.gain.value = s.gain; src.connect(g); g.connect(out);
    if (s.solo && last[id]) { const o = last[id]; o.gain.cancelScheduledValues(t); o.gain.setTargetAtTime(0, t, .025); }
    last[id] = g; src.start(t, f.lead + n * s.step, s.step - .06);
  }

  /* ---------- springs: anything that is played moves ---------- */
  const springs = new Set(); let running = false, before = 0;
  class Spring {
    constructor(k, c, draw) { this.k = k; this.c = c; this.draw = draw; this.a = 0; this.v = 0; }
    kick(v) { if (calm) return; this.v += v; springs.add(this); if (!running) { running = true; before = performance.now(); requestAnimationFrame(tick); } }
  }
  function tick(now) {
    const dt = clamp((now - before) / 1000, .001, .034); before = now;
    for (const s of springs) { for (let i = 0; i < 4; i++) { s.v += (-s.a * s.k - s.v * s.c) * dt / 4; s.a += s.v * dt / 4; } if (Math.abs(s.a) < .02 && Math.abs(s.v) < .5) { s.a = s.v = 0; springs.delete(s); } s.draw(s.a); }
    if (springs.size) requestAnimationFrame(tick); else running = false;
  }
  const letters = all("#hb-title i").map((el, i) => new Spring(210, 9, a => { el.style.transform = a ? `translateY(${-a * .3}px) scaleY(${1 + a * .008}) rotate(${(i % 2 ? 1 : -1) * a * .22}deg)` : ""; }));
  let turn = 0; const dance = (v = 1) => { for (let i = 0; i < 3; i++) letters[(turn + i * 3) % letters.length].kick(190 * v); turn++; };
  // an instrument drawing: its strings, keys, wave and drum heads answer to notes
  function drawing(el) {
    const box = el.querySelector("span");
    const body = new Spring(320, 13, a => { box.style.transform = a ? `scale(${1 - a * .004})` : ""; });
    const str = all(".s", el).map(p => { const x = +p.dataset.x; return new Spring(5200, 7.5, a => p.setAttribute("d", `M${x} -4Q${x + a * 2} 100 ${x} 204`)); });
    const keys = all(".k", el), pads = all(".p", el), wave = el.querySelector(".w"), bow = el.querySelector(".bow");
    const wob = wave && new Spring(900, 4.5, a => { wave.style.transform = a ? `translateY(100px) scaleY(${1 + a * .03}) translateY(-100px)` : ""; });
    const arm = bow && new Spring(60, 6, a => { bow.style.transform = a ? `translate(${a}px, ${-a * .15}px)` : ""; });
    let side = 1;
    const on = (e, ms) => { e.classList.add("on"); clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove("on"), ms); };
    return n => {
      body.kick(130); side = -side;
      if (str.length) str.forEach((s, i) => { const near = el.dataset.i === "guitar" ? 1 : Math.max(0, 1 - Math.abs(i - n / SET[el.dataset.i].n * str.length) / 1.2); if (near) setTimeout(() => s.kick(side * 700 * near), el.dataset.i === "guitar" ? i * 16 : 0); });
      if (keys.length) on(keys[n % keys.length], 260); if (pads.length) { const p = pads.find(p => +p.dataset.p === n); if (p) on(p, 60); }
      if (wob) wob.kick(620); if (arm) arm.kick(side * 260);
    };
  }

  /* ---------- 1. the start screen ---------- */
  const stage = $("hb-stage"), CHORDS = [0, 4, 5, 3], art = new Map(); let chord = 0, held = null;
  for (const b of all(".hb-m", stage)) art.set(b, { draw: drawing(b), next: 0 });
  function lane(b, x, y) { // which note is under the finger
    const r = b.getBoundingClientRect(), u = (x - r.left) / r.width, v = (y - r.top) / r.height, id = b.dataset.i;
    if (id === "drums") { const dx = u - .5, dy = v - .5; return Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 0 : 3) : dx < 0 ? 1 : 2; }
    return clamp(Math.floor(u * SET[id].n), 0, SET[id].n - 1);
  }
  function hit(b, n) { note(b.dataset.i, n); art.get(b).draw(n); dance(b.dataset.i === "drums" ? 1.3 : 1); }
  function strum(b) { hit(b, CHORDS[chord++ % 4]); }
  const under = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.closest ? t.closest(".hb-m") : null; };
  stage.addEventListener("pointerdown", e => {
    const b = under(e); if (!b || e.button) return; const n = lane(b, e.clientX, e.clientY); held = { id: e.pointerId, b, n, x: e.clientX, way: 0 };
    if (b.dataset.i === "guitar") strum(b); else hit(b, n);
  });
  addEventListener("pointermove", e => {
    if (!held || e.pointerId !== held.id) return; const b = under(e); if (!b) { held.b = null; return; }
    const n = lane(b, e.clientX, e.clientY), fresh = b !== held.b;
    if (b.dataset.i === "guitar") { // a new strum when the hand comes back the other way
      const dx = e.clientX - held.x, way = Math.sign(dx); if (fresh || Math.abs(dx) > 14 && way !== held.way) { if (fresh || held.way) strum(b); held.way = way; held.x = e.clientX; } else if (way === held.way) held.x = e.clientX;
    } else if (fresh || n !== held.n) hit(b, n);
    held.b = b; held.n = n;
  }, { passive: true });
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, e => { if (held && e.pointerId === held.id) held = null; });
  stage.addEventListener("click", e => { // keyboard and screen readers: every press plays the next note
    if (e.detail) return; const b = e.target.closest(".hb-m"); if (!b) return; if (b.dataset.i === "guitar") return strum(b); const a = art.get(b); hit(b, a.next++ % SET[b.dataset.i].n);
  });

  /* ---------- 2. tilt ---------- */
  const tilt = $("hb-tilt"), puck = $("hb-puck"), phone = tilt.querySelector(".hb-phone"), lanes = all(".hb-lanes i"), wave = $("hb-wave"), tryIt = $("hb-try"), info = $("hb-note");
  const NAMES = ["C", "D", "E", "G", "A", "C", "D", "E", "G"], touchy = matchMedia("(pointer: coarse)").matches;
  let aim = 0, at = 0, cur = 4, live = false, seen = false, user = false, loud = 0, t0 = 0, sensor = false, first = null;
  function pick(n, sound) {
    if (n === cur) return; lanes[cur].classList.remove("on"); cur = n; lanes[n].classList.add("on"); puck.textContent = NAMES[n];
    tilt.setAttribute("aria-valuenow", n + 1); tilt.setAttribute("aria-valuetext", NAMES[n]); loud = 1; if (sound && live) note("lead", n);
  }
  function sway(now) {
    if (!seen) { t0 = 0; return; } const dt = t0 ? Math.min(.05, (now - t0) / 1000) : .016; t0 = now;
    if (!user && !calm) aim = Math.sin(now / 1500) * .75 + Math.sin(now / 640) * .2;
    at += (aim - at) * (1 - Math.exp(-dt * 11)); loud *= Math.exp(-dt * 1.6);
    const p = (at + 1) / 2 * 8, w = phone.firstElementChild.clientWidth - 28; if (Math.abs(p - cur) > .6) pick(clamp(Math.round(p), 0, 8), user);
    phone.style.setProperty("--t", at.toFixed(3)); puck.style.transform = `translateX(${((p + .5) / 9 * w).toFixed(1)}px)`;
    let d = "M0 60"; const h = 5 + loud * 34; for (let i = 1; i <= 50; i++) { const x = i * 6; d += `L${x} ${(60 + Math.sin(i * (.32 + cur * .06) + now / 70) * h * Math.sin(i / 50 * Math.PI)).toFixed(1)}`; } wave.setAttribute("d", d);
    requestAnimationFrame(sway);
  }
  lanes[cur].classList.add("on");
  new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !seen) { seen = true; requestAnimationFrame(sway); } else if (!v) { seen = false; if (live) stop(); } }).observe(tilt);
  const point = e => { const r = tilt.getBoundingClientRect(); user = true; aim = clamp(((e.clientX - r.left) / r.width - .5) * 2.5, -1, 1); };
  tilt.addEventListener("pointermove", e => { if (!sensor && (e.pointerType === "mouse" ? live || e.buttons : e.buttons)) point(e); });
  tilt.addEventListener("pointerdown", e => { if (e.button || sensor) return; if (!live) start(false); point(e); });
  tilt.addEventListener("keydown", e => { const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!k) return; e.preventDefault(); if (!live) start(false); user = true; const n = clamp(cur + k, 0, 8); aim = n / 4 - 1; pick(n, true); });
  const lean = e => {
    if (e.gamma == null || !live) return; const a = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    const g = a === 90 ? e.beta : a === 270 || a === -90 ? -e.beta : e.gamma; if (first == null) first = clamp(g, -25, 25);
    if (!sensor) { sensor = true; info.textContent = "Lean your phone left and right. Flick it for a drum."; } user = true; aim = clamp((g - first) / 32, -1, 1);
  };
  let flicked = 0; const flick = e => { const a = e.acceleration; if (!live || !a || a.x == null) return; const m = Math.hypot(a.x, a.y, a.z), t = performance.now(); if (m > 15 && t - flicked > 260) { flicked = t; note("drums", Math.abs(a.x) > Math.abs(a.y) ? 1 : 0); loud = 1; } };
  function start(ask) {
    live = true; wake(); load("note-lead").catch(() => {}); tryIt.textContent = "Stop"; tryIt.setAttribute("aria-pressed", "true"); first = null;
    info.textContent = touchy ? "Drag across the phone." : "Move your mouse across the phone.";
    if (!ask || !touchy) return; load("note-drums").catch(() => {});
    const listen = () => { addEventListener("deviceorientation", lean); addEventListener("devicemotion", flick); };
    const O = window.DeviceOrientationEvent, M = window.DeviceMotionEvent;
    if (O && O.requestPermission) Promise.all([O.requestPermission(), M && M.requestPermission ? M.requestPermission() : "granted"]).then(r => { if (r[0] === "granted" && live) listen(); }).catch(() => {}); else if (O) listen();
  }
  function stop() { live = user = sensor = false; removeEventListener("deviceorientation", lean); removeEventListener("devicemotion", flick); tryIt.textContent = "Try the tilt"; tryIt.setAttribute("aria-pressed", "false"); info.textContent = ""; }
  tryIt.addEventListener("click", () => live ? stop() : start(true));

  /* ---------- 3. loops: all of them run together from the first tap, a tap only opens or closes one ---------- */
  const BEAT = 60 / 104, LEN = BEAT * 16, rows = all(".hb-l"), every = $("hb-all"), GAIN = { drums: .9, bass: .75, guitar: 1.5, piano: .8, lead: 1.5 };
  const parts = rows.map(el => ({ el, id: el.dataset.i, on: false, g: null, draw: drawing(el), ring: el.querySelector(".on"), small: el.querySelector("small") }));
  let t1 = 0, playing = false, beat = -1, getting = null;
  const ready = () => getting = getting || Promise.all(parts.map(p => load("loop-" + p.id))).then(fs => {
    t1 = ac.currentTime + .06; parts.forEach((p, i) => { const s = ac.createBufferSource(); p.g = ac.createGain(); p.g.gain.value = 0; s.buffer = fs[i].buf; s.loop = true; s.loopStart = .12; s.loopEnd = .12 + LEN; s.connect(p.g); p.g.connect(out); s.start(t1, .12); p.src = s; });
  }).catch(e => { getting = null; throw e; });
  function halt() { parts.forEach(p => { if (p.src) { p.src.stop(ac.currentTime + .15); p.src = null; } p.g = null; }); getting = null; playing = false; }
  async function set(changes) {
    if (!wake()) return; for (const [p, on] of changes) { p.on = on; p.el.setAttribute("aria-pressed", on); p.small.textContent = on ? "Playing" : "Tap to add"; }
    const any = parts.some(p => p.on); every.textContent = parts.every(p => p.on) ? "Stop" : "Play them all";
    try { if (any) await ready(); } catch { parts.forEach(p => { p.on = false; p.el.setAttribute("aria-pressed", "false"); p.small.textContent = "Could not load"; }); every.textContent = "Try again"; return; }
    if (!getting) return; const t = ac.currentTime; parts.forEach(p => { if (p.g) p.g.gain.setTargetAtTime(p.on ? GAIN[p.id] : 0, t, .02); });
    if (!parts.some(p => p.on)) return halt(); if (!playing) { playing = true; beat = -1; requestAnimationFrame(turnRings); }
  }
  function turnRings() {
    if (!playing) return; const b = Math.max(0, ac.currentTime - (ac.outputLatency || 0) - t1) / BEAT, q = Math.floor(b * 2);
    for (const p of parts) if (p.on) p.ring.style.setProperty("--p", (b % 16 / 16 * 100).toFixed(2));
    if (q !== beat) { beat = q; const e = q % 8; for (const p of parts) if (p.on && (p.id === "drums" || p.id === "piano" || e % 2 === 0)) p.draw(p.id === "drums" ? (e % 2 ? 2 : e % 4 ? 1 : 0) : (q * 3) % SET[p.id].n); }
    requestAnimationFrame(turnRings);
  }
  parts.forEach(p => p.el.addEventListener("click", () => set([[p, !p.on]])));
  every.addEventListener("click", () => { const go = !parts.every(p => p.on); set(parts.map(p => [p, go])); });
  const quiet = () => { if (parts.some(p => p.on)) set(parts.map(p => [p, false])); };

  /* ---------- 4. a taste of every instrument ---------- */
  let taste = null;
  $("hb-tiles").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b || !wake()) return; const same = taste && taste.b === b; if (taste) { taste.end(); } if (same) return;
    quiet(); const me = taste = { b, end() { b.classList.remove("on"); if (this.s) this.s.stop(); if (taste === me) taste = null; } }; b.classList.add("on");
    try { const f = await load("taste-" + b.dataset.t); if (taste !== me) return; const s = me.s = ac.createBufferSource(); s.buffer = f.buf; s.connect(out); s.onended = () => { me.s = null; if (taste === me) me.end(); }; s.start(0, f.lead); } catch { me.end(); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { quiet(); if (live) stop(); if (taste) taste.end(); } });

  /* ---------- 5. the five strings of the opening ---------- */
  const cv = $("hb-strings"), q = cv.getContext("2d"), COL = ["#ffc94a", "#ff5f38", "#8fdcc0", "#8a6bff", "#f2849f"], line = COL.map(() => new Spring(620, 4.2, () => paint())); let W = 0, H = 0, py = null, frame = 0;
  const yOf = i => W < 700 ? H - 95 + (i - 2) * 17 : H * .5 + (i - 2) * Math.min(30, H * .05);
  function paint() { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { q.clearRect(0, 0, W, H); q.lineCap = "round"; q.globalAlpha = .55; line.forEach((s, i) => { q.strokeStyle = COL[i]; q.lineWidth = 4 - i * .4; q.beginPath(); q.moveTo(W < 700 ? -10 : W * .55, yOf(i)); q.quadraticCurveTo(W * (W < 700 ? .5 : .78), yOf(i) + s.a * 2, W + 10, yOf(i)); q.stroke(); }); }); }
  const size = () => { const d = Math.min(devicePixelRatio, 2), r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; q.setTransform(d, 0, 0, d, 0, 0); paint(); };
  new ResizeObserver(size).observe(cv);
  cv.parentNode.addEventListener("pointermove", e => { const y = e.clientY - cv.getBoundingClientRect().top; if (py != null && (W < 700 || e.clientX > W * .5)) line.forEach((s, i) => { const l = yOf(i); if ((py - l) * (y - l) < 0) s.kick(clamp((y - py) * 26, -420, 420)); }); py = y; });
  cv.parentNode.addEventListener("pointerleave", () => { py = null; });
  new IntersectionObserver(e => { if (e[0].isIntersecting) line.forEach((s, i) => setTimeout(() => s.kick(330 - i * 40), i * 90)); }, { threshold: .4 }).observe(cv);

  /* ---------- screenshots ---------- */
  const lb = $("lightbox"), lbImg = $("lightbox-img"), lbClose = $("lightbox-close"); let opener = null;
  all("#gallery button").forEach(b => b.addEventListener("click", () => {
    const im = b.querySelector("img"); opener = b; lbImg.src = im.src; lbImg.alt = im.alt; lb.hidden = false; document.body.style.overflow = "hidden"; lbClose.focus();
  }));
  const close = () => { if (lb.hidden) return; lb.hidden = true; document.body.style.overflow = ""; if (opener) opener.focus(); };
  lbClose.addEventListener("click", close); lb.addEventListener("click", e => { if (e.target === lb) close(); });
  addEventListener("keydown", e => { if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "Tab") { e.preventDefault(); lbClose.focus(); } });
})();
