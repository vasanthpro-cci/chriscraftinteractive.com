/* What's My Aura? page: a small taste of the daily aura. */
(() => {
  const $ = id => document.getElementById(id);

  /* ---------- Try it: the same name on the same day gives the same aura ---------- */
  const form = $("au-form");
  if (form) {
    const ANIMALS = [["🦝","Raccoon"],["🦊","Fox"],["🐙","Octopus"],["🦉","Owl"],["🐼","Panda"],["🦋","Butterfly"],["🐢","Turtle"],["🦄","Unicorn"],
      ["🐧","Penguin"],["🦦","Otter"],["🐯","Tiger"],["🐸","Frog"],["🦩","Flamingo"],["🐝","Bee"],["🦜","Parrot"],["🐨","Koala"]];
    const WORDS = ["Pearl","Neon","Velvet","Cosmic","Midnight","Honey","Thunder","Glitter","Sleepy","Lunar","Mango","Electric","Cloudy","Rose","Disco","Jade"];
    const RAR = [["Common",52],["Rare",26],["Epic",14],["Legendary",6],["Mythic",2]];
    const PROPH = ["A small yes today turns into a big story later.","Someone is about to text you first. Act surprised.",
      "Your best idea of the week arrives in the shower.","A song on shuffle will read your mind today.",
      "Today rewards the person who asks one more question.","A snack will improve a decision. Trust it.",
      "You will find something you thought you'd lost.","Today's plan works better with a little chaos in it."];
    const GREEN = ["Remembers everyone's chai order.","Sends the photo where you look good.","Laughs at their own jokes, and they're right to.",
      "Shares the last fry without being asked.","Hypes up friends in the group chat.","Always knows a good shortcut."];
    const RED = ["Says 'five minutes away' from home.","Leaves 47 tabs open, all important.","Replies to memes, ignores real questions.",
      "Starts a series, finishes someone else's.","Calls every dog 'my son'.","Says 'last game' four times."];
    const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const pick = (arr, seed) => arr[seed % arr.length];
    const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
    const card = $("au-card"), input = $("au-name");
    const set = (id, v) => { $(id).textContent = v; };
    form.addEventListener("submit", e => {
      e.preventDefault();
      const name = input.value.trim().replace(/\s+/g, " ").slice(0, 40);
      if (!name) { input.focus(); return; }
      const key = name.toLowerCase() + "|" + today();
      const h = hash(key), h2 = hash(key + "#"), h3 = hash(key + "!"), h4 = hash(key + "?");
      let roll = h % 100, rar = "Common"; for (const [r, w] of RAR) { if (roll < w) { rar = r; break; } roll -= w; }
      const [emo, animal] = pick(ANIMALS, h2);
      set("au-emoji", emo); set("au-aura", `${pick(WORDS, h3)} ${animal}`);
      set("au-for", `${name.split(" ")[0]}'s aura today`);
      const r = $("au-rar"); r.textContent = rar; r.dataset.r = rar;
      set("au-proph", pick(PROPH, h4)); set("au-green", pick(GREEN, h2 >>> 3)); set("au-red", pick(RED, h3 >>> 5));
      set("au-date", new Date().toLocaleDateString());
      card.classList.remove("empty", "flip"); void card.offsetWidth; card.classList.add("flip"); setTimeout(() => document.dispatchEvent(new Event("cc:won")), 1200);
      $("au-status").textContent = `${name}'s aura today: ${pick(WORDS, h3)} ${animal}, ${rar}.`;
    });
  }
})();
