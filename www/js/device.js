// Saving, sharing and reminders. Uses the phone when installed, and falls back to the browser for testing.
const CAP = window.Capacitor, NATIVE = !!CAP?.isNativePlatform?.();
const Files = NATIVE && CAP.registerPlugin('Filesystem'), Sharer = NATIVE && CAP.registerPlugin('Share'), Notes = NATIVE && CAP.registerPlugin('LocalNotifications'), Shell = NATIVE && CAP.registerPlugin('App');
let writing = Promise.resolve(), onSaveFail = () => {};
const pack = () => JSON.stringify({ app: 'family-tree', v: 1, db, photos: usedPhotos(), prefs, past });
const usedPhotos = () => { const keep = {}; [db, ...past.map(x => x.db)].forEach(d => d?.people.forEach(p => { if (p.photo && photos[p.photo]) keep[p.photo] = photos[p.photo]; })); return keep; };
function save() {
  const data = pack();
  writing = writing.then(async () => {
    if (!NATIVE) return localStorage.setItem('family-tree-app', data);
    await Files.writeFile({ path: 'family.json', data, directory: 'DATA', encoding: 'utf8' });
  }).then(() => { if (prefs.remind) plan(); }, () => onSaveFail());
  return writing;
}
async function load() {
  const read = async path => { try { const s = NATIVE ? (await Files.readFile({ path, directory: 'DATA', encoding: 'utf8' })).data : localStorage.getItem('family-tree-app'); const o = JSON.parse(s); return o && (!o.db || validTree(o.db)) ? o : null; } catch { return null; } };
  let o = await read('family.json'), good = !!o; if (!o && NATIVE) o = await read('family.bak');
  // Keep yesterday's good copy in case a write is ever cut short.
  if (NATIVE && good && o.db) Files.writeFile({ path: 'family.bak', data: JSON.stringify(o), directory: 'DATA', encoding: 'utf8' }).catch(() => {});
  if (o) { db = o.db ? tidy(o.db) : null; photos = o.photos || {}; past = o.past || []; Object.assign(prefs, o.prefs); }
}
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
async function sendFile(name, blob) {
  if (NATIVE) {
    const { uri } = await Files.writeFile({ path: name, data: await b64(blob), directory: 'CACHE' });
    try { await Sharer.share({ title: name, files: [uri] }); } catch (e) { if (!/cancel/i.test(e?.message || '')) throw e; }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const fileName = ext => ((db.name || 'family').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'family') + '-' + new Date().toLocaleDateString('en-CA') + ext;

/* ---------- reminders ---------- */
let planning = Promise.resolve();
function plan() { return planning = planning.then(async () => { // replaces everything planned before, for the next two years
  if (!NATIVE) return; const old = await Notes.getPending(); if (old.notifications.length) await Notes.cancel({ notifications: old.notifications.map(n => ({ id: n.id })) });
  if (!prefs.remind || !db) return; const now = new Date(), list = [];
  upcoming().forEach(r => { for (let i = 0; i < 2; i++) { const at = new Date(r.on.getFullYear() + i, r.m - 1, r.d, 9); if (at > now) list.push({ at, r }); } });
  list.sort((a, b) => a.at - b.at);
  const title = r => r.kind === 'wed' ? (u => T('nwed', first(P(u.a)) + ' & ' + first(P(u.b))))(U(r.key.slice(1))) : T(r.kind === 'birth' ? 'nbirth' : 'ndeath', r.p.n);
  if (list.length) await Notes.schedule({ notifications: list.slice(0, 200).map(({ at, r }, i) => ({ id: i + 1, title: title(r), body: db.name, schedule: { at, allowWhileIdle: true } })) });
}).catch(() => {}); }
async function askReminders() { if (!NATIVE) return 'browser'; const s = await Notes.requestPermissions(); return s.display === 'granted' ? 'ok' : 'denied'; }

/* ---------- a picture or PDF of the tree ---------- */
const INKS = { o: '#c2185f', f: '#2c3f96', m: '#0f7462', p: '#a85d00' };
async function drawPicture(focus, everyone, hide) {
  const t = layout(focus, everyone, false), pad = 60, head = 90, W = t.w + pad * 2, H = t.h + pad * 2 + head, k = Math.min(2.5, 7000 / Math.max(W, H), Math.sqrt(16e6 / (W * H)));
  const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext('2d'); x.scale(k, k);
  await Promise.all(['600 15px Anek', '650 30px Anek'].map(f => document.fonts.load(f, 'Aअ')));
  const img = {}; await Promise.all(t.nodes.map(({ p }) => new Promise(ok => { if (!photos[p.photo] || (hide && living(p))) return ok(); const i = new Image(); i.onload = () => { img[p.id] = i; ok(); }; i.onerror = ok; i.src = photos[p.photo]; })));
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); [[0, 0], [H - 26, 1]].forEach(([y, up]) => { x.fillStyle = INKS.o; x.fillRect(0, y, W, 26); x.fillStyle = '#ffc53d'; for (let i = 0; i < W; i += 20) { x.beginPath(); x.moveTo(i, y + (up ? 21 : 5)); x.lineTo(i + 10, y + (up ? 7 : 19)); x.lineTo(i + 20, y + (up ? 21 : 5)); x.fill(); } }); x.fillStyle = '#2a1722'; x.font = '650 30px Anek, sans-serif'; x.fillText(db.name, pad, pad + 24); x.translate(pad, pad + head); x.lineWidth = 2; x.strokeStyle = '#b9a8b2';
  t.paths.forEach(l => { x.setLineDash(l.dash ? [6, 5] : []); x.lineWidth = 2.5; x.strokeStyle = INKS[l.side]; x.stroke(new Path2D(l.d)); }); x.setLineDash([]); x.textAlign = 'center';
  t.nodes.forEach(({ p, x: l, y }) => {
    const cx = l + NW / 2, cy = y + PIC / 2, masked = hide && living(p); x.save(); x.beginPath(); x.arc(cx, cy, PIC / 2, 0, 7); x.fillStyle = living(p) ? INKS[sideOf(p)] : '#fff'; x.strokeStyle = INKS[sideOf(p)]; x.fill();
    if (img[p.id]) { x.clip(); x.drawImage(img[p.id], cx - PIC / 2, y, PIC, PIC); } else { if (!living(p)) { x.lineWidth = 2; x.stroke(); } if (!masked) { x.fillStyle = living(p) ? '#fff' : INKS[sideOf(p)]; x.font = '600 26px Anek, sans-serif'; x.fillText(initials(p), cx, cy + 9); } } x.restore();
    x.font = '600 15px Anek, sans-serif'; const lines = []; (masked ? T('living') : p.n).split(' ').forEach(w => { const s = lines.length ? lines[lines.length - 1] + ' ' + w : w; if (lines.length && x.measureText(s).width <= NW) lines[lines.length - 1] = s; else lines.push(w); });
    x.fillStyle = '#fff'; x.fillRect(l, y + PIC + 5, NW, Math.min(2, lines.length) * 17 + 2); x.fillStyle = '#2a1722'; lines.slice(0, 2).forEach((s, i) => x.fillText(i === 1 && lines.length > 2 ? s + '…' : s, cx, y + PIC + 20 + i * 17, NW));
    if (!masked) { x.fillStyle = '#6d5a66'; x.font = '400 13px Anek, sans-serif'; x.fillText(span(p), cx, y + PIC + 20 + Math.min(2, lines.length) * 17); }
  });
  return c;
}
const toBlob = (c, type, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no image')), type, q));
async function toPdf(c) { // one page holding one JPEG
  const jpg = new Uint8Array(await (await toBlob(c, 'image/jpeg', .92)).arrayBuffer()), enc = new TextEncoder(), parts = [], at = []; let n = 0;
  const put = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); n += b.length; }, obj = (i, ...d) => { at[i] = n; put(i + ' 0 obj\n'); d.forEach(put); put('\nendobj\n'); };
  const k = Math.min(1, 1600 / Math.max(c.width, c.height)), w = Math.round(c.width * k), h = Math.round(c.height * k), draw = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
  put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>'); obj(3, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>`);
  obj(4, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n`, jpg, '\nendstream'); obj(5, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
  const x = n; put('xref\n0 6\n0000000000 65535 f \n' + at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
async function readPhoto(file) { // square, small enough to keep hundreds
  const url = URL.createObjectURL(file); try { const i = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); const c = document.createElement('canvas'), m = Math.min(i.naturalWidth, i.naturalHeight); c.width = c.height = 400; c.getContext('2d').drawImage(i, (i.naturalWidth - m) / 2, (i.naturalHeight - m) / 2, m, m, 0, 0, 400, 400); return c.toDataURL('image/jpeg', .82); } finally { URL.revokeObjectURL(url); }
}
