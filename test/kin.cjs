// Checks the family sides, "View as" and the relationship words. Run: node test/kin.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const js = f => fs.readFileSync(path.join(__dirname, '../www/js', f), 'utf8');
const A = vm.runInNewContext(['sample.js', 'text.js', 'model.js', 'kin.js'].map(js).join('\n') + `
;({ SAMPLE, prefs, load: d => { db = d; prefs.view = null; findSides(); }, get db() { return db; }, get past() { return past; }, lang: l => LANG = l, view: id => { prefs.view = id; findSides(); }, viewer: () => viewer(), side: id => sideOf(P(id)), rel: (a, b) => relation(a, b), text: (a, b) => relText(a, b), remove: id => removePerson(id), undo: () => undoTo(past.length - 1), change: (f) => change('x', f), sib: id => siblings(P(id)).map(p => p.id), TEXT, KIN, STEPS })`, { save() {}, console, Date, Intl });
let n = 0; const eq = (a, b, m) => { n++; assert.strictEqual(a, b, m); }, says = (a, b, en, hi) => { A.lang('en'); eq(A.text(a, b), en, `${a} > ${b}`); if (hi) { A.lang('hi'); eq(A.text(a, b), hi, `${a} > ${b}`); A.lang('en'); } };
// people: 'id:gender:birth:union'; unions: 'id:a:b:wedding:separated'. The first person is "me".
const fam = (ps, us = '') => { const people = ps.split(' ').map(s => { const [id, g, b, par] = s.split(':'); return { id, n: id[0].toUpperCase() + id.slice(1), g, b: b || '', par: par || null }; }); A.load({ name: 't', me: people[0].id, people, unions: us.split(' ').filter(Boolean).map(s => { const [id, a, b, y, end] = s.split(':'); return { id, a: a || null, b: b || null, y: y || '', end: end || '' }; }), events: [], places: {} }); };

