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

/* ===================== topics ===================== */
const TOPICS = {
  sql:    { name: 'SQL evaluation & optimisation', short: 'SQL cost', color: 'var(--sql)',    points: 9, icon: '🧮' },
  mongo:  { name: 'MongoDB (MQL)',                   short: 'MongoDB',  color: 'var(--mongo)',  points: 7, icon: '🍃' },
  cypher: { name: 'Neo4j / Cypher',                  short: 'Cypher',   color: 'var(--cypher)', points: 7, icon: '🕸️' },
  xml:    { name: 'XPath / XQuery',                  short: 'XPath/XQuery', color: 'var(--xml)', points: 7, icon: '🌲' }
};

/* ===================== LESSONS (bite-sized chunks) ===================== */
const LESSONS = {};

LESSONS.sql = [
{ t: 'What the exam wants from you', min: 2, html: `
<div class="tldr">9 points. You get table statistics → compute the missing ones → estimate the cost (in page I/Os) of a query or a plan → propose an alternative plan.</div>
<p>From the cvičení page, the exam SQL task looks like:</p>
<ol><li><b>Dopočtěte chybějící charakteristiky</b> – compute b<sub>R</sub>, p<sub>R</sub>, I(A,R) …</li>
<li><b>Odhadněte cenu prováděcího plánu</b> – estimate the cost of a given plan / a single step (sort, join…)</li>
<li><b>Navrhněte dva alternativní plány</b> and estimate both.</li></ol>
<div class="tip">The teacher literally says: <i>"nebojte se improvizovat"</i>. If an operation appears that was never practised (e.g. <code>UNION</code>), write how you imagine it's computed and give an estimate. Method &gt; exact number.</div>
<div class="tip">Cost = number of <b>page (block) I/O operations</b>, usually only <b>reads</b>. Writing an intermediate result counts too if you materialise it.</div>`,
  check: { q: 'What unit do we measure cost in?', opts: ['Number of rows processed', 'Number of page (block) I/O operations', 'CPU milliseconds'], a: 1, why: 'Always page I/Os – disks read whole blocks, not rows.' } },

{ t: 'The symbols (learn these 10 letters)', min: 3, html: `
<div class="tldr">n = rows, b = rows per page, p = pages. Everything else is about indexes and memory.</div>
<table><tr><th>Symbol</th><th>Meaning</th><th>Memory hook</th></tr>
<tr><td>n<sub>R</sub></td><td>number of rows of R</td><td><b>n</b>umber</td></tr>
<tr><td>b<sub>R</sub></td><td>blocking factor = rows per page</td><td>rows per <b>b</b>lock</td></tr>
<tr><td>p<sub>R</sub></td><td>number of pages R occupies</td><td><b>p</b>ages</td></tr>
<tr><td>V(A,R)</td><td>number of distinct values of A in R (cardinality)</td><td><b>V</b>ariety</td></tr>
<tr><td>M</td><td>memory available, in pages</td><td><b>M</b>emory</td></tr>
<tr><td>BLOCKSIZE</td><td>page size (here 4 kB = 4096 B)</td><td></td></tr>
<tr><td>ROWAVG</td><td>average row length in bytes</td><td></td></tr>
<tr><td>b<sub>I</sub>(A,R)</td><td>keys per <b>leaf</b> node of the index on A</td><td>leaf capacity</td></tr>
<tr><td>f<sub>I</sub>(A,R)</td><td>fan-out of an inner B+tree node (branching factor)</td><td><b>f</b>an-out</td></tr>
<tr><td>I(A,R)</td><td>depth of the index tree (levels)</td><td><b>I</b>ndex height</td></tr></table>`,
  check: { q: 'b_R means…', opts: ['number of blocks of R', 'rows that fit in one block', 'branching factor of the index'], a: 1, why: 'b = blocking factor = rows per block. Pages are p_R. Branching factor is f_I.' } },

{ t: 'Computing the missing statistics', min: 4, html: `
<div class="tldr">b<sub>R</sub> = ⌊BLOCKSIZE / ROWAVG⌋ · p<sub>R</sub> = ⌈n<sub>R</sub> / b<sub>R</sub>⌉ · I(A,R) = ⌈ log(#non-null values) / log(f<sub>I</sub>) ⌉</div>
<p><b>Worked example from the cvičení</b> (EMP: n=30 000, ROWAVG=60 B; DEPT: n=100, ROWAVG=100 B; indexes f<sub>I</sub>=100, b<sub>I</sub>=150; BLOCKSIZE=4096):</p>
<table><tr><th>stat</th><th>calculation</th><th>result</th></tr>
<tr><td>b<sub>EMP</sub></td><td>4096/60 = 68 → teacher uses "cca 60" (block header overhead)</td><td>~60</td></tr>
<tr><td>p<sub>EMP</sub></td><td>30 000 / 60</td><td>500</td></tr>
<tr><td>I(EMP,EMPNO)</td><td>log 30 000 / log 100 = 4.48/2 = 2.24 → round <b>up</b></td><td>3</td></tr>
<tr><td>b<sub>DEPT</sub></td><td>4096/100</td><td>40</td></tr>
<tr><td>p<sub>DEPT</sub></td><td>100/40 = 2.5 → up</td><td>3</td></tr>
<tr><td>I(DEPT,DEPTNO)</td><td>log 100 / log 100</td><td>1</td></tr></table>
<div class="tip">Any log base works (log<sub>10</sub>, ln) – it's a ratio. log<sub>10</sub> is easiest by hand: log 100 = 2, log 1000 = 3, log 30 000 ≈ 4.48.</div>
<div class="tip">Rounding: pages and tree depth → round <b>up</b>. Rows per block → round <b>down</b>. Write your assumption – both 68 and 60 are fine if you say why.</div>
<p>Use the <b>🧮 Stats calculator</b> in the Tools tab to check yourself.</p>`,
  check: { q: 'n = 50 000 keys, f_I = 100. Index depth I = ?', opts: ['2', '3', '5'], a: 1, why: 'log 50 000 ≈ 4.7; 4.7/2 = 2.35 → round up to 3.' } },

{ t: 'Selection A = x — the 6 cases', min: 4, html: `
<div class="tldr">Index lookup = walk down the tree (I reads) + fetch the row (+1). No index = read the table.</div>
<table><tr><th>Situation</th><th>Cost</th><th>Why</th></tr>
<tr><td>No index, A unique</td><td>p<sub>R</sub>/2 (average) · p<sub>R</sub> (worst case)</td><td>stop when found</td></tr>
<tr><td>No index, A non-unique</td><td>p<sub>R</sub></td><td>must scan everything</td></tr>
<tr><td>Unique index, heap table</td><td>I(A,R) + 1</td><td>tree walk + 1 data block</td></tr>
<tr><td>Index-organised table (IOT)</td><td>I(A,R)</td><td>the row lives in the leaf</td></tr>
<tr><td>Non-unique index</td><td>I(A,R) + n<sub>R(A=x)</sub>  (+ extra leaf blocks ⌈n<sub>x</sub>/b<sub>I</sub>⌉−1)</td><td>worst case: every matching row in a different block</td></tr>
<tr><td>Composite index R[A,B], query on A</td><td>I(R,(A,B)) + n<sub>R(A=x)</sub>/b<sub>I(A,B)</sub> − 1</td><td>leading column prefix scan of leaves</td></tr>
<tr><td>Composite index R[A,B], A unique</td><td>I(R,(A,B))</td><td></td></tr></table>
<p>Cvičení numbers: <code>SELECT * FROM EMP WHERE EMPNO = 745</code> → no index 500 (worst case), with index 3 + 1 = <b>4</b>. <code>DEPT WHERE DEPTNO=40</code> → 3 vs 1 + 1 = <b>2</b>.</p>`,
  check: { q: 'Unique index with I = 3 on a heap table. Cost of WHERE pk = 5?', opts: ['3', '4', '3 + p_R'], a: 1, why: '3 levels down the tree + 1 data block = 4. (IOT would be 3.)' } },

{ t: 'Non-unique index – when the index loses', min: 3, html: `
<div class="tldr">Low selectivity (many rows per value) ⇒ index can be worse than a full scan.</div>
<p>EMP has an index on DEPTNO, V(DEPTNO,EMP)=100 ⇒ 30 000/100 = <b>300 rows per department</b>. b<sub>I</sub>=150, f<sub>I</sub>=100, I = ⌈log 300 / log 100⌉ = 2.</p>
${C('sql', `SELECT * FROM EMP WHERE DEPTNO = 30`)}
<p>Cost = I + (300/150 − 1) + 300 = 2 + 1 + 300 ≈ <b>303</b>.</p>
<p>Worst case each ROWID points to a different data block → 300 block reads. Full scan = 500. Close! With 600 rows per value the index would already lose.</p>
<div class="tip">Rule of thumb: an unclustered index pays ~1 I/O <b>per matching row</b>. A scan pays 1 I/O <b>per page</b> (≈ b<sub>R</sub> rows). So the index wins only when matching rows &lt; p<sub>R</sub>.</div>`,
  check: { q: 'p_R = 500, an unclustered index would return 2 000 rows. Better plan?', opts: ['Use the index', 'Full table scan', 'They are equal'], a: 1, why: '~2 000 I/Os via index vs 500 for a scan.' } },

{ t: 'Range queries: unclustered vs clustered', min: 4, html: `
<div class="tldr">Range cost = walk down (I) + walk along leaves (k/b<sub>I</sub>) + data: k rows (unclustered) or k/b<sub>R</sub> pages (clustered).</div>
<table><tr><th>Query (EMP, p=500, I=3, b<sub>I</sub>=150, b<sub>R</sub>=60)</th><th>no index</th><th>unclustered index</th><th>clustered index</th></tr>
<tr><td><code>EMPNO &gt; 150</code> (29 850 rows)</td><td><b>500</b> ✅</td><td>3 + 199 + 29 850 = 30 052</td><td>3 + 199 + 498 ≈ 696</td></tr>
<tr><td><code>EMPNO &lt; 151</code> (150 rows)</td><td>500</td><td>3 + 1 + 150 = 153</td><td>3 + 1 + 150/60 ≈ <b>7</b> ✅</td></tr></table>
<p>Number of matching rows k is estimated from MIN/MAX assuming <b>uniform distribution</b>: k ≈ (MAX − bound) or (bound − MIN) when keys are 1..30 000.</p>
<p><b>Index-only query</b> (<code>SELECT A FROM R WHERE A &lt; x</code>, half the range): I + p<sub>I</sub>/2 — the table is never touched. Using the index for the base table on half the rows: I + p<sub>I</sub>/2 + n<sub>R</sub>/2.</p>
<div class="trap">An unclustered index on a wide range is catastrophic (30 052 ≫ 500). Always compare with the full scan.</div>`,
  check: { q: 'Why is the clustered index so much cheaper on ranges?', opts: ['Its tree is shallower', 'Rows with neighbouring keys sit in the same data blocks', 'It caches the table'], a: 1, why: 'Clustered = data sorted by the key, so k rows occupy only k/b_R blocks.' } },

{ t: 'Special structures: IOT and index cluster', min: 3, html: `
<div class="tldr">IOT: the row sits in the index leaf → cost I. Index cluster: rows of several tables with the same key stored together → join is "free".</div>
<p><b>IOT</b>: <code>SELECT * FROM EMP WHERE EMPNO = 1546</code> → cost = I(EMP,EMPNO) = <b>3</b>. (Long rows may be moved to an overflow segment.)</p>
<p><b>Index cluster X</b> with key DEPTNO storing EMP + DEPT: one DEPT row + ~300 EMP rows per key, b<sub>X</sub> ≈ 60, I(X,DEPTNO) = 1.</p>
${C('sql', `SELECT * FROM EMP E, DEPT D WHERE E.DEPTNO = D.DEPTNO AND D.DEPTNO = 30`)}
<p>Cost = I(X) + n<sub>EMP(DEPTNO=30)</sub>/b<sub>X</sub> = 1 + 300/60 = <b>6</b>. The join costs nothing extra.</p>
<p><code>SELECT * FROM EMP WHERE DEPTNO = 30</code> → also <b>6</b>. <code>WHERE EMPNO = 1745</code> (separate PK index) → 3 + 1 = <b>4</b>.</p>`,
  check: { q: 'Index cluster on DEPTNO, I = 1, 300 rows for the key, 60 rows/block. Cost?', opts: ['301', '6', '5'], a: 1, why: '1 (index) + 300/60 = 5 blocks of the cluster = 6.' } },

{ t: 'Nested-loops join & memory M', min: 5, html: `
<div class="tldr">Put the SMALLER relation outside. Memory: 1 page output, 1 page inner, M−2 pages for the outer. Cost = p<sub>R</sub> + ⌈p<sub>R</sub>/(M−2)⌉ · p<sub>S</sub>.</div>
<table><tr><th>M</th><th>formula (R outer, p<sub>R</sub> ≤ p<sub>S</sub>)</th><th>DEPT(3) ⋈ EMP(500)</th></tr>
<tr><td>3 (minimum)</td><td>p<sub>R</sub> + p<sub>R</sub>·p<sub>S</sub></td><td>3 + 3·500 = 1503 (zig-zag trick: 1501)</td></tr>
<tr><td>4</td><td>p<sub>R</sub> + ⌈p<sub>R</sub>/2⌉·p<sub>S</sub></td><td>3 + 2·500 = 1003</td></tr>
<tr><td>≥ p<sub>R</sub>+2 = 5</td><td>p<sub>R</sub> + p<sub>S</sub></td><td>3 + 500 = 503</td></tr></table>
<p>Writes of the result (if counted): n<sub>R</sub>·n<sub>S</sub> / (V(A,S) · b<sub>RS</sub>), where b<sub>RS</sub> = joined rows per page.</p>
<div class="tip">"Dopředu a dozadu" (zig-zag): read the inner relation alternately forwards and backwards – the page at the turn is already in memory, saving 1 read per turn.</div>
<div class="trap">Don't forget the first term p<sub>R</sub> (reading the outer relation once).</div>`,
  check: { q: 'p_R = 10, p_S = 250, M = 5. Nested-loops cost?', opts: ['10 + 10·250 = 2510', '10 + ⌈10/3⌉·250 = 1010', '10 + 250 = 260'], a: 1, why: 'M−2 = 3 pages for the outer → 4 chunks → 10 + 4·250 = 1010 (cvičení plan P3).' } },

{ t: 'External sorting', min: 5, html: `
<div class="tldr">runs₀ = ⌈p/M⌉ · passes = 1 + ⌈log<sub>M−1</sub>(runs₀)⌉ · cost = 2 · passes · p (read + write each pass)</div>
<ol><li><b>Pass 0</b>: read M pages, sort in memory, write a run → ⌈p/M⌉ sorted runs.</li>
<li><b>Merge passes</b>: merge M−1 runs at once (1 page output) until one run remains.</li></ol>
<p><b>Cvičení</b> (M=5): T1 = 10 pages → 2 runs → 1 merge → <b>2 passes</b> → 2·2·10 = <b>40</b>. T2 = 250 pages → 50 runs → 13 → 4 → 1 → <b>4 passes</b> → 2·4·250 = <b>2000</b>.</p>
<p>PDF notes: without priority queue <code>2 · (#passes) · p<sub>R</sub></code>; with priority queue (replacement selection – runs ~2M long, so fewer of them) <code>2 · (#passes) · p<sub>R</sub> − 2M</code>.</p>
<div class="tip">If the sorted output goes straight into the next operator (pipelined), you can skip the last write: 2·passes·p − p.</div>`,
  check: { q: 'p = 100, M = 10. How many passes?', opts: ['1', '2', '3'], a: 2, why: '⌈100/10⌉ = 10 runs. Merging 9 at a time: 10 → 2 → 1 = 2 merge passes, plus pass 0 = 3 passes.' } },

{ t: 'Merge join (sort-merge)', min: 3, html: `
<div class="tldr">Sort both inputs, then read each once while merging. Cost = sort(R) + sort(S) + p<sub>R</sub> + p<sub>S</sub>.</div>
<ul><li>M = 3: ~ 2p<sub>R</sub>·log p<sub>R</sub> + 2p<sub>S</sub>·log p<sub>S</sub> + p<sub>R</sub> + p<sub>S</sub></li>
<li>M ≥ √p<sub>S</sub>: each sort needs 2 passes → ~ <b>3(p<sub>R</sub> + p<sub>S</sub>)</b> (sort = 2 passes·… with last write skipped, then merge read)</li>
<li>M &lt; √p<sub>S</sub>: depends on the number of runs / passes.</li></ul>
<p>Cvičení plan P2: sort T1 (40) + sort T2 (2000) + read both for merging (10 + 250) = <b>2300</b>.</p>
<div class="tip">If an input is already sorted on the join key (clustered index, or came out of a previous sort) — skip its sort cost!</div>`,
  check: { q: 'Both inputs already sorted on the join key. Merge-join cost?', opts: ['p_R + p_S', '3(p_R + p_S)', 'p_R · p_S'], a: 0, why: 'Nothing to sort: just one pass over each input.' } },

{ t: 'Execution plans: the Sailors/Reserves story', min: 6, html: `
<div class="tldr">Push selections and projections down, use indexes, put the small relation outside. 501 000 → ~10 I/Os.</div>
${C('sql', `SELECT S.sname FROM Reserves R, Sailors S
WHERE R.sid = S.sid AND R.bid = 100 AND S.rating > 5`)}
<p>Reserves: 1000 pages (100 rows/page). Sailors: 500 pages (80 rows/page). 100 boats, rating 1..10.</p>
<table><tr><th>Plan</th><th>Idea</th><th>Cost</th></tr>
<tr><td>P1</td><td>NL join first (M=3), selections + projection on-the-fly</td><td>1000 + 1000·500 = <b>501 000</b></td></tr>
<tr><td>P2</td><td>push selections: scan R (1000) write T1 (10); scan S (500) write T2 (250) = 1760; merge join M=5 = 2300</td><td><b>4060</b></td></tr>
<tr><td>P3</td><td>same selections, NL join T1(10) outer, T2(250): 10 + ⌈10/3⌉·250 = 1010</td><td>1760 + 1010 = <b>2770</b></td></tr>
<tr><td>P4</td><td>also push projections (T1 = sid only → 3 pages; T2 = sid,sname)</td><td><b>&lt; 2000</b></td></tr>
<tr><td>P5</td><td>clustered index on R.bid (1000 rows ≈ 10 pages) + hash index on S.sid (1000 lookups)</td><td><b>≈ 1010</b></td></tr>
<tr><td>Q2</td><td>extra <code>R.day='8/9/94'</code>; index on R(bid,day,sid) → index-only (≈5) + clustered S by sid (≈5)</td><td><b>≈ 10</b></td></tr></table>
<p><b>Where selection selectivity comes from:</b> bid=100 with 100 boats → 1/100 of 1000 pages = 10 pages. rating &gt; 5 of 1..10 → half of 500 = 250 pages.</p>`,
  check: { q: 'Selection R.bid = 100 on 1000 pages with 100 distinct boats (uniform). Result size?', opts: ['100 pages', '10 pages', '1 page'], a: 1, why: '1/V = 1/100 of the data → 10 pages.' } },

{ t: 'Exam strategy for the SQL task', min: 2, html: `
<div class="tldr">Formula → numbers → result → one sentence of assumptions. Always compare against a full scan.</div>
<ol>
<li>First fill in the missing stats table (b, p, I). Easy points.</li>
<li>For each step write the <b>formula symbolically</b>, then plug in numbers.</li>
<li>State assumptions: uniform distribution, worst case, which relation is outer, M.</li>
<li>Second plan: change ONE thing (push selection, use index, swap join method, cluster) and recompute.</li>
<li>Unknown operator (UNION, GROUP BY, DISTINCT)? → it's usually "read inputs + sort for duplicates/grouping": p<sub>1</sub> + p<sub>2</sub> + 2·passes·(p<sub>1</sub>+p<sub>2</sub>).</li></ol>
<div class="tip">Open book! Print the 📄 Cheat sheet page of this app and bring it, plus your PDF notes.</div>` }
];

