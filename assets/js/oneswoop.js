/* One Swoop Sweep page: the moving town, three small playable rooms, and the screenshot gallery. */
(() => {
  // The town clip starts by itself unless the visitor asked for less motion or less data. It stops when off screen.
  const v = document.getElementById("os-town"), b = document.getElementById("os-motion"); if (!v || !b) return;
  const small = matchMedia("(max-width: 900px)"), c = navigator.connection;
  let paused = matchMedia("(prefers-reduced-motion: reduce)").matches || !!(c && c.saveData), seen = true;
  const run = () => {
    b.setAttribute("aria-pressed", paused); b.setAttribute("aria-label", paused ? "Play the moving town" : "Pause the moving town");
    if (paused || !seen) return v.pause();
    const src = small.matches ? v.dataset.tall : v.dataset.wide;
    if (v.getAttribute("src") !== src) { v.classList.remove("on"); v.src = src; }
    const p = v.play(); if (p) p.catch(e => { if (e.name === "NotAllowedError") { paused = true; run(); } });
  };
  v.addEventListener("playing", () => v.classList.add("on"));
  b.addEventListener("click", () => { paused = !paused; run(); });
  small.addEventListener("change", run);
  // The still picture and the text come first: the clip only downloads once the page has finished loading.
  const start = () => new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; run(); }).observe(v);
  if (document.readyState === "complete") start(); else addEventListener("load", () => setTimeout(start, 200), { once: true });
  b.hidden = false;
})();
(() => {
  const $ = id => document.getElementById(id), room = $("os-room"); if (!room) return;
  const N = 5, P = "/assets/oneswoop/room/";
  // Each room has exactly one answer (sol). b: cat, plant, box. j: junk 1, 2, 3.
  const ROOMS = [
    { b: [13, 6, 18], j: [10, 8, 24], sol: [15,20,21,16,11,10,5,0,1,2,3,8,7,12,17,22,23,24,19,14,9,4] },
    { b: [12, 0, 11], j: [8, 21, 14], sol: [16,17,18,13,8,7,6,5,10,15,20,21,22,23,24,19,14,9,4,3,2,1] },
    { b: [15, 0, 24], j: [18, 8, 10], sol: [3,4,9,14,19,18,23,22,17,12,13,8,7,2,1,6,5,10,11,16,21,20] }
  ];
  const JK = ["sock", "can", "cookie"], reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let n = 0, R, path, won, drag = false, face = 1, tiles, junk, bot, tipT = 0, winT = 0, hints = 0;
  const xy = i => [i % N, i / N | 0], last = () => path[path.length - 1], total = () => R.sol.length, dock = () => R.sol[R.sol.length - 1];
  const say = t => { $("os-status").textContent = t; };
  const pic = f => `<img src="${P + f}.webp" alt="" width="240" height="240" loading="lazy" draggable="false">`;
  const put = (i, cls, html) => { const [x, y] = xy(i), e = document.createElement("div"); e.className = "sp " + cls; e.style.cssText = `left:${x * 20}%;top:${y * 20}%;z-index:${4 + y * 2}`; e.innerHTML = html; room.appendChild(e); return e; };

  // Trail with rounded corners, like the one in the game
  const curve = p => {
    const q = p.map(i => { const [x, y] = xy(i); return [x * 10 + 5, y * 9.2 + 4.6]; }); let d = `M${q[0]}`;
    for (let k = 1; k < q.length; k++) {
      const a = q[k - 1], b = q[k], c = q[k + 1];
      if (!c) { d += `L${b}`; break; }
      const m = (u, v) => [u[0] + (v[0] - u[0]) * .55, u[1] + (v[1] - u[1]) * .55];
      d += `L${m(a, b)}Q${b} ${m(c, b)}`;
    }
    return d;
  };
  const got = () => R.j.filter(i => path.includes(i)).length;
  const draw = () => {
    const g = got();
    tiles.forEach((t, i) => t.classList.toggle("on", path.includes(i)));
    junk.forEach((e, k) => { e.classList.toggle("got", path.includes(R.j[k])); e.classList.toggle("nx", k === g); });
    [...$("os-chips").children].forEach((e, k) => { e.className = k < g ? "ok" : k === g ? "nx" : ""; });
    $("os-prog").style.width = path.length / total() * 100 + "%";
    const d = curve(path); room.querySelectorAll(".tr path:not(.g)").forEach(e => e.setAttribute("d", path.length > 1 ? d : ""));
    room.querySelector(".g").setAttribute("d", "");
    const [x, y] = xy(last()); bot.style.transform = `translate(${x * 100}%, ${y * 100}%)`; bot.style.zIndex = 5 + y * 2;
    if (path.length > 1) { const v = last() - path[path.length - 2]; face = v === 1 ? 0 : v === N ? 1 : v === -1 ? 2 : 3; } else face = 1;
    if (won) face = 1;
    [...bot.querySelectorAll("img")].forEach((e, k) => { e.style.visibility = k === face ? "visible" : "hidden"; });
    bot.classList.toggle("idle", path.length === 1); room.classList.toggle("win", won); $("os-undo").disabled = path.length < 2 || won; $("os-hint").disabled = won;
  };
  const anim = c => { bot.classList.remove("hop", "no"); void bot.offsetWidth; bot.classList.add(c); };
  const burst = (i, many) => {
    if (reduce) return; const [x, y] = xy(i), C = ["#ffd65e", "#3cc8c2", "#ff9f87", "#fff", "#b8a8f6"];
    for (let k = 0; k < many; k++) { const e = document.createElement("i"), a = Math.random() * 6.3, r = 24 + Math.random() * (many > 12 ? 130 : 26);
      e.className = "pop"; e.style.cssText = `left:${x * 20 + 9}%;top:${y * 20 + 7}%;background:${C[k % 5]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px`; e.addEventListener("animationend", () => e.remove()); room.appendChild(e); }
  };
  const next = () => {
    const l = total() - path.length, g = got();
    say(path.length === 1 ? "Drag the robot to start." : g < 3 ? `Next: number ${g + 1}, the ${JK[g]}.` : l === 1 ? "Now back to the dock." : `All picked up! ${l} tiles to go.`);
  };
  const near = (a, b) => { const [x, y] = xy(a), [u, v] = xy(b); return Math.abs(x - u) + Math.abs(y - v) === 1; };
  const no = t => { say(t); anim("no"); return false; };
  const go = i => {
    if (won || i < 0 || i >= N * N) return false;
    const at = last(); if (i === at) return false;
    const back = path.indexOf(i);
    if (back >= 0) { if (drag && !near(i, at)) return false; path.length = back + 1; draw(); next(); return true; }
    if (!near(i, at)) return false;
    if (i === R.b[0]) return no("Shh. The cat is asleep.");
    if (R.b.includes(i)) return no("Something is in the way.");
    const k = R.j.indexOf(i), g = got();
    if (k >= 0 && k !== g) return no(`Get the ${JK[g]} first. It's number ${g + 1}.`);
    if (i === dock() && path.length !== total() - 1) return no("Clean every tile before you dock.");
    path.push(i); won = path.length === total(); draw(); if (won) return finish(), true;
    anim("hop"); if (k >= 0) burst(i, 9); next();
    if (R.sol.every((_, q) => q >= path.length || path[q] === R.sol[q])) return true;
    // A dead end: every neighbour is used or blocked
    const free = [-N, -1, 1, N].some(v => { const t = i + v; return t >= 0 && t < N * N && near(t, i) && !path.includes(t) && !R.b.includes(t); });
    if (!free) say("Dead end. Undo or tap Hint.");
    return true;
  };
  const finish = () => {
    drag = false; room.classList.remove("drag"); burst(last(), 34); say("Spotless! Charging up.");
    const end = n === ROOMS.length - 1;
    $("os-done-t").textContent = end ? "That's all three. The game has 500 more." : hints ? "One path, every tile, and the cat slept through it." : "One path, no hints, and the cat slept through it.";
    $("os-next").textContent = end ? "Play again" : "Next room";
    winT = setTimeout(() => { $("os-done").hidden = false; $("os-next").focus({ preventScroll: true }); }, reduce ? 200 : 1300);
  };
  const load = k => {
    n = k; R = ROOMS[n]; path = [R.sol[0]]; won = false; drag = false; hints = 0; clearTimeout(winT); clearTimeout(tipT); $("os-done").hidden = true;
    $("os-room-no").textContent = `Room ${n + 1} of ${ROOMS.length}`;
    $("os-chips").innerHTML = JK.map((f, q) => `<span>${pic(f)}<u>${q + 1}</u></span>`).join("");
    room.innerHTML = ""; tiles = [];
    for (let i = 0; i < N * N; i++) { const [x, y] = xy(i), t = document.createElement("div"); t.className = "t" + (i === R.b[0] ? " cat" : i === dock() ? " dock" : ""); t.style.cssText = `left:${x * 20}%;top:${y * 20}%`; room.appendChild(t); tiles.push(t); }
    room.insertAdjacentHTML("beforeend", '<svg class="tr" viewBox="0 0 50 46" preserveAspectRatio="none" aria-hidden="true"><path class="a"/><path class="b"/><path class="d"/><path class="g"/></svg>');
    put(R.b[0], "ct", pic("cat") + '<span class="zz">z z</span>'); put(R.b[1], "big", pic("plant")); put(R.b[2], "big", pic("box")); put(dock(), "dk", pic("dock"));
    junk = R.j.map((i, q) => put(i, "jk", pic(JK[q]) + `<b>${q + 1}</b>`));
    bot = document.createElement("div"); bot.className = "bot"; bot.innerHTML = "<span>" + [0, 1, 2, 3].map(f => pic("classic" + f)).join("") + "</span>"; bot.style.transition = "none"; room.appendChild(bot);
    draw(); next(); void bot.offsetWidth; bot.style.transition = "";
  };
  // A fast drag can skip tiles, so walk there one tile at a time along the row or column.
  const sweep = i => { for (let k = 0; k < N; k++) { const at = last(); if (i === at || won) return; const [x, y] = xy(at), [u, v] = xy(i), dx = u - x, dy = v - y;
    if (dx && dy) return; if (!go(at + (dx ? Math.sign(dx) : N * Math.sign(dy)))) return; } };
  const hit = e => { const r = room.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; return x < 0 || y < 0 || x >= 1 || y >= 1 ? -1 : (y * N | 0) * N + (x * N | 0); };
  let seen = -1;
  room.addEventListener("pointerdown", e => { if (won || e.button) return; const i = hit(e); if (i !== last()) go(i); seen = i; drag = true; room.classList.add("drag"); try { room.setPointerCapture(e.pointerId); } catch (_) {} });
  room.addEventListener("pointermove", e => { if (!drag) return; const i = hit(e); if (i >= 0 && i !== seen) { seen = i; sweep(i); } });
  ["pointerup", "pointercancel"].forEach(t => room.addEventListener(t, () => { drag = false; room.classList.remove("drag"); }));
  room.addEventListener("keydown", e => {
    const [x, y] = xy(last()), m = { ArrowLeft: x > 0 ? last() - 1 : -1, ArrowRight: x < N - 1 ? last() + 1 : -1, ArrowUp: y > 0 ? last() - N : -1, ArrowDown: y < N - 1 ? last() + N : -1 };
    if (e.key in m) { e.preventDefault(); go(m[e.key]); }
  });
  $("os-undo").addEventListener("click", () => { if (path.length > 1 && !won) { path.pop(); draw(); next(); } });
  $("os-hint").addEventListener("click", () => {
    if (won) return; hints++;
    let k = 0; while (k < path.length && path[k] === R.sol[k]) k++;
    const back = k < path.length; path.length = k; draw();
    say(back ? "That way gets stuck. Try this from here." : "Follow the yellow path.");
    room.querySelector(".g").setAttribute("d", curve(R.sol.slice(k - 1, k + 4)));
    clearTimeout(tipT); tipT = setTimeout(() => room.querySelector(".g").setAttribute("d", ""), 6000);
  });
  $("os-reset").addEventListener("click", () => load(n));
  $("os-next").addEventListener("click", () => { load((n + 1) % ROOMS.length); room.focus({ preventScroll: true }); });
  load(0);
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
