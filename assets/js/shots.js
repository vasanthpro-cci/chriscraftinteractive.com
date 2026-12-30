/* The screenshot slider and full-size viewer, shared by every app page (styles in shots.css). */
(() => {
  const $ = id => document.getElementById(id), row = $("gallery"); if (!row) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cards = [...row.children], prev = $("gal-prev"), next = $("gal-next");

  /* Slide in once, when the row is first seen */
  cards.forEach((c, i) => c.style.setProperty("--i", i));
  if (!reduce && "IntersectionObserver" in window) {
    row.classList.add("wait", "sliding");
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect(); row.classList.remove("wait"); setTimeout(() => row.classList.remove("sliding"), 1250);
    }, { threshold: .15 });
    io.observe(row);
  }

  /* Arrows */
  const ends = () => {
    prev.setAttribute("aria-disabled", row.scrollLeft < 8);
    next.setAttribute("aria-disabled", row.scrollLeft > row.scrollWidth - row.clientWidth - 8);
  };
  const step = dir => {
    const card = cards[1].offsetLeft - cards[0].offsetLeft;
    row.scrollBy({ left: dir * card * Math.max(1, Math.floor(row.clientWidth / card)), behavior: reduce ? "auto" : "smooth" });
  };
  prev.addEventListener("click", () => step(-1)); next.addEventListener("click", () => step(1));
  row.addEventListener("scroll", ends, { passive: true }); addEventListener("resize", ends); addEventListener("load", ends); ends();

  /* Full-size viewer */
  const lb = $("lightbox"), lbImg = $("lightbox-img"), lbClose = $("lightbox-close"); let opener = null;
  cards.forEach(b => b.addEventListener("click", () => {
    const im = b.querySelector("img"); opener = b; lbImg.src = im.dataset.full || im.src; lbImg.alt = im.alt;
    lb.hidden = false; document.body.style.overflow = "hidden"; lbClose.focus();
  }));
  const close = () => { if (lb.hidden) return; lb.hidden = true; document.body.style.overflow = ""; if (opener) opener.focus({ preventScroll: true }); };
  lbClose.addEventListener("click", close); lb.addEventListener("click", e => { if (e.target === lb) close(); });
  addEventListener("keydown", e => { if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "Tab") { e.preventDefault(); lbClose.focus(); } });
})();