/* the sample family */
A.load(JSON.parse(JSON.stringify(A.SAMPLE)));
says('ananya', 'ananya', 'You', 'आप');
says('ananya', 'rajesh', 'Your father', 'आपके पिता'); says('ananya', 'meera', 'Your mother', 'आपकी माता');
says('ananya', 'rohan', 'Your younger brother', 'आपके छोटे भाई'); says('ananya', 'karan', 'Your husband', 'आपके पति');
says('ananya', 'raghu', 'Your dada (father’s father)', 'आपके दादा (पिता के पिता)'); says('ananya', 'kamla', 'Your dadi (father’s mother)', 'आपकी दादी (पिता की माता)');
says('ananya', 'madhavan', 'Your nana (mother’s father)', 'आपके नाना (माता के पिता)'); says('ananya', 'leela', 'Your nani (mother’s mother)');
says('ananya', 'hari', 'Your pardada (father’s father’s father)', 'आपके परदादा (पिता के पिता के पिता)');
says('ananya', 'vinod', 'Your tau (father’s elder brother)', 'आपके ताऊ (पिता के बड़े भाई)'); says('ananya', 'sudha', 'Your tai (father’s elder brother’s wife)', 'आपकी ताई (पिता के बड़े भाई की पत्नी)');
says('ananya', 'nandini', 'Your bua (father’s sister)', 'आपकी बुआ (पिता की बहन)');
says('ananya', 'james', 'Your bua’s former husband (father’s sister’s former husband)', 'आपकी बुआ के पूर्व पति (पिता की बहन के पूर्व पति)');
says('ananya', 'maya', 'Your cousin sister (father’s sister’s daughter)', 'आपकी फुफेरी बहन (पिता की बहन की बेटी)'); // adopted, and family all the same
says('ananya', 'arun', 'Your cousin brother (father’s brother’s son)', 'आपके चचेरे भाई (पिता के भाई का बेटा)');
says('ananya', 'priya', 'Your cousin brother’s wife (father’s brother’s son’s wife)', 'आपके चचेरे भाई की पत्नी (पिता के भाई के बेटे की पत्नी)');
says('ananya', 'shanti', 'Your father’s bua (father’s father’s sister)', 'आपके पिता की बुआ (पिता के पिता की बहन)');
says('arun', 'neha', 'Arun’s half-sister (same father, different mother)', 'Arun की सौतेली बहन (पिता एक, माता अलग)');
says('arun', 'sudha', 'Arun’s stepmother (father’s wife)', 'Arun की सौतेली माँ (पिता की पत्नी)'); says('sudha', 'arun', 'Sudha’s stepson (husband’s son)', 'Sudha का सौतेला बेटा (पति का बेटा)');
says('neha', 'asha', 'Neha’s father’s wife', 'Neha के पिता की पत्नी'); // she died before Neha was born, so not a stepmother
says('raghu', 'rohan', 'Raghu'.concat('nath’s pota (son’s son)'), 'Raghunath का पोता (बेटे का बेटा)'); says('raghu', 'maya', 'Raghunath’s natin (daughter’s daughter)'); says('hari', 'ananya', 'Harinarayan’s parpoti (son’s son’s daughter)');
says('meera', 'raghu', 'Meera’s sasur (husband’s father)'); says('meera', 'kamla', 'Meera’s saas (husband’s mother)', 'Meera की सास (पति की माता)');
says('meera', 'vinod', 'Meera’s jeth (husband’s elder brother)'); says('sudha', 'rajesh', 'Sudha’s devar (husband’s younger brother)', 'Sudha के देवर (पति के छोटे भाई)');
says('meera', 'sudha', 'Meera’s jethani (husband’s elder brother’s wife)'); says('sudha', 'meera', 'Sudha’s devrani (husband’s younger brother’s wife)'); says('meera', 'nandini', 'Meera’s nanad (husband’s sister)');
says('karan', 'rohan', 'Karan’s sala (wife’s brother)', 'Karan के साले (पत्नी के भाई)'); says('rohan', 'karan', 'Rohan’s jija (elder sister’s husband)', 'Rohan के जीजा (बड़ी बहन के पति)');
says('madhavan', 'raghu', 'Madhavan’s samdhi (daughter’s husband’s father)', 'Madhavan के समधी (बेटी के पति के पिता)'); says('raghu', 'leela', 'Raghunath’s samdhan (son’s wife’s mother)');
says('rajesh', 'meera', 'Rajesh’s wife'); says('nandini', 'james', 'Nandini’s former husband', 'Nandini के पूर्व पति'); says('vinod', 'meera', 'Vinod’s younger brother’s wife'); says('nandini', 'meera', 'Nandini’s bhabhi (elder brother’s wife)');
says('nandini', 'ananya', 'Nandini’s bhatiji (brother’s daughter)', 'Nandini की भतीजी (भाई की बेटी)'); says('raghu', 'karan', 'Raghunath’s son’s damad (son’s daughter’s husband)'); says('raghu', 'meera', 'Raghunath’s bahu (son’s wife)');
for (const a of A.db.people) for (const b of A.db.people) for (const l of ['en', 'hi']) { A.lang(l); const r = A.rel(a.id, b.id); n++; assert(r, a.id + b.id); assert(!r.also.length, `no false second link: ${a.id} ${b.id} ${JSON.stringify(r.also)}`); assert(!/undefined|\[|null/.test(A.text(a.id, b.id))); }
A.lang('en');

/* View as: colours follow the viewer, the tree does not change */
const before = JSON.stringify(A.db); eq(A.side('vinod'), 'f'); eq(A.side('leela'), 'm'); eq(A.side('karan'), 'p');
A.view('maya'); eq(A.side('rajesh'), 'm'); eq(A.side('james'), 'f'); eq(A.side('ananya'), 'm'); eq(A.text('maya', 'rajesh'), 'Your mama (mother’s brother)'); eq(A.text('ananya', 'rajesh'), 'Ananya’s father');
A.view(null); eq(A.viewer(), 'ananya'); eq(A.side('rajesh'), 'f'); eq(JSON.stringify(A.db), before); eq(A.past.length, 0);
A.view('rohan'); A.change(() => A.remove('rohan')); eq(A.viewer(), 'ananya'); A.undo(); eq(JSON.stringify(A.db), before); A.view('nobody'); eq(A.viewer(), 'ananya');

/* the example from the family: one person's father is another's mama */
fam('asha:f::r karan:m::s ramesh:m::g sunita:f::g', 'r:ramesh s::sunita g'); eq(A.side('ramesh'), 'f'); says('asha', 'ramesh', 'Your father'); A.view('karan'); eq(A.side('ramesh'), 'm'); says('karan', 'ramesh', 'Your mama (mother’s brother)', 'आपके मामा (माता के भाई)'); says('karan', 'asha', 'Your cousin sister (mother’s brother’s daughter)', 'आपकी ममेरी बहन (माता के भाई की बेटी)');

/* missing dates, guesses and the same year */
const uncle = (a, b) => fam(`me:m::u dad:m:${a}:g bro:m:${b}:g wife:f`, 'u:dad g w:bro:wife');
uncle('', '1960'); says('me', 'bro', 'Your chacha or tau (father’s brother)', 'आपके चाचा या ताऊ (पिता के भाई)'); says('me', 'wife', 'Your chachi or tai (father’s brother’s wife)');
uncle('1960', '1960'); says('me', 'bro', 'Your chacha or tau (father’s brother)'); uncle('1960-03-01', '1960-05-01'); says('me', 'bro', 'Your chacha (father’s younger brother)', 'आपके चाचा (पिता के छोटे भाई)');
uncle('1960', '1950'); A.db.people[2].ba = 1; says('me', 'bro', 'Your chacha or tau (father’s brother)');
fam('me:f h:m b:m::g bw:f h2:m::g', 'w:h:me g x:b:bw'); A.db.people[1].par = 'g'; says('me', 'b', 'Your jeth or devar (husband’s brother)', 'आपके जेठ या देवर (पति के भाई)'); says('me', 'bw', 'Your jethani or devrani (husband’s brother’s wife)');
fam('me:m::g b:m::g bw:f s:f::g sh:m', 'g x:b:bw y:sh:s'); says('me', 'b', 'Your brother', 'आपके भाई'); says('me', 'bw', 'Your brother’s wife', 'आपके भाई की पत्नी'); says('me', 'sh', 'Your bahnoi (sister’s husband)', 'आपके बहनोई (बहन के पति)');

/* missing gender */
fam('me:x::u par:x::g gp:m sib:x::u kid:x::k gkid:f::j aunt:f::g', 'u:par g:gp k:me j:kid'); says('me', 'par', 'Your parent', 'आपके अभिभावक'); says('me', 'gp', 'Your parent’s father', 'आपके अभिभावक के पिता'); says('me', 'sib', 'Your sibling', 'आपके भाई या बहन'); says('me', 'kid', 'Your child', 'आपकी संतान'); says('me', 'gkid', 'Your child’s daughter', 'आपकी संतान की बेटी'); says('me', 'aunt', 'Your parent’s sister');
fam('me:f x:x', 'u:x:me'); says('me', 'x', 'Your partner', 'आपके जीवनसाथी');

/* half, step, single parents, remarriage */
fam('me:m:2000:u dad:m:1970 mum:f:1972 step:f:1975 half:f:2008:v stepsib:m:1998:w ex:m', 'u:dad:mum:1998:2003 v:dad:step:2005 w:ex:step');
says('me', 'step', 'Your stepmother (father’s wife)'); says('me', 'half', 'Your half-sister (same father, different mother)'); says('me', 'stepsib', 'Your stepbrother (father’s wife’s son)', 'आपके सौतेले भाई (पिता की पत्नी का बेटा)'); says('half', 'mum', 'Half’s father’s former wife', 'Half के पिता की पूर्व पत्नी'); says('dad', 'mum', 'Dad’s former wife'); says('me', 'mum', 'Your mother'); says('half', 'stepsib', 'Half’s half-brother (same mother, different father)', 'Half के सौतेले भाई (माता एक, पिता अलग)');
A.db.unions[1].y = ''; says('me', 'step', 'Your father’s wife', 'आपके पिता की पत्नी'); says('me', 'stepsib', 'Your father’s wife’s son');
fam('me:m::u mum:f sis:f::v', 'u::mum v::mum'); says('me', 'sis', 'Your sister (same mother)', 'आपकी बहन (माता एक)');
fam('me:f::u dad:m bro:m::u', 'u:dad'); A.db.people[2].adopted = 1; says('me', 'bro', 'Your brother');

/* more than one way, wife's family, no link, long chains */
fam('me:m::u dad:m::g mum:f::h unc:m::g aunt:f::h cous:f::c', 'u:dad:mum c:unc:aunt g h'); says('me', 'cous', 'Your cousin sister (father’s brother’s daughter)'); A.lang('hi'); eq(A.text('me', 'cous'), 'आपकी चचेरी बहन (पिता के भाई की बेटी). साथ ही आपकी मौसेरी बहन (माता की बहन की बेटी)'); A.lang('en');
eq(A.text('me', 'aunt'), 'Your mausi (mother’s sister). Also your chachi or tai (father’s brother’s wife)');
fam('me:m::u mum:f::g mama:m::g wife:f::c', 'u::mum g c:mama w:me:wife'); eq(A.text('me', 'wife'), 'Your wife. Also your cousin sister (mother’s brother’s daughter)'); eq(A.text('me', 'mama'), 'Your mama (mother’s brother). Also your sasur (wife’s father)');
fam('me:m wife:f::g sis:f::g sh:m b:m::g bw:f::k kf:m', 'w:me:wife g s:sh:sis b:b:bw k:kf'); says('me', 'sis', 'Your sali (wife’s sister)'); says('me', 'sh', 'Your sadhu (wife’s sister’s husband)'); says('me', 'bw', 'Your salhaj (wife’s brother’s wife)'); says('me', 'kf', 'Your salhaj’s father (wife’s brother’s wife’s father)', 'आपकी सलहज के पिता (पत्नी के भाई की पत्नी के पिता)');
fam('me:m other:f'); says('me', 'other', 'Not linked to you in this tree'); says('other', 'me', 'Not linked to Other in this tree');
fam('me:m::a a:m::b x:m::a', 'a:a b:x'); assert(A.rel('me', 'x')); // a damaged file with a loop still ends

for (const [k, v] of Object.entries(A.TEXT)) { n++; assert(v.length === 2 && v[0] && v[1], k); } for (const [k, v] of Object.entries({ ...A.KIN, ...A.STEPS })) { n++; assert(v[0] && v[1] && ['के', 'की', 'का'].includes(v[2]), k); }
{ // a big family stays quick
  const p = ['me:m::u0'], u = []; for (let i = 0; i < 150; i++) { p.push(`f${i}:m::u${i + 1}`, `m${i}:f`, `s${i}:f::u${i}`); u.push(`u${i}:f${i}:m${i}`); } fam(p.join(' '), u.join(' ') + ' u150'); const t = Date.now(); assert(A.rel('me', 'f149')); const ms = Date.now() - t; console.log(`451 people, 150 generations: ${ms} ms`); assert(ms < 3000); n++;
}
console.log(n + ' checks passed');
