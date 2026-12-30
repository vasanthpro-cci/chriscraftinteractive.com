/* Support page: search the help on the page, and turn the form into an email. Nothing is sent from here. */
(() => {
  const $ = id => document.getElementById(id), box = $("sp-find"), q = $("sp-q"), n = $("sp-n"), helps = [...document.querySelectorAll(".st-help")];
  if (box && helps.length) {
    box.hidden = false;
    const groups = [...document.querySelectorAll(".st-group")], index = document.querySelector(".st-index-wrap");
    const clear = () => document.querySelectorAll("mark.hit").forEach(m => { const p = m.parentNode; m.replaceWith(m.textContent); p.normalize(); });
    const run = () => {
      clear(); const words = q.value.trim().toLowerCase().split(/\s+/).filter(w => w.length > 1);
      const texts = helps.map(h => h.textContent.toLowerCase()); let shown = 0;
      helps.forEach((h, i) => { const ok = words.every(w => texts[i].includes(w)); h.hidden = !ok; if (ok) shown++; });
      groups.forEach(g => { let e = g.nextElementSibling, any = false; while (e && !e.classList.contains("st-group")) { if (e.classList.contains("st-help") && !e.hidden) any = true; e = e.nextElementSibling; } g.hidden = !any; });
      if (index) index.hidden = words.length > 0;
      n.textContent = !words.length ? "" : shown ? `${shown} ${shown === 1 ? "section mentions" : "sections mention"} that.` : "Nothing matches. Write to us below and we'll help.";
      if (words.length) helps.filter(h => !h.hidden).forEach(h => { const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), list = []; while (w.nextNode()) list.push(w.currentNode);
        const re = new RegExp("(" + words.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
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
