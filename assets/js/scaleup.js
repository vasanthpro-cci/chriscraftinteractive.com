/* ScaleUp page. */
(() => {
  // Pause the trailer when it scrolls out of view.
  const vid = document.querySelector(".phone video");
  if (vid && "IntersectionObserver" in window) new IntersectionObserver(es => { if (!es[0].isIntersecting && !vid.paused) vid.pause(); }).observe(vid);
})();
