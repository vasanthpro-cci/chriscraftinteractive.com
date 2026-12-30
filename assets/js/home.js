/* Home hero: the real art of each game in turn, picked from the dock. No libraries.
   Also the "play it here" stage, which loads a game's own page in its small play mode. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = document.querySelector(".hx");
  if (hero) {
    const worlds = [...hero.querySelectorAll(".hw")], dock = [...hero.querySelectorAll(".hx-dock a")], pb = document.getElementById("hx-pause");
    let cur = 0, held = false, paused = reduce, seen = true, timer = 0, rest = 0;
    const fetchArt = w => w.querySelectorAll("img[data-src]").forEach(m => { m.src = m.dataset.src; m.removeAttribute("data-src"); });
    const show = i => { cur = i; fetchArt(worlds[i]); const im = worlds[i].querySelector("img");
      const turn = () => { if (cur !== i) return; worlds.forEach((w, j) => w.classList.toggle("on", j === i)); };
      im.complete ? turn() : (im.addEventListener("load", turn, { once: true }));
      dock.forEach((a, j) => a.classList.toggle("on", j === i)); };
    const plan = (ms = 5600) => { clearTimeout(timer); if (!paused && !held && seen && !document.hidden) timer = setTimeout(() => { show((cur + 1) % worlds.length); plan(); }, ms); };
    const still = () => hero.classList.toggle("still", paused || !seen);
    dock.forEach((a, i) => { const on = () => { clearTimeout(rest); held = true; clearTimeout(timer); if (cur !== i) show(i); }, off = () => { rest = setTimeout(() => { held = false; plan(2500); }, 200); };
      a.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") on(); }); a.addEventListener("pointerleave", off); a.addEventListener("focus", on); a.addEventListener("blur", off); });
    if (reduce) pb.hidden = true;
    pb.addEventListener("click", () => { paused = !paused; pb.setAttribute("aria-pressed", paused); pb.setAttribute("aria-label", (paused ? "Play" : "Pause") + " the moving pictures"); still(); plan(800); });
    new IntersectionObserver(es => { seen = es[0].isIntersecting; still(); plan(); }).observe(hero);
    document.addEventListener("visibilitychange", () => plan());
    show(0); still(); plan();
    addEventListener("load", () => setTimeout(() => worlds.forEach(fetchArt), 1500), { once: true });
    // Offer this device's own store
    const get = document.getElementById("hx-get"), ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (/Android/.test(ua)) get.href = get.dataset.android; else if (ios) get.href = get.dataset.ios;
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
    start.addEventListener("click", () => { load(tabs[0]); if (innerWidth <= 1080) top(); });
    // From the hero button, or "Try another game" inside a finished one
    const top = () => document.querySelector(".pc").scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    document.querySelectorAll("[data-play]").forEach(b => b.addEventListener("click", e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); load(tabs.find(t => t.dataset.id === b.dataset.play)); top(); }));
    addEventListener("message", e => { if (e.origin !== location.origin || e.data !== "cc:next") return; const i = tabs.findIndex(t => t.getAttribute("aria-current")); const t = tabs[(i + 1) % tabs.length]; load(t); t.scrollIntoView({ block: "nearest", inline: "center" }); });
    choose(tabs.find(t => t.getAttribute("aria-current")) || tabs[0]);
    const want = new URLSearchParams(location.search).get("game"), t = want && tabs.find(a => a.dataset.id === want); if (t) { load(t); if (innerWidth <= 1080) requestAnimationFrame(() => document.querySelector(".pc").scrollIntoView({ block: "start" })); }
  }

  /* ---------- Copy the studio text on the press page ---------- */
  document.querySelectorAll("[data-copy-from]").forEach(b => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(document.getElementById(b.dataset.copyFrom).textContent.trim()); b.textContent = "Copied"; } catch (e) { b.textContent = "Select the text to copy"; }
    setTimeout(() => { b.textContent = "Copy this text"; }, 2000); }));
})();
