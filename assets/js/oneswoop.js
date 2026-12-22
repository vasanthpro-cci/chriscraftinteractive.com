/* One Swoop Sweep page: a small playable room, and the screenshot gallery. */
(() => {
  const room = document.getElementById("os-room"); if (!room) return;
  const N = 5, START = 15, DOCK = 4, TOTAL = 22;
  const BLOCK = { 13: "🐈", 6: "🪴", 18: "📦" }, JUNK = { 10: ["🧦", 1], 8: ["🥫", 2], 24: ["🍪", 3] };
  const SOL = [15,20,21,16,11,10,5,0,1,2,3,8,7,12,17,22,23,24,19,14,9,4]; // the only answer
  const status = document.getElementById("os-status");
  const cells = [];
  let path = [START], won = false, drag = false, tipT = 0;
  for (let i = 0; i < N * N; i++) {
    const c = document.createElement("div"); c.className = "c"; c.dataset.i = i; c.setAttribute("aria-hidden", "true");
    if (BLOCK[i]) { c.classList.add("no"); c.innerHTML = `<span class="e">${BLOCK[i]}</span>`; }
    if (JUNK[i]) c.innerHTML = `<span class="e">${JUNK[i][0]}</span><b>${JUNK[i][1]}</b>`;
    if (i === DOCK) { c.classList.add("dock"); c.innerHTML = '<span class="e">🔌</span>'; }
    room.appendChild(c); cells.push(c);
  }
  room.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 50 50"><polyline fill="none" stroke="#3cc8c2" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/></svg><div class="bot"><img src="/assets/oneswoop/robot-top.webp" alt="" width="160" height="160"></div>');
  const line = room.querySelector("polyline"), bot = room.querySelector(".bot");
  const nextNo = () => 1 + path.filter(i => JUNK[i]).length;
  const draw = () => {
    const n = nextNo();
    cells.forEach((c, i) => { const on = path.includes(i); c.classList.toggle("on", on); c.classList.toggle("got", on && !!JUNK[i]); c.classList.toggle("next", !!JUNK[i] && JUNK[i][1] === n); c.classList.remove("tip"); });
    line.setAttribute("points", path.map(i => `${i % N * 10 + 5},${(i / N | 0) * 10 + 5}`).join(" "));
    const at = path[path.length - 1];
    bot.style.transform = `translate(${at % N * 100}%, ${(at / N | 0) * 100}%)`;
    room.classList.toggle("win", won);
  };
  const near = (a, b) => Math.abs(a % N - b % N) + Math.abs((a / N | 0) - (b / N | 0)) === 1;
  const say = t => { status.textContent = t; };
  const left = () => { const k = TOTAL - path.length; say(`${k} ${k === 1 ? "tile" : "tiles"} to clean.`); };
  const go = i => {
    if (won || i < 0 || i >= N * N) return;
    const at = path[path.length - 1];
    if (i === at) return;
    const back = path.indexOf(i);
    if (back >= 0) { if (drag && !near(i, at)) return; path.length = back + 1; draw(); left(); return; }
    if (!near(i, at)) return;
    if (BLOCK[i]) { say(i === 13 ? "Shh. The cat is asleep." : "Something is in the way."); return; }
    if (JUNK[i] && JUNK[i][1] !== nextNo()) { say(`Pick up number ${nextNo()} first.`); return; }
    if (i === DOCK && path.length !== TOTAL - 1) { say("Clean every tile before you dock."); return; }
    path.push(i); left();
    if (path.length === TOTAL) { won = true; say("Spotless! You did it in one swoop."); }
    draw();
  };
  // A fast drag can skip tiles, so walk there one tile at a time along the row or column.
  const sweep = i => { for (let k = 0; k < N; k++) { const at = path[path.length - 1]; if (i === at) return;
    const dx = i % N - at % N, dy = (i / N | 0) - (at / N | 0); if (dx && dy) return go(i);
    const n = path.length; go(at + (dx ? Math.sign(dx) : N * Math.sign(dy))); if (path.length === n) return; } };
  const hit = e => { const r = room.getBoundingClientRect(), b = room.clientLeft, x = (e.clientX - r.left - b) / room.clientWidth, y = (e.clientY - r.top - b) / room.clientHeight;
    return x < 0 || y < 0 || x >= 1 || y >= 1 ? -1 : (y * N | 0) * N + (x * N | 0); };
  room.addEventListener("pointerdown", e => { const i = hit(e); if (i === path[path.length - 1]) { drag = true; } else go(i); drag = true; try { room.setPointerCapture(e.pointerId); } catch (_) {} });
  room.addEventListener("pointermove", e => { if (drag) { const i = hit(e); if (i >= 0) sweep(i); } });
  ["pointerup", "pointercancel"].forEach(t => room.addEventListener(t, () => { drag = false; }));
  room.addEventListener("keydown", e => {
    const at = path[path.length - 1], x = at % N, y = at / N | 0;
    const m = { ArrowLeft: x > 0 ? at - 1 : -1, ArrowRight: x < N - 1 ? at + 1 : -1, ArrowUp: y > 0 ? at - N : -1, ArrowDown: y < N - 1 ? at + N : -1 };
    if (e.key in m) { e.preventDefault(); go(m[e.key]); }
  });
  document.getElementById("os-hint").addEventListener("click", () => {
    if (won) return;
    let k = 0; while (k < path.length && path[k] === SOL[k]) k++;
    if (k < path.length) { path.length = k; draw(); say("That path gets stuck. I took you back to the last good tile."); }
    else say("Go to the marked tile.");
    clearTimeout(tipT); const c = cells[SOL[k]]; c.classList.add("tip"); tipT = setTimeout(() => c.classList.remove("tip"), 2500);
  });
  document.getElementById("os-reset").addEventListener("click", () => { path = [START]; won = false; draw(); left(); });
  draw();
})();
(() => {
  const shots = [
    "A room: one path over every tile, with junk to pick up in order",
    "Special tiles: rugs make you turn and puddles keep you straight",
    "A hint shows the next few steps",
    "Room finished: stars and a happy robot",
    "The road through 20 towns and 500 rooms",
    "The store: robots and floors to unlock with stars",
    "Home: the robot's house in the city at dusk"
  ];
  const $ = id => document.getElementById(id), gal = $("gallery"), lb = $("lightbox"), lbImg = $("lightbox-img"), lbClose = $("lightbox-close");
  if (!gal) return; let opener = null;
  shots.forEach((alt, i) => {
    const b = document.createElement("button"), src = `/assets/oneswoop/shot-${i + 1}.webp`; b.type = "button";
    b.setAttribute("aria-label", "View full size: " + alt);
    b.innerHTML = `<img src="${src}" alt="${alt}" width="720" height="1564" loading="lazy" decoding="async">`;
    b.addEventListener("click", () => { opener = b; lbImg.src = src; lbImg.alt = alt; lb.hidden = false; document.body.style.overflow = "hidden"; lbClose.focus(); });
    gal.appendChild(b);
  });
  const close = () => { if (lb.hidden) return; lb.hidden = true; document.body.style.overflow = ""; opener && opener.focus(); };
  lbClose.addEventListener("click", close);
  lb.addEventListener("click", e => { if (e.target === lb) close(); });
  addEventListener("keydown", e => { if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "Tab") { e.preventDefault(); lbClose.focus(); } });
  const step = dir => gal.scrollBy({ left: dir * gal.clientWidth * .8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  $("gal-prev").addEventListener("click", () => step(-1)); $("gal-next").addEventListener("click", () => step(1));
})();
