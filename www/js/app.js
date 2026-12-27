// Screens. Tabs live in #main; pages and sheets are layers on top of them in #stack.
{
const $ = i => document.getElementById(i), ic = n => `<i class="ic" style="--i:url(icons/${n}.svg)"></i>`;
const TABS = [['tree', 'tree-structure'], ['people', 'users'], ['timeline', 'clock-counter-clockwise'], ['map', 'map-trifold']];
let tab = 'tree', focus = null, everyone = false, cam = null, box = null, layers = [], query = '', tlWho = '', year = YEAR(), mv = null, timer = null, placing = null, land = null, dragged = false;

window.initials = p => { const w = p.n.trim().split(/\s+/), c = s => s ? [...new Intl.Segmenter(LANG, { granularity: 'grapheme' }).segment(s)][0].segment : ''; return (c(w[0]) + (w.length > 1 ? c(w[w.length - 1]) : '')).toUpperCase(); };
const pic = p => `<span class="pic${living(p) ? '' : ' gone'}">${photos[p.photo] ? `<img src="${esc(photos[p.photo])}" alt="">` : esc(initials(p))}</span>`;
const row = (p, sub, end = '') => `<button class="row" data-do="profile" data-id="${p.id}">${pic(p)}<span><b>${esc(p.n)}</b><small>${esc(sub)}</small></span>${end}</button>`;
const opts = (l, v) => l.map(([k, t]) => `<option value="${esc(k)}"${k === (v ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('');
const months = () => [['', T('month')], ...Array.from({ length: 12 }, (_, i) => [String(i + 1).padStart(2, '0'), new Date(2000, i, 1).toLocaleDateString(LOC(), { month: 'long' })])];
const allPlaces = () => [...new Set([...Object.keys(PLACES), ...Object.keys(db.places)])].sort();
const placeInput = (id, v) => `<input id="${id}" value="${esc(v)}" list="places" autocomplete="off"><datalist id="places">${allPlaces().map(p => `<option value="${esc(p)}">`).join('')}</datalist>`;
const dateInput = (id, v = '') => { const [y, m, d] = String(v || '').split('-'); return `<div class="date"><input id="${id}d" inputmode="numeric" maxlength="2" placeholder="${T('day')}" aria-label="${T('day')}" value="${d ? +d : ''}"><select id="${id}m" aria-label="${T('month')}">${opts(months(), m)}</select><input id="${id}y" inputmode="numeric" maxlength="4" placeholder="${T('year')}" aria-label="${T('year')}" value="${esc(y)}"></div>`; };
const val = id => $(id)?.value.trim() ?? '';
const readDate = id => { const d = val(id + 'd'), m = val(id + 'm'), y = val(id + 'y'); if (!d && !m && !y) return ''; if (!/^\d{4}$/.test(y) || !d !== !m || (d && !/^\d{1,2}$/.test(d))) return null; const s = d ? `${y}-${m}-${d.padStart(2, '0')}` : y; return okDate(s) ? s : null; };

let tt; function toast(m, undo) { const t = $('toast'); t.innerHTML = `<span>${esc(m)}</span>${undo ? `<button data-do="undo">${T('undo')}</button>` : ''}`; t.className = 'on'; clearTimeout(tt); tt = setTimeout(() => t.className = '', undo ? 6000 : 3000); }
onSaveFail = () => toast(T('savefail'));
function commit(msg, fn) { change(msg, fn); refresh(); toast(msg, true); }

/* ---------- layers ---------- */
const VIEWS = {};
function push(kind, arg, sheet) { $('toast').className = ''; const el = document.createElement('div'); el.className = sheet ? 'shade' : 'page'; $('stack').append(el); const l = { kind, arg, el, sheet }; layers.push(l); paint(l); VIEWS[kind].ready?.(arg); }
function paint(l) { const y = l.el.querySelector('.body')?.scrollTop || 0; l.el.innerHTML = VIEWS[l.kind](l.arg); const b = l.el.querySelector('.body'); if (b) b.scrollTop = y; }
function pop() { layers.pop()?.el.remove(); }
function clear() { while (layers.length) pop(); }
function refresh() { [...layers].forEach(l => { if (['profile', 'peek', 'event', 'form', 'rel', 'confirm'].includes(l.kind) && l.arg?.id && l.kind !== 'event' && !P(l.arg.id)) { l.el.remove(); layers.splice(layers.indexOf(l), 1); } else if (['profile', 'peek', 'settings', 'history'].includes(l.kind)) paint(l); }); if (!P(focus)) focus = db?.me; draw(); }
const page = (title, body, foot = '', tools = '') => `<div class="ptop"><button class="tool" data-do="back" aria-label="${T('back')}">${ic('arrow-left')}</button><h1>${title}</h1>${tools}</div><div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}`;
const sheet = body => `<div class="sheet" role="dialog" aria-modal="true">${body}</div>`;

/* ---------- main ---------- */
function draw() {
  stop(); $('app').hidden = !db; if (!db) return; document.documentElement.lang = LANG;
  $('bar').innerHTML = `<h1>${esc(tab === 'tree' ? db.name : T(tab))}</h1>${tab === 'tree' ? `<button class="tool" data-do="share" aria-label="${T('share')}">${ic('share-network')}</button>` : ''}${tab === 'timeline' ? `<button class="tool" data-do="event" aria-label="${T('addevent')}">${ic('plus')}</button>` : ''}<button class="tool" data-do="settings" aria-label="${T('settings')}">${ic('gear-six')}</button>`;
  $('tabs').innerHTML = TABS.map(([k, i]) => `<button data-do="tab" data-id="${k}"${tab === k ? ' aria-current="page"' : ''}>${ic(tab === k ? i + '-fill' : i)}${T(k)}</button>`).join('');
  const m = $('main'), flow = tab === 'people' || tab === 'timeline', y = m.dataset.t === tab ? m.scrollTop : 0; m.className = flow ? 'flow' : ''; m.dataset.t = tab; ({ tree: drawTree, people: drawPeople, timeline: drawTimeline, map: drawMap })[tab](); m.scrollTop = flow ? y : 0;
}
const strip = () => db.sample ? `<div class="strip"><span>${T('samplenote')}</span><button data-do="hello">${T('startmine')}</button></div>` : '';

/* ---------- tree ---------- */
function drawTree() {
  focus = P(focus) ? focus : db.me; box = layout(focus, everyone);
  $('main').innerHTML = `<div id="tree"><div id="world"><svg width="${box.w}" height="${box.h}">${box.paths.map(p => `<path d="${p.d}"${p.dash ? ' class="dash"' : ''}/>`).join('')}</svg>${box.nodes.map(({ p, x, y }) => p.ghost
    ? `<button class="node ghost" style="left:${x}px;top:${y}px" data-do="ghost" data-id="${p.of}" data-kind="${p.ghost}"><span class="pic">${ic('plus')}</span><b>${T('add' + p.ghost)}</b></button>`
    : `<button class="node${p.id === focus ? ' on' : ''}" style="left:${x}px;top:${y}px" data-do="peek" data-id="${p.id}">${pic(p)}<b>${esc(p.n)}</b><span>${esc(p.id === db.me ? T('you') : span(p))}</span></button>`).join('')}</div></div>${strip()}
    ${db.people.length > 3 ? `<div class="seg"><button data-do="scope" data-id="" aria-pressed="${!everyone}">${T('close')}</button><button data-do="scope" data-id="1" aria-pressed="${everyone}">${T('all')}</button></div>` : ''}<button class="float" data-do="fit" aria-label="${T('fit')}">${ic('crosshair')}</button>`;
  if (!cam) centre(); place(); gestures($('tree'), (x, y) => { cam.x += x; cam.y += y; place(); }, zoom);
}
const fitK = () => Math.min(1.1, ($('main').clientWidth - 32) / box.w, ($('main').clientHeight - 110) / box.h);
function centre(all) {
  const m = $('main'), n = box.nodes.find(n => n.p.id === focus), k = Math.max(all ? .12 : .72, fitK()); cam = { k };
  const axis = (size, view, at, half) => size * k <= view ? (view - size * k) / 2 : Math.min(16, Math.max(view - size * k - 16, view / 2 - (at + half) * k));
  cam.x = axis(box.w, m.clientWidth, n.x, NW / 2); const top = db.sample ? 62 : 14; cam.y = top + axis(box.h, m.clientHeight - top - 78, n.y, NH / 2);
}
const place = () => { $('world').style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.k})`; };
function zoom(f, x, y) { const k = Math.min(2.2, Math.max(.12, cam.k * f)); f = k / cam.k; cam = { k, x: x - (x - cam.x) * f, y: y - (y - cam.y) * f }; place(); }
function gestures(el, pan, zoomBy) { // one finger moves, two fingers zoom; a drag is never a tap
  const pts = new Map(); let gap = 0, sum = 0; const at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  el.onpointerdown = e => { if (!pts.size) { sum = 0; dragged = false; } pts.set(e.pointerId, at(e)); gap = 0; };
  el.onpointermove = e => { const a = pts.get(e.pointerId); if (!a) return; const b = at(e), x = b[0] - a[0], y = b[1] - a[1]; pts.set(e.pointerId, b); sum += Math.abs(x) + Math.abs(y); if (sum > 9 && !dragged) { dragged = true; try { el.setPointerCapture(e.pointerId); } catch {} }
    if (pts.size === 1) pan(x, y); else { const [p, q] = [...pts.values()], n = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) zoomBy(n / gap, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); gap = n; pan(x / 2, y / 2); } };
  el.onpointerup = el.onpointercancel = e => { pts.delete(e.pointerId); gap = 0; if (!pts.size) setTimeout(() => dragged = false, 0); }; el.onpointerleave = e => { if (!dragged) pts.delete(e.pointerId); };
  el.onwheel = e => { e.preventDefault(); const [x, y] = at(e); zoomBy(Math.exp(-e.deltaY * .0015), x, y); };
}

