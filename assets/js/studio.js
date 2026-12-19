/* Studio pages: the grow field (ScaleUp orb, or the studio Spark on the home page), the scroll thread, the manifesto, the size ladder
   and a playable Dockit harbour. No libraries. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = id => document.getElementById(id);

  /* ---------- 1. Grow field: steer the orb, absorb what's smaller, avoid what's bigger ---------- */
  const cv = $("grow");
  /* ---------- 1b. Spark constellation (home): sparks gather into a studio shape while the pointer moves,
     scatter the moment it stops, and come back as a different shape next time ---------- */
  if (cv && cv.dataset.mode === "spark") {
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1, ps = [], ptr = null, last = 0, raf = 0, vis = true, cx = 0, cy = 0, R = 100, deep = [], bokeh = [], objs = [], par = { x: 0, y: 0 };
    let gathering = false, shapeI = -1, autoAt = 0, autoOn = false;
    const rnd = (a, b) => a + Math.random() * (b - a);
    // Shapes are drawn once on a small canvas, then read back as points (outline heavy, some fill).
    const SHAPES = [
      ["spark", c => { const r = 92, k = r * .07; c.beginPath(); c.moveTo(100, 100 - r); c.quadraticCurveTo(100 + k, 100 - k, 100 + r, 100);
        c.quadraticCurveTo(100 + k, 100 + k, 100, 100 + r); c.quadraticCurveTo(100 - k, 100 + k, 100 - r, 100); c.quadraticCurveTo(100 - k, 100 - k, 100, 100 - r); c.fill(); }],
      ["rocket", c => { c.translate(100, 100); c.rotate(.6); c.translate(-100, -100);
        c.beginPath(); c.moveTo(100, 8); c.quadraticCurveTo(142, 48, 134, 132); c.lineTo(66, 132); c.quadraticCurveTo(58, 48, 100, 8); c.fill();
        c.beginPath(); c.moveTo(68, 96); c.lineTo(38, 150); c.lineTo(70, 134); c.fill(); c.beginPath(); c.moveTo(132, 96); c.lineTo(162, 150); c.lineTo(130, 134); c.fill();
        c.beginPath(); c.moveTo(80, 140); c.quadraticCurveTo(100, 200, 120, 140); c.fill();
        c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(100, 68, 15, 0, 7); c.fill(); }],
      ["boat", c => { c.beginPath(); c.moveTo(14, 128); c.lineTo(186, 128); c.lineTo(158, 166); c.lineTo(42, 166); c.fill();
        c.fillRect(56, 92, 64, 38); c.fillRect(130, 34, 7, 96); c.beginPath(); c.moveTo(137, 36); c.lineTo(178, 52); c.lineTo(137, 68); c.fill();
        c.globalCompositeOperation = "destination-out"; c.fillRect(66, 101, 14, 14); c.fillRect(94, 101, 14, 14); }],
      ["gull", c => { c.lineWidth = 15; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(14, 92);
        c.quadraticCurveTo(58, 44, 100, 104); c.quadraticCurveTo(142, 44, 186, 92); c.stroke(); c.beginPath(); c.arc(100, 108, 13, 0, 7); c.fill(); }],
      ["controller", c => { c.beginPath(); c.roundRect(24, 66, 152, 70, 35); c.fill(); c.beginPath(); c.arc(52, 134, 27, 0, 7); c.fill(); c.beginPath(); c.arc(148, 134, 27, 0, 7); c.fill();
        c.globalCompositeOperation = "destination-out"; c.fillRect(45, 94, 30, 9); c.fillRect(55, 84, 9, 30);
        for (const [x, y] of [[140, 86], [156, 101], [124, 101], [140, 116]]) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } }],
      ["anchor", c => { c.lineWidth = 10; c.lineCap = "round"; c.beginPath(); c.arc(100, 30, 15, 0, 7); c.stroke();
        c.fillRect(94, 44, 12, 124); c.fillRect(62, 64, 76, 10); c.beginPath(); c.arc(100, 106, 62, .18 * Math.PI, .82 * Math.PI); c.stroke();
        c.beginPath(); c.moveTo(150, 150); c.lineTo(170, 126); c.lineTo(176, 156); c.fill(); c.beginPath(); c.moveTo(50, 150); c.lineTo(30, 126); c.lineTo(24, 156); c.fill(); }],
    ];
    // flat shapes get a little thickness so they can sway in 3D
    const flat = SHAPES.map(([name, draw]) => {
      const oc = document.createElement("canvas"); oc.width = oc.height = 200; const c = oc.getContext("2d");
      c.fillStyle = c.strokeStyle = "#000"; draw(c);
      const d = c.getImageData(0, 0, 200, 200).data, on = (x, y) => x >= 0 && y >= 0 && x < 200 && y < 200 && d[(y * 200 + x) * 4 + 3] > 120;
      const edge = [], fill = [];
      for (let y = 0; y < 200; y += 2) for (let x = 0; x < 200; x += 2) if (on(x, y)) {
        const e = !on(x - 3, y) || !on(x + 3, y) || !on(x, y - 3) || !on(x, y + 3);
        (e ? edge : fill).push([(x - 100) / 100, (y - 100) / 100]); }
      return { name, spin: false, pt: () => { const src = Math.random() < .78 || !fill.length ? edge : fill; const [x, y] = src[(Math.random() * src.length) | 0];
        return [x + rnd(-.012, .012), y + rnd(-.012, .012), rnd(-.09, .09)]; } };
    });
    // true 3D shapes, built from points and turned in space
    const T = 6.2832, pick = a => a[(Math.random() * a.length) | 0];
    const sph = r => { const u = rnd(-1, 1), t = rnd(0, T), q = Math.sqrt(1 - u * u); return [q * Math.cos(t) * r, u * r, q * Math.sin(t) * r]; };
    const seg = (a, b) => { const t = Math.random(); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
    const ring = (n, r, y) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * T) * r, y, Math.sin(i / n * T) * r]);
    const GIR = ring(8, .82, -.22), TAB = ring(8, .46, -.58), CUL = [0, .95, 0];
    const GEM = [...GIR.map((v, i) => [v, GIR[(i + 1) % 8]]), ...TAB.map((v, i) => [v, TAB[(i + 1) % 8]]), ...GIR.map((v, i) => [v, TAB[i]]), ...GIR.map(v => [v, CUL])];
    const S3 = [
      { name: "cube", spin: true, pt: () => { const s = .6;
        if (Math.random() < .68) { const ax = (Math.random() * 3) | 0, p = [0, 0, 0]; p[ax] = rnd(-s, s); p[(ax + 1) % 3] = Math.random() < .5 ? -s : s; p[(ax + 2) % 3] = Math.random() < .5 ? -s : s; return p; }
        const ax = (Math.random() * 3) | 0, p = [rnd(-s, s), rnd(-s, s), rnd(-s, s)]; p[ax] = Math.random() < .5 ? -s : s; return p; } },
      { name: "globe", spin: true, pt: () => { if (Math.random() < .45) return sph(.82);
        const t = rnd(0, T), m = (Math.random() * 5) | 0;
        if (m === 0) return [Math.cos(t) * .82, 0, Math.sin(t) * .82];
        if (m < 3) { const y = m === 1 ? .45 : -.45, r = Math.sqrt(.82 * .82 - y * y); return [Math.cos(t) * r, y, Math.sin(t) * r]; }
        const ph = m === 3 ? 0 : 1.5708; return [Math.cos(t) * .82 * Math.cos(ph), Math.sin(t) * .82, Math.cos(t) * .82 * Math.sin(ph)]; } },
      { name: "saturn", spin: true, pitch: .5, pt: () => { if (Math.random() < .42) { const t = rnd(0, T), y = pick([-.36, -.18, 0, .18, .36]), r = Math.sqrt(.46 * .46 - y * y); return Math.random() < .7 ? [Math.cos(t) * r, y, Math.sin(t) * r] : sph(.46); }
        const t = rnd(0, T), r = rnd(.66, 1.02), x = Math.cos(t) * r, z = Math.sin(t) * r; return [x, 0, z]; } },
      { name: "torus", spin: true, pitch: 1.05, pt: () => { const w = Math.random() < .55; const u = w ? ((Math.random() * 14) | 0) / 14 * T : rnd(0, T), v = w ? rnd(0, T) : pick([0, 1.5708, 3.1416, 4.7124]), Rm = .62, r = .26;
        const x = (Rm + r * Math.cos(v)) * Math.cos(u), z = (Rm + r * Math.cos(v)) * Math.sin(u), y = r * Math.sin(v), a = 0;
        return [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; } },
      { name: "helix", spin: true, pt: () => { const y = rnd(-.95, .95), a = y * 6.5;
        if (Math.random() < .76) { const o = Math.random() < .5 ? 0 : Math.PI; return [Math.cos(a + o) * .36, y, Math.sin(a + o) * .36]; }
        const yy = Math.round(y / .16) * .16, aa = yy * 6.5, t = rnd(-1, 1); return [Math.cos(aa) * .36 * t, yy, Math.sin(aa) * .36 * t]; } },
      { name: "gem", spin: true, pt: () => { const [a, b] = pick(GEM); return seg(a, b); } },
    ];
    // order: flat and 3D take turns
    const byName = n => [...flat, ...S3].find(x => x.name === n);
    const ORDER = ["spark", "cube", "rocket", "globe", "boat", "torus", "gull", "saturn", "controller", "helix", "anchor", "gem"].map(byName);
    let shapeT = 0;
    const assign = i => {
      const sh = ORDER[i];
      for (const p of ps) { if (p.orb || p.amb) continue; [p.sx, p.sy, p.sz] = sh.pt(); }
    };
    const nextShape = () => { shapeI = (shapeI + 1) % ORDER.length; assign(shapeI); shapeT = performance.now(); };
    // the canvas runs past the hero into the next section and fades out there (EXT px)
    const EXT = () => parseFloat(getComputedStyle(cv).getPropertyValue("--ext")) || 0;
    let HH = 0;
    const home = () => W >= 760 ? [W * .76, HH * .5] : [W * .5, Math.min(185, HH * .2)];
    const size = () => {
      const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height; HH = H - EXT(); cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = W >= 760 ? Math.min(W, HH) * .3 : Math.min(W * .24, HH * .1);
      const n = Math.round(Math.min(480, Math.max(170, W * H / 3000)));
      ps = Array.from({ length: n }, () => ({ x: rnd(0, W), y: rnd(0, H), vx: 0, vy: 0, dx: rnd(-.2, .2), dy: rnd(-.15, .15),
        r: rnd(1.3, 3.2) * (Math.random() < .07 ? 1.8 : 1), ember: Math.random() < .55, a: rnd(0, 6.28), tw: rnd(.6, 1.6), sx: 0, sy: 0, sz: 0, f: 1 }));
      // ambient sparks: never join a shape, keep the whole field alive down to the next section
      const na = Math.round(W * H / 14000);
      for (let i = 0; i < na; i++) ps.push({ x: rnd(0, W), y: rnd(0, H), vx: 0, vy: 0, dx: rnd(-.22, .22), dy: rnd(-.18, .18), r: rnd(1, 2.4),
        ember: Math.random() < .45, a: rnd(0, 6.28), tw: rnd(.6, 1.6), amb: true, sx: 0, sy: 0, f: 1 });
      // orbiters: fly around the formation on tilted rings while it holds
      const no = W >= 760 ? 60 : 30;
      for (let i = 0; i < no; i++) ps.push({ x: rnd(0, W), y: rnd(0, H), vx: 0, vy: 0, dx: rnd(-.25, .25), dy: rnd(-.2, .2), r: rnd(1.2, 2.6),
        ember: Math.random() < .7, a: rnd(0, 6.28), tw: rnd(.6, 1.6), orb: true, oa: rnd(0, 6.28), os: rnd(.008, .018) * (Math.random() < .5 ? -1 : 1),
        orx: rnd(1.08, 1.4), ory: rnd(.28, .55), ot: rnd(-.6, .6), px: 0, py: 0, f: 1 });
      // 3D depth field: particles fly slowly toward the viewer, plus a few soft out-of-focus embers up front
      deep = Array.from({ length: W >= 760 ? 150 : 70 }, () => ({ x: rnd(-1.6, 1.6), y: rnd(-1, 1), z: rnd(.15, 1), ember: Math.random() < .6, a: rnd(0, 6.28) }));
      bokeh = Array.from({ length: W >= 760 ? 9 : 4 }, () => ({ x: rnd(0, W), y: rnd(0, HH), r: rnd(14, 46), d: rnd(.4, 1), vx: rnd(-.12, .12), vy: rnd(-.1, .06), a: rnd(0, 6.28) }));
      const globe = Array.from({ length: 110 }, (_, i) => { const y = 1 - 2 * (i + .5) / 110, rr = Math.sqrt(1 - y * y), th = i * 2.39996; return [Math.cos(th) * rr, y, Math.sin(th) * rr, Math.random() < .5]; });
      const ring = Array.from({ length: 96 }, (_, i) => { const u = i / 96 * 6.283, v = (i % 6) / 6 * 6.283, rr = 1 + .22 * Math.cos(v); return [Math.cos(u) * rr, .22 * Math.sin(v), Math.sin(u) * rr, Math.random() < .65]; });
      objs = [{ pts: globe, x: .47, y: .17, r: .07, sp: .35, tilt: .35, ph: 0 }, { pts: ring, x: .89, y: .2, r: .06, sp: -.5, tilt: 1.05, ph: 2 }];
      [cx, cy] = home(); shapeI = -1; assign(0);
      if (reduce) for (const p of ps) { p.x = cx + p.sx * R; p.y = cy + p.sy * R; }
    };
    const scatter = () => { for (const p of ps) { if (p.amb) continue; const a = Math.atan2(p.y - cy, p.x - cx) + rnd(-.8, .8), v = rnd(6, 19); p.vx += Math.cos(a) * v; p.vy += Math.sin(a) * v; } };
    const star = (x, y, r) => { const c = r * .18; ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + c, y - c, x + r, y);
      ctx.quadraticCurveTo(x + c, y + c, x, y + r); ctx.quadraticCurveTo(x - c, y + c, x - r, y); ctx.quadraticCurveTo(x - c, y - c, x, y - r); };
    let k = 0;
    const frame = now => {
      raf = 0; if (!vis) return;
      ctx.clearRect(0, 0, W, H);
      // pointer parallax for the depth layers
      const tpx = ptr ? (ptr.x / W - .5) : Math.sin(now / 5200) * .18, tpy = ptr ? (ptr.y / HH - .5) : Math.cos(now / 6100) * .12;
      par.x += (tpx - par.x) * .04; par.y += (tpy - par.y) * .04;
      const fx = W * .5, fy = HH * .5, fs = Math.max(W, HH) * .5;
      for (const d of deep) {
        if (!reduce) { d.z -= .0016; d.a += .03; }
        if (d.z < .08) { d.z = 1; d.x = rnd(-1.6, 1.6); d.y = rnd(-1, 1); }
        const iz = 1 / d.z, x = fx + (d.x * fs - par.x * 90) * iz * .5, y = fy + (d.y * fs - par.y * 70) * iz * .5;
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
        const near = 1 - d.z, al = Math.min(1, near * 1.6) * (.45 + .25 * Math.sin(d.a)), r = .5 + near * near * 3.2;
        ctx.fillStyle = d.ember ? `rgba(255,128,70,${al})` : `rgba(241,237,230,${al * .8})`;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
        if (near > .7) { ctx.strokeStyle = d.ember ? `rgba(255,128,70,${al * .35})` : `rgba(241,237,230,${al * .3})`; ctx.lineWidth = r * .8; ctx.beginPath();
          ctx.moveTo(x, y); ctx.lineTo(x - (x - fx) * .04 * near, y - (y - fy) * .04 * near); ctx.stroke(); }
      }
      for (const o of bokeh) {
        if (!reduce) { o.x += o.vx; o.y += o.vy; o.a += .006; }
        if (o.x < -60) o.x = W + 60; if (o.x > W + 60) o.x = -60; if (o.y < -60) o.y = HH + 60; if (o.y > HH + 60) o.y = -60;
        const x = o.x - par.x * 160 * o.d, y = o.y - par.y * 110 * o.d, al = (.11 + .06 * Math.sin(o.a)) * o.d;
        const g = ctx.createRadialGradient(x, y, 0, x, y, o.r); g.addColorStop(0, `rgba(255,120,60,${al * 1.6})`); g.addColorStop(.6, `rgba(255,110,55,${al})`); g.addColorStop(1, "rgba(255,110,55,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, o.r, 0, 6.283); ctx.fill();
      }
      // two small 3D particle objects floating in the empty corners: a globe and a tilted ring
      if (W >= 760) for (const ob of objs) {
        const t = reduce ? 0 : now / 1000, ox = W * ob.x - par.x * 50, oy = HH * ob.y - par.y * 36 + Math.sin(t * .7 + ob.ph) * 8, r = Math.min(W, HH) * ob.r;
        const yw = t * ob.sp + ob.ph, cyy = Math.cos(yw), syy = Math.sin(yw), ct = Math.cos(ob.tilt), st = Math.sin(ob.tilt);
        for (const q of ob.pts) {
          const x1 = q[0] * cyy + q[2] * syy, z1 = -q[0] * syy + q[2] * cyy, y2 = q[1] * ct - z1 * st, z2 = q[1] * st + z1 * ct;
          const f = 2.6 / (2.6 + z2), dep = (1 - z2) / 2, al = .15 + .75 * dep;
          ctx.fillStyle = q[3] ? `rgba(255,128,70,${al})` : `rgba(241,237,230,${al * .85})`;
          ctx.beginPath(); ctx.arc(ox + x1 * r * f, oy + y2 * r * f, (.6 + 1.5 * dep) * f, 0, 6.283); ctx.fill();
        }
      }
      const moving = ptr && now - last < 160;
      let want;
      if (ptr && now - last < 3000) { want = moving; autoOn = false; }
      else { // nobody steering: form a shape on the right, hold, scatter, next shape
        if (!autoOn) { autoOn = true; autoAt = now + 600; }
        want = now > autoAt && now < autoAt + 3400;
        if (now > autoAt + 5600) autoAt = now;
      }
      if (want && !gathering) { if (k < .2) nextShape(); }
      if (!want && gathering) scatter();
      gathering = want;
      k += ((want ? 1 : 0) - k) * .08;
      const [hx, hy] = ptr && !autoOn ? [ptr.x, ptr.y] : home();
      if (want || autoOn) { cx += (hx - cx) * .18; cy += (hy - cy) * .18; }
      // turn the shape: 3D shapes spin, flat ones sway
      const sh = ORDER[Math.max(0, shapeI)], tt = (now - shapeT) / 1000;
      const yaw = reduce ? .5 : sh.spin ? tt * .9 + .4 : Math.sin(tt * 1.2) * .5, pit = sh.spin ? (sh.pitch || .38) : Math.sin(tt * .8) * .16;
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cpt = Math.cos(pit), spt = Math.sin(pit);
      for (const p of ps) {
        p.a += .02 * p.tw;
        p.px = p.x; p.py = p.y;
        if (gathering && p.orb) { p.oa += p.os; const ex = Math.cos(p.oa) * p.orx * R, ey = Math.sin(p.oa) * p.ory * R, c = Math.cos(p.ot), s2 = Math.sin(p.ot);
          const tx = cx + ex * c - ey * s2, ty = cy + ex * s2 + ey * c; p.vx += (tx - p.x) * .05; p.vy += (ty - p.y) * .05; p.vx *= .8; p.vy *= .8; }
        else if (gathering && !p.amb) { const x1 = p.sx * cyw + p.sz * syw, z1 = -p.sx * syw + p.sz * cyw, y2 = p.sy * cpt - z1 * spt, z2 = p.sy * spt + z1 * cpt;
          const f = 2.8 / (2.8 + z2); p.f += (f - p.f) * .2; const tx = cx + x1 * R * f, ty = cy + y2 * R * f; p.vx += (tx - p.x) * .04; p.vy += (ty - p.y) * .04; p.vx *= .78; p.vy *= .78; }
        else { p.vx = p.vx * .976 + p.dx * .024; p.vy = p.vy * .976 + p.dy * .024; p.f += (1 - p.f) * .05; }
        p.x += p.vx; p.y += p.vy;
        if (!gathering) { if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10; if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10; }
      }
      const L = W >= 760 ? 30 : 22;
      ctx.lineWidth = 1;
      for (let i = 0; i < ps.length; i += 1) { const a = ps[i]; if (a.orb) continue;
        for (let j = i + 1; j < ps.length; j++) { const b = ps[j]; const dx = a.x - b.x, dy = a.y - b.y;
          if (dx > L || dx < -L || dy > L || dy < -L) continue; const d = Math.hypot(dx, dy); if (d > L) continue;
          ctx.strokeStyle = `rgba(255,120,70,${(.04 + .2 * k) * (1 - d / L)})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } }
      if (k > .05) { const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * .7);
        g.addColorStop(0, `rgba(255,95,38,${.2 * k})`); g.addColorStop(1, "rgba(255,95,38,0)"); ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2); }
      // comet tails on the orbiters
      ctx.lineCap = "round";
      for (const p of ps) if (p.orb && gathering && k > .6) { const dx = p.x - p.px, dy = p.y - p.py;
        ctx.strokeStyle = `rgba(255,140,90,${.3 * (k - .6) / .4})`; ctx.lineWidth = p.r * .9; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - dx * 3, p.y - dy * 3); ctx.stroke(); }
      for (const p of ps) {
        const tw = .55 + .45 * Math.sin(p.a), sp = Math.min(1, Math.hypot(p.vx, p.vy) / 6);
        ctx.fillStyle = p.ember ? `rgba(255,${110 + sp * 80 | 0},${55 + sp * 60 | 0},${.55 + .45 * tw})` : `rgba(241,237,230,${.35 + .45 * tw})`;
        ctx.globalAlpha = Math.min(1, Math.max(.25, (p.f - .72) * 2.2)); ctx.beginPath(); star(p.x, p.y, p.r * p.f * (.8 + .3 * tw + sp * .6)); ctx.fill(); ctx.globalAlpha = 1;
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    const draw = () => { if (reduce) { frame(performance.now()); } };
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const move = e => { const r = cv.getBoundingClientRect(); ptr = { x: e.clientX - r.left, y: e.clientY - r.top }; last = performance.now(); };
    const hero = cv.parentElement;
    if (!reduce) { hero.addEventListener("pointermove", move); hero.addEventListener("pointerdown", move); }
    hero.addEventListener("pointerleave", () => { ptr = null; });
    new ResizeObserver(() => { size(); reduce ? draw() : go(); }).observe(cv);
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !reduce) go(); }).observe(cv);
    size(); reduce ? draw() : go();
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
  let userPaused = false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { userPaused = true; v.removeAttribute("autoplay"); v.pause(); b.setAttribute("aria-pressed", "true"); b.setAttribute("aria-label", "Play the gameplay video"); }
  b.addEventListener("click", () => { const p = b.getAttribute("aria-pressed") !== "true"; userPaused = p;
    p ? v.pause() : v.play().catch(() => {}); b.setAttribute("aria-pressed", String(p)); b.setAttribute("aria-label", (p ? "Play" : "Pause") + " the gameplay video"); });
  // With data-autoplay the video only loads and plays while it is on screen, so the page stays light.
  if (v.hasAttribute("data-autoplay") && "IntersectionObserver" in window)
    new IntersectionObserver(es => { if (es[0].isIntersecting) { if (!userPaused) v.play().catch(() => {}); } else v.pause(); }, { rootMargin: "200px" }).observe(v);
})();