LESSONS.mongo = [
{ t: 'Document model in 90 seconds', min: 2, html: `
<div class="tldr">Database → collections → JSON-like documents (BSON). Every document has a unique <code>_id</code> (auto-generated ObjectId if you don't give one).</div>
<ul><li><b>Embedding</b> (nested docs/arrays) vs <b>referencing</b> (store the other doc's id). Embed what you read together; reference when it's huge/shared/unbounded.</li>
<li>Extremes to avoid: everything in one collection / one collection per relational table.</li>
<li>Optional <b>schema validation</b> via <code>$jsonSchema</code> in <code>createCollection</code> (required fields, enum, bsonType…).</li>
<li><code>$lookup</code> in an aggregation pipeline is the "join".</li></ul>`,
  check: { q: 'A document is inserted without _id. What happens?', opts: ['Error', 'MongoDB generates an ObjectId _id', 'It has no _id'], a: 1, why: '_id is mandatory; it is generated automatically.' } },

{ t: 'CRUD signatures', min: 2, html: `
<div class="tldr">find(<b>query</b>, <b>projection</b>) — two separate objects. Update = (query, update-operators).</div>
${C('mongo', `db.c.insertOne(doc)          db.c.insertMany([doc, ...])
db.c.find(query, projection)  db.c.findOne(query, projection)
db.c.updateOne(query, update, {upsert: true})
db.c.updateMany(query, update)
db.c.replaceOne(query, wholeNewDoc)
db.c.deleteOne(query)         db.c.deleteMany(query)`)}
<div class="trap">Putting projection fields into the query object: <code>find({name: 1})</code> searches for name equal to 1! Projection is the <b>second</b> argument.</div>`,
  check: { q: 'Return only names of all animals:', opts: ['db.animal.find({name: 1})', 'db.animal.find({}, {name: 1, _id: 0})', 'db.animal.find({name}, {})'], a: 1, why: 'Empty query {} = all docs; projection is the 2nd argument.' } },

{ t: 'Equality & dot notation', min: 4, html: `
<div class="tldr">Use "a.b" (in quotes!) to reach into embedded documents. Matching a whole embedded doc is EXACT and order-sensitive.</div>
${C('mongo', `db.actors.find({ year: 1966, "name.first": "Jiri" })   // implicit AND

// INCORRECT – exact match of the whole subdocument (field order matters!)
db.employee.find({ name: { last: "Johnson", first: "Alice" } })
// correct
db.employee.find({ "name.last": "Johnson", "name.first": "Alice" }, { _id: 0, email: 1 })`)}
<div class="trap">Stored as <code>{first, last}</code>, query <code>{last, first}</code> ≠ → nothing found. Also extra fields in the stored subdoc break it.</div>
<div class="tip">Try both in the 🍃 Mongo sandbox on the zoo data.</div>`,
  check: { q: 'Stored: name: {first:"Alice", last:"Johnson", middle:"B"}. Does {name: {first:"Alice", last:"Johnson"}} match?', opts: ['Yes', 'No'], a: 1, why: 'Whole-subdocument equality must match exactly – the extra field breaks it.' } },

{ t: 'Comparison, $in, $exists, $regex', min: 3, html: `
<div class="tldr">{ field: { $op: value } }. Several operators on one field = AND (range).</div>
${C('mongo', `db.enclosure.find({ capacity: { $gte: 3, $lte: 10 } }, { _id: 0 }).sort({ capacity: -1 })
db.animal.find({ species: { $regex: /sloth/ } })      // or { species: /sloth/ }
db.animal.find({ sex: { $exists: false } })
db.movies.find({ director: { $exists: 1 } })
db.animal.find({ food: { $in: ["leaves", "eggs"] } }) // either
db.animal.find({ food: { $nin: ["leaves"] } })`)}
<table><tr><th>op</th><th>meaning</th></tr>
<tr><td>$eq $ne</td><td>= ≠</td></tr><tr><td>$lt $lte $gt $gte</td><td>&lt; ≤ &gt; ≥</td></tr>
<tr><td>$in / $nin</td><td>equal to (not) any value in list; on arrays: array contains any</td></tr>
<tr><td>$exists</td><td>field present / missing</td></tr><tr><td>$regex</td><td>regular expression (PCRE)</td></tr>
<tr><td>$text</td><td>full-text search — needs a text index</td></tr></table>`,
  check: { q: 'Animals with no sex field:', opts: ['{sex: null}', '{sex: {$exists: false}}', '{$not: {sex: 1}}'], a: 1, why: '$exists: false. ({sex: null} also matches missing but also explicit nulls.)' } },

{ t: 'Arrays: the most tested part', min: 5, html: `
<div class="tldr">{arr: v} = "array CONTAINS v". $all = contains all. $size = exact length. $elemMatch = ONE element satisfies ALL conditions.</div>
${C('mongo', `db.actors.find({ movies: "medvidek" })                            // contains
db.actors.find({ movies: { $in:  ["medvidek", "samotari"] } })     // either
db.actors.find({ movies: { $all: ["medvidek", "samotari"] } })     // both
db.actors.find({ $and: [ {movies: "medvidek"}, {movies: "samotari"} ] }) // both
db.actors.find({ movies: { $size: 0 } })                           // empty array
db.actors.find({ "movies.0": { $exists: 1 } })                     // has ≥1 element
db.movies.find({ awards: { $elemMatch: { type: "Czech Lion", year: 2005 } } })`)}
<div class="trap"><code>{"awards.type": "Czech Lion", "awards.year": 2005}</code> can be satisfied by <b>two different elements</b> (a Czech Lion from 2004 + some other award from 2005). Use <code>$elemMatch</code>! (Zoo: "fed by employee 1 with larvae".)</div>
<div class="trap"><code>{food: "eggs", food: "leaves"}</code> – duplicate key in a JS object, the first one is silently dropped. Use $all or $and.</div>
<div class="tip">"movies defined as an array" (not a string): <code>$or: [{movies: {$size: 0}}, {"movies.0": {$exists: 1}}]</code>.</div>`,
  check: { q: 'Find animals fed by employee 1 with larvae (feedings is an array of {employee_id, food}).', opts: ['{"feedings.employee_id":1, "feedings.food":"larvae"}', '{feedings: {$elemMatch: {employee_id:1, food:"larvae"}}}', '{feedings: {employee_id:1, food:"larvae"}}'], a: 1, why: 'Only $elemMatch forces both conditions on the SAME element. Option 3 is exact-subdocument match and fails because of the timestamp field.' } },

{ t: 'Logical operators', min: 3, html: `
<div class="tldr">Commas = implicit AND. $or / $and take an ARRAY of queries. $not wraps ONE operator and can't be top-level.</div>
${C('mongo', `db.movies.find({ $or: [ { title: "Vratne lahve" }, { "title.cs": "Vratne lahve" } ] }, { title: 1, _id: 0 })
db.movies.find({ $or: [ { genres: { $all: ["comedy", "drama"] } }, { rating: { $gte: 80 } } ] }, { _id: 1 })
db.movies.find({ rating: { $not: { $gte: 80 } } })   // also matches docs WITHOUT rating!`)}
<ul><li><code>$and</code>, <code>$or</code>: array with ≥ 2 queries (course notes), at the top level of the query.</li>
<li><code>$not: {operator: value}</code> – negates exactly one operator expression, never at the top level.</li>
<li><code>$nor</code> – none of the queries.</li></ul>
<div class="trap"><code>$not</code> also returns documents where the field is missing.</div>`,
  check: { q: 'Which is INVALID?', opts: ['{rating: {$not: {$gt: 5}}}', '{$not: {rating: 5}}', '{$or: [{a:1},{b:2}]}'], a: 1, why: '$not cannot be used at the top level.' } },

{ t: 'Projection: 1/0, $slice, $elemMatch, positional $', min: 5, html: `
<div class="tldr">Either list what to show (1) or what to hide (0) — never both, except _id. Arrays can be cut with $slice, $elemMatch, or "arr.$".</div>
${C('mongo', `{ name: 1, species: 1, _id: 0 }        // inclusion (+ hide _id)
{ feedings: 0 }                         // exclusion – everything except feedings
{ _id: 1, movies: { $slice: [1, 2] } }   // skip 1, take 2  → 2nd and 3rd
{ food: { $slice: 2 } }   { food: { $slice: -1 } }   // first 2 / last 1
{ awards: { $elemMatch: { year: 2005 } } }  // first matching element only
db.movies.find({ actors: { $regex: /ova$/ } }, { "actors.$": 1 })  // first element that matched the QUERY`)}
<ul><li><code>$elemMatch</code> (projection): first element satisfying its own condition; if none, field is omitted.</li>
<li><code>"arr.$": 1</code> (positional): first element that satisfied the <b>query</b> condition on that array.</li>
<li><code>$slice: count | -count | [skip, count]</code>.</li></ul>
<div class="trap"><code>{name: 1, feedings: 0}</code> → error "cannot mix inclusion and exclusion".</div>`,
  check: { q: 'movies: ["a","b","c","d"]. Result of {movies: {$slice: [1, 2]}}?', opts: ['["a","b"]', '["b","c"]', '["b"]'], a: 1, why: 'Skip 1, take 2.' } },

{ t: 'Modifiers: sort, skip, limit', min: 2, html: `
<div class="tldr">sort({f: 1}) ascending, -1 descending. Always applied in the order sort → skip → limit, no matter how you chain them.</div>
${C('mongo', `db.movies.find({ year: { $gte: 2000, $lte: 2005 }, director: { $exists: 1 } }, { _id: 1 })
  .sort({ rating: -1, year: 1 })
  .skip(0).limit(10)`)}
<div class="tip">You can sort by a field you don't project.</div>`,
  check: { q: 'Order of rating descending:', opts: ['sort({rating: 1})', 'sort({rating: -1})', 'sort({rating: "desc"})'], a: 1, why: '-1 = descending.' } },

{ t: 'Update operators', min: 4, html: `
<div class="tldr">$set $unset $rename $inc $mul for fields; $push $addToSet $pop $pull for arrays. $each to add several.</div>
${C('mongo', `db.animal.updateOne({ name: "Joy" }, { $set: { sex: "F", "origin": "Australia" } })
db.animal.updateMany({}, { $rename: { is_endangered: "endangered" } })
db.enclosure.updateMany({ enclosure_type: "Barrier" }, { $inc: { capacity: 2 } })
db.animal.updateOne({ name: "Oskar" }, { $push: { food: { $each: ["apple", "pear"] } } })
db.animal.updateOne({ name: "Oskar" }, { $addToSet: { food: "bamboo" } })   // no duplicate
db.animal.updateOne({ name: "Oskar" }, { $pop: { food: 1 } })              // removes LAST
db.animal.updateMany({}, { $pull: { food: "leaves" } })
db.animal.updateMany({}, { $unset: { sex: "" } })`)}
<div class="fix">The PDF says <code>$pop: 1</code> removes the first element. It's the other way round in MongoDB: <b><code>1</code> removes the LAST element, <code>-1</code> removes the FIRST</b>.</div>
<div class="trap">updateOne without an operator (<code>{name: "X"}</code>) is an error in modern Mongo – use <code>$set</code> or <code>replaceOne</code>.</div>`,
  check: { q: 'Add "bamboo" only if not already present:', opts: ['$push', '$addToSet', '$set'], a: 1, why: '$addToSet ignores duplicates.' } },

{ t: '$expr and aggregation operators in find', min: 3, html: `
<div class="tldr">Aggregation operators ($month, $size, comparing two fields…) only work in a query when wrapped in <code>$expr</code>. Field values are referenced as "$field".</div>
${C('mongo', `db.animal.find({ $expr: { $eq: [ { $month: "$birthday" }, 12 ] } },
                { _id: 0, name: 1, species: 1, birthday: 1 })

db.animal.find({}, { _id: 0, name: 1, food: { $slice: ["$food", 0, 2] } })  // aggregation $slice`)}
<div class="trap">Inside $expr it's <code>"$birthday"</code> (with a dollar). Outside, field names have no $.</div>`,
  check: { q: 'In $expr, how do you refer to the field birthday?', opts: ['birthday', '"$birthday"', '$$birthday'], a: 1, why: 'Field paths in aggregation expressions are strings starting with $.' } },

{ t: 'aggregate(): pipelines, $unwind, $group, $lookup', min: 6, html: `
<div class="tldr">aggregate([stage, stage, …]) – each stage transforms the stream of documents. $unwind explodes arrays, $group = GROUP BY, $lookup = LEFT OUTER JOIN into an array.</div>
${C('mongo', `db.orders.aggregate([
  { $match: { status: "shipped" } },                               // WHERE
  { $group: { _id: "$cust_id", total: { $sum: "$amount" } } },     // GROUP BY + SUM
  { $sort: { total: -1 } }                                          // ORDER BY
])

db.animal.aggregate([
  { $unwind: "$feedings" },             // one doc per feeding
  { $match: { $expr: { $eq: [ { $dateToString: { format: "%Y-%m-%d", date: "$feedings.timestamp" } }, "2024-08-17" ] } } }
])

db.animal.aggregate([
  { $lookup: { from: "enclosure", localField: "enclosure_id", foreignField: "enclosure_id", as: "enclosure" } },
  { $project: { _id: 0, name: 1, species: 1, enclosure_id: 1,
                enclosure_type: "$enclosure.enclosure_type", capacity: "$enclosure.capacity" } }
])`)}
<ul><li><code>$group: {_id: &lt;key expr&gt;, f: {$sum|$avg|$min|$max|$push|$addToSet|$first: expr}}</code> · <code>{$sum: 1}</code> counts.</li>
<li><code>$lookup</code> output is always an <b>array</b> (empty if nothing matches — like a left join).</li>
<li>$unwind drops documents whose array is missing/empty (unless <code>preserveNullAndEmptyArrays: true</code>).</li></ul>`,
  check: { q: 'What does $lookup put into the "as" field?', opts: ['The single matching document', 'An array of matching documents', 'A reference id'], a: 1, why: 'Always an array, possibly empty.' } }
];

