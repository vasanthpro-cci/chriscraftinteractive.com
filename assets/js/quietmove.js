/* Quiet Move page: the moving marble board, the piece guide, three playable boards, the regions and the screenshots. No libraries. */
(() => {
  const $ = id => document.getElementById(id), A = "/assets/quietmove/";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NAME = { R: "rook", B: "bishop", Q: "queen", N: "knight", K: "king", P: "pawn" };
  /* The real chess moves. As in the game, a line runs to the edge of the board, and a pawn strikes up the board. */
  const attacks = (t, r, c, y, x) => {
    const dr = y - r, dc = x - c, a = Math.abs(dr), b = Math.abs(dc); if (!a && !b) return false;
    return t === "K" ? a < 2 && b < 2 : t === "N" ? a * b === 2 : t === "P" ? dr === -1 && b === 1 :
      t === "R" ? !a || !b : t === "B" ? a === b : !a || !b || a === b;
  };

  /* ---------- the look: light or dark, as in the game ---------- */
  const look = $("qm-look"), bar = document.querySelector("meta[name=theme-color]");
  look.addEventListener("click", () => {
    const on = document.body.classList.toggle("qm-dark");
    look.setAttribute("aria-pressed", on); bar.content = on ? "#000000" : "#f4f1ec";
  });

  /* ---------- 1. A rook, a bishop and a pawn make quiet moves: nobody ever attacks anybody ---------- */
  (() => {
    const box = $("qm-iso"), W = 466, H = 410, T = 36.872, CY = 202.98, P = .606, N = 6;
    const men = [["rook", 1, 1, 1.72, 213], ["bishop", 4, 2, 1.98, 193], ["pawn", 2, 4, 1.5, 208]].map(([k, i, j, h, w]) => {
      const e = box.querySelector("." + k); e.style.width = h * w / 420 * T / W * 100 + "%"; return { k, i, j, e, h: h * T, w: h * w / 420 * T };
    });
    const at = (i, j) => [W / 2 + (i - j) * T, CY + (i + j - N + 1) * T * P];
    const put = m => { const [x, y] = at(m.i, m.j); m.e.style.left = x / W * 100 + "%"; m.e.style.top = (y + m.w * .3 - m.h) / H * 100 + "%"; m.e.style.zIndex = 10 + m.i + m.j; };
    const sq = box.querySelector(".sq"), mark = (i, j) => { const [x, y] = at(i, j); sq.style.left = x / W * 100 + "%"; sq.style.top = y / H * 100 + "%"; sq.classList.add("on"); };
    men.forEach(put); if (calm) return;
    const L = { rook: "R", bishop: "B", pawn: "P" }, hit = (k, i, j, x, y) => attacks(L[k], j, i, y, x);
    const quiet = (m, i, j) => men.every(o => o === m || !(o.i === i && o.j === j) && !hit(m.k, i, j, o.i, o.j) && !hit(o.k, o.i, o.j, i, j));
    const moves = m => {
      const o = [], free = (i, j) => i >= 0 && j >= 0 && i < N && j < N && !men.some(q => q !== m && q.i === i && q.j === j);
      if (m.k === "pawn") {
        if (m.j) { if (free(m.i, m.j - 1) && quiet(m, m.i, m.j - 1)) o.push([m.i, m.j - 1]); }
        else for (let i = 0; i < N; i++) if (free(i, N - 1) && quiet(m, i, N - 1)) o.push([i, N - 1]);
        return o;
      }
      for (const [a, b] of m.k === "rook" ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[1, 1], [-1, -1], [1, -1], [-1, 1]])
        for (let i = m.i + a, j = m.j + b; free(i, j); i += a, j += b) if (quiet(m, i, j)) o.push([i, j]);
      return o;
    };
    let turn = 0, busy = false, timer = 0, seen = true, paused = false;
    const go = first => {
      clearTimeout(timer); if (busy) return;
      if (!first && (paused || !seen || document.hidden)) return;
      let m = null, list = [];
      for (let t = 0; t < 3 && !list.length; t++) { m = first && !t ? first : men[(turn + t) % 3]; list = moves(m); }
      if (!list.length) return;
      turn = (men.indexOf(m) + 1) % 3; busy = true;
      const far = list.filter(q => Math.abs(q[0] - m.i) + Math.abs(q[1] - m.j) > 1); if (far.length) list = far;
      const [i, j] = list[Math.floor(Math.random() * list.length)], back = m.k === "pawn" && j > m.j;
      const [x0, y0] = at(m.i, m.j), [x1, y1] = at(i, j), s = box.clientWidth / W, F = [];
      mark(i, j);
      for (let n = 0; n <= 16; n++) {
        const t = n / 16, e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, up = Math.sin(Math.PI * e) * T * .62;
        F.push(back ? { transform: `translate(calc(-50% + ${(t < .5 ? x0 - x1 : 0) * s}px), ${((t < .5 ? y0 - y1 : 0) - up) * s}px)`, opacity: Math.abs(1 - 2 * t) }
          : { transform: `translate(calc(-50% + ${(x0 - x1) * (1 - e) * s}px), ${((y0 - y1) * (1 - e) - up) * s}px)` });
      }
      setTimeout(() => {
        m.i = i; m.j = j; put(m);
        const a = m.e.animate(F, { duration: 1000 }); m.e.style.zIndex = 30;
        a.onfinish = () => { put(m); sq.classList.remove("on"); busy = false; timer = setTimeout(go, 1100); };
      }, 450);
    };
    men.forEach(m => m.e.addEventListener("click", () => go(m)));
    const pause = $("qm-pause"); pause.hidden = false;
    pause.addEventListener("click", () => {
      paused = !paused; pause.setAttribute("aria-pressed", paused); pause.setAttribute("aria-label", paused ? "Play the moving board" : "Pause the moving board");
      document.body.classList.toggle("qm-paused", paused); if (!paused) go();
    });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe(box);
    document.addEventListener("visibilitychange", () => go());
    timer = setTimeout(go, 1200);
  })();

  /* ---------- the piece sets ---------- */
  const SETS = [["line", "Line art"], ["ink", "Ink"], ["carrara", "Ancient Rome"], ["ivory", "Chess club"], ["ebony", "Art Deco"], ["gold", "Knights"], ["glass", "Ice palace"], ["jade", "Jade palace"], ["ruby", "Kintsugi"]];
  let set = "line"; const redraw = [];
  const line = (t, fill) => `<svg viewBox="0 0 45 45" aria-hidden="true"${fill ? ` style="--pf:${fill}"` : ""}><use href="${A}pieces.svg#l-${NAME[t]}"/></svg>`;
  const man = (t, c) => set === "line" ? line(t) : set === "ink" ? line(t, c) : `<img src="${A}sets/${set}-${t}.webp" alt="" draggable="false">`;
  SETS.forEach(([id, name]) => {
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", id === set);
    b.innerHTML = (id === "line" ? line("N") : id === "ink" ? line("N", "#a9c6f0") : `<img src="${A}sets/${id}-thumb.webp" alt="" width="173" height="200" loading="lazy">`) + `<span>${name}</span>`;
    b.addEventListener("click", () => { set = id; [...$("qm-sets").children].forEach(o => o.setAttribute("aria-pressed", o === b)); redraw.forEach(f => f()); });
    $("qm-sets").append(b);
  });
  const X = `<svg class="qm-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>`;
  // arrow keys move between the squares of a board
  const arrows = (cells, n) => cells.forEach((b, i) => {
    b.tabIndex = i ? -1 : 0;
    b.addEventListener("keydown", e => {
      const m = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!m) return;
      e.preventDefault(); const j = i + m; if (j < 0 || j >= n * n || Math.abs(m) === 1 && Math.floor(j / n) !== Math.floor(i / n)) return;
      cells.forEach(c => { c.tabIndex = -1; }); cells[j].tabIndex = 0; cells[j].focus();
    });
  });
  const sqName = (i, n) => "abcdefgh"[i % n] + (n - Math.floor(i / n));

  /* ---------- 2. What each piece attacks ---------- */
  (() => {
    const n = 7, box = $("qm-guide"), says = $("qm-says"), cells = [];
    const RULE = {
      R: "covers its whole row and its whole column.", B: "covers both of its diagonals, right to the edge.",
      Q: "covers her row, her column and both diagonals.", N: "jumps in an L: two squares one way, then one to the side.",
      K: "covers the eight squares around it, diagonals too.", P: "strikes one square diagonally forward, up the board. Never straight ahead."
    };
    let t = "R", at = 24;
    for (let i = 0; i < n * n; i++) {
      const b = document.createElement("button"); b.type = "button"; b.innerHTML = X; if ((Math.floor(i / n) + i) % 2) b.className = "k";
      b.addEventListener("click", () => { at = i; paint(); }); cells.push(b); box.append(b);
    }
    for (let i = 0; i < n * n; i++) cells[i].classList.toggle("k", (Math.floor(i / n) + i % n) % 2 === 1);
    const m = document.createElement("div"); m.className = "qm-man"; box.append(m);
    const paint = () => {
      const r = Math.floor(at / n), c = at % n; let k = 0;
      cells.forEach((b, i) => {
        const y = Math.floor(i / n), x = i % n, h = attacks(t, r, c, y, x); k += h;
        b.style.setProperty("--d", Math.max(Math.abs(y - r), Math.abs(x - c)) * .035 + "s"); b.classList.toggle("hit", h);
        b.setAttribute("aria-label", `${sqName(i, n)}${i === at ? ", " + NAME[t] : h ? ", attacked" : ""}`);
      });
      m.style.transform = `translate(${c * 100}%, ${r * 100}%)`; m.innerHTML = man(t, "#a9c6f0");
      says.innerHTML = `<b>The ${NAME[t]}</b>${t === "Q" ? "She " : "It "}${RULE[t]} From here that's ${k} square${k === 1 ? "" : "s"}.`;
    };
    [..."RBQNKP"].forEach(k => {
      const b = document.createElement("button"); b.type = "button"; b.innerHTML = line(k) + `<span>${NAME[k][0].toUpperCase() + NAME[k].slice(1)}</span>`; b.setAttribute("aria-pressed", k === t);
      b.addEventListener("click", () => { t = k; if (k === "P" && at < n) at += n; [...$("qm-pick").children].forEach(o => o.setAttribute("aria-pressed", o === b)); paint(); });
      $("qm-pick").append(b);
    });
    arrows(cells, n); paint(); redraw.push(paint);
  })();

  /* ---------- 3. Three boards from the game. Each has exactly one answer. ---------- */
  (() => {
    const LV = [
      { name: "Five rooks", reg: "aeeeeaeeddaaedcaaaaaabaaa", types: "RRRRR", sol: [15, 21, 14, 8, 2] },
      { name: "Rooks and pawns", reg: "eeeeeeecbecccbeccdaecccaa", types: "PRRPR", sol: [24, 8, 10, 17, 1] },
      { name: "Queens and rooks", reg: "ccbbbccbbbabbbbabdeeaeeee", types: "QRQRQ", sol: [10, 8, 1, 17, 24] }
    ];
    const COL = ["#a8d8b0", "#f7e39a", "#a9c6f0", "#f4aaa3", "#cdb4ec"], CN = ["green", "yellow", "blue", "red", "purple"], n = 5;
    const box = $("qm-puz"), tray = $("qm-tray"), status = $("qm-status"), win = $("qm-win"), dots = $("qm-dots");
    let L = 0, lv, reg, placed, hist, aim = -1, tip = -1, cells = [];
    const rc = i => [Math.floor(i / n), i % n];
    const strikes = (q, i, j) => attacks(lv.types[q], ...rc(i), ...rc(j));
    const clash = (q, i) => placed.findIndex((p, k) => k !== q && p >= 0 && (strikes(q, i, p) || strikes(k, p, i)));
    const free = q => reg.map((v, i) => v === q ? i : -1).filter(i => i >= 0 && clash(q, i) < 0);
    const who = q => `${CN[q]} ${NAME[lv.types[q]]}`;
    const left = () => placed.filter(p => p < 0).length;
    const say = s => { status.textContent = s; };
    const idle = () => {
      const stuck = placed.findIndex((p, q) => p < 0 && !free(q).length);
      say(stuck >= 0 ? `Now ${CN[stuck]} has no free square. Take a piece back.` : left() === 5 ? "Tap a square, or drag a piece onto its colour." : `${left()} piece${left() === 1 ? "" : "s"} to go.`);
    };
    const paint = () => {
      const seen = new Set();
      cells.forEach((b, i) => {
        const q = reg[i], has = placed[q] === i, x = !has && placed.some((p, k) => p >= 0 && strikes(k, p, i)), first = !seen.has(q); seen.add(q);
        const key = `${has}${x}${set}`; if (b.dataset.key !== key) {
          b.dataset.key = key;
          b.innerHTML = (first && !has ? `<span class="gh">${line(lv.types[q])}</span>` : "") + (has ? `<span class="qm-man">${man(lv.types[q], COL[q])}</span>` : x ? X : "");
        }
        b.classList.toggle("tip", i === tip); b.classList.toggle("tg", aim === q);
        b.setAttribute("aria-label", `${sqName(i, n)}, ${CN[q]}, ${has ? NAME[lv.types[q]] : x ? "attacked" : "empty"}`);
      });
      box.classList.toggle("aim", aim >= 0);
      [...tray.children].forEach((b, q) => { b.classList.toggle("gone", placed[q] >= 0); b.setAttribute("aria-pressed", q === aim); });
      [...dots.children].forEach((d, i) => d.classList.toggle("on", i < 5 - left()));
      $("qm-undo").disabled = !hist.length || !left(); $("qm-hint").disabled = $("qm-reset").disabled = !left();
    };
    const finish = () => {
      box.classList.add("won"); say("Solved."); const last = L === LV.length - 1;
      $("qm-win-t").textContent = last ? "All three solved. The game has 500 more, and a new daily puzzle every day." : `One piece in every colour, and nobody under attack. Next: ${LV[L + 1].name.toLowerCase()}.`;
      $("qm-next").textContent = last ? "Play again" : "Next puzzle";
      setTimeout(() => { win.hidden = false; $("qm-next").focus({ preventScroll: true }); }, calm ? 200 : 1500);
    };
    const place = i => {
      if (!left()) return;
      const q = reg[i], c = clash(q, i); aim = tip = -1;
      if (placed[q] === i) { hist.push([...placed]); placed[q] = -1; paint(); idle(); return; }
      if (c >= 0) {
        paint(); say(`Check! The ${who(q)} and the ${who(c)} would attack each other.`);
        [i, placed[c]].forEach(k => { cells[k].classList.remove("bad"); void cells[k].offsetWidth; cells[k].classList.add("bad"); setTimeout(() => cells[k] && cells[k].classList.remove("bad"), 900); });
        return;
      }
      hist.push([...placed]); placed[q] = i; paint(); left() ? idle() : finish();
    };
    const load = k => {
      L = k; lv = LV[k]; reg = [...lv.reg].map(c => c.charCodeAt(0) - 97); placed = Array(5).fill(-1); hist = []; aim = tip = -1; win.hidden = true;
      $("qm-name").firstChild.textContent = lv.name; $("qm-no").textContent = `Puzzle ${k + 1} of ${LV.length}`;
      box.className = "qm-board qm-puz"; box.style.setProperty("--v", `url(${A}veins-p${k + 1}.svg)`); box.innerHTML = ""; tray.innerHTML = "";
      cells = reg.map((q, i) => {
        const [r, c] = rc(i), b = document.createElement("button"), o = (y, x) => y < 0 || x < 0 || y >= n || x >= n || reg[y * n + x] !== q; b.type = "button";
        b.className = [(r + c) % 2 && "k", o(r - 1, c) && "wt", o(r + 1, c) && "wb", o(r, c - 1) && "wl", o(r, c + 1) && "wr"].filter(Boolean).join(" ");
        b.style.cssText = `--c:${COL[q]};--mx:${c * 25}%;--my:${r * 25}%;--wd:${(r + c) * .06}s`; b.addEventListener("click", () => place(i)); box.append(b); return b;
      });
      arrows(cells, n);
      placed.forEach((_, q) => {
        const b = document.createElement("button"); b.type = "button"; b.style.setProperty("--c", COL[q]); b.setAttribute("aria-label", `Show the squares for the ${who(q)}`);
        b.innerHTML = man(lv.types[q], COL[q]); tray.append(b); grab(b, q);
      });
      paint(); idle();
    };
    // drag from the tray, or tap a tray piece to light up its colour
    const grab = (b, q) => {
      let g = null, x0, y0, was;
      const over = e => { const t = document.elementFromPoint(e.clientX, e.clientY - 34); return cells.indexOf(t && t.closest("button")); };
      b.addEventListener("pointerdown", e => { if (e.button) return; x0 = e.clientX; y0 = e.clientY; was = aim === q; aim = q; tip = -1; paint(); b.setPointerCapture(e.pointerId); });
      b.addEventListener("pointermove", e => {
        if (x0 == null) return;
        if (!g && Math.hypot(e.clientX - x0, e.clientY - y0) > 6) { g = document.createElement("div"); g.className = "qm-drag"; g.innerHTML = man(lv.types[q], COL[q]); document.body.append(g); b.style.opacity = 0; }
        if (g) g.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      });
      const end = e => {
        if (x0 == null) return; x0 = null; b.style.opacity = "";
        if (!g) { aim = was ? -1 : q; paint(); if (aim >= 0) say(`The ${who(q)} goes on a ${CN[q]} square.`); else idle(); return; }
        g.remove(); g = null; const i = e.type === "pointerup" ? over(e) : -1; aim = -1;
        if (i >= 0 && reg[i] === q) place(i); else { paint(); if (i >= 0) say(`The ${who(q)} belongs on ${CN[q]}.`); else idle(); }
      };
      b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
      b.addEventListener("keydown", e => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); aim = aim === q ? -1 : q; paint(); if (aim >= 0) say(`The ${who(q)} goes on a ${CN[q]} square.`); else idle(); });
    };
    $("qm-hint").addEventListener("click", () => {
      aim = -1; if (tip >= 0) { place(tip); return; }
      const wrong = placed.findIndex((p, q) => p >= 0 && p !== lv.sol[q]);
      if (wrong >= 0) { hist.push([...placed]); placed[wrong] = -1; paint(); say(`The ${who(wrong)} can't stay there: the board has no answer with it on that square.`); return; }
      const q = placed.findIndex((p, k) => p < 0 && free(k).length === 1); if (q < 0) return;
      tip = free(q)[0]; paint(); say(`The ${who(q)} has only one safe square. Tap it.`);
    });
    $("qm-undo").addEventListener("click", () => { if (hist.length && left()) { placed = hist.pop(); aim = tip = -1; paint(); idle(); } });
    $("qm-reset").addEventListener("click", () => load(L));
    $("qm-next").addEventListener("click", () => { load((L + 1) % LV.length); cells[0].focus({ preventScroll: true }); });
    redraw.push(() => { [...tray.children].forEach((b, q) => { b.innerHTML = man(lv.types[q], COL[q]); }); paint(); });
    load(0);
  })();

  /* ---------- 4 and 5. Scrolling rows ---------- */
  const slide = (row, prev, next) => {
    const go = d => row.scrollBy({ left: d * row.clientWidth * .7, behavior: calm ? "auto" : "smooth" });
    const ends = () => { prev.disabled = row.scrollLeft < 4; next.disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 4; };
    prev.addEventListener("click", () => go(-1)); next.addEventListener("click", () => go(1)); row.addEventListener("scroll", ends, { passive: true }); addEventListener("resize", ends); ends();
  };
  slide($("qm-road"), $("qm-prev"), $("qm-nxt"));

  const lb = $("lightbox"), lbImg = $("lightbox-img"), lbClose = $("lightbox-close"); let opener = null;
  $("gallery").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    const im = b.querySelector("img"); opener = b; lbImg.src = im.src; lbImg.alt = im.alt; lb.hidden = false; document.body.style.overflow = "hidden"; lbClose.focus();
  }));
  const close = () => { if (lb.hidden) return; lb.hidden = true; document.body.style.overflow = ""; if (opener) opener.focus(); };
  lbClose.addEventListener("click", close); lb.addEventListener("click", e => { if (e.target === lb) close(); });
  addEventListener("keydown", e => { if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "Tab") { e.preventDefault(); lbClose.focus(); } });
})();