/* ---------- people ---------- */
function drawPeople() {
  $('main').innerHTML = `<div class="find">${ic('magnifying-glass')}<input id="q" type="search" placeholder="${T('search')}" aria-label="${T('search')}" value="${esc(query)}"></div><div id="plist"></div>`; const fill = () => $('plist').innerHTML = peopleList(); fill(); $('q').oninput = () => { query = $('q').value; fill(); };
}
function peopleList() {
  const q = query.trim().toLowerCase(), list = db.people.filter(p => !q || [p.n, p.born, p.bp, p.work, p.gotra, p.village, ...stays(p.id).map(e => e.place)].join(' ').toLowerCase().includes(q)).sort((a, b) => a.n.localeCompare(b.n, LANG)), t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const soon = q ? [] : upcoming().slice(0, 5), when = r => { const n = Math.round((r.on - t0) / 864e5); return n === 0 ? T('today') : n === 1 ? T('tomorrow') : r.on.toLocaleDateString(LOC(), { day: 'numeric', month: 'short' }); };
  const line = r => { const u = r.kind === 'wed' && U(r.key.slice(1)); return row(u ? { ...r.p, n: first(P(u.a)) + ' & ' + first(P(u.b)) } : r.p, r.kind === 'birth' ? T('turns', r.count) : T(r.kind === 'wed' ? 'wedrem' : 'deathrem', r.count), `<span class="when">${esc(when(r))}</span>`); };
  return (q ? '' : `<h3 class="head">${T('soon')}</h3>${soon.map(line).join('') || `<p class="soft">${T('nosoon')}</p>`}`) + (list.length ? `<h3 class="head">${list.length === 1 ? T('oneperson') : T('npeople', list.length)}</h3>${list.map(p => row(p, [p.id === db.me ? T('you') : '', span(p), p.work].filter(Boolean).join(', '))).join('')}` : `<p class="none">${T('nomatch')}</p>`);
}

