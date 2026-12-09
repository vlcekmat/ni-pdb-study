/* ===================== helpers used by the content ===================== */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const KW = {
  mongo: 'db find findOne aggregate insertOne insertMany updateOne updateMany replaceOne deleteOne deleteMany sort skip limit true false null new ISODate countDocuments distinct',
  cypher: 'MATCH OPTIONAL WHERE RETURN WITH DISTINCT ORDER BY ASC DESC ASCENDING DESCENDING SKIP LIMIT AS AND OR NOT XOR IN IS NULL STARTS ENDS CONTAINS EXISTS ALL ANY NONE SINGLE COUNT SUM AVG MIN MAX COLLECT REDUCE SIZE CREATE MERGE SET DELETE DETACH REMOVE UNWIND CASE WHEN THEN ELSE END match where return with distinct order by limit skip as and or not in is null exists collect reduce count create merge set delete detach optional nodes relationships length size range shortestPath',
  xml: 'for let where order by return if then else some every satisfies in and or not ascending descending element attribute text count sum avg min max data distinct-values string-join last position name contains starts-with exists empty doc child descendant descendant-or-self parent ancestor ancestor-or-self following following-sibling preceding preceding-sibling self attribute node to div mod eq ne lt le gt ge is',
  sql: 'SELECT FROM WHERE AND OR JOIN ON GROUP BY ORDER UNION CREATE TABLE INDEX PRIMARY KEY NUMBER CHAR VARYING DATE references NOT NULL UNIQUE'
};
const KWS = {}; for (const k in KW) KWS[k] = new Set(KW[k].split(' '));
function hl(src, lang) {
  const xmlish = lang === 'xml';
  const re = xmlish
    ? /(\(:[\s\S]*?:\))|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\$[A-Za-z_][\w-]*)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w-]*(?:::)?)/g
    : /(\/\/[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\$[A-Za-z_][\w]*)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w]*)/gm;
  let out = '', last = 0, m;
  const set = KWS[lang] || new Set();
  while ((m = re.exec(src))) {
    out += esc(src.slice(last, m.index)); last = re.lastIndex;
    const t = m[0];
    if (m[1]) out += /INCORRECT|incorrect|wrong/.test(t) ? '<span class="bad-label">' + esc(t) + '</span>' : '<span class="com">' + esc(t) + '</span>';
    else if (m[2]) out += '<span class="str">' + esc(t) + '</span>';
    else if (m[3]) out += '<span class="op">' + esc(t) + '</span>';
    else if (m[4]) out += '<span class="num">' + esc(t) + '</span>';
    else if (set.has(t.replace(/::$/, ''))) out += '<span class="kw">' + esc(t) + '</span>';
    else out += esc(t);
  }
  return out + esc(src.slice(last));
}
const C = (lang, code) => '<pre class="code" data-lang="' + lang + '">' + hl(code.replace(/^\n/, '').replace(/\s+$/, ''), lang) + '</pre>';

