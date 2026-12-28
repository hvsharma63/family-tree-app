// How two people are related. Finds the steps between them, then names the steps. No screen code here.
// Each step is one letter. Up: F father, M mother, P parent. Down: s son, d daughter, c child. B brother, S sister, X sibling. H husband, W wife, Q partner.
const letter = (p, m, f, x) => p.g === 'm' ? m : p.g === 'f' ? f : x;
const up1 = p => ({ id: p.id, k: letter(p, 'F', 'M', 'P'), t: 'U' }), down1 = p => ({ id: p.id, k: letter(p, 's', 'd', 'c'), t: 'D' });
const mates = id => { const m = new Map(); unionsOf(id).forEach(u => { const x = mate(u, id); if (x && x !== id && (!m.has(x) || m.get(x).end)) m.set(x, u); }); return m; };
const wed1 = (id, u) => ({ id, k: letter(P(id), 'H', 'W', 'Q'), t: 'M', u, off: !!u.end });
function sib1(a, b) { // half only when both have two known parents and share just one
  const s = { id: b.id, k: letter(b, 'B', 'S', 'X'), t: 'S' }; if (a.par === b.par) return s; const x = parents(a), y = parents(b), both = x.filter(p => y.includes(p));
  if (both.length === 1) { s.via = letter(both[0], 'F', 'M', 'P'); s.half = x.length === 2 && y.length === 2; } return s;
}
// true when a is older than b, false when younger, null when the dates cannot say.
const older = (a, b) => { if (!a.b || !b.b || a.ba || b.ba) return null; if (yr(a.b) !== yr(b.b)) return yr(a.b) < yr(b.b); return a.b.length === 10 && b.b.length === 10 && a.b !== b.b ? a.b < b.b : null; };