/* ---------- timeline ---------- */
function drawTimeline() {
  if (!P(tlWho)) tlWho = ''; const list = events(tlWho || undefined), dec = new Map(); list.forEach(e => { const d = Math.floor(yr(e.y) / 10) * 10; dec.has(d) ? dec.get(d).push(e) : dec.set(d, [e]); });
  $('main').innerHTML = `<select id="who" aria-label="${T('who')}">${opts([['', T('everyone')], ...[...db.people].sort((a, b) => a.n.localeCompare(b.n, LANG)).map(p => [p.id, p.n])], tlWho)}</select>${[...dec].map(([d, l]) => `<h3 class="dec">${d}${LANG === 'hi' ? '' : 's'}</h3>${l.map(e => `<button class="row ev" data-do="profile" data-id="${e.p}"><span class="y">${yr(e.y)}</span>${tlWho ? '' : pic(P(e.p))}<span>${tlWho ? '' : `<b>${esc(P(e.p).n)}</b>`}${esc(e.title)}${e.place && !(e.t === 'move' && e.title.includes(e.place)) ? `<small>${esc(e.place)}</small>` : ''}</span></button>`).join('')}`).join('') || `<p class="none">${T('notime')}</p>`}`;
  $('who').onchange = () => { tlWho = $('who').value; $('main').scrollTop = 0; drawTimeline(); };
}

