/* Studio pages: the grow field (ScaleUp orb, or the studio Spark on the home page), the scroll thread, the manifesto, the size ladder
   and a playable Dockit harbour. No libraries. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = id => document.getElementById(id);

  /* ---------- 1. Grow field: steer the orb, absorb what's smaller, avoid what's bigger ---------- */
  const cv = $("grow");
  /* ---------- 1b. Spark constellation (home): tiny sparks drift, then gather into our logo spark where you point ---------- */
  if (cv && cv.dataset.mode === "spark") {
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1, ps = [], ptr = null, last = 0, raf = 0, vis = true, cx = 0, cy = 0, k = 0, R = 100;
    const rnd = (a, b) => a + Math.random() * (b - a);
    // a point on the logo spark: four curved arms; most on the outline, some inside
    const q = (a, c, b, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;
    const C = .07, ARMS = [[0, -1, C, -C, 1, 0], [1, 0, C, C, 0, 1], [0, 1, -C, C, -1, 0], [-1, 0, -C, -C, 0, -1]];
    const shapePt = () => {
      const [x0, y0, x1, y1, x2, y2] = ARMS[(Math.random() * 4) | 0], t = Math.random();
      const sc = Math.random() < .62 ? 1 : Math.sqrt(Math.random()) * .92;
      return [q(x0, x1, x2, t) * sc, q(y0, y1, y2, t) * sc];
    };
    const home = () => W >= 760 ? [W * .76, H * .48] : [W * .5, H * .84];
    const size = () => {
      const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(W, H) * (W >= 760 ? .3 : .17);
      const n = Math.round(Math.min(260, Math.max(110, W * H / 4200)));
      ps = Array.from({ length: n }, (_, i) => {
        const [sx, sy] = shapePt();
        return { x: rnd(0, W), y: rnd(0, H), vx: rnd(-.18, .18), vy: rnd(-.14, .14), sx, sy, r: rnd(1.4, 3.6) * (Math.random() < .08 ? 1.8 : 1),
          ember: Math.random() < .55, a: rnd(0, 6.28), tw: rnd(.6, 1.6), joins: i % 5 !== 0 };
      });
      [cx, cy] = home();
    };
    const star = (x, y, r) => { const c = r * .18; ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + c, y - c, x + r, y);
      ctx.quadraticCurveTo(x + c, y + c, x, y + r); ctx.quadraticCurveTo(x - c, y + c, x - r, y); ctx.quadraticCurveTo(x - c, y - c, x, y - r); };
    const frame = now => {
      raf = 0; if (!vis) return;
      ctx.clearRect(0, 0, W, H);
      const live = ptr && now - last < 3500;
      // gather: follows the pointer; idle, it forms on the right every few seconds, then lets go
      let goal;
      if (reduce) goal = 1;
      else if (live) goal = 1;
      else { const ph = (now / 1000) % 11; goal = ph > 2 && ph < 7.5 ? 1 : 0; }
      k += (goal - k) * (reduce ? 1 : .035);
      const [hx, hy] = live ? [ptr.x, ptr.y] : home();
      cx += (hx - cx) * (reduce ? 1 : .08); cy += (hy - cy) * (reduce ? 1 : .08);
      const rot = reduce ? 0 : Math.sin(now / 3000) * .06;
      const cs = Math.cos(rot), sn = Math.sin(rot);
      for (const p of ps) {
        if (!reduce) { p.x += p.vx; p.y += p.vy; p.a += .02 * p.tw; }
        if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10; if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10;
        if (p.joins) {
          const tx = cx + (p.sx * cs - p.sy * sn) * R, ty = cy + (p.sx * sn + p.sy * cs) * R;
          const pull = reduce ? k : k * .09;
          p.x += (tx - p.x) * pull; p.y += (ty - p.y) * pull;
        }
      }
      // faint lines between close sparks, stronger once they have gathered
      const L = W >= 760 ? 34 : 26;
      ctx.lineWidth = 1;
      for (let i = 0; i < ps.length; i++) { const a = ps[i]; if (!a.joins) continue;
        for (let j = i + 1; j < ps.length; j++) { const b = ps[j]; const dx = a.x - b.x, dy = a.y - b.y;
          if (dx > L || dx < -L || dy > L || dy < -L) continue; const d = Math.hypot(dx, dy); if (d > L) continue;
          ctx.strokeStyle = `rgba(255,120,70,${(.05 + .22 * k) * (1 - d / L)})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } }
      // soft glow at the heart of the spark
      if (k > .05) { const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * .55);
        g.addColorStop(0, `rgba(255,95,38,${.22 * k})`); g.addColorStop(1, "rgba(255,95,38,0)"); ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2); }
      for (const p of ps) {
        const tw = .55 + .45 * Math.sin(p.a);
        ctx.fillStyle = p.ember ? `rgba(255,110,55,${.55 + .45 * tw})` : `rgba(241,237,230,${.35 + .45 * tw})`;
        ctx.beginPath(); star(p.x, p.y, p.r * (.8 + .3 * tw)); ctx.fill();
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const move = e => { const r = cv.getBoundingClientRect(); ptr = { x: e.clientX - r.left, y: e.clientY - r.top }; last = performance.now(); if (reduce) go(); };
    const hero = cv.parentElement;
    hero.addEventListener("pointermove", move); hero.addEventListener("pointerdown", move);
    hero.addEventListener("pointerleave", () => { ptr = null; });
    new ResizeObserver(() => { size(); go(); }).observe(cv);
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) go(); }).observe(cv);
    size(); go();
  }
  if (cv && !cv.dataset.mode) {
    const ctx = cv.getContext("2d");
    // On the studio home page (data-mode="studio") the player is our Spark and the pieces mix ScaleUp cubes with Dockit boats.
    const STUDIO = cv.dataset.mode === "studio";
    const NAMES = STUDIO ? Array.from({ length: 20 }, (_, i) => String(i + 1)) : ["a speck", "a quark", "a proton", "an atom", "a molecule", "a virus", "a cell", "a grain of sand", "an ant",
      "a mouse", "a cat", "a human", "a car", "a house", "a mountain", "a moon", "a planet", "a star", "a galaxy", "the universe"];
    const nameEl = $("grow-name"), countEl = $("grow-count"), hint = $("grow-hint");
    let W = 0, H = 0, dpr = 1, bits = [], me, eaten = 0, pointer = null, lastMove = 0, raf = 0, visible = true;
    const css = getComputedStyle(document.body), V = n => css.getPropertyValue(n).trim();
    const TONES = [V("--pc1"), V("--pc2"), V("--pc3")], SIDE_L = V("--pcl"), SIDE_R = V("--pcr"), THR = V("--thr"), ORB = [V("--orb1"), V("--orb2"), V("--orb3")];
    const DK = ["#f3a6b8", "#86d9c4", "#9cc8f5", "#ffd36b", "#c7b2f2"];
    const rnd = (a, b) => a + Math.random() * (b - a);
    const spawn = (avoid) => {
      const base = me ? me.r : 12; const s = Math.random() < .7 ? rnd(6, base * .95) : rnd(base * 1.25, base * 2.6);
      let x, y, n = 0;
      do { x = rnd(0, W); y = rnd(0, H); n++; } while (avoid && Math.hypot(x - me.x, y - me.y) < me.r + s + 60 && n < 20);
      const boat = STUDIO && Math.random() < .5;
      return { x, y, s: Math.max(3, s), vx: rnd(-.25, .25), vy: rnd(-.2, .2), a: rnd(0, 6.28), va: rnd(-.01, .01),
        t: boat ? DK[(Math.random() * DK.length) | 0] : TONES[(Math.random() * 3) | 0], boat };
    };
    const reset = () => {
      me = { x: W * .7, y: H * .62, r: 12, tx: W * .7, ty: H * .62, flash: 0 };
      eaten = 0; bits = [];
      const n = Math.round(Math.min(70, W * H / 16000));
      for (let i = 0; i < n; i++) bits.push(spawn(true));
      paintHud();
    };
    const paintHud = () => {
      const lvl = Math.min(NAMES.length - 1, Math.floor(Math.log(me.r / 12) / Math.log(1.15)));
      nameEl.textContent = NAMES[Math.max(0, lvl)]; countEl.textContent = eaten;
      return lvl;
    };
    const size = () => {
      const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!me) reset();
    };
    // An isometric cube: three faces, like little game pieces.
    const cube = (b) => {
      const h = b.s * .62, w = h * .87;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.sin(b.a) * .35);
      const face = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); };
      face([0, -h, w, -h / 2, 0, 0, -w, -h / 2], b.t);
      face([-w, -h / 2, 0, 0, 0, h, -w, h / 2], SIDE_L);
      face([w, -h / 2, 0, 0, 0, h, w, h / 2], SIDE_R);
      ctx.restore();
    };
    // A Dockit piece: a rounded harbour tile with a little boat on it.
    const boatTile = (b) => {
      const s = b.s * .9, r = s * .22;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.sin(b.a) * .3);
      ctx.globalAlpha = .9; ctx.fillStyle = b.t; ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, r); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = "#1d2a44";
      const w = s * .62, h = s * .2, y = s * .08;
      ctx.beginPath(); ctx.moveTo(-w / 2, y - h / 2); ctx.lineTo(w / 2, y - h / 2); ctx.lineTo(w / 2 - h * .7, y + h / 2); ctx.lineTo(-w / 2 + h * .7, y + h / 2); ctx.closePath(); ctx.fill();
      ctx.fillRect(-s * .06, y - h / 2 - s * .22, s * .12, s * .22);
      ctx.restore();
    };
    // The Spark from our logo: a four-point star with curved sides.
    const spark = (x, y, r, rot) => {
      const c = r * .07;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath(); ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(c, -c, r, 0); ctx.quadraticCurveTo(c, c, 0, r); ctx.quadraticCurveTo(-c, c, -r, 0); ctx.quadraticCurveTo(-c, -c, 0, -r);
      ctx.closePath(); ctx.restore();
    };
    const frame = () => {
      raf = 0; if (!visible) return;
      ctx.clearRect(0, 0, W, H);
      const now = performance.now();
      // Without a player, the orb wanders on its own so the page is alive.
      if (!pointer || now - lastMove > 6000) {
        let best = null, bd = 1e9;
        for (const b of bits) if (b.s < me.r * 1.6) { const d = Math.hypot(b.x - me.x, b.y - me.y); if (d < bd) { bd = d; best = b; } }
        if (best) { me.tx = best.x; me.ty = best.y; }
      } else { me.tx = pointer.x; me.ty = pointer.y; }
      const k = reduce ? 1 : .08; me.x += (me.tx - me.x) * k; me.y += (me.ty - me.y) * k;
      // Threads between close pieces (the site's ember line).
      ctx.strokeStyle = `rgba(${THR},.55)`; ctx.lineWidth = 1;
      for (let i = 0; i < bits.length; i += 3) { const a = bits[i], b = bits[(i + 7) % bits.length];
        if (Math.hypot(a.x - b.x, a.y - b.y) < 70) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        if (!reduce) { b.x += b.vx; b.y += b.vy; b.a += b.va; }
        if (b.x < -40) b.x = W + 30; if (b.x > W + 40) b.x = -30; if (b.y < -40) b.y = H + 30; if (b.y > H + 40) b.y = -30;
        const d = Math.hypot(b.x - me.x, b.y - me.y);
        if (d < me.r + b.s * .4) {
          if (b.s < me.r * 1.05) { // absorb
            me.r = Math.min(Math.min(W, H) * .22, Math.sqrt(me.r * me.r + b.s * b.s * .35)); eaten++;
            bits.splice(i, 1); bits.push(spawn(true));
            const before = nameEl.textContent; const lvl = paintHud();
            if (nameEl.textContent !== before && pointer) $("live").textContent = STUDIO ? "Level " + nameEl.textContent + "." : "You are now " + nameEl.textContent + ".";
            if (lvl >= NAMES.length - 1) { hint.textContent = STUDIO ? "Top level. New round starting." : "You became the universe. It starts again, as all good things do."; setTimeout(reset, 1800); }
            continue;
          } else if (pointer && now - lastMove < 6000) { // bigger: you get bumped away
            const ang = Math.atan2(me.y - b.y, me.x - b.x); me.x += Math.cos(ang) * 14; me.y += Math.sin(ang) * 14; me.flash = 1;
          }
        }
        if (b.boat) boatTile(b); else cube(b);
        if (b.s >= me.r * 1.05 && d < me.r + b.s + 40) { ctx.strokeStyle = `rgba(${THR},.85)`; ctx.lineWidth = 1.5; ctx.strokeRect(b.x - b.s * .6, b.y - b.s * .6, b.s * 1.2, b.s * 1.2); }
      }
      if (STUDIO) { // the Spark, turning slowly
        const R = me.r * 1.8, rot = reduce ? 0 : now / 4000;
        const g = ctx.createRadialGradient(me.x, me.y, R * .05, me.x, me.y, R);
        g.addColorStop(0, ORB[0]); g.addColorStop(.35, ORB[1]); g.addColorStop(1, me.flash > 0 ? "#5a1400" : ORB[2]);
        spark(me.x, me.y, R, rot); ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = `rgba(${THR},.35)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(me.x, me.y, me.r + 10, 0, 6.283); ctx.stroke();
        me.flash = Math.max(0, me.flash - .05);
        if (!reduce) raf = requestAnimationFrame(frame);
        return;
      }
      // The orb
      const g = ctx.createRadialGradient(me.x - me.r * .35, me.y - me.r * .4, me.r * .1, me.x, me.y, me.r);
      g.addColorStop(0, ORB[0]); g.addColorStop(.5, ORB[1]); g.addColorStop(1, me.flash > 0 ? "#5a1400" : ORB[2]);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(me.x, me.y, me.r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = `rgba(${THR},.35)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(me.x, me.y, me.r + 8, 0, 6.283); ctx.stroke();
      me.flash = Math.max(0, me.flash - .05);
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const move = e => { const r = cv.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; lastMove = performance.now(); if (reduce) go(); };
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerdown", move);
    cv.addEventListener("pointerleave", () => { pointer = null; });
    new ResizeObserver(() => { size(); go(); }).observe(cv);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) go(); }).observe(cv);
    size(); go();
  }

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
    const MAP = ["AAABB", "ADBBC", "DDDCC", "DDDEE", "EEEEE"];
    const COL = { A: "#f3a6b8", B: "#86d9c4", C: "#9cc8f5", D: "#ffd36b", E: "#c7b2f2" };
    const NAME = { A: "pink", B: "mint", C: "blue", D: "yellow", E: "lilac" };
    const SOL = [0, 2, 4, 1, 3];
    const st = Array.from({ length: 25 }, () => 0); // 0 empty, 1 X, 2 boat
    const status = $("dk-status"), rules = $("dk-rules");
    const cells = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const b = document.createElement("button"); b.type = "button"; b.className = "cell"; 
      const g = MAP[r][c]; b.style.setProperty("--c", COL[g]);
      if (r === 0 || MAP[r - 1][c] !== g) b.classList.add("wt"); if (r === 4 || MAP[r + 1][c] !== g) b.classList.add("wb");
      if (c === 0 || MAP[r][c - 1] !== g) b.classList.add("wl"); if (c === 4 || MAP[r][c + 1] !== g) b.classList.add("wr");
      b.dataset.i = r * 5 + c; b.tabIndex = r === 0 && c === 0 ? 0 : -1;
      b.addEventListener("click", () => { st[r * 5 + c] = (st[r * 5 + c] + 1) % 3; paint(); });
      b.addEventListener("keydown", e => {
        const m = { ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (m == null) return;
        e.preventDefault(); const j = r * 5 + c + m; if (j < 0 || j > 24 || (Math.abs(m) === 1 && Math.floor(j / 5) !== r)) return;
        cells[r * 5 + c].tabIndex = -1; cells[j].tabIndex = 0; cells[j].focus();
      });
      cells.push(b); H.append(b);
    }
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
      H.classList.toggle("won", won);
      status.textContent = won ? "Docked! That's Dockit. 500 more harbours in the app." :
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
    paint();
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
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { v.removeAttribute("autoplay"); v.pause(); b.setAttribute("aria-pressed", "true"); b.setAttribute("aria-label", "Play the gameplay video"); }
  b.addEventListener("click", () => { const p = b.getAttribute("aria-pressed") !== "true";
    p ? v.pause() : v.play(); b.setAttribute("aria-pressed", String(p)); b.setAttribute("aria-label", (p ? "Play" : "Pause") + " the gameplay video"); });
})();
