/* Dockit page: screenshot gallery with a full-size viewer. */
(() => {
  const shots = [
    "A level: one boat in every row, column and harbour colour",
    "Stuck? A tip shows the next move and exactly why it works",
    "Level complete: three stars, a sea fact and a new boat",
    "Home: a calm sea with the captain's harbour island",
    "Levels map: 500 levels across 20 harbours",
    "Boatyard: collect boats for every harbour",
    "Postcards: a painted postcard from every harbour you finish"
  ];
  const gal = document.getElementById("gallery");
  const lb = document.getElementById("lightbox"), lbImg = document.getElementById("lightbox-img"), lbClose = document.getElementById("lightbox-close");
  let opener = null;
  shots.forEach((alt, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "View full size: " + alt);
    b.innerHTML = `<img src="/assets/dockit/s4/shot-${i + 1}.webp" alt="${alt}" width="720" height="1564" loading="lazy" decoding="async">`;
    b.addEventListener("click", () => {
      opener = b; lbImg.src = `/assets/dockit/s4/shot-${i + 1}.webp`; lbImg.alt = alt; lb.hidden = false;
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
})();

/* The captain: comments on the section you are reading; tap him for another one. */
(() => {
  const box = document.getElementById("capn"); if (!box) return;
  try { if (sessionStorage.getItem("capn-off")) return; } catch (e) {}
  const bird = document.getElementById("capn-bird"), img = document.getElementById("capn-img"),
        say = document.getElementById("capn-say"), txt = document.getElementById("capn-txt");
  const G = n => `/assets/dockit/gull/${n}.webp`;
  const LINES = {
    top: [["wave", "Ahoy. I'm the captain. I've docked boats in 500 harbours and lost my hat only twice."],
          ["salute", "Welcome aboard. Mind the gaps between the pools. They are mostly sea."]],
    "how-title": [["think", "Unofficial rule four: boats don't touch because they are shy."],
          ["point", "One boat per row. I tried two once. We don't talk about it."],
          ["think", "An X means no boat goes there. It does not mean treasure. I checked."]],
    "shots-title": [["point", "That's my harbour. Every side of it is its good side."],
          ["cheer", "Tap a picture, I'll wait. I'm a seagull. Waiting near snacks is my whole job."]],
    "feat-title": [["cheer", "All these boats, and not one of them lets me steer."],
          ["think", "A fresh puzzle every day. Like breakfast, but it chews back."]],
    "faq-title": [["think", "Is it hard? Only on Mondays."],
          ["salute", "No account needed. I can't remember passwords either. I'm a bird."]],
    "end-title": [["salute", "Go on, cast off. I'll keep an eye on the chips. I mean the ships."],
          ["wave", "If you get stuck, ask for a tip. I'll point. Pointing is my best trick."],
          ["cheer", "Android, iPhone, iPad. I've docked on all of them. Feet first, mostly."]]
  };
  const TAP = [["cheer", "Squawk. Sorry, that was a compliment."], ["think", "I'm not lost. The harbour moved."],
    ["point", "Corners count. Boats touching at the corners is how rumours start."], ["salute", "My hat is regulation size. My head is not."],
    ["sad", "I asked for a level called Chips Harbour. They said no."], ["wave", "Fun fact: I can't swim. I just float with confidence."],
    ["think", "Every boat has a home. Mine is wherever the chips are."], ["cheer", "You found the secret. The secret is me."],
    ["salute", "Plays offline too. Out at sea the Wi-Fi is terrible."]];
  const seen = {}; let hideT = 0, cur = "", tapI = Math.floor(Math.random() * TAP.length);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const narrow = matchMedia("(max-width: 760px)").matches;
  Object.values(LINES).flat().concat(TAP).forEach(([p]) => { const i = new Image(); i.src = G(p); });
  const show = ([pose, line], hop) => {
    img.src = G(pose); txt.textContent = line; say.hidden = false; say.classList.remove("off");
    if (hop && !reduce) { bird.classList.remove("hop"); void bird.offsetWidth; bird.classList.add("hop"); }
    clearTimeout(hideT); hideT = setTimeout(() => say.classList.add("off"), 7000);
  };
  const fromKey = k => { const l = LINES[k]; const n = seen[k] = (seen[k] ?? -1) + 1; return l[n % l.length]; };
  bird.addEventListener("click", () => { tapI = (tapI + 1) % TAP.length; show(TAP[tapI], true); });
  document.getElementById("capn-x").addEventListener("click", () => {
    box.hidden = true; try { sessionStorage.setItem("capn-off", "1"); } catch (e) {}
  });
  const lb = document.getElementById("lightbox");
  if (lb) new MutationObserver(() => { box.style.visibility = lb.hidden ? "" : "hidden"; }).observe(lb, { attributes: true, attributeFilter: ["hidden"] });
  const ids = Object.keys(LINES).filter(k => k !== "top");
  const heads = ids.map(id => document.getElementById(id)).filter(Boolean);
  const pick = () => {
    let k = "top"; const y = innerHeight * .6;
    heads.forEach(h => { if (h.getBoundingClientRect().top < y) k = h.id; });
    if (k !== cur) {
      cur = k;
      /* On small screens the opening line would sit on top of the store buttons, so he waits for the first scroll. */
      if (k === "top" && narrow) return;
      show(fromKey(k), true);
    }
  };
  let raf = 0; addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; pick(); }); }, { passive: true });
  if (narrow) say.hidden = true;
  setTimeout(() => { box.hidden = false; box.classList.add("in"); pick(); }, 900);
})();
