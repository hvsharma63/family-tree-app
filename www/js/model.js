// The family itself: lookups, changes, undo, tree layout and the GEDCOM file. No screen code here.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const YEAR = () => new Date().getFullYear();
let db = null, photos = {}, past = [], prefs = { lang: null, remind: false, view: null };

const P = id => db.people.find(p => p.id === id), U = id => db.unions.find(u => u.id === id);
const yr = s => +String(s || '').slice(0, 4) || null;
const first = p => p.n.split(' ')[0];
// Whoever this phone is viewing the tree as. The tree still belongs to db.me, and this is never saved in it.
const viewer = () => P(prefs.view) ? prefs.view : db.me;
const unionsOf = id => db.unions.filter(u => u.a === id || u.b === id);
const mate = (u, id) => u.a === id ? u.b : u.a;
const byBirth = (a, b) => (yr(a.b) || 9999) - (yr(b.b) || 9999);
const kids = uid => db.people.filter(p => p.par === uid).sort(byBirth);
const parents = p => { const u = U(p.par); return u ? [u.a, u.b].filter(Boolean).map(P) : []; };
// With no dates we assume someone is living, which is the private choice.
const living = p => !p.d && !p.dead && !(yr(p.b) && YEAR() - yr(p.b) > 110);
const span = p => { const a = p.b ? (p.ba ? 'c. ' : '') + yr(p.b) : '', z = p.d ? (p.da ? 'c. ' : '') + yr(p.d) : ''; return living(p) ? a : (a || '?') + '–' + (z || '?'); };
const siblings = p => { const s = new Map(); if (p.par) kids(p.par).forEach(k => s.set(k.id, k)); parents(p).flatMap(x => unionsOf(x.id)).flatMap(u => kids(u.id)).forEach(k => s.set(k.id, k)); s.delete(p.id); return [...s.values()]; };
const day = (s, about) => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number), t = m ? new Date(y, m - 1, d).toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' }) : String(y); return about ? T('about', t) : t; };
const ageOf = p => { if (!living(p) || !p.b || p.ba) return null; const [y, m, d] = p.b.split('-').map(Number), n = new Date(); return n.getFullYear() - y - (m && new Date(n.getFullYear(), m - 1, d) > n ? 1 : 0); };
const okDate = s => { if (!s) return true; const [y, m, d] = s.split('-').map(Number); if (!(y >= 1000 && y <= YEAR())) return false; if (!m) return true; const t = new Date(y, m - 1, d); return t.getMonth() === m - 1 && t.getDate() === d && t <= new Date(); };
const spot = name => { if (!name) return null; const k = name.trim().toLowerCase(), all = { ...PLACES, ...db.places }, hit = Object.keys(all).find(x => x.toLowerCase() === k); return hit ? all[hit] : null; };

// Which side of the family someone is on, seen from whoever is viewing: f father's, m mother's, o my own, p by marriage.
let sides = {};
function findSides() {
  sides = {}; const me = P(viewer()), near = p => [...parents(p), ...(p.par ? kids(p.par) : []), ...unionsOf(p.id).flatMap(u => [P(mate(u, p.id)), ...kids(u.id)])].filter(Boolean);
  const own = [me, ...siblings(me)]; while (own.length) { const p = own.pop(); if (sides[p.id]) continue; sides[p.id] = 'o'; own.push(...unionsOf(p.id).flatMap(u => kids(u.id))); }
  const [a, b] = parents(me), swap = a && (a.g === 'f' || (b?.g === 'm' && a.g !== 'm')), dad = swap ? b : a, mum = swap ? a : b;
  const spread = (from, tag, not) => { const q = from ? [from] : []; while (q.length) { const p = q.pop(); if (sides[p.id] || p === not) continue; sides[p.id] = tag; q.push(...near(p)); } }; spread(dad, 'f', mum); spread(mum, 'm', dad);
}
const sideOf = p => sides[p.id] || 'p';