LESSONS.cypher = [
{ t: 'Property graph model', min: 2, html: `
<div class="tldr">Nodes have 0+ labels and properties. Relationships have exactly ONE type, a direction, and properties.</div>
<p>Course schema: <code>(:MOVIE {id, title, year, genres, language})-[:PLAY]->(:ACTOR {name, year})</code>, <code>(:ACTOR)-[:KNOW]-(:ACTOR)</code>. Tutorial graph: <code>(:AIRPORT {name, code})-[:DIRECT {price}]->(:AIRPORT)</code>.</p>
<div class="trap">Direction in the course data: the <b>MOVIE points to the ACTOR</b> (<code>(m:MOVIE)-[:PLAY]->(a:ACTOR)</code>). Neo4j's built-in movie guide is the opposite: <code>(p:Person)-[:ACTED_IN]->(m:Movie)</code>. Read the schema in the task!</div>
<div class="tip">Unknown graph? <code>CALL db.schema.visualization()</code>. Wipe it: <code>MATCH (n) DETACH DELETE n</code>.</div>`,
  check: { q: 'How many types can a single relationship have?', opts: ['0 or more', 'Exactly one', 'At least one'], a: 1, why: 'Nodes: many labels. Relationships: exactly one type.' } },

{ t: 'Node patterns', min: 2, html: `
<div class="tldr">( variable : LABEL1 : LABEL2 { prop: value, ... } ) — every part optional.</div>
${C('cypher', `()                                  // any node
(m)                                 // any node, bound to m
(:MOVIE)                            // label
(m:MOVIE {id: "medvidek"})          // label + property map
(m:MOVIE:COMEDY {year: 2007, language: "cs"})`)}
<ul><li>Property map must match <b>all</b> listed properties (order doesn't matter).</li>
<li>Label list: node must have <b>all</b> listed labels.</li></ul>`,
  check: { q: '(a:ACTOR:DIRECTOR) matches nodes that have…', opts: ['ACTOR or DIRECTOR', 'both ACTOR and DIRECTOR labels'], a: 1, why: 'Label conditions on nodes are conjunctive.' } },

{ t: 'Relationship patterns', min: 3, html: `
<div class="tldr">-[ variable : TYPE1 | TYPE2 * length { props } ]-&gt;   Arrow optional (then any direction).</div>
${C('cypher', `(m)-->(a)                   // any type, m → a
(m)--(a)                    // any type, any direction
(a)<-[:PLAY]-(m)            // type PLAY, m → a
(m)-[r:PLAY|DIRECT]->(a)    // type PLAY OR DIRECT, bound to r
(a)-[:DIRECT {price: 50}]->(b)`)}
<ul><li>Type condition: must be <b>one of</b> the listed types (OR, unlike labels).</li>
<li>Property map: all properties must match.</li></ul>
<p>Five equivalent ways to find titles of Jiri Machacek's movies:</p>
${C('cypher', `MATCH (:ACTOR {name: "Jiri Machacek"})<--(n:MOVIE) RETURN n.title;
MATCH (:ACTOR {name: "Jiri Machacek"})--(n:MOVIE) RETURN n.title;
MATCH (:ACTOR {name: "Jiri Machacek"})<-[:PLAY]-(n:MOVIE) RETURN n.title;
MATCH (n:MOVIE)-[:PLAY]->(:ACTOR {name: "Jiri Machacek"}) RETURN n.title;
MATCH (n:MOVIE)-[:PLAY]->(a:ACTOR) WHERE a.name = "Jiri Machacek" RETURN n.title;`)}`,
  check: { q: '-[:PLAY|KNOW]- matches a relationship of type…', opts: ['PLAY and KNOW', 'PLAY or KNOW'], a: 1, why: 'Type list is a disjunction.' } },

{ t: 'Variable-length paths  *', min: 4, html: `
<div class="tldr">*  = 1..∞ hops · *3 = exactly 3 · *2..5 · *..5 = 1..5 · *2.. = 2+ · *0.. includes the start node itself.</div>
${C('cypher', `MATCH (s:ACTOR {name: "Ivan Trojan"})-[:KNOW *]-(a:ACTOR)      // friends of friends of ...
WHERE s <> a
RETURN DISTINCT a.name;

MATCH path = (s {code: 'sf'})-[:DIRECT *1..5]->(d {code: 'ny'})
RETURN [x IN nodes(path) | x.code] AS total_path,
       reduce(acc = 0, r IN relationships(path) | acc + r.price) AS total_price
ORDER BY total_price LIMIT 3;`)}
<div class="trap"><b>Hops vs transfers</b>: "at most 4 transfers" = at most <b>5</b> flights = <code>*1..5</code>. Transfers = hops − 1.</div>
<div class="tip">Within one MATCH, a relationship is never used twice in a path (<b>relationship uniqueness</b>), but nodes CAN repeat (sf → la → sf → ch is legal!). Play with the 🕸️ path explorer.</div>
<div class="trap">Undirected <code>-[:KNOW*]-</code> paths come back to the start node → add <code>WHERE s &lt;&gt; a</code> and <code>DISTINCT</code>.</div>`,
  check: { q: '"Flights with at most 2 transfers"', opts: ['*..2', '*1..3', '*2'], a: 1, why: '2 transfers = 3 flights (hops).' } },

{ t: 'MATCH, OPTIONAL MATCH, multiple patterns', min: 4, html: `
<div class="tldr">Comma-separated patterns in ONE MATCH share relationship uniqueness. Separate MATCH clauses don't. OPTIONAL MATCH = left outer join (nulls).</div>
${C('cypher', `// actors who played with Ivan Trojan
MATCH (s:ACTOR {name: "Ivan Trojan"})<-[:PLAY]-(m:MOVIE)-[:PLAY]->(a:ACTOR)
RETURN DISTINCT a;                            // a ≠ s automatically (same PLAY edge can't be reused)

MATCH (s:ACTOR {name: "Ivan Trojan"})<-[:PLAY]-(m:MOVIE)
MATCH (m)-[:PLAY]->(a:ACTOR)
WHERE a <> s                                  // needed! separate MATCH → a may equal s
RETURN DISTINCT a;

// include movies without actors
MATCH (m:MOVIE)
OPTIONAL MATCH (m)-[:PLAY]->(a:ACTOR)
RETURN m.title, a.name;                       // a.name is null for actor-less movies`)}
<div class="trap">Forgetting DISTINCT: an actor who co-starred in 2 movies with Trojan appears twice.</div>`,
  check: { q: 'Why does the 2-MATCH version need WHERE a <> s?', opts: ['Syntax requires it', 'Relationship uniqueness only applies within one MATCH, so a could bind to s', 'It doesn\'t need it'], a: 1, why: 'In a single pattern the PLAY edge to s can\'t be reused for a; across MATCH clauses it can.' } },

{ t: 'WHERE conditions', min: 3, html: `
<div class="tldr">Comparisons, IS NULL, IN (works both ways), string ops, regex =~, pattern predicates, EXISTS {}, list predicates ALL/ANY/NONE/SINGLE.</div>
${C('cypher', `WHERE m.year >= 2005 AND m.year <> 2010
WHERE a.year IS NULL
WHERE m.language IN ["cs", "sk"]          // value in list
WHERE "comedy" IN m.genres               // list contains value
WHERE m.title STARTS WITH "Vrat"  /  CONTAINS "lah"  /  ENDS WITH "ve"
WHERE m.title =~ ".*Bobule"              // regex must match the WHOLE string
WHERE (m)-[:PLAY]->(:ACTOR)               // pattern as a condition
WHERE NOT (a)<-[:PLAY]-(:MOVIE)
WHERE EXISTS { (m)-[:PLAY]->(a:ACTOR) WHERE a.name = "Ivan Trojan" }
WHERE ANY (g IN m.genres WHERE g = "comedy")
WHERE ALL (g IN m.genres WHERE g <> "horror")`)}
<p>Four ways to say "movies with at least one actor":</p>
${C('cypher', `MATCH (m:MOVIE)-[:PLAY]->(:ACTOR) RETURN DISTINCT m;
MATCH (m:MOVIE) WHERE EXISTS { (m)-[:PLAY]->(:ACTOR) } RETURN m;
MATCH (m:MOVIE) WHERE (m)-[:PLAY]->(:ACTOR) RETURN m;
MATCH (m:MOVIE) WHERE SIZE([p = (m)-[:PLAY]->(:ACTOR) | p]) >= 1 RETURN m;`)}`,
  check: { q: 'm.title =~ "Bobule" on "Muzi v nadeji a Bobule"?', opts: ['true', 'false'], a: 1, why: '=~ matches the whole string → need ".*Bobule".' } },

{ t: 'RETURN, ordering, aggregation', min: 4, html: `
<div class="tldr">Non-aggregated RETURN columns are the implicit GROUP BY keys. COUNT, SUM, MIN, MAX, AVG, COLLECT.</div>
${C('cypher', `MATCH (a:ACTOR) WHERE a.year >= 1965
RETURN a.name, a.year ORDER BY a.year DESC, a.name ASC;

MATCH (m:MOVIE)-[:PLAY]->(a:ACTOR)
RETURN m.title, COUNT(a) AS actors, COLLECT(a.name) AS cast
ORDER BY actors DESC SKIP 0 LIMIT 5;`)}
<ul><li><code>RETURN *</code> — wildcard must come first; nodes, relationships, paths, properties, expressions, aliases <code>AS</code>.</li>
<li><code>COUNT(*)</code> counts rows; <code>COUNT(x)</code> skips nulls (useful after OPTIONAL MATCH → 0).</li>
<li><code>DISTINCT</code> right after RETURN / inside aggregate: <code>COUNT(DISTINCT a)</code>.</li></ul>`,
  check: { q: 'After OPTIONAL MATCH, movies without actors should show 0. Use…', opts: ['COUNT(*)', 'COUNT(a)'], a: 1, why: 'COUNT(*) would count the null row as 1.' } },

{ t: 'WITH – chaining query parts', min: 4, html: `
<div class="tldr">WITH is like RETURN in the middle: it passes on only the listed variables, can aggregate, and lets you filter aggregates (like HAVING).</div>
${C('cypher', `// actors in movies with above-average number of actors
MATCH (m:MOVIE)
WITH m, SIZE([q = (m)-[:PLAY]->(:ACTOR) | q]) AS actors
WITH AVG(actors) AS average
MATCH (m:MOVIE)
  WHERE SIZE([p = (m)-[:PLAY]->(:ACTOR) | p]) > average
MATCH (m)-[:PLAY]->(a:ACTOR)
RETURN DISTINCT a.name;

// HAVING-like
MATCH (m:MOVIE)-[:PLAY]->(a:ACTOR)
WITH a, COUNT(m) AS n WHERE n >= 2
RETURN a.name, n;

// airports reachable from da with ≤ 5 flights, as one string
MATCH (s:AIRPORT {code: 'da'})-[:DIRECT *..5]->(c:AIRPORT) WHERE s <> c
WITH COLLECT(DISTINCT c) AS n
RETURN REDUCE(res = '', x IN n | res + x.code + ', ');`)}
<div class="trap">After <code>WITH AVG(actors) AS average</code>, the variable <code>m</code> is gone — that's why <code>MATCH (m…)</code> starts fresh.</div>`,
  check: { q: 'After "WITH a, COUNT(m) AS n", which variables exist?', opts: ['a, m, n', 'a, n', 'only n'], a: 1, why: 'Only what WITH projects survives.' } },

{ t: 'Lists, comprehensions & handy functions', min: 4, html: `
<div class="tldr">[x IN list WHERE cond | expr] · pattern comprehension [(a)-->(b) WHERE … | b.x] · slices are [from..to) (upper bound exclusive).</div>
${C('cypher', `m.genres            m["genres"]           // static vs dynamic property lookup
m.genres[0]   m.genres[-1]                  // first / last
range(1, 5)            // [1,2,3,4,5]   (both ends inclusive)
range(1, 5)[2..4]      // [3,4]         (lower incl., upper excl.)
[i IN range(1, 5) WHERE i % 2 = 0 | i * 10]   // [20, 40]
[(m:MOVIE)-[:PLAY]->(a:ACTOR) WHERE m.year >= 2005 AND a.name = "Jiří Macháček" | m.title]
reduce(acc = 0, r IN relationships(p) | acc + r.price)
nodes(p)   relationships(p)   length(p)   size(list)   shortestPath((a)-[*]-(b))`)}
<div class="fix">PDF writes <code>ranges(1, 5)</code> — the function is <code>range(1, 5)</code>.</div>`,
  check: { q: '[10,20,30,40,50][1..3] = ?', opts: ['[10,20,30]', '[20,30]', '[20,30,40]'], a: 1, why: 'Index 1 inclusive, 3 exclusive → elements 1 and 2.' } },

{ t: 'Writing data (good to know)', min: 2, html: `
<div class="tldr">CREATE always creates; MERGE = match-or-create; SET/REMOVE change properties; DETACH DELETE removes a node with its relationships.</div>
${C('cypher', `CREATE (m:MOVIE {id: "kolja", title: "Kolja", year: 1996})
MATCH (m:MOVIE {id: "kolja"}), (a:ACTOR {name: "Zdenek Sverak"})
CREATE (m)-[:PLAY]->(a)
MERGE (a:ACTOR {name: "Ivan Trojan"})
MATCH (m:MOVIE {id: "kolja"}) SET m.rating = 87, m:AWARDED
MATCH (m:MOVIE {id: "kolja"}) DETACH DELETE m`)}` }
];