const climbs = id => { const out = [[]], end = p => p.length ? p[p.length - 1].id : id; for (let i = 0; i < out.length && out.length < 400; i++) if (out[i].length < 12) parents(P(end(out[i]))).forEach(x => { if (x.id !== id && !out[i].some(s => s.id === x.id)) out.push([...out[i], up1(x)]); }); return out.map(p => ({ p, end: end(p) })); };
const descend = c => c.p.slice(0, -1).reverse().map(s => down1(P(s.id))); // the way back down a climb, below its top person and without the last one
function bloodWays(v, x) {
  if (v === x) return [[]]; const A = climbs(v), B = climbs(x), inA = new Set(A.map(c => c.end)), inB = new Set(B.map(c => c.end)), out = [], last = down1(P(x));
  A.forEach(c => { if (c.end === x) out.push(c.p); }); B.forEach(c => { if (c.end === v) out.push([...descend(c), last]); });
  const tops = new Map(); B.forEach(c => tops.has(c.end) ? tops.get(c.end).push(c) : tops.set(c.end, [c]));
  A.forEach(c => { if (!inB.has(c.end)) siblings(P(c.end)).forEach(s => { if (!inA.has(s.id)) (tops.get(s.id) || []).forEach(d => out.push([...c.p, sib1(P(c.end), s), ...(d.p.length ? [...descend(d), last] : [])])); }); });
  return out;
}
const cost = w => w.reduce((n, s, i) => n + (s.t === 'M' ? 1.2 : 1) + (s.off ? .5 : 0) + (i && (s.t === 'U' || s.t === 'S') && 'SD'.includes(w[i - 1].t) ? 1.5 : 0), 0);
function shortest(v, x) { // any chain at all, for people no named relationship covers
  const open = [{ id: v, w: [], c: 0 }], done = new Set();
  while (open.length) {
    let i = 0; open.forEach((o, n) => { if (o.c < open[i].c) i = n; }); const { id, w } = open.splice(i, 1)[0]; if (id === x) return w; if (done.has(id)) continue; done.add(id); const p = P(id);
    [...parents(p).map(up1), ...unionsOf(id).flatMap(u => kids(u.id)).map(down1), ...siblings(p).map(s => sib1(p, s)), ...[...mates(id)].map(([m, u]) => wed1(m, u))].forEach(s => { if (!done.has(s.id)) { const n = [...w, s]; open.push({ id: s.id, w: n, c: cost(n) }); } });
  }
  return null;
}
function ways(v, x) { // the closest way first, then any others that say something new
  const near = shortest(v, x); if (!near) return []; const up = id => new Set(climbs(id).map(c => c.end)), mine = up(v), theirs = up(x), all = [near, ...bloodWays(v, x)];
  mates(x).forEach((u, y) => { if (y !== v && !(mine.has(y) && mine.has(x))) bloodWays(v, y).forEach(w => all.push([...w, wed1(x, u)])); }); // someone's husband or wife
  mates(v).forEach((u, z) => { if (z !== x && !(theirs.has(z) && theirs.has(v))) bloodWays(z, x).forEach(w => all.push([wed1(z, u), ...w])); }); // my husband's or wife's family
  const seen = new Set(); return all.filter(w => { const k = w.map(s => s.id).join(); return !seen.has(k) && seen.add(k) && !w.slice(0, -1).some(s => s.id === x || s.id === v); }).map((w, i) => [w, cost(w), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(a => a[0]);
}

/* ---------- words: every word is [text, agreement], where agreement is the Hindi के, की or का ---------- */
const pick = e => [LANG === 'hi' ? e[1] : e[0], e[2]];
function stepWord(s, age) { // one plain step: father, elder brother, former wife
  const [t, a] = pick(STEPS[s.k]), add = age === true ? 'elder' : age === false ? 'younger' : s.half ? 'half' : s.off ? 'former' : ''; return [(add ? T(add + (a === 'की' ? '_f' : '_m')) + (add === 'half' && LANG !== 'hi' ? '' : ' ') : '') + t, a];
}
function kinWord(who, w, i, j) { // the family word for steps i to j, if there is one that is certain
  const s = w.slice(i, j), k = s.map(x => x.k).join(''), at = n => who[i + n], sure = v => v === true ? '+' : v === false ? '-' : '?'; if (s.some(x => x.off)) return null;
  const after = (n, ...ps) => { const y = yr(s[n].u.y); return y && ps.every(p => yr(p.b) && !p.ba && y > yr(p.b)); };
  if (/^(FW|MH)[sd]?$/.test(k)) return after(1, at(0), ...(s[2] ? [at(3)] : [])) ? KIN[k] : null; if (/^[HW][sd]$/.test(k)) return after(0, at(2)) ? KIN[k] : null;
  const age = /^[FH]BW?$/.test(k) ? older(at(2), at(1)) : /^(BW|SH)$/.test(k) ? older(at(1), at(0)) : undefined, e = KIN[age === undefined ? k : k + sure(age)] || null; return e && j < w.length && / or /.test(e[0]) ? null : e;
}
function chain(words) { // father + sister + husband: father’s sister’s husband, पिता की बहन के पति
  const bend = ([t, a], last) => last || a !== 'का' ? [t, a] : [t.replace(/ा(?= |$)/g, 'े'), 'के'], l = words.map((x, i) => bend(x, i === words.length - 1));
  return [l.map(([t, a], i) => !i ? t : LANG === 'hi' ? ` ${a} ${t}` : `’s ${t}`).join(''), l[0][1]];
}
function nameWay(v, w) {
  const who = [P(v), ...w.map(s => P(s.id))], n = w.length, k = w.map(s => s.k).join(''), best = Array(n + 1), aged = n < 4 && /^([FH]BW?|BW|SH|B|S|X)$/.test(k) && !w.some(s => s.off); best[n] = { v: 0, l: [] };
  for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j <= n; j++) { const e = j > i + 1 ? kinWord(who, w, i, j) : true, sc = (j - i) ** 2 + best[j].v; if (e && !(best[i]?.v >= sc)) best[i] = { v: sc, l: [e === true ? stepWord(w[i], null) : pick(e), ...best[j].l] }; }
  const plain = chain(w.map((s, i) => stepWord(s, aged && s.t === 'S' && !s.half ? older(who[i + 1], who[i]) : null))), named = best[0].l.length < n, [word, agree] = named ? chain(best[0].l) : plain, s = w[0];
  return { word, agree, plain: named ? plain[0] : n === 1 && s.via && s.via !== 'P' ? T((s.half ? 'half' : 'same') + s.via) : '' };
}
function relation(v, x) { // null when nothing links them
  if (v === x) return { self: true, steps: [], also: [] }; const all = ways(v, x); if (!all.length) return null; const main = nameWay(v, all[0]), also = [];
  all.slice(1).map(w => nameWay(v, w)).forEach(r => { if (also.length < 2 && [main, ...also].every(o => o.word !== r.word)) also.push(r); }); return { ...main, steps: all[0], also };
}
const whose = (v, r, name) => LANG === 'hi' ? (name ? `${name} ${r.agree}` : 'आप' + r.agree) + ' ' + r.word : (name ? name + '’s ' : 'Your ') + r.word;
function relText(v, x) { // the whole line: Your mama (mother’s brother). Names v unless v is the one looking.
  const r = relation(v, x), me = v === viewer(), name = me ? '' : first(P(v)); if (!r) return T(me ? 'nolink' : 'nolink2', name); if (r.self) return T(me ? 'you' : 'sameperson');
  const line = o => whose(v, o, name) + (o.plain ? ` (${o.plain})` : ''); return line(r) + r.also.map(o => '. ' + T('alsorel', LANG === 'hi' ? line(o) : line(o).replace(/^Your/, 'your'))).join('');
}