/* ---------- changes and undo ---------- */
function change(msg, fn) { past.push({ at: Date.now(), msg, db: clone(db) }); if (past.length > 30) past.shift(); fn(); save(); }
function undoTo(i) { if (!past[i]) return; db = past[i].db; past.length = i; save(); }
function freshTree(p, famName) { return { name: famName, me: p.id, people: [p], unions: [], events: [], places: {} }; }
function link(target, kind, person, o = {}) { // person is new or already in the tree
  const t = P(target), make = (a, b, x) => { const u = { id: uid(), a, b, ...x }; db.unions.push(u); return u; };
  if (!P(person.id)) db.people.push(person);
  if (kind === 'father' || kind === 'mother') {
    const u = U(t.par) || make(null, null); t.par = u.id; let s = kind === 'father' ? 'a' : 'b'; if (u[s]) s = s === 'a' ? 'b' : 'a'; u[s] = person.id;
  } else if (kind === 'husband' || kind === 'wife') {
    const solo = o.solo && U(o.solo); if (solo) Object.assign(solo, { [solo.a ? 'b' : 'a']: person.id, y: o.y, end: o.end }); else make(kind === 'husband' ? person.id : target, kind === 'husband' ? target : person.id, { y: o.y, end: o.end });
  } else if (kind === 'son' || kind === 'daughter') {
    const u = U(o.union) || unionsOf(target).find(u => !mate(u, target)) || (t.g === 'f' ? make(null, target) : make(target, null)); person.par = u.id;
  } else { if (!U(t.par)) t.par = make(null, null).id; person.par = t.par; }
}
function removePerson(id) {
  db.people = db.people.filter(p => p.id !== id); db.events = db.events.filter(e => e.p !== id);
  db.unions.forEach(u => { if (u.a === id) u.a = null; if (u.b === id) u.b = null; });
  const gone = new Set(db.unions.filter(u => kids(u.id).length < (u.a && u.b ? 0 : u.a || u.b ? 1 : 2)).map(u => u.id));
  db.unions = db.unions.filter(u => !gone.has(u.id)); db.people.forEach(p => { if (gone.has(p.par)) p.par = null; });
}
const validTree = d => !!d && Array.isArray(d.people) && d.people.length > 0 && Array.isArray(d.unions) && Array.isArray(d.events) && d.people.every(p => p && /^[\w-]+$/.test(p.id) && typeof p.n === 'string') && d.unions.every(u => u && /^[\w-]+$/.test(u.id)) && d.events.every(e => e && /^[\w-]+$/.test(e.id)) && d.people.some(p => p.id === d.me);
function tidy(d) { // a restored file may point at people it does not hold
  const has = new Set(d.people.map(p => p.id)); d.unions.forEach(u => { if (!has.has(u.a)) u.a = null; if (!has.has(u.b)) u.b = null; });
  const us = new Set(d.unions.map(u => u.id)); d.people.forEach(p => { if (!us.has(p.par)) p.par = null; }); d.events = d.events.filter(e => has.has(e.p)); d.places = d.places && typeof d.places === 'object' ? d.places : {}; d.name = String(d.name || ''); return d;
}

/* ---------- life events ---------- */
function events(id) {
  const out = [], add = (p, t, y, title, place, x) => out.push({ p, t, y, title, place, ...x });
  db.people.forEach(p => { if (id && p.id !== id) return; if (p.b) add(p.id, 'birth', p.b, T('born'), p.bp); if (p.d) add(p.id, 'death', p.d, T('died')); });
  db.unions.forEach(u => { if (!u.a || !u.b || (id && u.a !== id && u.b !== id)) return; const w = id || u.a, o = P(mate(u, w)); if (u.y) add(w, 'wed', u.y, T('married', o.n), u.place); if (u.end) add(w, 'sep', u.end, T('sep', o.n)); });
  db.events.forEach(e => { if (!id || e.p === id) out.push({ ...e, title: e.title || (e.t === 'move' ? T('movedto', e.place) : T(e.t)) }); });
  const rank = { birth: 0, death: 9 };
  return out.sort((a, b) => yr(a.y) - yr(b.y) || (rank[a.t] ?? 5) - (rank[b.t] ?? 5));
}
const stays = id => events(id).filter(e => e.place && (e.t === 'birth' || e.t === 'move'));
function upcoming(now = new Date()) { // each yearly date once, soonest first
  const out = [], t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const add = (kind, s, p, key) => { if (!s || s.length < 10) return; const [y, m, d] = s.split('-').map(Number); let n = new Date(t0.getFullYear(), m - 1, d); if (n < t0) n = new Date(t0.getFullYear() + 1, m - 1, d); if (n.getFullYear() > y) out.push({ kind, p, key, on: n, count: n.getFullYear() - y, m, d }); };
  db.people.forEach(p => { if (living(p)) add('birth', p.b, p, 'b' + p.id); add('death', p.d, p, 'd' + p.id); });
  db.unions.forEach(u => { if (u.a && u.b && !u.end && living(P(u.a)) && living(P(u.b))) add('wed', u.y, P(u.a), 'w' + u.id); });
  return out.sort((a, b) => a.on - b.on);
}