/* ===================== DATASETS ===================== */
const ZOO_SCRIPT = String.raw`db.animal.insertMany([
 { animal_id: 1, species: "Brown-throated sloth", name: "Speedy", birthday: new ISODate("2018-06-10T10:30:00.000Z"), sex: "M", origin: "South America", is_endangered: false, enclosure_id: 1,
   food: ["cacao pods", "fig leaves", "leaves", "banana"], feedings: [ { employee_id: 1, timestamp: new ISODate("2024-08-11T14:30:00.000Z"), food: "leaves" } ] },
 { animal_id: 2, species: "Common wombat", name: "Joy", birthday: new ISODate("2023-02-01T18:00:00.000Z"), sex: "F", origin: "Australia", is_endangered: false, enclosure_id: 3,
   food: ["grass", "tree roots", "bluebush leaves"], feedings: [ { employee_id: 2, timestamp: new ISODate("2024-09-01T10:00:00.000Z"), food: "grass" }, { employee_id: 1, timestamp: new ISODate("2024-09-02T10:30:00.000Z"), food: "bluebush leaves" } ] },
 { animal_id: 3, species: "Red panda", name: "Oskar", birthday: new ISODate("2019-12-11T16:00:00.000Z"), origin: "Asia", is_endangered: true, enclosure_id: 5,
   food: ["bamboo", "leaves", "eggs"], feedings: [ { employee_id: 1, timestamp: new ISODate("2024-08-17T10:45:00.000Z"), food: "bamboo" }, { employee_id: 2, timestamp: new ISODate("2024-08-21T12:15:00.000Z"), food: "larvae" } ] },
 { animal_id: 4, species: "Brown-throated sloth", name: "Speedy junior", birthday: new ISODate("2024-09-16T15:30:00.000Z"), sex: "M", origin: "South America", is_endangered: false, enclosure_id: 1,
   food: [], feedings: [ { employee_id: 1, timestamp: new ISODate("2024-08-11T14:30:00.000Z") } ] },
 { animal_id: 5, species: "Honey badger", name: "Amie", birthday: new ISODate("2020-04-18T16:00:00.000Z"), sex: "F", origin: "Africa", is_endangered: false, enclosure_id: 2,
   feedings: [ { employee_id: 2, timestamp: new ISODate("2024-09-07T11:15:00.000Z"), food: "larvae" }, { employee_id: 1, timestamp: new ISODate("2024-09-14T10:45:00.000Z"), food: "banana" } ] },
 { animal_id: 6, species: "Asian pangolin", name: "Ginger", birthday: new ISODate("2018-12-03T07:30:00.000Z"), sex: "F", origin: "Asia", is_endangered: true, enclosure_id: 5,
   food: ["larvae", "ants", "termites"], feedings: [ { employee_id: 1, timestamp: new ISODate("2024-08-17T15:45:00.000Z"), food: "larvae" }, { employee_id: 2, timestamp: new ISODate("2024-08-20T11:15:00.000Z"), food: "ants" } ] }
]);
db.enclosure.insertMany([
 { enclosure_id: 1, capacity: 2, enclosure_type: "Compound" }, { enclosure_id: 2, capacity: 5, enclosure_type: "Barrier" },
 { enclosure_id: 3, capacity: 4, enclosure_type: "Barrier" }, { enclosure_id: 4, capacity: 20, enclosure_type: "Aquarium" },
 { enclosure_id: 5, capacity: 8, enclosure_type: "Compound" }
]);
db.employee.insertMany([
 { employee_id: 1, name: { first: "Alice", last: "Johnson" }, email: "alice.j@example.com", phone: "999-1234" },
 { employee_id: 2, name: { first: "Bob", last: "Smith" }, email: "bob.s@example.com", phone: "999-5678" }
]);`;

const MOVIES_SCRIPT = String.raw`db.actors.insertMany([
 { _id: "trojan",       name: { first: "Ivan",    last: "Trojan" },       year: 1964, movies: ["samotari", "medvidek", "karamazovi"] },
 { _id: "machacek",     name: { first: "Jiri",    last: "Machacek" },     year: 1966, movies: ["medvidek", "vratnelahve", "samotari"] },
 { _id: "schneiderova", name: { first: "Jitka",   last: "Schneiderova" }, year: 1973, movies: ["samotari", "pupendo"] },
 { _id: "sverak",       name: { first: "Zdenek",  last: "Sverak" },       year: 1936, movies: ["vratnelahve"] },
 { _id: "geislerova",   name: { first: "Anna",    last: "Geislerova" },   year: 1976, movies: ["zelary", "pupendo"] },
 { _id: "vilhelmova",   name: { first: "Tatiana", last: "Vilhelmova" },   year: 1978, movies: ["medvidek", "stesti"] },
 { _id: "liska",        name: { first: "Pavel",   last: "Liska" },        year: 1972, movies: "samotari" },
 { _id: "menzel",       name: { first: "Jiri",    last: "Menzel" },       year: 1938 },
 { _id: "novakova",     name: { first: "Petra",   last: "Novakova" },     year: 1990, movies: [] }
]);
db.movies.insertMany([
 { _id: "samotari",    title: "Samotari", year: 2000, director: { first: "David", last: "Ondricek" }, actors: ["trojan", "machacek", "schneiderova", "liska"], genres: ["comedy", "drama"], rating: 84 },
 { _id: "medvidek",    title: "Medvidek", year: 2007, director: { first: "Jan", last: "Hrebejk" }, actors: ["trojan", "machacek", "vilhelmova"], genres: ["comedy", "drama"], rating: 73, awards: [ { type: "Czech Lion", year: 2007 } ] },
 { _id: "vratnelahve", title: { cs: "Vratne lahve", en: "Empties" }, year: 2007, director: { first: "Jan", last: "Sverak" }, actors: ["sverak", "machacek"], genres: ["comedy"], rating: 76 },
 { _id: "zelary",      title: { cs: "Zelary", en: "Zelary" }, year: 2003, director: { first: "Ondrej", last: "Trojan" }, actors: ["geislerova"], genres: ["romance", "drama"], rating: 81, awards: [ { type: "Czech Lion", year: 2004 }, { type: "Oscar nomination", year: 2004 } ] },
 { _id: "pupendo",     title: "Pupendo", year: 2003, director: { first: "Jan", last: "Hrebejk" }, actors: ["schneiderova", "geislerova"], genres: ["comedy"], rating: 78, awards: [ { type: "Czech Lion", year: 2004 }, { type: "Audience award", year: 2005 } ] },
 { _id: "stesti",      title: { cs: "Stesti", en: "Something Like Happiness" }, year: 2005, director: { first: "Bohdan", last: "Slama" }, actors: ["vilhelmova", "liska"], genres: ["drama"], rating: 79, awards: [ { type: "Czech Lion", year: 2005 } ] },
 { _id: "karamazovi",  title: "Karamazovi", year: 2008, director: { first: "Petr", last: "Zelenka" }, actors: ["trojan"], genres: ["drama"], rating: 77 },
 { _id: "vylet",       title: "Vylet", year: 2002, actors: [], genres: ["comedy"], rating: 60 }
]);`;

