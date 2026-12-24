/* ScaleUp page: screenshot gallery with a full-size viewer. */
(() => {
  const shots = [
    "Home screen: grow from an atom to the universe",
    "Gameplay: absorb orbs and shatter smaller rivals",
    "Level start card with a real science fact",
    "Gameplay: levels from quarks to the cosmic web",
    "Team Battle, one of six game modes",
    "Garage with vehicles and their powers",
    "Rank ladder across eight leagues",
    "Reward wheel that multiplies your rewards"
  ];
  const gal = document.getElementById("gallery");
  const lb = document.getElementById("lightbox"), lbImg = document.getElementById("lightbox-img"), lbClose = document.getElementById("lightbox-close");
  let opener = null;
  shots.forEach((alt, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "View full size: " + alt);
    b.innerHTML = `<img src="/assets/shot-${i + 1}.webp" alt="${alt}" width="540" height="960" loading="lazy" decoding="async">`;
    b.addEventListener("click", () => {
      opener = b; lbImg.src = `/assets/shot-${i + 1}.webp`; lbImg.alt = alt; lb.hidden = false;
      document.body.style.overflow = "hidden"; lbClose.focus();
    });
    gal.appendChild(b);
  });
  const close = () => { if (lb.hidden) return; lb.hidden = true; document.body.style.overflow = ""; opener && opener.focus(); };
  lbClose.addEventListener("click", close);
  lb.addEventListener("click", e => { if (e.target === lb) close(); });
  addEventListener("keydown", e => {
    if (lb.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "Tab") { e.preventDefault(); lbClose.focus(); }
  });
  const step = dir => gal.scrollBy({ left: dir * gal.clientWidth * .8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  document.getElementById("gal-prev").addEventListener("click", () => step(-1));
  document.getElementById("gal-next").addEventListener("click", () => step(1));

  // Pause the trailer when it scrolls out of view.
  const vid = document.querySelector(".phone video");
  if (vid && "IntersectionObserver" in window) new IntersectionObserver(es => { if (!es[0].isIntersecting && !vid.paused) vid.pause(); }).observe(vid);
})();