/* ---------- tree layout ---------- */
const NW = 108, NH = 132, PIC = 70, PG = 14, BG = 28, GG = 74;
function closeTo(id) { // parents, grandparents, brothers and sisters, partners, children
  const s = new Set([id]), p = P(id), up = parents(p); up.forEach(x => { s.add(x.id); parents(x).forEach(g => s.add(g.id)); }); siblings(p).forEach(x => s.add(x.id));
  unionsOf(id).forEach(u => { if (mate(u, id)) s.add(mate(u, id)); kids(u.id).forEach(k => s.add(k.id)); }); return s;
}
function layout(focus, everyone, ghosts = true) {
  findSides(); const vis = everyone ? new Set(db.people.map(p => p.id)) : closeTo(focus);
  const ppl = db.people.filter(p => vis.has(p.id)), par = {}; ppl.forEach(p => par[p.id] = p.par);
  const uns = db.unions.map(u => ({ ...u, a: vis.has(u.a) ? u.a : null, b: vis.has(u.b) ? u.b : null, hid: (u.a && !vis.has(u.a)) || (u.b && !vis.has(u.b)) }));
  const ghost = (kind, of) => { const id = 'g-' + kind + '-' + of; ppl.push({ id, n: T('add' + kind), ghost: kind, of }); return id; };
  if (ghosts) {
    const f = P(focus); if (!U(f.par)) { uns.push({ id: 'g-u', a: ghost('father', focus), b: ghost('mother', focus) }); par[focus] = 'g-u'; }
    uns.forEach(u => { if (u.id === 'g-u' || u.hid) return; const k = ppl.find(p => par[p.id] === u.id); if (!k) return; if (u.id === f.par || (!u.a && !u.b)) { const who = u.id === f.par ? focus : k.id, known = P(u.a) || P(u.b); if (!u.a) u.a = ghost(known && known.g === 'm' ? 'mother' : 'father', who); if (!u.b) u.b = ghost(known ? (known.g === 'm' ? 'mother' : 'father') : 'mother', who); } });
  }
  const live = uns.filter(u => u.a || u.b), g = {}, ch = {}, ub = new Map(live.map(u => [u.id, u]));
  ppl.forEach(p => g[p.id] = 0); live.forEach(u => ch[u.id] = ppl.filter(p => par[p.id] === u.id).sort(byBirth));
  const mine = id => live.filter(u => u.a === id || u.b === id), up = id => ub.get(par[id]);
  for (let r = 0; r < 80; r++) {
    let moved = false; const set = (id, v) => { if (id in g && g[id] < v) { g[id] = v; moved = true; } };
    live.forEach(u => { const m = Math.max(g[u.a] ?? 0, g[u.b] ?? 0); set(u.a, m); set(u.b, m); ch[u.id].forEach(k => set(k.id, m + 1)); });
    if (!moved) live.forEach(u => { if (ch[u.id].length && [u.a, u.b].every(i => !(i in g) || !up(i))) { const m = Math.min(...ch[u.id].map(k => g[k.id])) - 1; set(u.a, m); set(u.b, m); } });
    if (!moved) break;
  }
  const done = new Set(), layers = [], at = {};
  const block = id => {
    const linked = i => mine(i).map(u => mate(u, i)).filter(x => x in g), all = new Set(), q = [id], mem = [];
    while (q.length) { const x = q.pop(); if (!all.has(x)) { all.add(x); q.push(...linked(x)); } }
    const walk = x => { if (!done.has(x)) { done.add(x); mem.push(x); linked(x).forEach(walk); } }; walk([...all].sort((a, b) => linked(a).length - linked(b).length)[0]);
    const b = { mem, x: 0, w: mem.length * NW + (mem.length - 1) * PG }; mem.forEach(m => at[m] = b); (layers[g[id]] ||= []).push(b); return b;
  };
  const visit = id => { if (!done.has(id)) block(id).mem.flatMap(mine).flatMap(u => ch[u.id]).forEach(k => visit(k.id)); };
  ppl.filter(p => !up(p.id)).sort((a, b) => g[a.id] - g[b.id]).forEach(p => visit(p.id)); ppl.forEach(p => visit(p.id));
  const rows = layers.filter(Boolean), off = id => at[id].mem.indexOf(id) * (NW + PG) + NW / 2, px = id => at[id].x + off(id);
  const ux = u => { if (!(u.a in g && u.b in g)) return px(u.a in g ? u.a : u.b); const i = Math.min(px(u.a), px(u.b)), j = Math.max(px(u.a), px(u.b)); return j - i > NW + PG + 1 ? j - (NW + PG) / 2 : (i + j) / 2; };
  const settle = bs => { let s = 0; const pool = []; bs.forEach(b => { b.s = s; s += b.w + BG; let c = { v: b.want - b.s, n: 1, m: [b] }; while (pool.length && pool[pool.length - 1].v > c.v) { const d = pool.pop(); c = { v: (d.v * d.n + c.v * c.n) / (d.n + c.n), n: d.n + c.n, m: d.m.concat(c.m) }; } pool.push(c); }); pool.forEach(c => c.m.forEach(b => b.x = c.v + b.s)); };
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length, mid = b => b.want + b.w / 2;
  rows.forEach(l => { l.forEach(b => b.want = 0); settle(l); });
  for (let r = 0; r < 36; r++) {
    const sort = r < 14;
    rows.forEach(l => {
      l.forEach(b => { const w = b.mem.filter(up); if (sort && w.length === 2 && b.mem.length === 2 && ux(up(b.mem[0])) > ux(up(b.mem[1]))) b.mem.reverse(); b.want = w.length ? avg(w.map(m => ux(up(m)) - off(m))) : b.x; });
      if (sort) { const i = new Map(l.map((b, n) => [b, n])); l.sort((a, b) => Math.abs(mid(a) - mid(b)) > NW ? mid(a) - mid(b) : i.get(a) - i.get(b)); } settle(l);
    });
    [...rows].reverse().forEach(l => { l.forEach(b => { const w = [...new Set(b.mem.flatMap(mine))].filter(u => ch[u.id].length); b.want = w.length ? avg(w.map(u => avg(ch[u.id].map(k => px(k.id))) - (ux(u) - b.x))) : b.x; }); if (sort) l.sort((a, b) => mid(a) - mid(b)); settle(l); });
  }
  const flat = rows.flat(), min = Math.min(...flat.map(b => b.x)); flat.forEach(b => b.x -= min);
  const top = Math.min(...Object.values(g)), y = id => (g[id] - top) * (NH + GG), lanes = {}, paths = [];
  live.forEach(u => {
    const both = u.a in g && u.b in g, one = u.a in g ? u.a : u.b, y0 = y(one), x = ux(u), c = ch[u.id], my = y0 + PIC / 2;
    if (both) { const l = Math.min(px(u.a), px(u.b)), r = Math.max(px(u.a), px(u.b)); paths.push({ d: `M${l + PIC / 2} ${my}H${r - PIC / 2}`, dash: !!u.end, side: sideOf(P(u.a) || P(u.b) || P(focus)) }); }
    if (!c.length) return; const n = lanes[y0] = (lanes[y0] || 0) + 1, bus = y0 + NH + 30 + (n % 3) * 11;
    c.forEach(k => { const kx = px(k.id), dx = kx - x, r = Math.min(16, Math.abs(dx) / 2), e = Math.sign(dx), s = `M${x} ${both ? my : y0 + NH}V`; paths.push({ d: Math.abs(dx) < 1 ? s + y(k.id) : `${s}${bus - r}Q${x} ${bus} ${x + e * r} ${bus}H${kx - e * r}Q${kx} ${bus} ${kx} ${bus + r}V${y(k.id)}`, dash: !!k.adopted, side: sideOf(k) }); });
  });
  return { nodes: ppl.map(p => ({ p, x: px(p.id) - NW / 2, y: y(p.id) })), paths, rows: [...new Set(Object.values(g))].sort((a, b) => a - b).map(v => ({ y: (v - top) * (NH + GG), n: v - g[focus] })), w: Math.max(...flat.map(b => b.x + b.w)), h: Math.max(...ppl.map(p => y(p.id))) + NH };
}

