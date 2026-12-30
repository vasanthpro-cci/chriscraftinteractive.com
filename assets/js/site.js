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
    if (/Android/.test(navigator.userAgent) && a.dataset.android) a.href = a.dataset.android; else if (ios) a.href = a.dataset.ios;
    let h = true, e = false; const set = () => bar.classList.toggle("off", h || e);
    new IntersectionObserver(x => { h = x[0].isIntersecting; set(); }).observe(hero);
    new IntersectionObserver(x => { e = x[0].isIntersecting || x[0].boundingClientRect.top < 0; set(); }).observe(end);
  }
  const go = document.getElementById("su-play-go");
  if (go) go.addEventListener("click", () => {
    const f = document.createElement("iframe"); f.src = "/assets/scaleup-play/index.html"; f.title = "ScaleUp, playable"; f.allow = "autoplay; fullscreen"; f.addEventListener("load", () => f.contentWindow.focus());
    const st = go.parentElement; st.replaceChildren(f);
  });
})();