/* ---------- map ---------- */
const merc = ([lo, la]) => [lo, -180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + Math.max(-84, Math.min(84, la)) * Math.PI / 360))], unmerc = (x, y) => [x, (2 * Math.atan(Math.exp(-y * Math.PI / 180)) - Math.PI / 2) * 180 / Math.PI];
function loadLand() { // the outline file expects ECharts; this stand-in only receives its shapes
  window.echarts = { registerMap(_, j) { land = new Path2D(); const trace = pts => { pts.forEach((c, i) => { const m = merc(c); i ? land.lineTo(...m) : land.moveTo(...m); }); land.closePath(); };
    const ring = (s, o) => { let [x, y] = o; const out = [], z = n => { n -= 64; return (n >> 1) ^ -(n & 1); }; for (let i = 0; i < s.length; i += 2) { x += z(s.charCodeAt(i)); y += z(s.charCodeAt(i + 1)); out.push([x / 1024, y / 1024]); } trace(out); };
    const go = (c, o) => typeof c === 'string' ? ring(c, o) : typeof c[0]?.[0] === 'number' ? trace(c) : c.forEach((x, i) => go(x, o?.[i])); j.features.forEach(f => go(f.geometry.coordinates, f.geometry.encodeOffsets)); } };
  const s = document.createElement('script'); s.src = 'js/world.js'; s.onload = () => { if (tab === 'map' && $('map')) paintMap(); }; document.head.append(s);
}
const homes = () => { const m = new Map(); db.people.forEach(p => { if ((p.d && yr(p.d) < year) || (!p.d && !living(p))) return; const s = stays(p.id).filter(e => yr(e.y) <= year).pop(); if (s && spot(s.place)) { const k = s.place.trim(); m.has(k) ? m.get(k).push(p) : m.set(k, [p]); } }); return m; };
const lost = () => [...new Set(db.people.flatMap(p => stays(p.id)).map(e => e.place.trim()))].filter(n => !spot(n));
function fitMap() {
  const m = $('main'), pts = db.people.flatMap(p => stays(p.id)).map(e => spot(e.place)).filter(Boolean); if (!pts.length || placing) pts.push([69, 33], [91, 8]); const q = pts.map(merc), xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = m.clientWidth, h = m.clientHeight - 190, k = Math.min((w - 110) / Math.max(9, x1 - x0), (h - 60) / Math.max(9, y1 - y0)); mv = { k, x: w / 2 - k * (x0 + x1) / 2, y: 50 + h / 2 - k * (y0 + y1) / 2 };
}
function drawMap() {
  if (!land && !window.echarts) loadLand(); const all = db.people.flatMap(p => stays(p.id)), lo = Math.min(YEAR() - 1, ...all.map(e => yr(e.y))), miss = lost(); year = Math.min(YEAR(), Math.max(lo, year)); if (placing && !miss.includes(placing)) placing = null;
  $('main').innerHTML = `<div id="map"><canvas></canvas><svg></svg></div><div class="maptop">${placing ? `<div class="strip"><span>${esc(T('tapmap', placing))}</span><button data-do="noplace">${T('cancel')}</button></div>` : miss.length ? `<div class="strip"><span>${esc(T('unplaced', miss[0]))}</span><button data-do="placeit">${T('placeit')}</button></div>` : ''}</div><div class="zoom"><button data-do="mapin" aria-label="Zoom in">+</button><button data-do="mapout" aria-label="Zoom out">−</button></div>
  ${all.length ? `<div class="years"><div><button class="tool" id="pl" data-do="play" aria-label="${T('play')}">${ic('play')}</button><output id="yo"></output><input id="ys" type="range" min="${lo}" max="${YEAR()}" value="${year}" aria-label="${T('year')}"></div><p id="mt"></p></div>` : `<div class="years"><p>${T('nomap')}</p></div>`}`;
  if (!mv) fitMap(); paintMap(); gestures($('map'), (x, y) => { mv.x += x; mv.y += y; paintMap(); }, zoomMap); if ($('ys')) $('ys').oninput = () => { stop(); year = +$('ys').value; paintMap(); };
  $('map').onclick = e => { if (!placing || dragged) return; const r = $('map').getBoundingClientRect(), at = unmerc((e.clientX - r.left - mv.x) / mv.k, (e.clientY - r.top - mv.y) / mv.k), n = placing; placing = null; commit(T('saved'), () => { db.places[n] = at.map(v => +v.toFixed(3)); }); };
}
function zoomMap(f, x, y) { x ??= $('main').clientWidth / 2; y ??= $('main').clientHeight / 2 - 60; const k = Math.min(400, Math.max(1.5, mv.k * f)); f = k / mv.k; mv = { k, x: x - (x - mv.x) * f, y: y - (y - mv.y) * f }; paintMap(); }
function stop() { clearInterval(timer); timer = null; if ($('pl')) { $('pl').innerHTML = ic('play'); $('pl').setAttribute('aria-label', T('play')); } }
function paintMap() {
  const m = $('map'), c = m.querySelector('canvas'), r = Math.min(3, devicePixelRatio || 1), w = m.clientWidth, h = m.clientHeight; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); if (land) { x.setTransform(mv.k * r, 0, 0, mv.k * r, mv.x * r, mv.y * r); x.fillStyle = x.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--land').trim(); x.lineWidth = 1 / mv.k; x.fill(land); x.stroke(land); }
  const at = homes(), xy = n => { const q = merc(spot(n)); return [q[0] * mv.k + mv.x, q[1] * mv.k + mv.y]; }, trips = new Map(), been = new Set();
  db.people.forEach(p => { const s = stays(p.id).filter(e => yr(e.y) <= year && spot(e.place)); s.forEach((e, i) => { const n = e.place.trim(); been.add(n); const a = s[i - 1]?.place.trim(); if (a && a !== n) trips.set(a + '\n' + n, Math.max(trips.get(a + '\n' + n) || 0, yr(e.y))); }); });
  const used = [], pins = [...been].map(n => ({ n, c: at.get(n)?.length || 0, q: xy(n) })).sort((a, b) => b.c - a.c); pins.forEach(p => { const lw = p.n.length * 8 + 8, o = p.c ? 20 : 11; for (const [dx, dy] of [[o, 5], [-lw - o + 6, 5], [-lw / 2, o + 13], [-lw / 2, -o - 1]]) { const b = [p.q[0] + dx, p.q[1] + dy - 13, p.q[0] + dx + lw, p.q[1] + dy + 4]; if (used.every(u => b[0] > u[2] || b[2] < u[0] || b[1] > u[3] || b[3] < u[1]) && pins.every(u => u === p || u.q[0] + 13 < b[0] || u.q[0] - 13 > b[2] || u.q[1] + 13 < b[1] || u.q[1] - 13 > b[3])) { p.l = [dx, dy]; used.push(b); break; } } });
  m.querySelector('svg').innerHTML = [...trips].map(([k, y]) => { const [a, b] = k.split('\n').map(xy), d = Math.hypot(b[0] - a[0], b[1] - a[1]); return `<path class="trip${year - y < 3 ? ' now' : ''}" d="M${a}Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 - d * .25} ${b}"/>`; }).join('') + pins.reverse().map(p => `<g class="pin${p.c ? '' : ' old'}" data-do="${placing ? '' : 'pin'}" data-id="${esc(p.n)}" transform="translate(${p.q})"><circle r="24" style="fill:transparent;stroke:none"/><circle r="${p.c ? 15 : 6}"/>${p.c ? `<text y="5">${p.c}</text>` : ''}${p.l ? `<text class="lab" x="${p.l[0]}" y="${p.l[1]}">${esc(p.n)}</text>` : ''}</g>`).join('');
  if (!$('yo')) return; $('yo').textContent = year; $('ys').value = year; const news = events().filter(e => yr(e.y) === year).map(e => first(P(e.p)) + ': ' + e.title + (e.t === 'birth' && e.place ? ', ' + e.place : '')); $('mt').textContent = news.length ? news.join('. ') : T('livingin', [...at.values()].flat().length, at.size) + '. ' + T('tappin');
}

