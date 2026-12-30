/* Game pages: the ScaleUp grow field, the size ladder and the playable Dockit harbour. No libraries. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = id => document.getElementById(id);

  /* ---------- 1. Grow field: steer the orb, absorb what's smaller, avoid what's bigger ---------- */
  const cv = $("grow");
  if (cv) {
    const ctx = cv.getContext("2d");
    // The game's own art, smallest thing first (one picture, 20 squares of 128px)
    const NAMES = ["a Planck speck", "a quark", "a proton", "a hydrogen atom", "a strand of DNA", "a flu virus", "a red blood cell", "a grain of sand", "an ant",
      "a bee", "a mouse", "a cat", "a person", "an elephant", "a blue whale", "the Eiffel Tower", "a dwarf planet", "the Earth", "the Sun", "the Milky Way"];
    const sheet = new Image(), ship = new Image(); sheet.src = "/assets/su-field.webp"; ship.src = "/assets/su-ship.webp";
    const nameEl = $("grow-name"), countEl = $("grow-count"), hint = $("grow-hint"), MAX = NAMES.length - 1, STEP = 4;
    let W = 0, H = 0, X0 = 0, Y0 = 0, bits = [], me, eaten = 0, pointer = null, lastMove = -1e9, raf = 0, visible = true, puffs = [];
    let shape = ""; const rnd = (a, b) => a + Math.random() * (b - a);
    const lvl = () => Math.min(MAX, Math.floor(eaten / STEP)), unit = () => W < 700 ? .72 : 1;
    // A thing's size on screen follows how far it is from you on the ladder, so growing always reads as growing.
    const px = i => Math.max(13, (30 + (i - lvl()) * 13) * unit());
    const spawn = away => { const L = lvl(), i = Math.max(0, Math.min(MAX, L + (Math.random() < .56 ? -((Math.random() * 2.4) | 0) : 1 + ((Math.random() * 9) | 0)))); let x, y, n = 0;
      do { x = rnd(X0, W); y = rnd(Y0, H); n++; } while (away && Math.hypot(x - me.x, y - me.y) < 150 && n < 20);
      return { x, y, i, s: 0, vx: rnd(-.28, .28), vy: rnd(-.22, .22), a: rnd(-.3, .3), va: rnd(-.004, .004) }; };
    const paintHud = () => { nameEl.textContent = NAMES[lvl()]; countEl.textContent = eaten; };
    const reset = () => { eaten = 0; me = { x: (X0 + W) / 2, y: (Y0 + H) / 2, r: 24 * unit(), a: 0, hit: 0, tx: W, ty: H / 2 }; bits = [];
      const n = Math.round(Math.max(12, Math.min(34, (W - X0) * (H - Y0) / 17000))); for (let i = 0; i < n; i++) bits.push(spawn(true)); paintHud(); };
    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      // The game stays clear of the words: beside them on a wide screen, below them on a phone.
      const t = cv.parentElement.querySelector(".st-hero-in").lastElementChild.getBoundingClientRect(), h1 = cv.parentElement.querySelector(".l2").getBoundingClientRect(); const wide = W > 900; X0 = wide ? Math.max(t.right, h1.right) - r.left - 10 : 0; Y0 = wide ? 0 : t.bottom - r.top + 10; if (H - Y0 < 200) Y0 = Math.max(0, H - 200);
      const key = wide + "|" + Math.round(W); if (!me || key !== shape) { shape = key; reset(); } };
    let last = 0;
    const frame = now => {
      raf = 0; if (!visible) return; const dt = Math.min(2.5, (now - last) / 16.7 || 1); last = now; ctx.clearRect(0, 0, W, H);
      const steering = pointer && now - lastMove < 5000, L = lvl();
      if (steering) { me.tx = pointer.x; me.ty = pointer.y; }
      else { let best = null, bd = 1e9; for (const b of bits) if (b.i <= L) { const d = Math.hypot(b.x - me.x, b.y - me.y); if (d < bd) { bd = d; best = b; } } if (best) { me.tx = best.x; me.ty = best.y; } }
      const ddx = me.tx - me.x, ddy = me.ty - me.y, dist = Math.hypot(ddx, ddy), v = reduce && !steering ? 0 : Math.min(dist * .09, steering ? 13 : 2.2) * dt;
      if (dist > 2) { me.x += ddx / dist * v; me.y += ddy / dist * v; let da = Math.atan2(ddy, ddx) - me.a; da = Math.atan2(Math.sin(da), Math.cos(da)); me.a += da * .12 * dt; }
      me.x = Math.max(X0 + me.r * 2, Math.min(W, me.x)); me.y = Math.max(Y0 + me.r * 2, Math.min(H, me.y));
      const R = (25 + L * .5) * unit(); me.r += (R - me.r) * .1; me.hit = Math.max(0, me.hit - .03 * dt);
      bits.sort((a, b) => b.i - a.i);
      for (let q = bits.length - 1; q >= 0; q--) { const b = bits[q], want = px(b.i); b.s = reduce ? want : b.s + (want - b.s) * .06 * dt;
        if (!reduce) { b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; }
        const m = b.s; const lx = X0 ? X0 : -m, ly = Y0 ? Y0 : -m; if (b.x < lx) b.x = W + m; if (b.x > W + m) b.x = lx; if (b.y < ly) b.y = H + m; if (b.y > H + m) b.y = ly;
        if (Math.hypot(b.x - me.x, b.y - me.y) < me.r + b.s * .32 && b.s > want * .8) {
          if (b.i <= L) { eaten++; puffs.push({ x: b.x, y: b.y, t: 1, s: b.s }); bits.splice(q, 1); bits.push(spawn(true)); const was = nameEl.textContent; paintHud();
            if (nameEl.textContent !== was) { me.hit = -1; if (steering) $("live").textContent = "You are now " + nameEl.textContent + ".";
              if (lvl() === MAX) { hint.textContent = "You are a galaxy. In the full game, 9 more levels are bigger still."; setTimeout(() => { bits = []; reset(); }, 6000); } } }
          else if (steering) { const g = Math.atan2(me.y - b.y, me.x - b.x); me.x += Math.cos(g) * 9; me.y += Math.sin(g) * 9; me.hit = 1; } } }
      for (const b of bits) { const near = b.i > L && Math.hypot(b.x - me.x, b.y - me.y) < me.r + b.s + 60; ctx.save(); ctx.translate(b.x, b.y);
        ctx.globalAlpha = Math.max(0, Math.min(1, Math.min(X0 ? (b.x - X0 - b.s * .4) / 70 : 1, Y0 ? (b.y - Y0 - b.s * .4) / 50 : 1))); // fade in at the edge of the words
        if (near) { ctx.strokeStyle = "rgba(255,143,200,.9)"; ctx.lineWidth = 2; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(0, 0, b.s * .62, 0, 6.3); ctx.stroke(); }
        ctx.rotate(b.a); if (sheet.complete && sheet.naturalWidth) ctx.drawImage(sheet, b.i * 128, 0, 128, 128, -b.s / 2, -b.s / 2, b.s, b.s); ctx.restore(); }
      puffs = puffs.filter(p => (p.t -= .05 * dt) > 0); for (const p of puffs) { ctx.strokeStyle = `rgba(63,224,200,${p.t})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1.1 - p.t * .7), 0, 6.3); ctx.stroke(); }
      // you: the game's first ship in its bubble
      ctx.save(); ctx.translate(me.x, me.y); ctx.setLineDash([7, 7]); ctx.lineDashOffset = reduce ? 0 : -now / 50; ctx.strokeStyle = "rgba(63,224,200,.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, me.r * 1.9, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = me.hit > 0 ? `rgba(255,120,170,${.2 + .4 * me.hit})` : `rgba(150,140,255,${.22 - .3 * Math.min(0, me.hit)})`; ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.beginPath(); ctx.arc(0, 0, me.r, 0, 6.3); ctx.fill(); ctx.stroke(); if (me.hit < 0) me.hit = Math.min(0, me.hit + .03 * dt);
      ctx.rotate(me.a); const z = me.r * 1.7; if (ship.complete && ship.naturalWidth) ctx.drawImage(ship, -z / 2, -z / 2, z, z); ctx.restore();
      if (!reduce || steering) go();
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const move = e => { const r = cv.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; lastMove = performance.now(); go(); };
    const area = cv.parentElement; area.addEventListener("pointermove", move); area.addEventListener("pointerdown", move); area.addEventListener("pointerleave", () => { pointer = null; });
    sheet.onload = ship.onload = go;
    new ResizeObserver(() => { size(); go(); }).observe(cv);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) go(); }).observe(cv);
    size(); go();
  }

  /* Trailer pictures sit far down the page, so they wait until everything above them has loaded */
  const posters = () => document.querySelectorAll("video[data-poster]").forEach(v => { v.poster = v.dataset.poster; });
  if (document.readyState === "complete") posters(); else addEventListener("load", posters, { once: true });

  /* ---------- 2. The thread ---------- */
  const thread = document.querySelector(".thread");
  const onScroll = () => {
    if (thread) {
      const r = thread.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * .6 - r.top) / r.height));
      thread.style.setProperty("--p", p.toFixed(4));
    }
    light(); ladder();
  };

  /* ---------- 3. Manifesto: words light up ---------- */
  const man = $("manifest"); let words = [];
  if (man) {
    const wrap = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(t => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.append(t); return; }
            const s = document.createElement("span"); s.className = "w"; s.textContent = t; frag.append(s);
          });
          n.replaceWith(frag);
        } else wrap(n);
      });
    };
    wrap(man); words = [...man.querySelectorAll(".w")];
  }
  const light = () => {
    if (!words.length) return;
    if (reduce) { words.forEach(w => w.classList.add("on")); return; }
    const r = man.getBoundingClientRect();
    const p = (innerHeight * .78 - r.top) / (r.height + innerHeight * .3);
    const n = Math.round(Math.max(0, Math.min(1, p)) * words.length);
    words.forEach((w, i) => w.classList.toggle("on", i < n));
  };

  /* ---------- 4. ScaleUp ladder ---------- */
  const scene = document.querySelector(".st-scale"), orb = $("ladder-orb"), steps = [...document.querySelectorAll("#ladder li")];
  const ladder = () => {
    if (!scene || !steps.length) return;
    const r = scene.getBoundingClientRect();
    const span = Math.max(1, r.height - innerHeight);
    const p = Math.max(0, Math.min(1, -r.top / span));
    const i = Math.min(steps.length - 1, Math.floor(p * steps.length * .999));
    steps.forEach((s, k) => s.classList.toggle("on", k <= i));
    const objs = orb.querySelectorAll("img");
    if (objs.length) { objs.forEach((im, k) => im.classList.toggle("on", k === i)); orb.style.setProperty("--o", (.45 + (i / (steps.length - 1)) * .55).toFixed(3)); }
    else orb.style.setProperty("--o", (.06 + (i / (steps.length - 1)) * .94).toFixed(3));
  };
  addEventListener("scroll", () => requestAnimationFrame(onScroll), { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---------- 5. A playable Dockit harbour ---------- */
  const H = $("harbour");
  if (H) {
    const PUZ = [[["AAABB", "ADBBC", "DDDCC", "DDDEE", "EEEEE"], [0, 2, 4, 1, 3]], [["AACBB", "ACCBB", "ACCCC", "DDECC", "DDEEE"], [1, 4, 2, 0, 3]], [["CCABB", "CCABB", "CCCBB", "ECCDB", "ECDDD"], [2, 4, 1, 3, 0]]];
    let L = 0, [MAP, SOL] = PUZ[0];
    const COL = { A: "#f3a6b8", B: "#86d9c4", C: "#9cc8f5", D: "#ffd36b", E: "#c7b2f2" };
    const NAME = { A: "pink", B: "mint", C: "blue", D: "yellow", E: "lilac" };
    const st = Array.from({ length: 25 }, () => 0); // 0 empty, 1 X, 2 boat
    const status = $("dk-status"), rules = $("dk-rules");
    const cells = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const b = document.createElement("button"); b.type = "button"; b.className = "cell"; 
      b.dataset.i = r * 5 + c; b.tabIndex = r === 0 && c === 0 ? 0 : -1;
      b.addEventListener("click", () => { st[r * 5 + c] = (st[r * 5 + c] + 1) % 3; paint(); });
      b.addEventListener("keydown", e => {
        const m = { ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (m == null) return;
        e.preventDefault(); const j = r * 5 + c + m; if (j < 0 || j > 24 || (Math.abs(m) === 1 && Math.floor(j / 5) !== r)) return;
        cells[r * 5 + c].tabIndex = -1; cells[j].tabIndex = 0; cells[j].focus();
      });
      cells.push(b); H.append(b);
    }
    const dress = () => cells.forEach((b, i) => { const r = Math.floor(i / 5), c = i % 5, g = MAP[r][c]; b.style.setProperty("--c", COL[g]);
      b.classList.toggle("wt", r === 0 || MAP[r - 1][c] !== g); b.classList.toggle("wb", r === 4 || MAP[r + 1][c] !== g); b.classList.toggle("wl", c === 0 || MAP[r][c - 1] !== g); b.classList.toggle("wr", c === 4 || MAP[r][c + 1] !== g); });
    const nextB = $("dk-next"); let was = false;
    const paint = () => {
      const boats = []; st.forEach((v, i) => v === 2 && boats.push([Math.floor(i / 5), i % 5]));
      const clash = new Set();
      let colorOk = true, lineOk = true, touchOk = true;
      const by = (f) => { const m = {}; boats.forEach(b => { const k = f(b); (m[k] = m[k] || []).push(b); }); return m; };
      Object.values(by(b => MAP[b[0]][b[1]])).forEach(l => { if (l.length > 1) { colorOk = false; l.forEach(b => clash.add(b[0] * 5 + b[1])); } });
      Object.values(by(b => "r" + b[0])).concat(Object.values(by(b => "c" + b[1]))).forEach(l => { if (l.length > 1) { lineOk = false; l.forEach(b => clash.add(b[0] * 5 + b[1])); } });
      boats.forEach(a => boats.forEach(b => { if (a !== b && Math.abs(a[0] - b[0]) <= 1 && Math.abs(a[1] - b[1]) <= 1) { touchOk = false; clash.add(a[0] * 5 + a[1]); } }));
      const full = boats.length === 5;
      const mark = (k, ok) => { const li = rules.querySelector(`[data-r="${k}"]`); li.classList.toggle("ok", ok && full); li.classList.toggle("bad", !ok); };
      mark("color", colorOk); mark("line", lineOk); mark("touch", touchOk);
      cells.forEach((b, i) => {
        b.classList.toggle("x", st[i] === 1); b.classList.toggle("b", st[i] === 2); b.classList.toggle("clash", clash.has(i));
        const r = Math.floor(i / 5), c = i % 5;
        b.setAttribute("aria-label", `Row ${r + 1}, column ${c + 1}, ${NAME[MAP[r][c]]} pool, ${["empty", "marked X", "boat"][st[i]]}`);
      });
      const won = full && colorOk && lineOk && touchOk;
      H.classList.toggle("won", won); if (won && !was) document.dispatchEvent(new Event("cc:won")); was = won;
      nextB.hidden = !won || L === PUZ.length - 1; $("dk-hint").hidden = won;
      status.textContent = won ? (L < PUZ.length - 1 ? "Docked! Ready for a trickier one?" : "All three docked. Nicely done, captain.") :
        clash.size ? "Two boats break a rule. Look for the outlined squares." :
        `${5 - boats.length} boat${5 - boats.length === 1 ? "" : "s"} to dock.`;
    };
    $("dk-hint").addEventListener("click", () => {
      // Fix one mistake first, otherwise dock the next correct boat.
      const wrong = st.findIndex((v, i) => v === 2 && SOL[Math.floor(i / 5)] !== i % 5);
      if (wrong >= 0) { st[wrong] = 1; paint(); status.textContent = "That boat couldn't stay there, so it's now an X."; return; }
      const r = SOL.findIndex((c, r) => st[r * 5 + c] !== 2);
      if (r < 0) return;
      st[r * 5 + SOL[r]] = 2;
      for (let c = 0; c < 5; c++) if (c !== SOL[r] && st[r * 5 + c] === 0) st[r * 5 + c] = 1;
      paint();
    });
    $("dk-reset").addEventListener("click", () => { st.fill(0); paint(); });
    nextB.addEventListener("click", () => { [MAP, SOL] = PUZ[++L]; st.fill(0); dress(); paint(); cells[0].focus({ preventScroll: true }); });
    dress(); paint();
  }

  /* ---------- 6. Copy the email address ---------- */
  const cp = $("copy-email");
  if (cp) cp.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(cp.dataset.copy); cp.textContent = "Copied"; $("live").textContent = "Email address copied."; }
    catch (e) { location.href = "mailto:" + cp.dataset.copy; }
    setTimeout(() => { cp.textContent = "Copy"; }, 2000);
  });
})();

// Pause button for the home page gameplay video.
(() => {
  const v = document.getElementById("su-video"), b = document.getElementById("su-pause"); if (!v || !b) return;
  let userPaused = false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { userPaused = true; v.removeAttribute("autoplay"); v.pause(); b.setAttribute("aria-pressed", "true"); b.setAttribute("aria-label", "Play the gameplay video"); }
  b.addEventListener("click", () => { const p = b.getAttribute("aria-pressed") !== "true"; userPaused = p;
    p ? v.pause() : v.play().catch(() => {}); b.setAttribute("aria-pressed", String(p)); b.setAttribute("aria-label", (p ? "Play" : "Pause") + " the gameplay video"); });
  // With data-autoplay the video only loads and plays while it is on screen, so the page stays light.
  if (v.hasAttribute("data-autoplay") && "IntersectionObserver" in window)
    new IntersectionObserver(es => { if (es[0].isIntersecting) { if (!userPaused) v.play().catch(() => {}); } else v.pause(); }, { rootMargin: "200px" }).observe(v);
})();
