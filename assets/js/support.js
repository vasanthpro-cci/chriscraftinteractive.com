/* Support page: search the help on the page, and turn the form into an email. Nothing is sent from here. */
(() => {
  const $ = id => document.getElementById(id), box = $("sp-find"), q = $("sp-q"), n = $("sp-n"), helps = [...document.querySelectorAll(".st-help")];
  if (box && helps.length) {
    box.hidden = false;
    const groups = [...document.querySelectorAll(".st-group")], index = document.querySelector(".st-index-wrap");
    const clear = () => document.querySelectorAll("mark.hit").forEach(m => { const p = m.parentNode; m.replaceWith(m.textContent); p.normalize(); });
    const SKIP = new Set("the and for with not isn't won't wont can't cant don't didn't didnt doesn't doesnt does did my me it is in on of to an you your was have has had get got how do what why when are am be this that there game games app apps please help want need problem issue after from into all any but".split(" "));
    const run = () => {
      clear(); const raw = q.value.trim().toLowerCase().replace(/[’']/g, "'").split(/[^a-z0-9']+/).filter(w => w.length > 1);
      // Skip filler, look for word stems, and show the best matches when nothing has every word
      const useful = raw.filter(w => !SKIP.has(w)), words = (useful.length ? useful : raw).map(w => w.length > 5 ? w.replace(/(ing|ed|es|s)$/, "") : w.replace(/s$/, "")).filter(Boolean);
      const flat = t => " " + (t || "").toLowerCase().replace(/[^a-z0-9']+/g, " ");
      // A word in the title or the topic list counts for more than one in passing
      const score = helps.map(h => { const k = flat(h.dataset.k + " " + h.querySelector("h3").textContent), t = flat(h.textContent); return words.reduce((n, w) => n + (k.includes(" " + w) ? 3 : t.includes(" " + w) ? 1 : 0), 0); }), most = Math.max(0, ...score); let shown = 0;
      helps.forEach((h, i) => { const ok = !words.length || (most > 0 && score[i] === most); h.hidden = !ok; if (ok) shown++; });
      groups.forEach(g => { let e = g.nextElementSibling, any = false; while (e && !e.classList.contains("st-group")) { if (e.classList.contains("st-help") && !e.hidden) any = true; e = e.nextElementSibling; } g.hidden = !any; });
      if (index) index.hidden = words.length > 0;
      n.textContent = !words.length ? "" : shown ? `${shown} ${shown === 1 ? "section matches" : "sections match"}.` : "Nothing matches. Write to us below and we'll help.";
      if (words.some(x => x.length > 2)) helps.filter(h => !h.hidden).forEach(h => { const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), list = []; while (w.nextNode()) list.push(w.currentNode);
        const re = new RegExp("(" + words.filter(x => x.length > 2).map(x => "\\b" + x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
        list.forEach(t => { const parts = t.data.split(re); if (parts.length < 2) return; const f = document.createDocumentFragment();
          parts.forEach((p, i) => { if (i % 2) { const m = document.createElement("mark"); m.className = "hit"; m.textContent = p; f.append(m); } else f.append(p); }); t.replaceWith(f); }); });
    };
    q.addEventListener("input", run);
    q.addEventListener("keydown", e => { if (e.key === "Enter") { const f = helps.find(h => !h.hidden); if (f && q.value.trim()) f.scrollIntoView({ block: "start" }); } });
  }
  const form = $("sp-form");
  if (form) {
    form.addEventListener("submit", e => { e.preventDefault(); const v = id => $(id).value.trim();
      const body = [v("sf-m"), "", "Device: " + (v("sf-d") || "not given"), "Version or order number: " + (v("sf-v") || "not given")].join("\r\n");
      location.href = "mailto:support@chriscraftinteractive.com?subject=" + encodeURIComponent(v("sf-g") + ": " + v("sf-t")) + "&body=" + encodeURIComponent(body); });
    const pick = () => { const id = location.hash.slice(1), i = ["scaleup", "dockit", "aura", "oneswoop", "quietmove", "gyrojam"].indexOf(id); if (i >= 0) $("sf-g").selectedIndex = i; };
    addEventListener("hashchange", pick); pick();
  }
})();