/* ---------- GEDCOM, the file other family tree apps read ---------- */
function gedcom() {
  const M = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' '), dt = (s, a) => { const [y, m, d] = s.split('-').map(Number); return (a ? 'ABT ' : '') + (m ? d + ' ' + M[m - 1] + ' ' : '') + y; }, one = s => String(s).replace(/\s+/g, ' ').replace(/^@/, '@@');
  const I = new Map(db.people.map((p, i) => [p.id, '@I' + (i + 1) + '@'])), F = new Map(db.unions.map((u, i) => [u.id, '@F' + (i + 1) + '@'])), o = ['0 HEAD', '1 GEDC', '2 VERS 7.0'];
  const ev = (t, d, a, p) => { o.push('1 ' + t); if (d) o.push('2 DATE ' + dt(d, a)); if (p) o.push('2 PLAC ' + one(p)); };
  db.people.forEach(p => {
    const w = one(p.n).split(' '), last = w.length > 1 ? w.pop() : ''; o.push('0 ' + I.get(p.id) + ' INDI', `1 NAME ${w.join(' ')} /${last}/`); if (p.born) o.push(`1 NAME ${w.join(' ')} /${one(p.born)}/`, '2 TYPE BIRTH'); o.push('1 SEX ' + (p.g === 'm' ? 'M' : p.g === 'f' ? 'F' : 'U'));
    if (p.b || p.bp) ev('BIRT', p.b, p.ba, p.bp); if (!living(p)) p.d ? ev('DEAT', p.d, p.da) : o.push('1 DEAT Y'); if (p.work) o.push('1 OCCU ' + one(p.work)); if (p.edu) o.push('1 EDUC ' + one(p.edu));
    [['gotra', 'Gotra'], ['village', 'Native village'], ['kuldevi', 'Kuldevi'], ['langs', 'Languages']].forEach(([k, t]) => { if (p[k]) o.push('1 FACT ' + one(p[k]), '2 TYPE ' + t); });
    db.events.filter(e => e.p === p.id).forEach(e => { o.push(...(e.t === 'move' ? ['1 RESI'] : ['1 EVEN ' + one(e.title || e.t), '2 TYPE ' + e.t]), '2 DATE ' + dt(e.y)); if (e.place) o.push('2 PLAC ' + one(e.place)); });
    unionsOf(p.id).forEach(u => o.push('1 FAMS ' + F.get(u.id))); if (F.has(p.par)) { o.push('1 FAMC ' + F.get(p.par)); if (p.adopted) o.push('2 PEDI ADOPTED'); }
  });
  db.unions.forEach(u => { o.push('0 ' + F.get(u.id) + ' FAM'); if (u.a) o.push('1 HUSB ' + I.get(u.a)); if (u.b) o.push('1 WIFE ' + I.get(u.b)); kids(u.id).forEach(k => o.push('1 CHIL ' + I.get(k.id))); if (u.y) ev('MARR', u.y, 0, u.place); if (u.end) ev('DIV', u.end); });
  return o.concat('0 TRLR').join('\n') + '\n';
}