const FLIGHTS_XML = `<?xml version="1.0" encoding="utf-8"?>
<airport>
  <lines>
    <line codeshare="QF8140" number="EK140">
      <airline>Emirates Airlines</airline>
      <departure>
        <airport city="Prague" code="PRG" country="CZE">Václav Havel Airport</airport>
        <time>13:55</time>
      </departure>
      <arrival>
        <airport city="Dubai" code="DXB" country="UAE">Dubai International Airport</airport>
        <time>23:50</time>
      </arrival>
      <duration>355</duration>
      <distance>4469</distance>
    </line>
    <line codeshare="AC9317 UA9251" number="LH1691">
      <airline>Lufthansa</airline>
      <departure>
        <airport city="Prague" code="PRG" country="CZE">Václav Havel Airport</airport>
        <time>13:40</time>
      </departure>
      <arrival>
        <airport city="Munich" code="MUC" country="DEU">Franz Josef Strauss Airport</airport>
        <time>14:30</time>
      </arrival>
      <duration>50</duration>
      <distance>266</distance>
    </line>
    <line number="SK1768">
      <airline>SAS Scandinavian Airlines</airline>
      <departure>
        <airport city="Prague" code="PRG" country="CZE">Václav Havel Airport</airport>
        <time>14:05</time>
      </departure>
      <arrival>
        <airport city="Stockholm" code="ARN" country="SWE">Arlanda Airport</airport>
        <time>15:55</time>
      </arrival>
      <duration>110</duration>
      <distance>1090</distance>
    </line>
    <line codeshare="AC9289 LG1482 NH6198 UA9316" number="LH1397">
      <airline>Lufthansa</airline>
      <departure>
        <airport city="Prague" code="PRG" country="CZE">Václav Havel Airport</airport>
        <time>14:15</time>
      </departure>
      <arrival>
        <airport city="Frankfurt" code="FRA" country="DEU">Frankfurt Main Airport</airport>
        <time>15:20</time>
      </arrival>
      <duration>65</duration>
      <distance>407</distance>
    </line>
  </lines>
  <flights>
    <flight date="2017-10-12">
      <line>EK140</line>
      <aircraft model="Airbus A380-861" registration="A6-EOP" seats="517"/>
      <tickets>
        <ticket class="Y" seat="72A">Ivan Trojan</ticket>
        <ticket class="Y" seat="72C">Jiří Macháček</ticket>
        <ticket class="Y" seat="72B">Jitka Schneiderová</ticket>
      </tickets>
    </flight>
    <flight date="2017-10-13">
      <line>LH1691</line>
      <aircraft model="Airbus A319-114" registration="D-AILR" seats="90"/>
    </flight>
    <flight date="2017-10-13">
      <line>EK140</line>
      <aircraft model="Airbus A380-861" registration="A6-EOQ" seats="517"/>
      <tickets>
        <ticket class="Y" seat="68J">Anna Geislerová</ticket>
        <ticket class="Y" seat="68A">Tatiana Vilhelmová</ticket>
        <ticket class="F" seat="11A">Pavel Liška</ticket>
      </tickets>
    </flight>
    <flight date="2017-10-14">
      <line>EK140</line>
      <aircraft model="Airbus A380-861" registration="A6-EOP" seats="517"/>
    </flight>
    <flight date="2017-10-15">
      <line>SK1768</line>
      <aircraft model="Boeing 737-783" registration="LN-RNU" seats="141"/>
    </flight>
    <flight date="2017-10-15">
      <line>LH1397</line>
      <aircraft model="Airbus A321-131" registration="D-AIRK" seats="200"/>
    </flight>
    <flight date="2017-10-18">
      <line>EK140</line>
      <tickets>
        <ticket class="C" seat="30A">Zdeněk Svěrák</ticket>
        <ticket class="F" seat="10A">Jiří Menzel</ticket>
      </tickets>
    </flight>
    <flight date="2017-10-18">
      <line>LH1691</line>
    </flight>
    <flight date="2017-10-18">
      <line>LH1397</line>
    </flight>
  </flights>
</airport>`;

