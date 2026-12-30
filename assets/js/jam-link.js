// Reads and writes the links of Gyro Jam (chriscraftinteractive.com/jam#...). The same file as in the app.
// A whole jam inside a link. Everything is in the part after the #, which no browser sends to a website: nothing is stored anywhere, the message itself carries the music.
// pack() writes the notes as numbers and squeezes them with a coder that learns while it goes (what comes again costs next to nothing); unpack() reads them back.
// It stands alone, without a word about the rest of the app, because the page that opens such a link uses it too. The format has a number of its own: 1.
const Link = (() => {
  const VER = 1, INS_ = ['drums', 'perc', 'shaker', 'bass', 'guitar', 'harp', 'violin', 'piano', 'organ', 'marimba', 'bells', 'flute', 'sax', 'trumpet', 'lead', 'pad', 'voice', 'sampler'], KS = ['hit', 'on', 'off', 'note', 'x'], SC_ = ['majp', 'minp', 'blues', 'maj', 'min', 'dor', 'lyd'];
  const RATE = Array.from({ length: 30 }, (_, n) => Math.round(65536 / (n + 1.6))), LIM = 28, A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  /* ---------- the coder: one bit after the other, each with what is known about it so far ---------- */
  function coder(inp) { // inp: the bytes to read. Without them it writes
    const P = new Map(), out = []; let low = 0, range = 0xffffffff, code = 0, at = 0, cache = 0, cn = 1; const W = !inp, next = () => at < inp.length ? inp[at++] : (at++, 0);
    if (inp) { next(); for (let i = 0; i < 4; i++) code = (code * 256 + next()) >>> 0; }
    function shift() { if (low < 0xff000000 || low > 0xffffffff) { const c = low > 0xffffffff ? 1 : 0; let b = cache; do { out.push(b + c & 255); b = 255; } while (--cn); cache = Math.floor(low / 0x1000000) & 255; } cn++; low = (low % 0x1000000) * 256; }
    function bit(k, b) { // k: what this bit is about
      let m = P.get(k); if (!m) P.set(k, m = [32768, 0]); const r = Math.floor(range / 65536) * Math.max(80, Math.min(65456, m[0]));
      if (W) { if (b) range = r; else { low += r; range -= r; } } else if (code < r) { b = 1; range = r; } else { b = 0; code -= r; range -= r; }
      m[0] += Math.trunc(((b ? 65535 : 0) - m[0]) * RATE[m[1]] / 65536); if (m[1] < LIM) m[1]++;
      while (range < 0x1000000) { range = range * 256 >>> 0; if (W) shift(); else code = (code * 256 + next()) >>> 0; } return b;
    }
    const tree = (k, n, v) => { let t = 1; for (let i = n - 1; i >= 0; i--) t = t * 2 + bit(k + '.' + t, v >> i & 1); return t - (1 << n); }; // n bits, the big ones first
    function uint(k, v) { const n = W ? 32 - Math.clz32(v + 1) : 0; let z = 1; while (bit(k + 'z' + z, W ? +(z < n) : 0)) if (++z > 24) throw new Error('link'); let x = 1; for (let i = z - 2; i >= 0; i--) x = x * 2 + bit(k + 'v' + z + (z - i < 6 ? '.' + x : 'r' + i), W ? v + 1 >> i & 1 : 0); return x - 1; }
    const big = (k, v) => tree(k + 'h', 16, v >>> 16) * 65536 + tree(k + 'l', 16, v & 65535); // a number of 32 bits that looks like nothing before it
    const int = (k, v) => { const s = bit(k + 's0', W ? +(v == 0) : 0); if (s) return 0; const m = bit(k + 's1', W ? +(v < 0) : 0), a = uint(k, W ? Math.abs(v) - 1 : 0) + 1; return m ? -a : a; };
    const mem = new Map(); function guess(ks, v, raw) { // is it what came after the same things before? ks: from the closest likeness to the loosest
      for (const k of ks) { const p = mem.get(k); if (p == null) continue; const n = Math.min(p[1], 3); if (bit('g' + k[0] + k[1] + n, W ? +(p[0] == v) : 0)) { v = p[0]; for (const q of ks) { const o = mem.get(q); if (o && o[0] == v) o[1]++; else mem.set(q, [v, 0]); } return v; } }
      v = raw(v); for (const q of ks) { const o = mem.get(q); if (o && o[0] == v) o[1]++; else mem.set(q, [v, 0]); } return v;
    }
    const str = (k, s) => { const b = W ? new TextEncoder().encode(s) : [], n = uint(k + 'n', b.length); if (n > 400) throw new Error('link'); const o = []; let p = 0; for (let i = 0; i < n; i++) o.push(p = tree(k + (p >> 5), 8, b[i])); return W ? s : new TextDecoder().decode(new Uint8Array(o)); };
    const end = () => { for (let i = 0; i < 5; i++) shift(); while (out.length > 1 && !out[out.length - 1]) out.pop(); return out; };
    return { W, bit, tree, uint, big, int, guess, str, end, get over() { return inp ? at - inp.length : 0; } };
  }

  /* ---------- what a jam is made of. The same lines write and read it ---------- */
  const Q = (v, n) => Math.round((v || 0) * n), F = (v, n) => +(v / n).toFixed(4), has = (c, k, v) => c.bit('?' + k, c.W ? +(v != null) : 0);
  const opt = (c, o, k, n, to = c.int) => { if (has(c, k, o[k])) o[k] = F(to('o' + k, Q(o[k], n)), n); else delete o[k]; }, flag = (c, o, k) => { if (c.bit('f' + k, +!!o[k])) o[k] = 1; else delete o[k]; };
  function notes(c, l) { // the notes of one loop
    const E = l.ev || [], N = c.uint('N', E.length), I = l.i, out = []; if (N > 6000) throw new Error('link'); let b = 0, p = { t: 0, n: 0, v: 0, d: 0 }, q = p, x = [0, 0, 0, 0]; const lastV = {}, lastN = {};
    for (let i = 0; i < N; i++) {
      const e = E[i] || {}, o = {}, pos = b % 1000;
      const k = c.tree('k' + p.t + q.t + (p.d ? 1 : 0), 3, KS.indexOf(e.k)); if (k > 4) throw new Error('link'); o.k = KS[k];
      const u = k == 4 ? 20 : k == 2 ? 10 : 1, db = c.guess(['b0' + I + k + p.t + ',' + p.n + ',' + p.d + ',' + q.d + ',' + b % 4000, 'b1' + k + p.t + p.d + ',' + q.d + ',' + pos, 'b2' + k + p.t + p.d], c.W ? Math.round((Math.round(e.b * 1000) - b) / u) : 0, v => c.int('B' + k + p.t, v)); b += db * u; o.b = b / 1000;
      if (k == 4) { // tilting while it sounds: bend or strength, tone, and how much it shakes
        const w = [Q(e.v, 50), Q(e.b1, 25), Q(e.w, 25), Q(e.a, 25)]; x = x.map((v, j) => v + c.int('x' + j, w[j] - v)); o.v = x[0] / 50; o.b1 = x[1] / 25; o.w = x[2] / 25; o.a = x[3] / 25; if (e.n || !c.W) { const n = c.bit('xn', +!!e.n) ? c.uint('XN', e.n) : 0; if (n || !c.W) o.n = n; } else c.bit('xn', 0);
        p = { t: k, n: p.n, v: p.v, d: db, m: p }; q = p.m; out.push(o); continue;
      }
      const nn = has(c, 'n' + k + (k == 2 ? p.t : ''), e.n); let n = null; if (nn) { const L = lastN[k] ?? 0; n = o.n = c.guess(['n0' + I + k + p.n + ',' + q.n + ',' + b % 4000, 'n1' + I + k + p.n + ',' + q.n, 'n2' + I + k + (k == 2 ? p.n : b % 1000), 'n3' + k + p.n], e.n || 0, v => c.int('n' + I + k, v - L) + L); lastN[k] = n; }
      if (has(c, 'v' + k, e.v)) { const v = c.guess(['v0' + I + n + ',' + b % 4000 + p.v, 'v1' + I + n + ',' + b % 4000, 'v2' + I + n + ',' + b % 1000], Q(e.v, 100), v => c.int('v' + k, v - (lastV[n] ?? 70)) + (lastV[n] ?? 70)); lastV[n] = v; o.v = v / 100; }
      if (k != 2 || e.r != null || !c.W) { if (has(c, 'r' + k, e.r)) o.r = +((b + c.int('r', Math.round((Math.round(e.r * 1000) - b) / 5)) * 5) / 1000).toFixed(3); } else has(c, 'r' + k, null);
      if (has(c, 'd', e.d)) o.d = F(c.int('d', Q(e.d, 200)), 200);
      if (nn && k != 2) p = { t: k, n, v: o.v | 0, d: db, m: p }; else p = { t: k, n: n ?? p.n, v: p.v, d: db, m: p }; q = p.m; out.push(o);
    } return out;
  }
  // the bends that nobody would hear are left out
  function thin(ev) { const o = []; let z = null; for (const e of ev) { if (e.k != 'x') { o.push(e); continue; } const w = [Q(e.v, 50), Q(e.b1, 25), Q(e.w, 25), Q(e.a, 25)]; if (z && e.b - z.b < .5 && z.w.every((v, i) => Math.abs(v - w[i]) <= (i ? 1 : 0)) || z && e.b - z.b < .06) continue; z = { b: e.b, w }; o.push(e); } return o; }
  function loop(c, l) {
    l = { ...l }; l.i = INS_[c.tree('i', 5, INS_.indexOf(l.i))]; if (!l.i) throw new Error('link'); l.len = c.uint('len', Q(l.len, 4)) / 4; l.ph = c.uint('ph', Q(l.ph, 100)) / 100; l.vol = c.uint('vol', Q(l.vol, 100)) / 100; opt(c, l, 'vb', 100, c.uint); l.mute = !!c.bit('mute', +!!l.mute); l.pt = c.tree('pt', 5, l.pt & 31); l.pn = c.tree('pn', 5, l.pn & 31);
    for (const k of ['gr', 'au', 'idea', 'ln', 'nat']) flag(c, l, k); for (const [k, n] of [['snd', 1], ['up', 1000], ['tt', 20], ['vfx', 1], ['fr', 1]]) opt(c, l, k, n, c.uint);
    if (has(c, 'wr', l.wr || null)) { const w = l.wr || []; l.wr = Array.from({ length: c.uint('wn', w.length) & 31 }, (_, i) => c.uint('w' + i, Q(w[i], 200)) / 200); } else if (l.wr !== 0) delete l.wr; // the swing it was played with
    if (has(c, 'tk', l.tk)) { const t = l.tk || {}; l.tk = { q: c.uint('tq', Q(t.q, 1e5)) / 1e5, len: c.uint('tl', Q(t.len, 4)) / 4, w: c.bit('tw', +!!t.w) }; } else delete l.tk;
    if (has(c, 'ft', l.ft)) { const t = l.ft || {}; l.ft = { q: c.uint('tq', Q(t.q, 1e5)) / 1e5 }; if (c.bit('fra', +!!t.raw)) l.ft.raw = 1; if (has(c, 'fal', t.al)) l.ft.al = c.int('fal', Q(t.al, 1e4)) / 1e4; } else delete l.ft;
    if (l.i == 'voice' || l.i == 'sampler') { l.far = c.big('far', l.far >>> 0); opt(c, l, 'base', 100); } // what was recorded stays on the phone it was recorded with. This number finds it again there
    l.ev = l.i == 'voice' ? [] : notes(c, l); return l;
  }
  function all(c, d) {
    d = { ...d }; if (c.uint('ver', VER) != VER) throw new Error('newer'); d.id = c.big('id', d.id >>> 0); d.n = c.uint('turn', d.n | 0); d.t = c.str('t', d.t || ''); d.bpm = c.uint('bpm', d.bpm); d.scale = SC_[c.tree('sc', 3, Math.max(0, SC_.indexOf(d.scale)))] || 'majp'; d.key = c.tree('key', 4, d.key) % 12; d.gr = c.str('gr', d.gr || '');
    d.part = c.tree('part', 3, d.part); if (has(c, 'pr', d.pr)) d.pr = c.uint('pr', d.pr); else d.pr = null; d.m3 = c.bit('m3', +!!d.m3); if (has(c, 'sw', d.sw)) d.sw = c.uint('sw', Q(d.sw, 100)) / 100; else d.sw = null; d.hop = [0, 8, 16][c.tree('hop', 2, Math.max(0, [0, 8, 16].indexOf(d.hop | 0)))] || 0;
    const s = d.seq || [], n = c.uint('seq', s.length); if (n > 200) throw new Error('link'); d.seq = Array.from({ length: n }, (_, i) => { const q = s[i] || {}; return { k: c.tree('sk', 3, q.k), n: c.uint('sn', q.n) }; });
    const L = d.layers || [], m = c.uint('L', L.length); if (m > 24) throw new Error('link'); d.layers = Array.from({ length: m }, (_, i) => loop(c, L[i] || {})); return d;
  }
  const sum = a => { let h = 77; for (const b of a) h = h * 31 + b & 0xffff; return h; };
  const to64 = a => { let s = ''; for (let i = 0; i < a.length; i += 3) { const v = a[i] << 16 | (a[i + 1] || 0) << 8 | (a[i + 2] || 0); s += A64[v >> 18] + A64[v >> 12 & 63] + (i + 1 < a.length ? A64[v >> 6 & 63] : '') + (i + 2 < a.length ? A64[v & 63] : ''); } return s; };
  const from64 = s => { const o = []; let v = 0, n = 0; for (const ch of s) { const k = A64.indexOf(ch); if (k < 0) throw new Error('link'); v = v << 6 | k; n += 6; if (n >= 8) { n -= 8; o.push(v >> n & 255); v &= (1 << n) - 1; } } return o; };
  function pack(d) { const c = coder(); all(c, { ...d, layers: d.layers.map(l => ({ ...l, ev: thin(l.ev || []) })) }); const a = c.end(), h = sum(a); return to64([h >> 8, h & 255, ...a]); }
  function unpack(s) { const a = from64(s); if (a.length < 12) throw new Error('link'); const b = a.slice(2); if (sum(b) != a[0] * 256 + a[1]) throw new Error('link'); const c = coder(b), d = all(c, {}); if (c.over > 8) throw new Error('link'); return d; }
  const find = t => { const m = String(t || '').match(/(?:#|gyrojam:\/\/j\/?#?)([\w-]{16,})/); return m ? m[1] : ''; }; // the jam in a message, whatever else is written around it
  return { pack, unpack, find, thin };
})();