/* ---------- person ---------- */
VIEWS.peek = ({ id }) => { const p = P(id), a = ageOf(p); return sheet(`<div class="who">${pic(p)}<div><h2>${esc(p.n)}</h2><p class="soft">${esc([span(p), a !== null ? T('age', a) : '', p.bp].filter(Boolean).join(', '))}</p></div></div><button class="btn go" data-do="rel" data-id="${id}">${ic('user-plus')}${T('addrel')}</button><div class="pair"><button class="btn" data-do="profile" data-id="${id}">${T('open')}</button><button class="btn" data-do="edit" data-id="${id}">${T('edit')}</button></div>${id === focus ? '' : `<button class="btn" data-do="focus" data-id="${id}">${T('centre')}</button>`}`); };
VIEWS.profile = ({ id }) => {
  const p = P(id), a = ageOf(p), us = unionsOf(id), join = (...x) => x.filter(Boolean).join(', '), det = [['born', join(day(p.b, p.ba), p.bp)], ['died', living(p) ? '' : day(p.d, p.da) || T('nodate')], ['birthname', p.born], ['work', p.work], ['edu', p.edu], ['gotra', p.gotra], ['village', p.village], ['kuldevi', p.kuldevi], ['langs', p.langs], ['phone', p.phone]].filter(x => x[1]);
  const fam = [['parents', parents(p).map(x => [x, span(x)])], ['partners', us.filter(u => mate(u, id)).map(u => [P(mate(u, id)), join(u.y && T('marriedon') + ' ' + yr(u.y), u.end && T('former') + ' ' + yr(u.end))])], ['children', us.flatMap(u => kids(u.id)).map(x => [x, join(span(x), x.adopted && T('adopted'))])], ['siblings', siblings(p).map(x => [x, span(x)])]].filter(x => x[1].length), ev = events(id).filter(e => e.t !== 'birth' && e.t !== 'death');
  return page('', `<div class="who big">${pic(p)}<div><h2>${esc(p.n)}</h2><p class="soft">${esc(join(span(p), a !== null && T('age', a), p.adopted && T('adopted')))}</p></div></div><button class="btn go" data-do="rel" data-id="${id}">${ic('user-plus')}${T('addrel')}</button>
  ${det.length ? `<div class="sec"><h3>${T('details')}</h3></div><dl>${det.map(([k, v]) => `<dt>${T(k)}</dt><dd>${k === 'phone' ? `<a href="tel:${esc(v.replace(/[^+\d]/g, ''))}" style="color:var(--act)">${esc(v)}</a>` : esc(v)}</dd>`).join('')}</dl>` : ''}
  ${fam.map(([k, l]) => `<h3 class="head">${T(k)}</h3>${l.map(([x, s]) => row(x, s)).join('')}`).join('')}
  <div class="sec"><h3>${T('life')}</h3><button class="link" data-do="event" data-p="${id}">${ic('plus')}${T('addevent')}</button></div>${ev.map(e => `<${e.id ? 'button' : 'div'} class="row ev"${e.id ? ` data-do="event" data-id="${e.id}"` : ''}><span class="y">${yr(e.y)}</span><span>${esc(e.title)}${e.place && !e.title.includes(e.place) ? `<small>${esc(e.place)}</small>` : ''}</span></${e.id ? 'button' : 'div'}>`).join('')}`, '', `<button class="tool" data-do="edit" data-id="${id}" aria-label="${T('edit')}">${ic('pencil-simple')}</button>`);
};
VIEWS.rel = ({ id }) => { const p = P(id), u = U(p.par), full = u && u.a && u.b, have = parents(p).map(x => x.g), k = [...(full ? [] : ['father', 'mother'].filter(x => !have.includes(x === 'father' ? 'm' : 'f'))), ...(p.g === 'f' ? ['husband', 'wife'] : ['wife', 'husband']), 'son', 'daughter', 'brother', 'sister']; return sheet(`<h2>${esc(T('addrelof', first(p)))}</h2><div class="pick">${k.map(x => `<button class="btn" data-do="new" data-id="${id}" data-kind="${x}">${T(x)}</button>`).join('')}</div>`); };