const AIRPORT_GRAPH = {
  nodes: { sf: { name: 'San Francisco', x: 90, y: 110 }, la: { name: 'Los Angeles', x: 130, y: 300 }, da: { name: 'Dallas', x: 360, y: 280 }, ch: { name: 'Chicago', x: 420, y: 80 }, ny: { name: 'New York', x: 640, y: 170 } },
  edges: [['sf','la',50],['la','sf',50],['sf','ch',250],['ch','sf',250],['da','sf',300],['sf','da',300],['ch','da',100],['da','ch',100],['ch','ny',250],['ny','ch',250],['ny','da',225],['da','ny',225],['da','la',200],['la','da',200]]
};


/* ===================== Vizuální pomocníci pro výpočty (ADHD-friendly) ===================== */
// Barevné symboly: každá veličina má vždy stejnou barvu (n modrá, b zelená, p oranžová, I fialová, M růžová, k tyrkysová, f žlutá)
const K = (t, s) => `<span class="k k-${t}">${s}</span>`;
const fmtN = v => typeof v === 'number' ? v.toLocaleString('cs-CZ') : v;
const RES = x => `<span class="res">${fmtN(x)}</span>`;
const sym = {
  n: (r = 'R') => K('n', `n<sub>${r}</sub>`), b: (r = 'R') => K('b', `b<sub>${r}</sub>`), p: (r = 'R') => K('p', `p<sub>${r}</sub>`),
  I: (x = 'A,R') => K('i', x ? `I(${x})` : 'I'), M: () => K('m', 'M'), k: () => K('k', 'k'), bI: () => K('b', 'b<sub>I</sub>'), fI: () => K('f', 'f<sub>I</sub>'), V: () => K('v', 'V(A,R)')
};
const LEGEND = () => `<div class="legend">🎨 <b>Barvy veličin:</b> ${sym.n()} řádky · ${sym.b()} řádků na stránku · ${sym.p()} stránky · ${sym.I('')} hloubka indexu · ${sym.fI()} větvení · ${sym.M()} paměť · ${sym.k()} vyhovující řádky</div>`;
// Výpočet krok za krokem: [[popis, vzorec s dosazením, výsledek?], ...]
const CALC = (title, steps) => `<div class="calc">${title ? `<div class="calc-t">🧮 ${title}</div>` : ''}${steps.map((s, i) => `<div class="calc-s"><span class="calc-n">${i + 1}</span><div><div class="calc-l">${s[0]}</div><div class="calc-f">${s[1]}${s[2] !== undefined ? ` = ${RES(s[2])}` : ''}</div></div></div>`).join('')}</div>`;
// Pruhové porovnání cen: items [[popis, hodnota]], nejlevnější dostane ⭐
const BARS = (items, o = {}) => {
  const vals = items.map(x => x[1]), max = Math.max(...vals), best = Math.min(...vals);
  const sc = v => o.log ? Math.log10(v + 1) / Math.log10(max + 1) : v / max;
  return `<div class="bars">${o.title ? `<div class="calc-t">📊 ${o.title}</div>` : ''}${items.map(([l, v]) => `<div class="bar-row${v === best ? ' best' : ''}"><div class="bar-l">${l}</div><div class="bar-t"><i style="width:${Math.max(sc(v) * 100, 1.5).toFixed(1)}%"></i></div><div class="bar-v">${v === best ? '⭐ ' : ''}${fmtN(v)}</div></div>`).join('')}${o.log ? '<div class="bar-note">délka pruhu je v logaritmickém měřítku (jinak by malá čísla nebyla vidět)</div>' : ''}</div>`;
};
// Skládaný pruh: z čeho se cena skládá
const STACK = (parts, title) => { const tot = parts.reduce((a, x) => a + x[1], 0); return `<div class="bars">${title ? `<div class="calc-t">🧱 ${title}</div>` : ''}<div class="stack">${parts.map(([l, v], i) => `<i class="st${i % 5}" style="flex:${v}" title="${l}: ${v}"></i>`).join('')}</div><div class="stack-l">${parts.map(([l, v], i) => `<span><b class="dot st${i % 5}"></b>${l}: <b>${fmtN(v)}</b></span>`).join('')}<span>= celkem ${RES(tot)}</span></div></div>`; };
// Postupné kroky (recept)
const FLOW = items => `<div class="flow">${items.map((x, i) => `${i ? '<span class="flow-a">→</span>' : ''}<span class="flow-i">${x}</span>`).join('')}</div>`;
// Stránka jako krabice na řádky
const PAGE = (b, label) => `<div class="pagevis"><div class="page-box">${'<i></i>'.repeat(Math.min(b, 80))}${b > 80 ? '<span>…</span>' : ''}</div><div class="muted" style="font-size:.85rem">${label || `1 stránka = ${b} řádků`}</div></div>`;
// B+ strom: kolik úrovní je potřeba, aby f^I ≥ n
const TREE = (n, f) => {
  const rows = []; let cap = 1, lvl = 0;
  while (cap < n) { cap *= f; lvl++; rows.push({ lvl, cap, ok: cap >= n }); }
  return `<div class="tree"><div class="calc-t">🌳 Proč ${sym.I('')} = ${lvl}? Každá úroveň znásobí dosah ${f}×</div>${rows.map((r, i) => `<div class="tree-r"><span class="tree-lv">úroveň ${r.lvl}</span><div class="tree-bar" style="min-width:${(18 + 82 * (i + 1) / rows.length).toFixed(0)}%">${f}<sup>${r.lvl}</sup> = ${fmtN(r.cap)} klíčů</div><span>${r.ok ? `✅ ≥ ${fmtN(n)}` : `❌ < ${fmtN(n)}`}</span></div>`).join('')}</div>`;
};
// Paměť pro nested loops: 1 výstup, 1 vnitřní, M−2 vnější
const MEM = M => `<div class="mem"><div class="calc-t">🧠 Paměť ${sym.M()} = ${M} stránek</div><div class="mem-row">${'<i class="m-out">výstup</i><i class="m-in">vnitřní</i>' + '<i class="m-outer">vnější</i>'.repeat(Math.max(M - 2, 0))}</div></div>`;
// Nested loops: vnější relace po dávkách, každá dávka = jedno čtení vnitřní
const NLVIS = (pO, pIn, M) => {
  const c = Math.max(M - 2, 1), chunks = Math.ceil(pO / c), show = Math.min(chunks, 6);
  return `<div class="nlvis"><div class="calc-t">🔁 Vnější (${pO} str.) po ${c} stránkách → ${chunks} dávek, za každou se celá vnitřní (${pIn} str.) přečte znovu</div>${Array.from({ length: show }, (_, i) => `<div class="nl-r"><span class="nl-chunk">${'<i></i>'.repeat(Math.min(c, pO - i * c, 8))}</span><span class="flow-a">×</span><span class="nl-inner">čtení vnitřní: ${fmtN(pIn)}</span></div>`).join('')}${chunks > show ? `<div class="muted">… a dalších ${chunks - show} dávek</div>` : ''}</div>`;
};
// Externí řazení: běhy v jednotlivých průchodech
const RUNS = (p, M) => {
  const seq = [Math.ceil(p / M)]; while (seq[seq.length - 1] > 1) seq.push(Math.ceil(seq[seq.length - 1] / (M - 1)));
  return `<div class="runs"><div class="calc-t">🗂️ ${fmtN(p)} stránek, ${sym.M()} = ${M}: každý čtvereček = jeden seřazený běh</div>${seq.map((r, i) => `<div class="run-r"><span class="run-l">${i === 0 ? 'průchod 0 (seřaď po ' + M + ')' : 'průchod ' + i + ' (slučuj po ' + (M - 1) + ')'}</span><span class="run-sq">${'<i></i>'.repeat(Math.min(r, 60))}${r > 60 ? '…' : ''}</span><b>${fmtN(r)}</b></div>`).join('')}<div class="calc-f" style="margin-top:6px">${seq.length} průchody × 2 (čtení + zápis) × ${fmtN(p)} = ${RES(2 * seq.length * p)}</div></div>`;
};
// Clusterovaný vs neclusterovaný: kde leží hledané řádky
const SCATTER = () => { const hitU = new Set([1, 4, 6, 9, 11, 14, 17, 19]), hitC = new Set([6, 7]); const row = h => Array.from({ length: 20 }, (_, i) => `<i class="${h.has(i) ? 'hit' : ''}"></i>`).join(''); return `<div class="scatter"><div class="calc-t">📦 Stejných 8 řádků na disku (čtvereček = stránka)</div><div class="sc-r"><span>neclusterovaný</span><div>${row(hitU)}</div><b>8 stránek</b></div><div class="sc-r"><span>cluster</span><div>${row(hitC)}</div><b>2 stránky</b></div></div>`; };

