/* Home hero: one cloud of sparks that gathers into a piece of each game in turn. No libraries.
   Also the "play it here" stage, which loads a game's own page in its small play mode. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.getElementById("sparks"), dock = [...document.querySelectorAll(".hx-dock a")];
  if (cv && dock.length) {
    const ctx = cv.getContext("2d"), T = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
    const ringAt = (r, y, t = rnd(0, T)) => [Math.cos(t) * r, y, Math.sin(t) * r];
    const seg = (a, b) => { const t = Math.random(); return a.map((v, i) => v + (b[i] - v) * t); };
    const sph = r => { const u = rnd(-1, 1), t = rnd(0, T), q = Math.sqrt(1 - u * u); return [q * Math.cos(t) * r, u * r, q * Math.sin(t) * r]; };
    // a turned piece: rings at each step of the profile plus the lines that join them
    const lathe = (prof, ribs) => { const i = (Math.random() * (prof.length - 1)) | 0, [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
      if (Math.random() < .6) return ringAt(r0, y0); const k = Math.random(), t = ((Math.random() * ribs) | 0) / ribs * T; return ringAt(r0 + (r1 - r0) * k, y0 + (y1 - y0) * k, t); };
    const loop = pts => { const i = (Math.random() * pts.length) | 0; return seg(pts[i], pts[(i + 1) % pts.length]); };
    const box = (w, h, d) => loop([[-w, -h, 0], [w, -h, 0], [w, h, 0], [-w, h, 0]]).map((v, i) => i === 2 ? (Math.random() < .5 ? -d : d) : v);
    const circ = (x, y, r, z) => { const t = rnd(0, T); return [x + Math.cos(t) * r, y + Math.sin(t) * r, z]; };
    const ROOK = [[.62, .95], [.62, .8], [.5, .7], [.4, .56], [.34, .1], [.32, -.3], [.44, -.42], [.44, -.5], [.48, -.62]];
    const HULL = (y, k) => { // boat outline at height y, k = how wide
      const p = []; for (let i = 0; i < 24; i++) { const a = i / 24 * T, x = Math.cos(a); p.push([x * .95 * (k * .3 + .7), y, Math.sin(a) * .4 * k * (x > 0 ? 1 - x * x * .55 : 1)]); } return p; };
    const SHAPES = {
      su: { c: ["#ffcf2e", "#3fe0c8", "#ff8fc8"], pitch: .42, roll: -.3, pt: () => { if (Math.random() < .56) { const y = pick([-.42, -.28, -.14, 0, .14, .28, .42]); return Math.random() < .75 ? ringAt(Math.sqrt(.27 - y * y), y) : sph(.52); }
        const r = pick([.76, .84, 1.02]); return ringAt(r + rnd(-.02, .02), 0); } },
      dk: { c: ["#45c6dd", "#ff7a55", "#f4fbfd"], pitch: .3, pt: () => { const m = Math.random();
        if (m < .3) return loop(HULL(.12, 1)); if (m < .5) return loop(HULL(.55, .62)); if (m < .58) { const i = (Math.random() * 24) | 0; return seg(HULL(.12, 1)[i], HULL(.55, .62)[i]); }
        if (m < .74) { const y = pick([.1, -.28]), q = loop([[-.45, y, -.22], [.12, y, -.22], [.12, y, .22], [-.45, y, .22]]); return q; }
        if (m < .8) return [pick([-.45, .12]), rnd(-.28, .1), pick([-.22, .22])];
        if (m < .9) return lathe([[.13, -.28], [.13, -.62]], 8).map((v, i) => i === 0 ? v - .18 : v);
        return circ(-.18 - rnd(0, .4), -.8 - rnd(0, .16), .08, 0); } },
      au: { c: ["#ff8ad0", "#b78cff", "#8fd0ff"], pitch: .22, pt: () => { const m = Math.random();
        if (m < .5) { const p = sph(.64); p[1] -= .2; return p; } if (m < .66) { const y = rnd(-.5, .3), t = y * 7 + pick([0, 2.1, 4.2]); return ringAt(.34 * Math.cos(y * 2.4), y - .1, t); }
        return lathe([[.34, .5], [.44, .62], [.52, .82], [.56, .9]], 10); } },
      os: { c: ["#ffd45c", "#b9a4f2", "#7fe0c4"], pitch: .62, pt: () => { const m = Math.random(); // the robot vacuum
        if (m < .62) return lathe([[.86, .24], [.92, .1], [.92, -.06], [.84, -.16]], 28); if (m < .78) return ringAt(.3, pick([-.18, -.3])); if (m < .86) return ringAt(rnd(0, .3), -.3);
        if (m < .94) return ringAt(.93, .02, pick([1.32, 1.82]) + rnd(-.09, .09)); return ringAt(.6, -.17, rnd(4.2, 5.2)); } },
      qm: { c: ["#19e08f", "#f1ede6", "#ff8f5c"], pitch: .3, pt: () => { if (Math.random() < .74) return lathe(ROOK, 14);
        const n = (Math.random() * 6) | 0, t = n / 6 * T + rnd(0, .62), a = n / 6 * T; const m = Math.random(); // battlements
        return m < .5 ? ringAt(.5, -.95, t) : m < .8 ? ringAt(.5, rnd(-.95, -.62), pick([a, a + .62])) : ringAt(.5, -.64); } },
      gj: { c: ["#ff5f38", "#ffc94a", "#8fdcc0"], pitch: .1, sway: true, pt: () => { const m = Math.random(), z = pick([-.09, .09]); // the cassette
        if (m < .4) return box(.98, .62, .09); if (m < .5) return loop([[-.78, -.44, z], [.78, -.44, z], [.78, .22, z], [-.78, .22, z]]);
        if (m < .78) return circ(pick([-.38, .38]), -.1, pick([.21, .21, .1]), z); if (m < .86) return loop([[-.38, -.31, z], [.38, -.31, z], [.38, .11, z], [-.38, .11, z]]);
        if (m < .95) return loop([[-.56, .62, z], [-.46, .36, z], [.46, .36, z], [.56, .62, z]]); return circ(pick([-.88, .88]), pick([-.52, .52]), .03, z); } },
    };
    const ids = dock.map(a => a.dataset.g), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    let W = 0, H = 0, R = 100, cx = 0, cy = 0, ps = [], cur = -1, k = 0, next = 0, held = false, paused = reduce, seen = true, raf = 0, t0 = 0, ptr = null, lean = 0, glow = [255, 95, 38];
    const show = (i, now) => { cur = i; const s = SHAPES[ids[i]], cols = s.c.map(rgb); t0 = now;
      for (const p of ps) { if (p.amb) { p.to = cols[p.ci]; continue; } p.s = s.pt(); p.to = cols[p.ci];
        if (!reduce) { const a = Math.atan2(p.y - cy, p.x - cx) + rnd(-.7, .7), v = rnd(5, 17); p.vx += Math.cos(a) * v; p.vy += Math.sin(a) * v; } }
      k = reduce ? 1 : 0; dock.forEach((a, j) => a.classList.toggle("on", j === i)); };
    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      const big = W > 700; R = big ? Math.min(W * .165, H * .31) : Math.min(W * .3, 125); cx = big ? Math.min(W * .8, W / 2 + 430) : W / 2; cy = big ? H * .4 : Math.min(W * .39, 165) + 14;
      const n = big ? 900 : 480, m = Math.round(W * H / 15000);
      ps = Array.from({ length: n + m }, (_, i) => ({ amb: i >= n, x: rnd(0, W), y: rnd(0, H), vx: 0, vy: 0, dx: rnd(-.22, .22), dy: rnd(-.18, .18), r: (i >= n ? rnd(1, 2.2) : rnd(1.3, 3)) * (Math.random() < .06 ? 1.7 : 1),
        a: rnd(0, T), tw: rnd(.6, 1.6), ci: Math.random() < .6 ? 0 : Math.random() < .6 ? 1 : 2, c: [255, 110, 60], to: [255, 110, 60], s: [0, 0, 0], f: 1 }));
      show(Math.max(0, cur), performance.now());
      if (reduce) for (const p of ps) { p.c = p.to; if (!p.amb) { p.x = -1; } } };
    const star = (x, y, r) => { const c = r * .18; ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + c, y - c, x + r, y); ctx.quadraticCurveTo(x + c, y + c, x, y + r); ctx.quadraticCurveTo(x - c, y + c, x - r, y); ctx.quadraticCurveTo(x - c, y - c, x, y - r); };
    const frame = now => {
      raf = 0; if (!seen) return; ctx.clearRect(0, 0, W, H);
      if (!paused && !held && now > next) { show((cur + 1) % ids.length, now); next = now + 5600; }
      const s = SHAPES[ids[cur]], age = (now - t0) / 1000, on = reduce || age > .38;
      k += ((on ? 1 : 0) - k) * .05; lean += ((ptr ? (ptr.x - W / 2) / W : 0) - lean) * .06;
      const yaw = (reduce ? .6 : s.sway ? Math.sin(age * .9) * .55 - .15 : age * .75 + .4) + lean * 1.2, pit = -(s.pitch || .3), cY = Math.cos(yaw), sY = Math.sin(yaw), cP = Math.cos(pit), sP = Math.sin(pit), cR = Math.cos(s.roll || 0), sR = Math.sin(s.roll || 0);
      const g0 = rgb(s.c[0]); glow = glow.map((v, i) => v + (g0[i] - v) * .05);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 2.1), gl = glow.map(v => v | 0).join(); g.addColorStop(0, `rgba(${gl},${.17 * k})`); g.addColorStop(1, `rgba(${gl},0)`); ctx.fillStyle = g; ctx.fillRect(cx - R * 2.2, cy - R * 2.2, R * 4.4, R * 4.4);
      for (const p of ps) {
        p.a += .03 * p.tw; if (p.c !== p.to) p.c = p.c.map((v, i) => v + (p.to[i] - v) * .05);
        if (p.amb || !on) { p.vx = p.vx * .965 + p.dx * .035; p.vy = p.vy * .965 + p.dy * .035; if (p.amb) p.f = 1; }
        else { const [a, b, c] = p.s, x = a * cY + c * sY, z = c * cY - a * sY, y2 = b * cP - z * sP, z2 = b * sP + z * cP, f = 3 / (3 + z2), X = x * cR - y2 * sR, Y = x * sR + y2 * cR;
          p.f += (f - p.f) * .2; const tx = cx + X * R * f, ty = cy + Y * R * f; if (reduce) { p.x = tx; p.y = ty; p.f = f; } else { p.vx = (p.vx + (tx - p.x) * .045) * .78; p.vy = (p.vy + (ty - p.y) * .045) * .78; } }
        if (ptr && !reduce) { const dx = p.x - ptr.x, dy = p.y - ptr.y, d = dx * dx + dy * dy; if (d < 6400 && d > 1) { const q = (1 - Math.sqrt(d) / 80) * 2.2 / Math.sqrt(d); p.vx += dx * q; p.vy += dy * q; } }
        if (!reduce) { p.x += p.vx; p.y += p.vy; }
        if (p.amb) { if (p.x < -9) p.x = W + 9; if (p.x > W + 9) p.x = -9; if (p.y < -9) p.y = H + 9; if (p.y > H + 9) p.y = -9; }
      }
      // threads between near neighbours, found through a coarse grid
      const L = W > 700 ? 23 : 16, cell = new Map(); ctx.lineWidth = 1; ctx.strokeStyle = `rgba(${gl},${.05 + .15 * k})`; ctx.beginPath();
      for (const p of ps) { const gx = p.x / L | 0, gy = p.y / L | 0;
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of cell.get((gx + i) * 4096 + gy + j) || []) if ((p.x - q.x) ** 2 + (p.y - q.y) ** 2 < L * L) { ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); }
        const key = gx * 4096 + gy; cell.has(key) ? cell.get(key).push(p) : cell.set(key, [p]); }
      ctx.stroke();
      for (const p of ps) { const tw = .6 + .4 * Math.sin(p.a); ctx.globalAlpha = p.amb ? .3 + .35 * tw : Math.min(1, Math.max(.22, (p.f - .7) * 2)); ctx.fillStyle = `rgb(${p.c.map(v => v | 0).join()})`; ctx.beginPath(); star(p.x, p.y, p.r * p.f * (.85 + .35 * tw)); ctx.fill(); }
      ctx.globalAlpha = 1; if (!reduce) go();
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const hero = cv.parentElement; let rest = 0;
    dock.forEach((a, i) => { const on = () => { clearTimeout(rest); held = true; if (cur !== i) { show(i, performance.now()); go(); } }, off = () => { rest = setTimeout(() => { held = false; next = performance.now() + 2500; }, 200); };
      a.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") on(); }); a.addEventListener("pointerleave", off); a.addEventListener("focus", on); a.addEventListener("blur", off); });
    hero.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const r = cv.getBoundingClientRect(); ptr = { x: e.clientX - r.left, y: e.clientY - r.top }; });
    hero.addEventListener("pointerleave", () => { ptr = null; });
    const pb = document.getElementById("sparks-pause");
    if (reduce) pb.hidden = true;
    pb.addEventListener("click", () => { paused = !paused; pb.setAttribute("aria-pressed", paused); pb.setAttribute("aria-label", paused ? "Keep changing the picture" : "Stop changing the picture"); next = performance.now(); });
    new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 60) { size(); go(); } }).observe(cv);
    new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) go(); }).observe(cv);
    size(); next = performance.now() + 5600; go();
  }

  /* ---------- Play it here ---------- */
  const stage = document.getElementById("pc-stage");
  if (stage) {
    const tabs = [...document.querySelectorAll(".pc-tabs a")], note = document.getElementById("pc-note"), more = document.getElementById("pc-more"), start = document.getElementById("pc-start"), live = document.getElementById("live");
    let ro = null;
    const load = a => {
      if (ro) ro.disconnect(); stage.querySelector("iframe")?.remove(); document.getElementById("pc-poster")?.remove();
      const f = document.createElement("iframe"); f.title = a.dataset.name + ", playable"; f.src = a.dataset.src; f.allow = "autoplay; fullscreen; accelerometer; gyroscope"; f.style.setProperty("--pb", a.dataset.bg);
      stage.style.height = "";
      f.addEventListener("load", () => { try { const d = f.contentDocument, m = d.querySelector("main");
        if (m) { ro = new ResizeObserver(() => { f.style.height = Math.max(stage.clientHeight && innerWidth > 1080 ? 720 : 0, m.scrollHeight) + "px"; }); ro.observe(m); } else f.style.height = "";
        f.contentWindow.focus(); } catch (e) {} });
      stage.append(f); live.textContent = a.dataset.name + " is loading.";
      choose(a);
    };
    const choose = a => { tabs.forEach(t => t === a ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current")); note.textContent = matchMedia("(pointer: fine)").matches ? a.dataset.note : a.dataset.note.replace(", or use the arrow keys", ""); more.href = a.pathname; more.textContent = "About " + a.dataset.name + " →"; };
    tabs.forEach(a => a.addEventListener("click", e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); load(a); a.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" }); }));
    start.addEventListener("click", () => load(tabs[0]));
    choose(tabs.find(t => t.getAttribute("aria-current")) || tabs[0]);
    const want = new URLSearchParams(location.search).get("game"), t = want && tabs.find(a => a.dataset.id === want); if (t) load(t);
  }

  /* ---------- Copy the studio text on the press page ---------- */
  document.querySelectorAll("[data-copy-from]").forEach(b => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(document.getElementById(b.dataset.copyFrom).textContent.trim()); b.textContent = "Copied"; } catch (e) { b.textContent = "Select the text to copy"; }
    setTimeout(() => { b.textContent = "Copy this text"; }, 2000); }));
})();