const SEX = { father: 'm', husband: 'm', son: 'm', brother: 'm', mother: 'f', wife: 'f', daughter: 'f', sister: 'f' };
VIEWS.form = ({ id, of, kind }) => { // edit someone, or add a relative
  const p = id ? P(id) : { n: '', g: SEX[kind] }, wed = kind === 'husband' || kind === 'wife', kid = kind === 'son' || kind === 'daughter', t = of && P(of), us = of ? unionsOf(of) : [], mates = us.filter(u => mate(u, of)), solo = wed && us.find(u => !mate(u, of) && kids(u.id).length);
  const free = wed ? db.people.filter(x => x.id !== of && !mates.some(u => mate(u, of) === x.id)) : [];
  const more = [['born', 'birthname'], ['work', 'work'], ['edu', 'edu'], ['gotra', 'gotra'], ['village', 'village'], ['kuldevi', 'kuldevi'], ['langs', 'langs'], ['phone', 'phone']];
  return page(id ? esc(p.n) : T(kind), `<form id="f" novalidate>${wed && free.length ? `<label>${T('already')}<select id="f-old">${opts([['', T('someone')], ...free.map(x => [x.id, x.n])], '')}</select></label>` : ''}<div id="f-new" style="display:grid;gap:18px">
    <div class="photo"><span id="f-pic">${pic(p.n ? p : { ...p, n: '' })}</span><label class="link">${ic('camera')}<span id="f-pl">${T(photos[p.photo] ? 'chphoto' : 'photo')}</span><input id="f-photo" type="file" accept="image/*"></label><button type="button" class="link" id="f-rm"${photos[p.photo] ? '' : ' hidden'}>${T('rmphoto')}</button></div>
    <label>${T('name')}<input id="f-n" value="${esc(p.n)}" autocapitalize="words" autocomplete="off"></label>
    ${id ? `<label>${T('gender')}<select id="f-g">${opts([['f', T('female')], ['m', T('male')], ['x', T('other')]], p.g || 'x')}</select></label>` : ''}
    <div class="lab">${T('born')}<small>${T('yearok')}</small>${dateInput('f-b', p.b)}</div><label class="tick"><input id="f-ba" type="checkbox"${p.ba ? ' checked' : ''}>${T('guess')}</label>
    <label>${T('bornin')}${placeInput('f-bp', p.bp)}</label>
    ${kid ? `<label>${T('otherparent')}<select id="f-un">${opts([...mates.map(u => [u.id, P(mate(u, of)).n]), ['', T('notlisted')]], mates[0]?.id)}</select></label>` : ''}${kid || kind === 'brother' || kind === 'sister' ? `<label class="tick"><input id="f-ad" type="checkbox">${T('adopted')}</label>` : ''}
    <label class="tick"><input id="f-dead" type="checkbox"${living(p) ? '' : ' checked'}>${T('hasdied')}</label><div class="lab" id="f-died"${living(p) ? ' hidden' : ''}>${T('died')}<small>${T('yearok')}</small>${dateInput('f-d', p.d)}</div>
    <details${id && more.some(([k]) => p[k]) ? ' open' : ''}><summary>${T('more')}${ic('caret-right')}</summary><div>${more.map(([k, l]) => `<label>${T(l)}<input id="f-${k === 'born' ? 'bn' : k}" value="${esc(p[k])}"${k === 'phone' ? ' type="tel"' : ''} autocomplete="off"></label>`).join('')}</div></details></div>
    ${wed ? `<div class="lab">${T('marriedon')}<small>${T('yearok')}</small>${dateInput('f-w')}</div><label>${T('sepon')}<input id="f-end" inputmode="numeric" maxlength="4" placeholder="${T('year')}"></label>${solo ? `<label class="tick"><input id="f-solo" type="checkbox" checked>${esc(T('alsoparent', kids(solo.id).map(first).join(', ')))}</label>` : ''}` : ''}
    ${id && id !== db.me ? `<button type="button" class="btn bad" data-do="ask" data-id="${id}">${ic('trash')}${T('remove')}</button>` : ''}</form>`, `<p class="err" id="f-er" role="alert" hidden></p><button class="btn go" data-do="saveperson">${id ? T('save') : T('add')}</button>`);
};
let newPhoto; // undefined = unchanged, '' = removed
VIEWS.form.ready = ({ id }) => {
  newPhoto = undefined; const show = src => { $('f-pic').innerHTML = `<span class="pic">${src ? `<img src="${src}" alt="">` : esc(initials({ n: val('f-n') }))}</span>`; $('f-rm').hidden = !src; $('f-pl').textContent = T(src ? 'chphoto' : 'photo'); };
  $('f-photo').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { show(newPhoto = await readPhoto(f)); } catch { toast(T('badphoto')); } }; $('f-rm').onclick = () => show(newPhoto = '');
  $('f-dead').onchange = () => { $('f-died').hidden = !$('f-dead').checked; }; if ($('f-old')) $('f-old').onchange = () => { $('f-new').style.display = $('f-old').value ? 'none' : 'grid'; }; $('f').onsubmit = e => { e.preventDefault(); savePerson(); }; if (!id) $('f-n').focus();
};
function savePerson() {
  const { id, of, kind } = layers[layers.length - 1].arg, fail = m => { $('f-er').hidden = false; $('f-er').textContent = T(m); }, old = val('f-old'), v = {};
  if (!old) {
    v.n = val('f-n').replace(/\s+/g, ' '); if (!v.n) { fail('noname'); return $('f-n').focus(); } const b = readDate('f-b'), dead = $('f-dead').checked, d = dead ? readDate('f-d') : ''; if (b === null || d === null) return fail('baddate'); if (b && d && (b.length === 10 && d.length === 10 ? d < b : yr(d) < yr(b))) return fail('deathfirst');
    Object.assign(v, { b, d, dead: dead ? 1 : 0, ba: $('f-ba').checked ? 1 : 0, bp: val('f-bp'), born: val('f-bn') }); ['work', 'edu', 'gotra', 'village', 'kuldevi', 'langs', 'phone'].forEach(k => v[k] = val('f-' + k)); if (id) v.g = val('f-g');
    if (newPhoto) { const k = uid(); photos[k] = newPhoto; v.photo = k; } else if (newPhoto === '') v.photo = '';
  }
  if (id) { pop(); return commit(T('saved'), () => Object.assign(P(id), v)); }
  const w = $('f-wy') ? readDate('f-w') : '', end = val('f-end'); if (w === null || (end && !(/^\d{4}$/.test(end) && okDate(end)))) return fail('baddate'); const o = { y: w, end, union: val('f-un'), solo: $('f-solo')?.checked ? unionsOf(of).find(u => !mate(u, of) && kids(u.id).length)?.id : '' };
  const person = old ? P(old) : { id: uid(), g: SEX[kind], ...v }; if ($('f-ad')?.checked) person.adopted = 1;  clear(); tab = 'tree'; focus = of; cam = null; commit(T('added', person.n), () => link(of, kind, person, o));
}
VIEWS.confirm = ({ id }) => sheet(`<h2>${esc(T('removeq', P(id).n))}</h2><p>${T('removesub')}</p><div class="pair"><button class="btn" data-do="back">${T('cancel')}</button><button class="btn go" data-do="remove" data-id="${id}">${T('del')}</button></div>`);
VIEWS.event = ({ id, p }) => { const e = db.events.find(x => x.id === id) || { p: p || tlWho || db.me, t: 'move' }; return page(T(id ? 'editevent' : 'addevent'), `<form id="f" novalidate><label>${T('who')}<select id="e-p">${opts([...db.people].sort((a, b) => a.n.localeCompare(b.n, LANG)).map(x => [x.id, x.n]), e.p)}</select></label><label>${T('kind')}<select id="e-t">${opts(['move', 'work', 'study', 'memory'].map(k => [k, T(k)]), e.t)}</select></label><label>${T('year')}<input id="e-y" inputmode="numeric" maxlength="4" value="${yr(e.y) || ''}"></label><label>${T('place')}${placeInput('e-place', e.place)}</label><label>${T('what')}<input id="e-title" value="${esc(e.title)}" autocomplete="off"></label>${id ? `<button type="button" class="btn bad" data-do="delevent" data-id="${id}">${ic('trash')}${T('del')}</button>` : ''}</form>`, `<p class="err" id="f-er" role="alert" hidden></p><button class="btn go" data-do="saveevent">${T('save')}</button>`); };
VIEWS.event.ready = () => { $('f').onsubmit = e => { e.preventDefault(); ACT.saveevent(); }; };