/* ---------- vizualizace pro MongoDB a XPath ---------- */
// Anatomie příkazu: parts [[kód, barva(n|b|p|i|m|k|f), popisek?]]
const ANAT = (parts, title) => `<div class="anat">${title ? `<div class="calc-t">🔬 ${title}</div>` : ''}<div class="anat-row">${parts.map(([c, t, l]) => `<span class="anat-p${t ? ' k-' + t : ''}"><code>${esc(c)}</code>${l ? `<small>${l}</small>` : ''}</span>`).join('')}</div></div>`;
// Řádky „pole/hodnoty + co sedí": rows [[popis, položky[], indexy zásahů[], verdikt(true/false/null), poznámka]]
const ARRS = (title, rows) => `<div class="arrvis">${title ? `<div class="calc-t">🧩 ${title}</div>` : ''}${rows.map(([l, items, hits, ok, note]) => `<div class="arr-r"><span class="arr-l">${l}</span><span class="arr-items">[ ${items.map((x, i) => `<i class="${(hits || []).includes(i) ? 'hit' : ''}">${esc(x)}</i>`).join('')} ]</span><b class="arr-v">${ok === true ? '✅' : ok === false ? '❌' : ''}</b>${note ? `<span class="arr-n">${note}</span>` : ''}</div>`).join('')}</div>`;
// Dokumenty jako kartičky: docs [[text, stav 'hit'|'miss'|'', popisek]]
const DOCS = (title, docs) => `<div class="docvis">${title ? `<div class="calc-t">📄 ${title}</div>` : ''}<div class="doc-row">${docs.map(([t, st, l]) => `<div class="doc ${st || ''}"><pre>${esc(t)}</pre>${l ? `<small>${st === 'hit' ? '✅ ' : st === 'miss' ? '❌ ' : ''}${l}</small>` : ''}</div>`).join('')}</div></div>`;
// Proud dokumentů pipelinou: stages [[název, popis, počet dokumentů]]
const PIPE = (title, stages) => `<div class="pipe">${title ? `<div class="calc-t">🚰 ${title}</div>` : ''}<div class="pipe-row">${stages.map(([n, d, c], i) => `${i ? '<span class="flow-a">→</span>' : ''}<div class="pipe-s"><b>${n}</b><span class="pipe-docs">${'<i></i>'.repeat(Math.min(c, 12))}${c > 12 ? '…' : ''}</span><small>${d}</small></div>`).join('')}</div></div>`;
// General comparison: matice dvojic, aspoň jedna ✓ ⇒ true
const PAIRS = (a, b, op) => {
  const f = { '=': (x, y) => x == y, '!=': (x, y) => x != y, '<': (x, y) => x < y, '>': (x, y) => x > y }[op];
  const any = a.some(x => b.some(y => f(x, y)));
  return `<div class="pairs"><div class="calc-t">🔢 (${a.join(', ')}) ${esc(op)} (${b.join(', ')}) — zkouší se KAŽDÁ dvojice</div><table class="pairs-t"><tr><th>${esc(op)}</th>${b.map(y => `<th>${y}</th>`).join('')}</tr>${a.map(x => `<tr><th>${x}</th>${b.map(y => `<td class="${f(x, y) ? 'yes' : 'no'}">${f(x, y) ? '✓' : '·'}</td>`).join('')}</tr>`).join('')}</table><div>aspoň jedna ✓ ⇒ ${RES(any ? 'true' : 'false')}</div></div>`;
};
// Kroky XPath cesty: steps [[krok, počet uzlů po kroku, popis?]]
const STEPS = (title, steps) => `<div class="pipe">${title ? `<div class="calc-t">👣 ${title}</div>` : ''}<div class="pipe-row">${steps.map(([s, c, d], i) => `${i ? '<span class="flow-a">/</span>' : ''}<div class="pipe-s"><code>${esc(s)}</code><span class="pipe-docs x">${'<i></i>'.repeat(Math.min(c, 12))}${c > 12 ? '…' : ''}</span><small>${c} ${c === 1 ? 'uzel' : c < 5 && c > 0 ? 'uzly' : 'uzlů'}${d ? ' · ' + d : ''}</small></div>`).join('')}</div></div>`;
// XML strom: lines [[hloubka, druh 'el'|'at'|'tx', text, zvýraznit?]]
const XTREE = (title, lines) => `<div class="xtree">${title ? `<div class="calc-t">🌲 ${title}</div>` : ''}${lines.map(([d, k, t, h]) => `<div class="xt-l${h ? ' on' : ''}" style="padding-left:${d * 18}px"><span class="xt-${k}">${esc(t)}</span></div>`).join('')}<div class="xt-legend"><span class="xt-el">element</span> <span class="xt-at">@atribut</span> <span class="xt-tx">"text"</span></div></div>`;
// Osy: malé stromy, v každém zvýrazněno, co osa vrátí vzhledem k uzlu „já"
const AXES = axes => {
  const T = [['R', 0], ['A', 1], ['A1', 2], ['já', 1], ['B1', 2], ['B11', 3], ['B2', 2], ['C', 1], ['C1', 2]];
  const sel = { 'child': ['B1', 'B2'], 'descendant': ['B1', 'B11', 'B2'], 'parent': ['R'], 'ancestor': ['R'], 'following-sibling': ['C'], 'preceding-sibling': ['A'], 'following': ['C', 'C1'], 'preceding': ['A', 'A1'], 'self': ['já'], 'descendant-or-self': ['já', 'B1', 'B11', 'B2'], 'ancestor-or-self': ['R', 'já'] };
  return `<div class="axes">${axes.map(a => `<div class="ax"><div class="ax-t">${a}::</div>${T.map(([n, d]) => `<div class="ax-n${sel[a].includes(n) ? ' on' : ''}${n === 'já' ? ' me' : ''}" style="margin-left:${d * 14}px">${n}</div>`).join('')}</div>`).join('')}</div>`;
};