LESSONS.xml = [
{ t: 'XML data model & document order', min: 2, html: `
<div class="tldr">A tree of nodes: document, element, attribute, text (+ comments, PIs). Document order = order of start tags in the file.</div>
<p>In the flights file: <code>&lt;airport&gt;</code> (root element) → <code>&lt;lines&gt;</code> → <code>&lt;line number="EK140"&gt;</code> → <code>&lt;airline&gt;</code> text "Emirates Airlines"… and <code>&lt;flights&gt;</code> → <code>&lt;flight date="…"&gt;</code> → <code>&lt;line&gt;EK140&lt;/line&gt;</code> (a reference to a line!), <code>&lt;aircraft …/&gt;</code>, <code>&lt;tickets&gt;</code>.</p>
<div class="trap">The element name <code>airport</code> is used twice: the ROOT element, and <code>departure/airport</code>, <code>arrival/airport</code>. So <code>//airport</code> returns the root too! Look at the data in the 🌲 sandbox.</div>`,
  check: { q: 'In this data, //airport/@code returns codes from…', opts: ['only the root', 'departure/arrival airport elements (root has no @code)', 'nothing'], a: 1, why: 'The root <airport> has no code attribute, so it contributes nothing.' } },

{ t: 'Anatomy of a path', min: 3, html: `
<div class="tldr">Path = steps separated by /. Each step = axis :: node-test [predicate]*. Leading / = start at document root.</div>
${C('xml', `/child::airport/child::lines/child::line/child::airline     (: full syntax :)
/airport/lines/line/airline                                (: abbreviated :)
//line/airline
//airline`)}
<p>Each step is evaluated for <b>every</b> node produced by the previous step; results are merged, deduplicated and returned in document order.</p>`,
  check: { q: 'In "/airport/lines/line", what is "lines"?', opts: ['an axis', 'a node test (element name) on the default child axis', 'a predicate'], a: 1, why: 'Axis omitted ⇒ child::.' } },

{ t: 'Axes', min: 3, html: `
<div class="tldr">Forward: self, child, descendant, descendant-or-self, following-sibling, following. Reverse: parent, ancestor, ancestor-or-self, preceding-sibling, preceding. Plus attribute.</div>
<table><tr><th>axis</th><th>what</th></tr>
<tr><td>child</td><td>direct children (default)</td></tr><tr><td>descendant(-or-self)</td><td>whole subtree (incl. me)</td></tr>
<tr><td>parent / ancestor(-or-self)</td><td>up one / all the way up</td></tr>
<tr><td>following-sibling / preceding-sibling</td><td>same parent, after/before me</td></tr>
<tr><td>following / preceding</td><td>everything after/before me in document order, <b>excluding</b> my descendants/ancestors</td></tr>
<tr><td>attribute</td><td>my attributes (@)</td></tr><tr><td>self</td><td>me (.)</td></tr></table>
<div class="tip">On reverse axes, position [1] is the <b>nearest</b> node (e.g. <code>ancestor::*[1]</code> = parent).</div>`,
  check: { q: 'Which axis gives all later nodes in the document, but not my own descendants?', opts: ['following-sibling', 'following', 'descendant'], a: 1, why: 'following = after my end tag, any level.' } },

{ t: 'Node tests & abbreviations', min: 3, html: `
<div class="tldr">name · * · text() · node().  @ = attribute:: · // = /descendant-or-self::node()/ · . = self::node() · .. = parent::node() · [n] = [position() = n]</div>
${C('xml', `//airport/text()                           (: text content :)
/descendant-or-self::airport/text()
//line/*/airport/text()                    (: * = any element :)
//line/*[name() = "departure" or name() = "arrival"]/airport/text()
data(//airport/@code)                      (: attribute values :)
data(//child::airport/attribute::code)`)}
<div class="trap"><code>*</code> on the attribute axis (<code>@*</code>) means all attributes; on child axis all elements — it never matches text nodes.</div>`,
  check: { q: '"//" expands to…', opts: ['/descendant::', '/descendant-or-self::node()/', '/child::*/'], a: 1, why: 'That is why //ticket[1] behaves "per parent" (next card).' } },

{ t: 'Predicates & position – the [last()] trap', min: 5, html: `
<div class="tldr">A predicate filters the nodes of ITS step, positions are counted per context node. To index the whole result, wrap in ( ).</div>
${C('xml', `/airport/flights/flight[3]/tickets/ticket[last()]       (: last ticket of the 3rd flight :)
/airport/flights/flight[position() = 3]/tickets/ticket[position() = last()]

(: INCORRECT – last ticket inside EACH <tickets> element :)
//ticket[last()]/text()

(: CORRECT – the very last ticket in the file :)
(//ticket)[last()]/text()
/descendant::ticket[last()]/text()
//ticket[not(following::ticket)]/text()`)}
<p>Multiple predicates = AND, applied left to right (positions renumber after each!):</p>
${C('xml', `/airport/flights/flight[@date = "2017-10-13"][aircraft/@registration = "A6-EOQ"]/line
/airport/flights/flight[@date = "2017-10-13" and aircraft/@registration = "A6-EOQ"]/line`)}
<div class="tip">Path existence test: <code>//flight[aircraft]</code> = flights having an aircraft child. <code>not(aircraft)</code> = without.</div>`,
  check: { q: '//ticket[1] returns…', opts: ['the first ticket in the document', 'the first ticket of each <tickets> element'], a: 1, why: '// = descendant-or-self::node()/child::ticket[1] → per parent.' } },

{ t: 'General vs value comparisons (existential!)', min: 5, html: `
<div class="tldr">=, !=, &lt; … compare SEQUENCES: true if SOME pair matches. eq, ne, lt … need single values. So "!=" is not "not =".</div>
${C('xml', `(1, 0) = (1, 0)    (: true :)
(1, 0) != (1, 0)   (: ALSO true – 1 != 0 :)
//flight[.//@class = ("F", "C")]          (: has an F or a C ticket :)

(: INCORRECT – true if ANY ticket is not F and any ticket is not C :)
//flight[.//ticket][.//@class != "F" and .//@class != "C"]
(: CORRECT – no ticket is F or C :)
//flight[.//ticket][not(.//@class = "F" or .//@class = "C")]`)}
<ul><li>Value comparison <code>eq ne lt le gt ge</code>: both operands must be singletons; empty operand → empty result; longer sequence → <b>error</b>.</li>
<li>Node comparison: <code>is</code> (same node), <code>&lt;&lt;</code> / <code>&gt;&gt;</code> (before/after in document order).</li></ul>
<div class="trap"><code>//flight[//@class = "F"]</code> – the <code>//</code> inside the predicate starts at the DOCUMENT ROOT, so every flight passes. Use <code>.//</code>.</div>
<div class="trap"><code>count(.//ticket/@class = "F")</code> counts a single boolean → always 1. Write <code>count(.//ticket[@class = "F"])</code>.</div>`,
  check: { q: 'Flights without any F ticket (and ≥1 ticket):', opts: ['//flight[.//ticket][.//@class != "F"]', '//flight[.//ticket][not(.//@class = "F")]'], a: 1, why: '!= is existential – a flight with tickets Y and F passes option 1.' } },

{ t: 'Functions you need', min: 3, html: `
<div class="tldr">count, sum, avg, min, max, distinct-values, data, string-join, not, exists, empty, name, contains, starts-with, last, position.</div>
${C('xml', `distinct-values(//ticket/@class)                     (: Y F C :)
//line[duration > avg(//line/duration)]              (: above-average lines :)
count(//flight[@date >= "2017-10-18" and not(aircraft)]/line)
string-join(//flight[1]/tickets/ticket/text(), ", ")
count(//flight[@date = "2017-10-18"][line = //line[arrival/airport/@country = "DEU"]/@number])`)}
<div class="tip">The last one is a <b>join</b>: <code>line = //line[…]/@number</code> is a general comparison – true if the flight's line equals ANY of the numbers. This idiom appears all over the cvičení.</div>
<div class="tip">Date strings in ISO format compare correctly as strings: <code>@date &gt;= "2017-10-18"</code>.</div>`,
  check: { q: 'Number of lines flying to Germany is…', opts: ['count(//line[arrival/airport/@country="DEU"])', 'count(//line/arrival/airport/@country="DEU")'], a: 0, why: 'Second one counts one boolean value.' } },

{ t: 'XQuery FLWOR', min: 4, html: `
<div class="tldr">for (iterate) · let (bind whole sequence) · where (filter) · order by · return. Any XPath is already a valid XQuery.</div>
${C('xml', `let $a := //line[arrival/airport/@country = "DEU"]/@number
for $f in //flight
where ($f/@date = "2017-10-18") and ($f/line = $a)
order by $f/@date descending
return $f`)}
<ul><li><code>for $x in S</code> → one iteration per item. <code>let $x := S</code> → one binding of the whole sequence.</li>
<li>Several <code>for</code>s = nested loops (cartesian product); several keys in <code>order by</code> separated by commas, each with <code>ascending|descending</code>.</li>
<li>Quantified: <code>some $x in S satisfies C</code>, <code>every $x in S satisfies C</code>.</li>
<li>Conditional: <code>if (C) then A else B</code> — <code>else</code> is mandatory (use <code>()</code> for nothing).</li></ul>
${C('xml', `for $a in distinct-values(//airline)
let $n := //line[airline = $a]/@number
where every $f in //flight[line = $n] satisfies $f/aircraft
return $a`)}`,
  check: { q: 'let $x := (1,2,3) return count($x) gives…', opts: ['1 1 1', '3'], a: 1, why: 'let binds the whole sequence once.' } },

{ t: 'Constructors (direct vs computed)', min: 5, html: `
<div class="tldr">Direct = write XML literally, embed queries in { }. Computed = element name { … }, attribute name { … }, text { … } (names can be dynamic).</div>
${C('xml', `for $n in /airport/lines/line
where $n/duration > 60
return
  <line origin="{ $n/departure/airport/@code }" destination="{ $n/arrival/airport/@code }">
    <code>{ data($n/@number) }</code>
    <departure>{ data($n/departure/time) }</departure>
    <arrival>{ data($n/arrival/time) }</arrival>
  </line>

(: computed :)
element line {
  attribute origin { $n/departure/airport/@code },
  attribute destination { $n/arrival/airport/@code },
  element code { data($n/@number) },
  element departure { data($n/departure/time) },
  element arrival { data($n/arrival/time) }
}`)}
<div class="trap"><code>&lt;code&gt;{ $n/@number }&lt;/code&gt;</code> — an attribute NODE in element content becomes an attribute of &lt;code&gt;, not its text! <code>&lt;departure&gt;{ $n/departure/time }&lt;/departure&gt;</code> copies the whole &lt;time&gt; element. Use <code>data()</code> or <code>/text()</code>.</div>
<div class="tip">Inside an attribute value template <code>"{ … }"</code> values are atomised automatically, so <code>@code</code> without data() is fine there.</div>`,
  check: { q: '<x>{ $f/@date }</x> produces…', opts: ['<x>2017-10-12</x>', '<x date="2017-10-12"/>'], a: 1, why: 'Attribute nodes in content are attached to the constructed element.' } }
];

/* ===================== PRACTICE TASKS ===================== */
const PRACTICE = {};
PRACTICE.sql = [
 { q: 'Statistics (cvičení Úkol 1): BLOCKSIZE 4 kB. EMP: RowAvg 60 B, n=30 000, index on EMPNO b<sub>I</sub>=150, f<sub>I</sub>=100. DEPT: RowAvg 100 B, n=100, index on DEPTNO f<sub>I</sub>=100. Compute b<sub>EMP</sub>, p<sub>EMP</sub>, I(EMP,EMPNO), b<sub>DEPT</sub>, p<sub>DEPT</sub>, I(DEPT,DEPTNO).', d: 'easy',
   hint: 'b = ⌊4096/RowAvg⌋, p = ⌈n/b⌉, I = ⌈log n / log f⌉', sol: `b<sub>EMP</sub> ≈ 60 (4096/60 = 68, teacher rounds down for block overhead) · p<sub>EMP</sub> = 30 000/60 = <b>500</b> · I(EMP,EMPNO) = ⌈4.48/2⌉ = <b>3</b> · b<sub>DEPT</sub> = <b>40</b> · p<sub>DEPT</sub> = ⌈100/40⌉ = <b>3</b> · I(DEPT,DEPTNO) = log100/log100 = <b>1</b>` },
 { q: '<code>SELECT * FROM EMP WHERE EMPNO = 745</code> — cost without and with the index.', d: 'easy', hint: 'Worst case scan vs tree walk + 1', sol: 'Without index: p<sub>EMP</sub> = <b>500</b> (worst case; average 250). With index: I + 1 = 3 + 1 = <b>4</b>.' },
 { q: '<code>SELECT * FROM EMP WHERE EMPNO &gt; 150</code> (EMPNO 1..30 000, uniform) — no index / unclustered index / clustered index.', d: 'medium', hint: 'k = 29 850 rows. Leaves: k/b_I. Data: k (unclustered) or k/b_R (clustered).', sol: 'No index: <b>500</b>. Unclustered: 3 + 29 850/150 + 29 850 = 3 + 199 + 29 850 = <b>30 052</b>. Clustered: 3 + 199 + 29 850/60 ≈ 3 + 199 + 498 ≈ <b>700</b>. → full scan wins.' },
 { q: '<code>SELECT * FROM EMP WHERE EMPNO &lt; 151</code> — no index / unclustered / clustered.', d: 'medium', hint: 'k = 150 rows', sol: 'No index: <b>500</b>. Unclustered: 3 + 150/150 + 150 = <b>154</b> (teacher: 153). Clustered: 3 + 1 + ⌈150/60⌉ = <b>7</b>.' },
 { q: '<code>SELECT * FROM DEPT D, EMP E WHERE D.DEPTNO = E.DEPTNO</code> using nested loops for M = 3, M = 4, M ≥ 5.', d: 'medium', hint: 'DEPT (3 pages) outer. p_R + ⌈p_R/(M−2)⌉·p_S', sol: 'M=3: 3 + 3·500 = <b>1503</b> (1501 with zig-zag). M=4: 3 + ⌈3/2⌉·500 = <b>1003</b>. M≥5: 3 + 1·500 = <b>503</b>.' },
 { q: 'EMP is an index-organised table (IOT) by EMPNO. Cost of <code>WHERE EMPNO = 1546</code>?', d: 'easy', hint: 'Where does the row live?', sol: 'I(EMP,EMPNO) = <b>3</b> – the row is in the leaf.' },
 { q: 'EMP and DEPT stored in an index cluster X with key DEPTNO (100 keys, I(X,DEPTNO) = 1, b<sub>X</sub> ≈ 60). Costs of (a) the join with <code>D.DEPTNO = 30</code>, (b) <code>EMP WHERE EMPNO = 1745</code>, (c) <code>EMP WHERE DEPTNO = 30</code>.', d: 'medium', hint: '300 EMP rows per key', sol: '(a) 1 + 300/60 = <b>6</b> (join is free). (b) separate PK index: 3 + 1 = <b>4</b>. (c) same as (a): <b>6</b>.' },
 { q: 'EMP not clustered; non-unique index on EMP.DEPTNO (b<sub>I</sub>=150, f<sub>I</sub>=100, V=100). Cost of <code>SELECT * FROM EMP WHERE DEPTNO = 30</code>? Is the index worth it?', d: 'medium', hint: 'I = ⌈log 300/log 100⌉. Leaves: 300/150 − 1 extra. Then 1 I/O per row (worst case).', sol: '2 + (300/150 − 1) + 300 ≈ <b>303</b> &lt; 500 → yes, but barely: low selectivity.' },
 { q: 'Sailors/Reserves Q1 — compute plan P1 (NL join first, M=3) and plan P2 (push selections, merge join with M=5). Reserves 1000 pages, Sailors 500 pages, 100 boats, rating 1..10.', d: 'hard', hint: 'P2: scan R + write T1 (10), scan S + write T2 (250); sort T1 (2 passes), T2 (4 passes), merge read.', sol: 'P1: 1000 + 1000·500 = <b>501 000</b>. P2: selections 1000+10+500+250 = 1760; sort T1 2·2·10 = 40, sort T2 2·4·250 = 2000, merge 10+250 = 260 → 2300; total <b>4060</b>.' },
 { q: 'Same Q1 – plan P3: selections pushed, but nested loops with M=5 instead of merge join.', d: 'medium', hint: 'T1 (10 pages) outer with 3 buffer pages', sol: '10 + ⌈10/3⌉·250 = 10 + 4·250 = 1010; total 1760 + 1010 = <b>2770</b>.' },
 { q: 'Improvise: <code>SELECT A FROM R UNION SELECT A FROM S</code>, p<sub>R</sub>=200, p<sub>S</sub>=100, M=11, no indexes. Estimate.', d: 'hard', hint: 'UNION removes duplicates → sort.', sol: 'One option: read both (300), write the projected concatenation T (≤300), sort T: runs ⌈300/11⌉ = 28, passes 1 + ⌈log<sub>10</sub>28⌉ = 3 → 2·3·300 = 1800, final pass eliminates duplicates on the fly. ≈ 300 + 300 + 1800 = <b>~2400</b> (less if you sort R and S separately and merge, or if the last write is skipped). Any reasoned estimate earns points.' },
 { q: 'Sort a 1 000-page relation with M = 11. Number of passes and cost? What with M = 101?', d: 'medium', hint: 'runs₀ = ⌈p/M⌉, fan-in M−1', sol: 'M=11: 91 runs → 10 → 1 : passes = 1 + 2 = 3 → 2·3·1000 = <b>6000</b>. M=101: 10 runs → 1 : 2 passes → <b>4000</b>.' }
];

PRACTICE.mongo = [
 { q: 'Zoo: List animal names and species (no _id).', d: 'easy', sol: C('mongo', `db.animal.find({}, { _id: 0, name: 1, species: 1 })`) },
 { q: 'Zoo: Find animals from Asia which are endangered.', d: 'easy', sol: C('mongo', `db.animal.find({ origin: "Asia", is_endangered: true })`) },
 { q: 'Zoo: Find the e-mail of employee Johnson Alice.', d: 'easy', hint: 'name is an embedded document', sol: C('mongo', `db.employee.find({ "name.last": "Johnson", "name.first": "Alice" }, { _id: 0, email: 1 })
// INCORRECT: { name: { last: "Johnson", first: "Alice" } }  – exact, order-sensitive`) },
 { q: 'Zoo: Enclosures with capacity between 3 and 10, without _id, biggest first.', d: 'easy', sol: C('mongo', `db.enclosure.find({ capacity: { $gte: 3, $lte: 10 } }, { _id: 0 }).sort({ capacity: -1 })`) },
 { q: 'Zoo: Find all sloths.', d: 'easy', hint: '$regex', sol: C('mongo', `db.animal.find({ species: { $regex: /sloth/ } })`) },
 { q: 'Zoo: Animals that eat leaves OR eggs (two ways).', d: 'easy', sol: C('mongo', `db.animal.find({ food: { $in: ["leaves", "eggs"] } })
db.animal.find({ $or: [ { food: "leaves" }, { food: "eggs" } ] })`) },
 { q: 'Zoo: Animals that eat leaves AND eggs (two ways). Why is <code>{food:"eggs", food:"leaves"}</code> wrong?', d: 'easy', sol: C('mongo', `db.animal.find({ food: { $all: ["leaves", "eggs"] } })
db.animal.find({ $and: [ { food: "leaves" }, { food: "eggs" } ] })
// INCORRECT: duplicate key – JS keeps only the last one`) },
 { q: 'Zoo: Animals born in December – return name, species, birthday.', d: 'medium', hint: '$month inside $expr', sol: C('mongo', `db.animal.find({ $expr: { $eq: [ { $month: "$birthday" }, 12 ] } },
                { _id: 0, name: 1, species: 1, birthday: 1 })`) },
 { q: 'Zoo: Animals that have no sex specified.', d: 'easy', sol: C('mongo', `db.animal.find({ sex: { $exists: false } })`) },
 { q: 'Zoo: First two foods of every animal (with name).', d: 'easy', sol: C('mongo', `db.animal.find({}, { _id: 0, animal_id: 1, name: 1, food: { $slice: [0, 2] } })
db.animal.find({}, { _id: 0, animal_id: 1, name: 1, food: { $slice: ["$food", 0, 2] } })   // aggregation $slice`) },
 { q: 'Zoo: Animals eating any kind of "leaves" – return name and the first matching food element.', d: 'medium', hint: 'positional $', sol: C('mongo', `db.animal.find({ food: { $regex: /leaves/ } }, { _id: 0, name: 1, "food.$": 1 })`) },
 { q: 'Zoo: Animals fed by employee 1 with larvae.', d: 'medium', hint: 'same array element!', sol: C('mongo', `db.animal.find({ feedings: { $elemMatch: { employee_id: 1, food: "larvae" } } },
                { _id: 0, name: 1, feedings: 1 })
// INCORRECT: { "feedings.employee_id": 1, "feedings.food": "larvae" }  → also returns Oskar`) },
 { q: 'Zoo: Animals fed on 2024-08-17.', d: 'hard', hint: '$unwind + $dateToString', sol: C('mongo', `db.animal.aggregate([
  { $unwind: "$feedings" },
  { $match: { $expr: { $eq: [ { $dateToString: { format: "%Y-%m-%d", date: "$feedings.timestamp" } }, "2024-08-17" ] } } }
])`) },
 { q: 'Zoo: For each animal return name, species, enclosure id, enclosure type and capacity.', d: 'hard', hint: '$lookup', sol: C('mongo', `db.animal.aggregate([
  { $lookup: { from: "enclosure", localField: "enclosure_id", foreignField: "enclosure_id", as: "enclosure" } },
  { $project: { _id: 0, name: 1, species: 1, enclosure_id: 1,
                enclosure_type: "$enclosure.enclosure_type", capacity: "$enclosure.capacity" } }
])`) },
 { q: 'Zoo: Who fed whom – animal name, employee name, date, food.', d: 'hard', sol: C('mongo', `db.animal.aggregate([
  { $unwind: "$feedings" },
  { $lookup: { from: "employee", localField: "feedings.employee_id", foreignField: "employee_id", as: "employee" } },
  { $project: { _id: 0, animal_name: "$name", employee_name: "$employee.name",
                date: { $dateToString: { format: "%Y-%m-%d", date: "$feedings.timestamp" } },
                food: "$feedings.food" } }
])`) },
 { q: 'NEW (Zoo): Count animals per origin, most first.', d: 'medium', sol: C('mongo', `db.animal.aggregate([
  { $group: { _id: "$origin", count: { $sum: 1 } } },
  { $sort: { count: -1 } }
])`) },
 { q: 'NEW (Zoo): Add "bamboo" to Speedy junior\'s food only if it is not there yet; then remove his LAST food.', d: 'medium', sol: C('mongo', `db.animal.updateOne({ name: "Speedy junior" }, { $addToSet: { food: "bamboo" } })
db.animal.updateOne({ name: "Speedy junior" }, { $pop: { food: 1 } })     // 1 = last, -1 = first`) },
 { q: 'NEW (Zoo): Increase capacity of all Barrier enclosures by 2 and rename is_endangered → endangered everywhere.', d: 'easy', sol: C('mongo', `db.enclosure.updateMany({ enclosure_type: "Barrier" }, { $inc: { capacity: 2 } })
db.animal.updateMany({}, { $rename: { is_endangered: "endangered" } })`) },
 { q: 'Movies: Actors born in 1966 with first name Jiri.', d: 'easy', sol: C('mongo', `db.actors.find({ year: 1966, "name.first": "Jiri" })`) },
 { q: 'Movies: Actors named Jiri who played in medvidek – names only.', d: 'easy', sol: C('mongo', `db.actors.find({ "name.first": "Jiri", movies: "medvidek" }, { name: 1, _id: 0 })`) },
 { q: 'Movies: Movies from 2000–2005 that have a director; ids only; by rating desc, then year asc.', d: 'medium', sol: C('mongo', `db.movies.find({ year: { $gte: 2000, $lte: 2005 }, director: { $exists: 1 } }, { _id: 1 })
  .sort({ rating: -1, year: 1 })`) },
 { q: 'Movies: Actors who starred in BOTH samotari and medvidek (2 ways).', d: 'easy', sol: C('mongo', `db.actors.find({ movies: { $all: ["medvidek", "samotari"] } }, { _id: 1 })
db.actors.find({ $and: [ { movies: "medvidek" }, { movies: "samotari" } ] }, { _id: 1 })`) },
 { q: 'Movies: Movies with Czech title "Vratne lahve" (title is either a string or {cs, en}). Return title only.', d: 'medium', sol: C('mongo', `db.movies.find({ $or: [ { title: "Vratne lahve" }, { "title.cs": "Vratne lahve" } ] }, { title: 1, _id: 0 })`) },
 { q: 'Movies: Actors whose movies field is an array; return id and 2nd + 3rd movie.', d: 'hard', sol: C('mongo', `db.actors.find({ $or: [ { movies: { $size: 0 } }, { "movies.0": { $exists: 1 } } ] },
               { _id: 1, movies: { $slice: [1, 2] } })`) },
 { q: 'Movies: Movies where an actor with id ending "ova" played; return id + the first such actor.', d: 'medium', sol: C('mongo', `db.movies.find({ actors: { $regex: /ova$/ } }, { "actors.$": 1 })`) },
 { q: 'Movies: Movies with a Czech Lion award from 2005; return id + all awards. Why not dot notation?', d: 'medium', sol: C('mongo', `db.movies.find({ awards: { $elemMatch: { type: "Czech Lion", year: 2005 } } }, { _id: 1, awards: 1 })
// { "awards.type": "Czech Lion", "awards.year": 2005 } would also return pupendo
// (Czech Lion 2004 + Audience award 2005)`) },
 { q: 'Movies: Comedies that are also dramas, OR rating ≥ 80. ids only.', d: 'easy', sol: C('mongo', `db.movies.find({ $or: [ { genres: { $all: ["comedy", "drama"] } }, { rating: { $gte: 80 } } ] }, { _id: 1 })`) }
];

PRACTICE.cypher = [
 { q: 'Airports: find the airport with code "sf".', d: 'easy', sol: C('cypher', `MATCH (s {code: 'sf'}) RETURN s;
MATCH (s:AIRPORT) WHERE s.code = 'sf' RETURN s;`) },
 { q: 'Airports: direct flights from San Francisco.', d: 'easy', sol: C('cypher', `MATCH (s {code: 'sf'})-[:DIRECT]->(d) RETURN s, d;`) },
 { q: 'Airports: routes from sf with at most 4 transfers – print them as lists of codes.', d: 'medium', sol: C('cypher', `MATCH path = (s {code: 'sf'})-[:DIRECT*1..5]->(d)
RETURN [x IN nodes(path) | x.code];`) },
 { q: 'Airports: sf → ny with at most 4 transfers, show path and total price; only the 3 cheapest.', d: 'medium', sol: C('cypher', `MATCH path = (s {code: 'sf'})-[:DIRECT*1..5]->(d {code: 'ny'})
RETURN [x IN nodes(path) | x.code] AS total_path,
       reduce(acc = 0, x IN relationships(path) | acc + x.price) AS total_price
ORDER BY total_price
LIMIT 3;`) },
 { q: 'Airports: codes of all airports reachable from da (≤5 flights), as one comma-separated string.', d: 'hard', sol: C('cypher', `MATCH (s:AIRPORT {code: 'da'})-[:DIRECT *..5]->(c:AIRPORT)
WHERE s <> c
WITH COLLECT(DISTINCT c) AS n
RETURN REDUCE(res = '', x IN n | res + x.code + ', ');`) },
 { q: 'Movies: movie with id medvidek – return node and title (2 ways).', d: 'easy', sol: C('cypher', `MATCH (m:MOVIE {id: "medvidek"}) RETURN m, m.title;
MATCH (m:MOVIE) WHERE m.id = "medvidek" RETURN m, m.title;`) },
 { q: 'Movies: actors born 1965 or later; names + years, by year desc then name asc.', d: 'easy', sol: C('cypher', `MATCH (a:ACTOR) WHERE a.year >= 1965
RETURN a.name, a.year ORDER BY a.year DESC, a.name ASC;`) },
 { q: 'Movies: titles of movies in which Jiri Machacek played.', d: 'easy', sol: C('cypher', `MATCH (n:MOVIE)-[:PLAY]->(:ACTOR {name: "Jiri Machacek"}) RETURN n.title;`) },
 { q: 'Movies: movies where at least one actor played (give 3 approaches).', d: 'medium', sol: C('cypher', `MATCH (m:MOVIE)-[:PLAY]->(:ACTOR) RETURN DISTINCT m;
MATCH (m:MOVIE) WHERE EXISTS { (m)-[:PLAY]->(:ACTOR) } RETURN m;
MATCH (m:MOVIE) WHERE (m)-[:PLAY]->(:ACTOR) RETURN m;`) },
 { q: 'Movies: actors who played with Ivan Trojan.', d: 'medium', sol: C('cypher', `MATCH (s:ACTOR {name: "Ivan Trojan"})<-[:PLAY]-(m:MOVIE)-[:PLAY]->(a:ACTOR)
RETURN DISTINCT a;
// or two MATCH clauses + WHERE a <> s`) },
 { q: 'Movies: all friends of Ivan Trojan incl. friends of friends etc. (KNOW relationships). Names.', d: 'medium', sol: C('cypher', `MATCH (s:ACTOR {name: "Ivan Trojan"})-[:KNOW *]-(a:ACTOR)
WHERE s <> a
RETURN DISTINCT a.name;`) },
 { q: 'Movies: pairs (movie title, actor name), including movies without actors.', d: 'easy', sol: C('cypher', `MATCH (m:MOVIE)
OPTIONAL MATCH (m)-[:PLAY]->(a:ACTOR)
RETURN m.title, a.name;`) },
 { q: 'Movies: actors who played in movies with an above-average number of actors.', d: 'hard', sol: C('cypher', `MATCH (m:MOVIE)
WITH m, SIZE([q = (m)-[:PLAY]->(:ACTOR) | q]) AS actors
WITH AVG(actors) AS average
MATCH (m:MOVIE) WHERE SIZE([p = (m)-[:PLAY]->(:ACTOR) | p]) > average
MATCH (m)-[:PLAY]->(a:ACTOR)
RETURN DISTINCT a.name;`) },
 { q: 'NEW: number of actors per movie (0 for movies without actors), most first.', d: 'medium', sol: C('cypher', `MATCH (m:MOVIE)
OPTIONAL MATCH (m)-[:PLAY]->(a:ACTOR)
RETURN m.title, COUNT(a) AS actors
ORDER BY actors DESC;`) },
 { q: 'NEW: comedies (genres is a list property).', d: 'easy', sol: C('cypher', `MATCH (m:MOVIE) WHERE "comedy" IN m.genres RETURN m.title;
MATCH (m:MOVIE) WHERE ANY (g IN m.genres WHERE g = "comedy") RETURN m.title;`) },
 { q: 'NEW: actors who played in no movie.', d: 'easy', sol: C('cypher', `MATCH (a:ACTOR) WHERE NOT (a)<-[:PLAY]-(:MOVIE) RETURN a.name;
MATCH (a:ACTOR) WHERE NOT EXISTS { (a)<-[:PLAY]-(:MOVIE) } RETURN a.name;`) },
 { q: 'NEW: actors with at least 2 movies, with the list of their titles.', d: 'medium', sol: C('cypher', `MATCH (m:MOVIE)-[:PLAY]->(a:ACTOR)
WITH a, COLLECT(m.title) AS titles
WHERE SIZE(titles) >= 2
RETURN a.name, titles;`) },
 { q: 'Neo4j movie guide (Person-ACTED_IN->Movie): people born 1967, their movies, plus producers if any.', d: 'medium', sol: C('cypher', `MATCH (n:Person {born: 1967})-[:ACTED_IN]->(m:Movie)
OPTIONAL MATCH (m)<-[:PRODUCED]-(r)
RETURN n, m, r;`) }
];

PRACTICE.xml = [
 { q: 'XPath: names of all airline companies (whole airline elements) – 3 ways.', d: 'easy', sol: C('xml', `/airport/lines/line/airline
//line/airline
//airline`) },
 { q: 'XPath: full names of all airports (text content only).', d: 'easy', sol: C('xml', `//airport/text()
//line/*/airport/text()`) },
 { q: 'XPath: codes of all airports (values).', d: 'easy', sol: C('xml', `data(//airport/@code)`) },
 { q: 'XPath: the last ticket of the third flight.', d: 'easy', sol: C('xml', `/airport/flights/flight[3]/tickets/ticket[last()]`) },
 { q: 'XPath: distinct ticket classes.', d: 'easy', sol: C('xml', `distinct-values(//ticket/@class)`) },
 { q: 'XPath: flight numbers operated by A6-EOQ on 2017-10-13.', d: 'easy', sol: C('xml', `/airport/flights/flight[@date = "2017-10-13"][aircraft/@registration = "A6-EOQ"]/line`) },
 { q: 'XPath: flights with at least one F or C ticket (several ways). What is wrong with <code>//flight[//@class = "F"]</code>?', d: 'medium', sol: C('xml', `//flight[tickets/ticket/@class = "F" or tickets/ticket/@class = "C"]
//flight[.//@class = ("F", "C")]
//flight[tickets/ticket[@class = "F" or @class = "C"]]
(: INCORRECT: //flight[//@class = "F" or //@class = "C"]  – // starts at the root :)`) },
 { q: 'XPath: flights with ≥1 ticket but no F and no C ticket.', d: 'medium', sol: C('xml', `//flight[.//ticket][not(.//@class = "F" or .//@class = "C")]
(: INCORRECT: [.//@class != "F" and .//@class != "C"]  – existential != :)`) },
 { q: 'XPath: how many flights depart on 2017-10-18 or later and have no aircraft?', d: 'medium', sol: C('xml', `count(//flight[@date >= "2017-10-18" and not(aircraft)]/line)      (: = 3 :)`) },
 { q: 'XPath: lines with duration above the overall average.', d: 'easy', sol: C('xml', `//line[duration > avg(//line/duration)]       (: avg = 145 → EK140 only :)`) },
 { q: 'XPath: number of flights to Germany (DEU) on 2017-10-18.', d: 'medium', sol: C('xml', `count(//flight[@date = "2017-10-18"][line = //line[arrival/airport/@country = "DEU"]/@number])   (: = 2 :)`) },
 { q: 'XPath: passenger name on the very last ticket in the file.', d: 'medium', sol: C('xml', `(//ticket)[last()]/text()
/descendant::ticket[last()]/text()
//ticket[not(following::ticket)]/text()
(: INCORRECT: //ticket[last()]/text()  – last per <tickets> :)`) },
 { q: 'NEW XPath: numbers of Lufthansa lines.', d: 'easy', sol: C('xml', `data(//line[airline = "Lufthansa"]/@number)     (: LH1691 LH1397 :)`) },
 { q: 'NEW XPath: passengers seated in row 72.', d: 'easy', sol: C('xml', `//ticket[starts-with(@seat, "72")]/text()`) },
 { q: 'NEW XPath: flights with more than 2 tickets; total distance of all lines.', d: 'easy', sol: C('xml', `//flight[count(tickets/ticket) > 2]
sum(//line/distance)              (: 6232 :)`) },
 { q: 'XQuery: flights to Germany on 2017-10-18 using let + for + where.', d: 'medium', sol: C('xml', `let $a := //line[arrival/airport/@country = "DEU"]/@number
for $f in //flight
where ($f/@date = "2017-10-18") and ($f/line = $a)
return $f`) },
 { q: 'XQuery: lines longer than 60 min as &lt;line origin=".." destination=".."&gt;&lt;code/&gt;&lt;departure/&gt;&lt;arrival/&gt;&lt;/line&gt; – direct AND computed constructors.', d: 'hard', sol: C('xml', `for $n in /airport/lines/line
where $n/duration > 60
return
  <line origin="{ $n/departure/airport/@code }" destination="{ $n/arrival/airport/@code }">
    <code>{ data($n/@number) }</code>
    <departure>{ data($n/departure/time) }</departure>
    <arrival>{ data($n/arrival/time) }</arrival>
  </line>

for $n in /airport/lines/line[duration > 60]
return element line {
  attribute origin { $n/departure/airport/@code },
  attribute destination { $n/arrival/airport/@code },
  element code { data($n/@number) },
  element departure { data($n/departure/time) },
  element arrival { data($n/arrival/time) }
}`) },
 { q: 'XQuery: airline companies whose ALL flights have an aircraft assigned.', d: 'hard', sol: C('xml', `for $a in distinct-values(//airline)
let $n := //line[airline = $a]/@number
where every $f in //flight[line = $n] satisfies $f/aircraft
return $a

(: or :) where count(//flight[line = $n]) = count(//flight[line = $n][aircraft])`) },
 { q: 'XQuery: XHTML table of flights from PRG (Date, Time, Number, Aircraft or &lt;i&gt;Unknown&lt;/i&gt;), by date desc, time asc.', d: 'hard', sol: C('xml', `<table>
  <tr><th>Date</th><th>Time</th><th>Number</th><th>Aircraft</th></tr>
  {
    let $n := //line[departure/airport/@code = "PRG"]/@number
    for $f in //flight[line = $n]
    let $t := //line[@number = $f/line]/departure/time/text()
    order by $f/@date descending, $t ascending
    return
      <tr>
        <td>{ data($f/@date) }</td>
        <td>{ $t }</td>
        <td>{ $f/line/text() }</td>
        <td>{ if ($f/aircraft) then data($f/aircraft/@registration) else <i>Unknown</i> }</td>
      </tr>
  }
</table>`) },
 { q: 'XQuery: passengers of EK140 flights having at least the average number of sold tickets (over all EK140 flights): &lt;passengers date=".." tickets=".."&gt;comma list&lt;/passengers&gt;.', d: 'hard', sol: C('xml', `let $c := for $f in //flight[line = "EK140"] return count($f/tickets/ticket)
let $a := avg($c)
for $f in //flight[line = "EK140"]
where count($f/tickets/ticket) >= $a
return
  <passengers date="{ $f/@date }" tickets="{ count($f/tickets/ticket) }">
    { string-join($f/tickets/ticket/text(), ", ") }
  </passengers>`) },
 { q: 'NEW XQuery: for each airline, an element &lt;airline name=".." lines=".."/&gt;.', d: 'medium', sol: C('xml', `for $a in distinct-values(//airline)
return <airline name="{ $a }" lines="{ count(//line[airline = $a]) }"/>`) },
 { q: 'NEW XQuery: dates of flights where SOME ticket is first class (use a quantified expression).', d: 'medium', sol: C('xml', `for $f in //flight
where some $t in $f/tickets/ticket satisfies $t/@class = "F"
return data($f/@date)              (: 2017-10-13 2017-10-18 :)`) }
];

/* ===================== FLASHCARDS ===================== */
const FLASH = [
 ['sql', 'b<sub>R</sub> formula', '⌊BLOCKSIZE / ROWAVG⌋ (rows per page)'],
 ['sql', 'p<sub>R</sub> formula', '⌈n<sub>R</sub> / b<sub>R</sub>⌉'],
 ['sql', 'Index depth I(A,R)', '⌈ log(# non-null values of A) / log(f<sub>I</sub>) ⌉'],
 ['sql', 'Cost: equality on unique index, heap table', 'I(A,R) + 1'],
 ['sql', 'Cost: equality on IOT', 'I(A,R)'],
 ['sql', 'Cost: equality on non-unique index', 'I(A,R) + n<sub>R(A=x)</sub> (+ ⌈n<sub>x</sub>/b<sub>I</sub>⌉ − 1 extra leaves)'],
 ['sql', 'Cost: full scan, A unique / non-unique', 'p<sub>R</sub>/2 on average (p<sub>R</sub> worst) / p<sub>R</sub>'],
 ['sql', 'Range via unclustered index (k rows)', 'I + k/b<sub>I</sub> + k'],
 ['sql', 'Range via clustered index (k rows)', 'I + k/b<sub>I</sub> + k/b<sub>R</sub>'],
 ['sql', 'Index-only range query on half the keys', 'I(A,R) + p<sub>I</sub>/2'],
 ['sql', 'Nested loops, general M', 'p<sub>R</sub> + ⌈p<sub>R</sub>/(M−2)⌉ · p<sub>S</sub>   (R = smaller, outer)'],
 ['sql', 'Nested loops, M ≥ p<sub>R</sub> + 2', 'p<sub>R</sub> + p<sub>S</sub>'],
 ['sql', 'Memory pages in NL join', '1 output, 1 inner, M−2 outer'],
 ['sql', 'External sort: number of passes', '1 + ⌈log<sub>M−1</sub> ⌈p/M⌉⌉'],
 ['sql', 'External sort cost', '2 · passes · p  (−2M with priority queue)'],
 ['sql', 'Merge join with M ≥ √p<sub>S</sub>', '≈ 3(p<sub>R</sub> + p<sub>S</sub>)'],
 ['sql', 'Selectivity of A = x (uniform)', '1 / V(A,R)'],
 ['sql', 'Heuristic plan improvements', 'push selections & projections down, use indexes, smaller relation outer, consider clustering/materialisation'],
 ['mongo', 'find() arguments', 'find(query, projection)'],
 ['mongo', 'Query an embedded field', '"name.first": "Jiri" (dot notation in quotes)'],
 ['mongo', 'Array contains X', '{ arr: X }'],
 ['mongo', 'Array contains all of X, Y', '{ arr: { $all: [X, Y] } }'],
 ['mongo', 'One array element must satisfy several conditions', '$elemMatch'],
 ['mongo', 'Array has exactly n elements', '{ arr: { $size: n } }'],
 ['mongo', 'Field is (not) present', '{ f: { $exists: true/false } }'],
 ['mongo', '$slice: [1, 2]', 'skip 1, take 2 → 2nd and 3rd element'],
 ['mongo', 'Positional projection', '{ "arr.$": 1 } → first element matching the query'],
 ['mongo', 'Mixing 1 and 0 in projection', 'not allowed, except _id: 0'],
 ['mongo', '$pop: 1 / $pop: -1', 'remove LAST / remove FIRST element'],
 ['mongo', '$push vs $addToSet', '$addToSet ignores duplicates; both accept { $each: [...] }'],
 ['mongo', 'Use $month in find', 'wrap it: { $expr: { $eq: [ { $month: "$birthday" }, 12 ] } }'],
 ['mongo', '$lookup fields', 'from, localField, foreignField, as (result is an array)'],
 ['mongo', '$unwind', 'one output document per array element'],
 ['mongo', 'Count per group', '{ $group: { _id: "$key", n: { $sum: 1 } } }'],
 ['mongo', '$not restrictions', 'wraps exactly one operator expression, never top-level'],
 ['cypher', 'Variable length: *', '1 to ∞ hops'],
 ['cypher', 'Variable length: *..5', '1 to 5 hops'],
 ['cypher', '"at most 4 transfers"', '*1..5 (transfers = hops − 1)'],
 ['cypher', 'Relationship uniqueness', 'within one MATCH a relationship is used at most once per path; nodes may repeat'],
 ['cypher', 'Left outer join in Cypher', 'OPTIONAL MATCH'],
 ['cypher', 'HAVING equivalent', 'WITH x, COUNT(y) AS n WHERE n > ...'],
 ['cypher', 'Implicit GROUP BY', 'all non-aggregated RETURN/WITH columns'],
 ['cypher', 'List slice [2..4]', 'lower inclusive, upper exclusive'],
 ['cypher', 'List comprehension', '[x IN list WHERE cond | expr]'],
 ['cypher', 'Sum prices along a path', 'reduce(acc = 0, r IN relationships(p) | acc + r.price)'],
 ['cypher', '=~ operator', 'regex that must match the whole string'],
 ['cypher', 'Label list vs type list', ':A:B = both labels (AND); [:X|Y] = either type (OR)'],
 ['xml', '// means', '/descendant-or-self::node()/'],
 ['xml', '@ means', 'attribute::'],
 ['xml', '.. means', 'parent::node()'],
 ['xml', '[3] means', '[position() = 3]'],
 ['xml', 'Last ticket in the whole document', '(//ticket)[last()]  — NOT //ticket[last()]'],
 ['xml', 'General comparison semantics', 'existential: true if SOME pair of items satisfies it'],
 ['xml', 'Value comparisons', 'eq ne lt le gt ge — singletons only; empty → (), longer → error'],
 ['xml', 'Node comparisons', 'is, <<, >>'],
 ['xml', 'FLWOR', 'for, let, where, order by, return'],
 ['xml', 'for vs let', 'for iterates item by item; let binds the whole sequence once'],
 ['xml', 'Quantified expressions', 'some/every $x in S satisfies C'],
 ['xml', 'Direct vs computed constructor', '<a>{…}</a> vs element a {…} (dynamic names possible)'],
 ['xml', '<code>{ $n/@number }</code> inside element content', 'adds an ATTRIBUTE to the element → use data($n/@number)'],
 ['xml', 'Forward axes', 'self, child, descendant, descendant-or-self, following-sibling, following'],
 ['xml', 'Reverse axes', 'parent, ancestor, ancestor-or-self, preceding-sibling, preceding']
].map(([t, q, a]) => ({ t, q, a }));

/* ===================== QUIZ ===================== */
const QUIZ = [
 ['sql', 'n=40 000, ROWAVG=100 B, BLOCKSIZE=4096. p_R = ?', ['400', '1000', '976'], 1, 'b = ⌊4096/100⌋ = 40, p = 40 000/40 = 1000.'],
 ['sql', 'Which join order is better for nested loops?', ['larger relation outer', 'smaller relation outer', 'doesn\'t matter'], 1, 'Outer is read once; inner is read ⌈p_outer/(M−2)⌉ times.'],
 ['sql', 'Sorting 250 pages with M = 5 costs (no PQ)…', ['1000', '2000', '1500'], 1, '50 runs → 13 → 4 → 1: 4 passes · 2 · 250 = 2000.'],
 ['sql', 'Composite index on (A,B). Query only on B =. Usable as a normal index lookup?', ['Yes', 'No – B is not the leading column'], 1, 'Only a prefix of the key (A or A,B) supports a direct lookup; B alone needs a full index scan.'],
 ['sql', 'Clustered vs unclustered for EMPNO < 151 (150 rows, b_R=60)', ['7 vs 153', '153 vs 7', 'same'], 0, 'Clustered: 3+1+3≈7. Unclustered: 3+1+150.'],
 ['sql', 'What does "materialisation" cost on top of computing a result?', ['nothing', 'writing its pages (and reading them later)', 'a sort'], 1, 'Intermediate results written to disk cost their page count.'],
 ['mongo', '{tags: "a"} on doc {tags: ["a","b"]}', ['matches', 'no match'], 0, 'Equality on an array means "contains".'],
 ['mongo', '{tags: ["a"]} on doc {tags: ["a","b"]}', ['matches', 'no match'], 1, 'Whole-array equality must be exact.'],
 ['mongo', 'Projection {name: 1}. Is _id returned?', ['yes', 'no'], 0, '_id is included by default unless _id: 0.'],
 ['mongo', 'sort().limit() vs limit().sort() in find()', ['different results', 'same result – sort is applied first'], 1, 'Cursor modifiers are applied as sort → skip → limit.'],
 ['mongo', '{rating: {$not: {$gte: 80}}} returns movies with no rating field?', ['yes', 'no'], 0, '$not matches documents where the field is missing too.'],
 ['mongo', 'Which stage is MongoDB\'s join?', ['$unwind', '$lookup', '$group'], 1, ''],
 ['mongo', '{ $pop: { food: -1 } }', ['removes first element', 'removes last element'], 0, '-1 first, 1 last.'],
 ['mongo', '$in on array field movies: ["x","y"] with { movies: {$in: ["y","z"]} }', ['matches', 'no match'], 0, 'Array contains at least one listed value.'],
 ['cypher', 'MATCH (a)-[:KNOW*]-(b) — can b be a?', ['no, never', 'yes (path can return to start)'], 1, 'Undirected variable paths can loop back → WHERE a <> b.'],
 ['cypher', 'Which keeps movies without actors?', ['MATCH (m)-[:PLAY]->(a)', 'OPTIONAL MATCH (m)-[:PLAY]->(a)'], 1, ''],
 ['cypher', 'range(0,10)[3..5]', ['[3,4]', '[3,4,5]', '[2,3,4]'], 0, 'range(0,10) = [0..10]; indices 3,4.'],
 ['cypher', 'RETURN a.name, COUNT(m) groups by…', ['a.name', 'm', 'nothing'], 0, 'Non-aggregated columns are grouping keys.'],
 ['cypher', 'Where can you filter an aggregated value?', ['WHERE right after MATCH', 'WHERE after WITH', 'HAVING'], 1, 'Cypher has no HAVING – use WITH … WHERE.'],
 ['cypher', '"comedy" IN m.genres checks…', ['m.genres equals "comedy"', 'list m.genres contains "comedy"'], 1, ''],
 ['xml', '//flight[3] returns…', ['the 3rd flight in the document', 'every flight that is the 3rd flight child of its parent'], 1, 'Here both coincide (one <flights>), but semantics is per parent.'],
 ['xml', '(1,2) = (2,3)', ['true', 'false'], 0, 'Some pair (2,2) is equal.'],
 ['xml', '(1,2) eq 2', ['true', 'false', 'error'], 2, 'Value comparison needs singletons.'],
 ['xml', 'Result of count(//flight) on the course data', ['9', '6', '4'], 0, '9 flight elements.'],
 ['xml', 'Which returns attribute VALUES (strings)?', ['//airport/@code', 'data(//airport/@code)'], 1, 'Without data() you get attribute nodes.'],
 ['xml', 'In XQuery, if-then-else: is else optional?', ['yes', 'no'], 1, 'else is mandatory; use else ().']
].map(([t, q, opts, a, why]) => ({ t, q, opts, a, why }));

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

/* ===================== STUDY PLAN ===================== */
const PLAN = [
 { day: 'Day 1', items: ['SQL lesson cards 1–6 (stats & selections)', 'Stats calculator: do 3 random problems', 'SQL practice tasks 1–4'] },
 { day: 'Day 2', items: ['SQL lesson cards 7–12 (joins, sorting, plans)', 'SQL practice tasks 5–12', 'Random generator: 5 problems ≥ 80 %'] },
 { day: 'Day 3', items: ['MongoDB lesson cards', 'Run every Zoo task in the sandbox', 'Movies tasks in the sandbox'] },
 { day: 'Day 4', items: ['Cypher lesson cards', 'Path explorer: predict sf→ny paths', 'Cypher practice tasks'] },
 { day: 'Day 5', items: ['XPath/XQuery lesson cards', 'XPath sandbox: all 12 XPath tasks', 'XQuery tasks written on PAPER'] },
 { day: 'Day 6', items: ['Mock exam #1 (60 min, on paper)', 'Review every trap card (⚠️)', 'Flashcards: all decks until "known"'] },
 { day: 'Day 7', items: ['Mock exam #2', 'Print the cheat sheet + PDF notes (open book!)', 'Sleep 😴'] }
];
