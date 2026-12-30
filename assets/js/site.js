/* Every page: the Games menu, the store bar on game pages and the "play" button on the ScaleUp page. */
(() => {
  const menu = document.querySelector(".menu details");
  if (menu) {
    const shut = back => { if (!menu.open) return; menu.open = false; if (back) menu.querySelector("summary").focus(); };
    addEventListener("click", e => { if (!menu.contains(e.target)) shut(); });
    addEventListener("keydown", e => { if (e.key === "Escape") shut(true); });
    menu.addEventListener("focusout", e => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) shut(); });
    menu.querySelectorAll(".menu-panel a").forEach(a => a.addEventListener("click", () => shut()));
    addEventListener("pageshow", e => { if (e.persisted) shut(); });
  }
  /* The bar shows between the first screen and the closing store buttons, and offers this device's own store. */
  const bar = document.querySelector(".getbar"), hero = document.querySelector("main > section"), end = document.querySelector(".st-end");
  if (bar && hero && end) {
    const a = bar.querySelector("a"), ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const android = /Android/.test(navigator.userAgent), small = bar.querySelector("small");
    if (android && a.dataset.android) a.href = a.dataset.android;
    else if (android && a.dataset.beta) { a.href = a.dataset.beta; a.textContent = "Join the beta"; small.textContent = "Open to Android testers"; }
    else if (ios) a.href = a.dataset.ios;
    // It also steps aside while the playable part is on screen
    let h = true, e = false, t = false; const set = () => { bar.classList.toggle("off", h || e || t); document.documentElement.classList.toggle("at-play", t); };
    const play = document.querySelector(".solo-on, .su-play"); if (play) new IntersectionObserver(x => { t = x[0].isIntersecting; set(); }, { rootMargin: "-15% 0px -15% 0px" }).observe(play);
    new IntersectionObserver(x => { h = x[0].isIntersecting; set(); }).observe(hero);
    new IntersectionObserver(x => { e = x[0].isIntersecting || x[0].boundingClientRect.top < 0; set(); }).observe(end);
  }
  const go = document.getElementById("su-play-go");
  if (go) go.addEventListener("click", () => {
    const f = document.createElement("iframe"); f.src = "/assets/scaleup-play/index.html"; f.title = "ScaleUp, playable"; f.allow = "autoplay; fullscreen"; f.addEventListener("load", () => f.contentWindow.focus());
    const st = go.parentElement; st.replaceChildren(f);
  });
  /* After a win on a playable part: where to get the game, and another one to try. */
  const won = document.getElementById("won");
  if (won) {
    document.addEventListener("cc:won", () => { won.hidden = false; });
    const next = won.querySelector("[data-next]"), solo = document.documentElement.classList.contains("solo");
    if (solo) { won.querySelectorAll("a[href]").forEach(a => { a.target = "_blank"; });
      next.addEventListener("click", e => { if (parent === window) return; e.preventDefault(); parent.postMessage("cc:next", location.origin); }); }
  }
})();