/* ---------- vizualizace pro Cypher ---------- */
// Graf: nodes [[id, text v kruhu, druh 'movie'|'actor'|'airport', x, y, popisek pod, zvýraznit]], edges [[z, do, popisek, zvýraznit]]
const GRAPH = (title, nodes, edges, o = {}) => {
  const N = Object.fromEntries(nodes.map(n => [n[0], n])), r = 24, W = o.w || 600, H = o.h || 260;
  const anyHl = edges.some(e => e[3]) || nodes.some(n => n[6]);
  const pair = new Set(edges.map(e => e[0] + '>' + e[1]));
  const ed = edges.map(([a, b, l, h]) => {
    const A = N[a], B = N[b]; let dx = B[3] - A[3], dy = B[4] - A[4]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const off = pair.has(b + '>' + a) ? 5 : 0, ox = -dy * off, oy = dx * off;
    const x1 = A[3] + dx * r + ox, y1 = A[4] + dy * r + oy, x2 = B[3] - dx * (r + 6) + ox, y2 = B[4] - dy * (r + 6) + oy;
    const lx = (x1 + x2) / 2 + ox * 2.2, ly = (y1 + y2) / 2 + oy * 2.2;
    return `<g class="ge${h ? ' hl' : anyHl ? ' dim' : ''}"><line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" marker-end="url(#ar${h ? 'h' : ''})"/>${l ? `<text x="${lx.toFixed(1)}" y="${(ly - 3).toFixed(1)}">${esc(l)}</text>` : ''}</g>`;
  }).join('');
  const nd = nodes.map(([id, t, k, x, y, cap, h]) => `<g class="gn ${k}${h ? ' hl' : anyHl ? ' dim' : ''}"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y + 4}">${esc(t)}</text>${cap ? `<text class="cap" x="${x}" y="${y + r + 14}">${esc(cap)}</text>` : ''}</g>`).join('');
  return `<div class="gvis">${title ? `<div class="calc-t">🕸️ ${title}</div>` : ''}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title || 'graf')}"><defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" class="arr"/></marker><marker id="arh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" class="arrh"/></marker></defs>${ed}${nd}</svg>${o.note ? `<div class="bar-note">${o.note}</div>` : ''}</div>`;
};
// Filmový graf z přednášky (filmy → herci)
const MOVIE_NODES = [['VL', 'Vratné', 'movie', 80, 50, 'Vratné lahve'], ['SA', 'Samot.', 'movie', 230, 50, 'Samotáři'], ['ME', 'Medv.', 'movie', 380, 50, 'Medvídek'], ['ST', 'Štěstí', 'movie', 530, 50, 'Štěstí']].concat([['SV', 'Svěrák', 'actor', 50, 200, 'Z. Svěrák'], ['MA', 'Mach.', 'actor', 170, 200, 'J. Macháček'], ['TR', 'Trojan', 'actor', 300, 200, 'I. Trojan'], ['SC', 'Schn.', 'actor', 430, 200, 'J. Schneiderová'], ['VI', 'Vilh.', 'actor', 555, 200, 'T. Vilhelmová']]);
const MOVIE_EDGES = [['VL', 'MA'], ['VL', 'SV'], ['SA', 'TR'], ['SA', 'MA'], ['SA', 'SC'], ['ME', 'TR'], ['ME', 'MA']];
const MGRAPH = (title, hlNodes = [], hlEdges = [], note) => GRAPH(title, MOVIE_NODES.map(n => [...n, hlNodes.includes(n[0])]), MOVIE_EDGES.map(([a, b]) => { const h = hlEdges.some(([x, y]) => x === a && y === b); return [a, b, h ? 'PLAY' : '', h]; }), { h: 245, note });
// Graf letišť s cestou (seznam kódů)
const AGRAPH = (title, path = [], note) => {
  const hl = new Set(path.slice(1).map((c, i) => path[i] + '>' + c));
  const N = AIRPORT_GRAPH.nodes, xs = Object.values(N).map(n => n.x), ys = Object.values(N).map(n => n.y);
  const sx = x => 50 + (x - Math.min(...xs)) / (Math.max(...xs) - Math.min(...xs)) * 500, sy = y => 40 + (y - Math.min(...ys)) / (Math.max(...ys) - Math.min(...ys)) * 200;
  return GRAPH(title, Object.entries(N).map(([c, n]) => [c, c, 'airport', +sx(n.x).toFixed(0), +sy(n.y).toFixed(0), '', path.includes(c)]), AIRPORT_GRAPH.edges.map(([a, b, p]) => [a, b, hl.has(a + '>' + b) ? String(p) : '', hl.has(a + '>' + b)]), { h: 290, note });
};
// Tabulka řešení: rows [[buňky…], stav 'hit'|'miss'|'dup'|'null'|'']
const TBL = (title, head, rows) => `<div class="tblv">${title ? `<div class="calc-t">${title}</div>` : ''}<table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(([cells, st]) => `<tr class="${st || ''}">${cells.map(c => `<td>${c === null ? '<i>null</i>' : esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
const TBLS = (...parts) => `<div class="tbls">${parts.join('<span class="flow-a">→</span>')}</div>`;
