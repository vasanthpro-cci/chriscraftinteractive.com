// The page of a jam that a friend sent. The jam is in the part of the address after the #. A browser never sends that part to a website, and this page doesn't either.
(() => {
  const $ = i => document.getElementById(i), NAMES = { drums: ['Drums', '#ffc9a3', '#4a1512'], perc: ['Percussion', '#ffbfa8', '#3d1024'], shaker: ['Shaker', '#fff0c2', '#523a0c'], bass: ['Bass', '#b3cdff', '#131f4c'], guitar: ['Guitar', '#ffd9a0', '#4b1e0c'], harp: ['Harp', '#ffe7a3', '#1f300b'], violin: ['Violin', '#ffb8a4', '#390f1d'], piano: ['Piano', '#ffd27a', '#132036'], organ: ['Organ', '#ffc4b0', '#2c1629'], marimba: ['Marimba', '#ffc88a', '#083238'], bells: ['Bells', '#dff0ff', '#0b2a46'], flute: ['Flute', '#e4f3ea', '#0a3525'], sax: ['Sax', '#ffd873', '#3e2300'], trumpet: ['Trumpet', '#ffe39a', '#331300'], lead: ['Lead', '#93ffd8', '#1d1149'], pad: ['Pad', '#fff0c4', '#3a071e'], voice: ['Voice', '#d9fff0', '#06332a'], sampler: ['Sampler', '#f3f8b8', '#29300a'] };
  const W = (window.JAM_WORDS || {})[(navigator.language || 'en').slice(0, 2).toLowerCase()] || {}, t = s => W[s] || s;
  if (W.lang) { document.documentElement.lang = W.lang; for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); document.title = t('A jam for you') + ' · Gyro Jam'; }
  const show = (id, on) => { $(id).hidden = !on; };
  function read() {
    const s = Link.find(location.hash); let d = null; try { if (s) d = Link.unpack(s); } catch {}
    show('none', !location.hash || location.hash == '#'); show('bad', location.hash.length > 1 && !d); show('jam', !!d); show('act', !!d); if (!d) return;
    $('nm').textContent = d.t || t('A jam for you'); const beats = d.seq.reduce((a, q) => a + q.n * (d.m3 ? 3 : 4), 0), sec = Math.round(beats * 60 / Math.max(60, d.bpm)); $('meta').textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') + ' · ' + d.bpm + ' BPM';
    const n = new Map(); for (const l of d.layers) n.set(l.i, (n.get(l.i) || 0) + 1);
    $('ins').replaceChildren(...[...n].filter(q => NAMES[q[0]]).map(([i, k]) => { const e = document.createElement('li'), [w, c, ink] = NAMES[i]; e.style.setProperty('--c', c); e.style.setProperty('--i', ink); e.textContent = t(w) + (k > 1 ? ' × ' + k : ''); return e; }));
    $('open').href = 'gyrojam://j/' + s;
  }
  $('open').onclick = () => setTimeout(() => { if (!document.hidden && document.hasFocus()) show('hint', true); }, 1800);
  $('copy').onclick = async () => { const b = $('copy').firstElementChild; let ok = false; try { await navigator.clipboard.writeText(location.href); ok = true; } catch { const a = document.createElement('textarea'); a.value = location.href; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch {} a.remove(); } b.textContent = ok ? t('Copied') : location.href; setTimeout(() => { b.textContent = t('Copy the link'); }, 2200); };
  addEventListener('hashchange', read); read();
})();