/* ---------- settings, sharing, first start ---------- */
const langs = () => `<div class="lang">${[['en', 'English'], ['hi', 'हिन्दी']].map(([k, t]) => `<button type="button" data-do="lang" data-id="${k}" aria-pressed="${LANG === k}">${t}</button>`).join('')}</div>`;
const item = (act, icon, t, s) => `<button class="row" data-do="${act}">${ic(icon)}<span><b>${T(t)}</b>${s ? `<small>${T(s)}</small>` : ''}</span></button>`;
VIEWS.settings = () => page(T('settings'), `<form onsubmit="return false" style="margin-bottom:14px"><label>${T('famname')}<input id="s-name" value="${esc(db.name)}" autocomplete="off"></label><div class="lab">${T('language')}${langs()}</div></form><label class="row"><span><b>${T('reminders')}</b><small>${T('remindsub')}</small></span><span class="tick" style="flex:none"><input id="s-rem" type="checkbox"${prefs.remind ? ' checked' : ''}></span></label>${item('backup', 'download-simple', 'backup', 'backupsub')}${item('restore', 'upload-simple', 'restore', 'restoresub')}${item('history', 'arrow-counter-clockwise', 'history', 'historysub')}${item('ged', 'share-network', 'ged', 'gedsub')}${item('hello', 'plus', 'startnew', 'newsub')}`);
VIEWS.history = () => page(T('history'), past.map((h, i) => `<div class="row"><span><b>${esc(h.msg)}</b><small>${new Date(h.at).toLocaleString(LOC(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</small></span><button class="link" data-do="goback" data-id="${i}">${T(i === past.length - 1 ? 'undo' : 'goback')}</button></div>`).reverse().join('') || `<p class="none">${T('nohist')}</p>`);
VIEWS.share = () => sheet(`<h2>${T('share')}</h2><p>${T('sharesub')}</p><label class="tick"><input id="sh" type="checkbox">${T('hide')}</label><button class="btn go" data-do="image">${T('image')}</button><button class="btn" data-do="pdf">${T('pdf')}</button>`);
VIEWS.hello = () => `<div class="body">${langs()}<h2>${T('hello')}</h2><p class="soft">${T('hellosub')}</p><form id="f" novalidate><label>${T('yourname')}<input id="h-n" autocapitalize="words" autocomplete="name"></label><label>${T('gender')}<select id="h-g">${opts([['f', T('female')], ['m', T('male')], ['x', T('other')]].concat([['', '–']]).reverse(), '')}</select></label><p class="err" id="f-er" role="alert" hidden></p><button class="btn go">${T('start')}</button></form>${db?.sample ? '' : `<button class="btn" data-do="sample">${T('look')}</button>`}<button class="link" data-do="restore" style="justify-self:center">${T('restore')}</button>${db ? `<button class="link" data-do="back" style="justify-self:center">${T('cancel')}</button>` : ''}</div>`;
VIEWS.hello.ready = () => { layers[layers.length - 1].el.classList.add('hello'); $('f').onsubmit = e => { e.preventDefault(); const n = val('h-n').replace(/\s+/g, ' '); if (!n) { $('f-er').hidden = false; $('f-er').textContent = T('noname'); return; } const p = { id: uid(), n, g: val('h-g') || 'x' }, w = n.split(' '), fam = w.length > 1 ? w[w.length - 1] : n; begin(freshTree(p, LANG === 'hi' ? fam + ' परिवार' : fam + ' family')); }; };
function begin(tree) { if (db && !db.sample) past.push({ at: Date.now(), msg: T('startnew'), db: clone(db) }); else past = []; db = tree; focus = db.me; everyone = false; cam = mv = placing = null; tlWho = query = ''; tab = 'tree'; year = YEAR(); clear(); save(); draw(); }
function setLang(l) { LANG = prefs.lang = l; if (db) save(); draw(); layers.forEach(x => { const n = val('h-n'); paint(x); VIEWS[x.kind].ready?.(x.arg); if ($('h-n')) $('h-n').value = n; }); }
function restore() { const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json,*/*'; i.onchange = async () => { try { const o = JSON.parse(await i.files[0].text()); if (o.app !== 'family-tree' || !validTree(o.db)) throw 0; const ph = {}; Object.entries(o.photos || {}).forEach(([k, v]) => { if (/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v)) ph[k] = v; }); Object.assign(photos, ph); begin(tidy(o.db)); toast(T('restored')); } catch { toast(T('badfile')); } }; i.click(); }
const busy = async fn => { try { await fn(); } catch { toast(T('sharefail')); } };
async function sharePicture(pdf) { const hide = $('sh').checked; pop(); await busy(async () => { const c = await drawPicture(focus, everyone, hide); await sendFile(fileName(pdf ? '.pdf' : '.png'), pdf ? await toPdf(c) : await toBlob(c, 'image/png')); }); }

/* ---------- actions ---------- */
const top = () => layers[layers.length - 1], closeSheet = () => { if (top()?.sheet) pop(); };
const ACT = {
  tab: d => { tab = d.id; placing = null; draw(); }, back: () => { if (top()?.kind === 'settings') ACT.name(); pop(); }, name: () => { const n = val('s-name'); if (n && n !== db.name) commit(T('saved'), () => { db.name = n; }); },
  peek: d => push('peek', { id: d.id }, true), profile: d => { closeSheet(); if (top()?.kind === 'profile' && top().arg.id === d.id) return; push('profile', { id: d.id }); }, focus: d => { clear(); focus = d.id; everyone = false; cam = null; draw(); },
  scope: d => { everyone = !!d.id; cam = null; draw(); }, fit: () => { centre(true); place(); },
  rel: d => { closeSheet(); push('rel', { id: d.id }, true); }, new: d => { closeSheet(); push('form', { of: d.id, kind: d.kind }); }, ghost: d => push('form', { of: d.id, kind: d.kind }), edit: d => { closeSheet(); push('form', { id: d.id }); }, saveperson: savePerson,
  ask: d => push('confirm', { id: d.id }, true), remove: d => { const n = P(d.id).n; clear(); cam = null; commit(T('removed', n), () => removePerson(d.id)); },
  event: d => push('event', { id: d.id, p: d.p }), delevent: d => { pop(); commit(T('saved'), () => { db.events = db.events.filter(e => e.id !== d.id); }); },
  saveevent: () => { const { id } = top().arg, v = { p: val('e-p'), t: val('e-t'), y: val('e-y'), place: val('e-place'), title: val('e-title') }, er = !/^\d{4}$/.test(v.y) || !okDate(v.y) ? 'badyear' : v.t === 'move' && !v.place ? 'needplace' : v.t !== 'move' && !v.title ? 'needwhat' : ''; if (er) { $('f-er').hidden = false; $('f-er').textContent = T(er); return; } pop(); commit(T('saved'), () => { if (id) Object.assign(db.events.find(e => e.id === id), v); else db.events.push({ id: uid(), ...v }); }); },
  undo: () => { $('toast').className = ''; undoTo(past.length - 1); refresh(); toast(T('undone')); }, goback: d => { undoTo(+d.id); refresh(); toast(T('wentback')); },
  pin: d => { stop(); const l = homes().get(d.id) || []; push('pin', { n: d.id, l: l.map(p => p.id) }, true); }, placeit: () => { placing = lost()[0]; fitMap(); draw(); }, noplace: () => { placing = null; draw(); }, mapin: () => zoomMap(1.6), mapout: () => zoomMap(1 / 1.6),
  play: () => { if (timer) return stop(); const lo = +$('ys').min; if (year >= YEAR()) year = lo; $('pl').innerHTML = ic('pause'); $('pl').setAttribute('aria-label', T('pause')); timer = setInterval(() => { if (year >= YEAR()) return stop(); year++; paintMap(); }, 190); },
  settings: () => push('settings', {}), history: () => push('history', {}), hello: () => push('hello', {}), share: () => push('share', {}, true), image: () => sharePicture(false), pdf: () => sharePicture(true), lang: d => setLang(d.id), sample: () => begin(clone(SAMPLE)), restore,
  backup: () => { ACT.name(); busy(() => sendFile(fileName('.json'), new Blob([JSON.stringify({ app: 'family-tree', v: 1, db, photos: usedPhotos() })], { type: 'application/json' }))); }, ged: () => busy(() => sendFile(fileName('.ged'), new Blob([gedcom()], { type: 'text/plain' })))
};
VIEWS.pin = ({ n, l }) => sheet(`<h2>${esc(n)}, ${year}</h2><div>${l.map(id => row(P(id), span(P(id)))).join('') || `<p>${esc(T('nobody', year))}</p>`}</div>`);
document.addEventListener('click', e => { if (dragged) return; if (e.target.classList.contains('shade')) return pop(); const b = e.target.closest('[data-do]'); if (b && ACT[b.dataset.do]) ACT[b.dataset.do](b.dataset); });
document.addEventListener('change', async e => { if (e.target.id !== 's-rem') return; if (!e.target.checked) { prefs.remind = false; save(); plan(); return; } const r = await askReminders(); prefs.remind = r === 'ok'; if (r !== 'ok') { e.target.checked = false; toast(T(r === 'denied' ? 'remindno' : 'onlyphone')); } save(); });
const goBack = () => { if (placing) return ACT.noplace(); if (layers.length && !(top().kind === 'hello' && !db)) return ACT.back(); if (db && tab !== 'tree') return ACT.tab({ id: 'tree' }); if (NATIVE) Shell.exitApp(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') goBack(); }); if (NATIVE) Shell.addListener('backButton', goBack);
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (db && tab === 'map') paintMap(); });
let rz; new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { if (db && tab === 'map' && $('map')) paintMap(); }, 100); }).observe($('main'));

load().then(() => { LANG = prefs.lang || (navigator.language?.startsWith('hi') ? 'hi' : 'en'); focus = db?.me; draw(); if (!db) push('hello', {}); else if (prefs.remind) plan(); });
}
