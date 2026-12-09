/* ===================== Obsah (česky; odborné termíny používané v angličtině ponechány) ===================== */
const TOPICS = {
  sql:    { name: 'Vyhodnocování a optimalizace SQL', short: 'SQL cena', color: 'var(--sql)',    points: 9, icon: '🧮' },
  mongo:  { name: 'MongoDB (MQL)',                    short: 'MongoDB',  color: 'var(--mongo)',  points: 7, icon: '🍃' },
  cypher: { name: 'Neo4j / Cypher',                   short: 'Cypher',   color: 'var(--cypher)', points: 7, icon: '🕸️' },
  xml:    { name: 'XPath / XQuery',                   short: 'XPath/XQuery', color: 'var(--xml)', points: 7, icon: '🌲' }
};

const LESSONS = {};

LESSONS.sql = [
{ t: 'Co po tobě písemka chce', min: 2, html: `
<div class="tldr">9 bodů. Dostaneš statistiky tabulek → dopočítáš chybějící → odhadneš cenu (v I/O operacích se stránkami) dotazu nebo plánu → navrhneš alternativní plán.</div>
<p>Podle stránky cvičení vypadá SQL příklad takto:</p>
<ol><li><b>Dopočtěte chybějící charakteristiky</b> – b<sub>R</sub>, p<sub>R</sub>, I(A,R) …</li>
<li><b>Odhadněte cenu prováděcího plánu</b> – celého plánu nebo dílčího kroku (řazení, join…)</li>
<li><b>Navrhněte dva alternativní prováděcí plány</b> a odhadněte jejich cenu.</li></ol>
<div class="tip">Vyučující doslova píše: <i>„nebojte se improvizovat"</i>. Když se objeví operace, kterou jsme neprocvičovali (např. <code>UNION</code>), napiš, jak si výpočet představuješ, a dej odhad. Postup &gt; přesné číslo.</div>
<div class="tip">Cena = počet <b>I/O operací se stránkami (bloky)</b>, většinou jen <b>čtení</b>. Pokud mezivýsledek materializuješ, počítá se i jeho zápis.</div>`,
  check: { q: 'V čem měříme cenu?', opts: ['Počet zpracovaných řádků', 'Počet I/O operací se stránkami (bloky)', 'Milisekundy CPU'], a: 1, why: 'Vždy I/O se stránkami – disk čte celé bloky, ne řádky.' } },

{ t: 'Značení (naučit se těchhle 10 symbolů)', min: 3, html: `
<div class="tldr">n = řádky, b = řádků na stránku, p = stránky. Zbytek se týká indexů a paměti.</div>
<table><tr><th>Symbol</th><th>Význam</th><th>Pomůcka</th></tr>
<tr><td>n<sub>R</sub></td><td>počet n-tic (řádků) relace R</td><td><b>n</b>umber</td></tr>
<tr><td>b<sub>R</sub></td><td>blokovací faktor = řádků na stránku</td><td>řádků na <b>b</b>lok</td></tr>
<tr><td>p<sub>R</sub></td><td>počet stránek, které R zabírá</td><td><b>p</b>ages</td></tr>
<tr><td>V(A,R)</td><td>počet různých hodnot A v R (kardinalita)</td><td><b>V</b>alues</td></tr>
<tr><td>M</td><td>dostupná paměť ve stránkách</td><td><b>M</b>emory</td></tr>
<tr><td>BLOCKSIZE</td><td>velikost stránky (tady 4 kB = 4096 B)</td><td></td></tr>
<tr><td>ROWAVG</td><td>průměrná délka řádku v bajtech</td><td></td></tr>
<tr><td>b<sub>I</sub>(A,R)</td><td>kolik klíčů se vejde do <b>listu</b> indexu na A</td><td>kapacita listu</td></tr>
<tr><td>f<sub>I</sub>(A,R)</td><td>průměrný počet následníků vnitřního uzlu B+ stromu (faktor větvení)</td><td><b>f</b>an-out</td></tr>
<tr><td>I(A,R)</td><td>hloubka stromu indexu (počet úrovní)</td><td>výška <b>I</b>ndexu</td></tr></table>`,
  check: { q: 'b_R znamená…', opts: ['počet bloků R', 'kolik řádků se vejde do jednoho bloku', 'faktor větvení indexu'], a: 1, why: 'b = blokovací faktor = řádků na blok. Stránky jsou p_R, větvení je f_I.' } },

{ t: 'Dopočet chybějících statistik', min: 4, html: `
<div class="tldr">b<sub>R</sub> = ⌊BLOCKSIZE / ROWAVG⌋ · p<sub>R</sub> = ⌈n<sub>R</sub> / b<sub>R</sub>⌉ · I(A,R) = ⌈ log(počet ne-NULL hodnot) / log(f<sub>I</sub>) ⌉</div>
<p><b>Řešený příklad z cvičení</b> (EMP: n=30 000, ROWAVG=60 B; DEPT: n=100, ROWAVG=100 B; indexy f<sub>I</sub>=100, b<sub>I</sub>=150; BLOCKSIZE=4096):</p>
<table><tr><th>statistika</th><th>výpočet</th><th>výsledek</th></tr>
<tr><td>b<sub>EMP</sub></td><td>4096/60 = 68 → vyučující píše „cca 60" (režie hlavičky bloku)</td><td>~60</td></tr>
<tr><td>p<sub>EMP</sub></td><td>30 000 / 60</td><td>500</td></tr>
<tr><td>I(EMP,EMPNO)</td><td>log 30 000 / log 100 = 4,48/2 = 2,24 → zaokrouhlit <b>nahoru</b></td><td>3</td></tr>
<tr><td>b<sub>DEPT</sub></td><td>4096/100</td><td>40</td></tr>
<tr><td>p<sub>DEPT</sub></td><td>100/40 = 2,5 → nahoru</td><td>3</td></tr>
<tr><td>I(DEPT,DEPTNO)</td><td>log 100 / log 100</td><td>1</td></tr></table>
<div class="tip">Základ logaritmu je jedno (je to poměr). Ručně je nejsnazší log<sub>10</sub>: log 100 = 2, log 1000 = 3, log 30 000 ≈ 4,48.</div>
<div class="tip">Zaokrouhlování: stránky a hloubka stromu → <b>nahoru</b>. Řádky na blok → <b>dolů</b>. Napiš předpoklad – 68 i 60 jsou OK, když řekneš proč.</div>
<p>Pro kontrolu použij <b>🧮 kalkulačku statistik</b> v záložce Kalkulačky.</p>`,
  check: { q: 'n = 50 000 klíčů, f_I = 100. Hloubka indexu I = ?', opts: ['2', '3', '5'], a: 1, why: 'log 50 000 ≈ 4,7; 4,7/2 = 2,35 → nahoru na 3.' } },

{ t: 'Selekce A = x — 6 případů', min: 4, html: `
<div class="tldr">Přístup přes index = sestup stromem (I čtení) + načtení řádku (+1). Bez indexu = čtení celé tabulky.</div>
<table><tr><th>Situace</th><th>Cena</th><th>Proč</th></tr>
<tr><td>Bez indexu, A unikátní</td><td>p<sub>R</sub>/2 (průměr) · p<sub>R</sub> (nejhorší případ)</td><td>skončím, když najdu</td></tr>
<tr><td>Bez indexu, A neunikátní</td><td>p<sub>R</sub></td><td>musím projít vše</td></tr>
<tr><td>Unikátní index, heap tabulka</td><td>I(A,R) + 1</td><td>sestup stromem + 1 datový blok</td></tr>
<tr><td>Indexově organizovaná tabulka (IOT)</td><td>I(A,R)</td><td>řádek je přímo v listu</td></tr>
<tr><td>Neunikátní index</td><td>I(A,R) + n<sub>R(A=x)</sub>  (+ další listy ⌈n<sub>x</sub>/b<sub>I</sub>⌉−1)</td><td>nejhůř je každý řádek v jiném bloku</td></tr>
<tr><td>Složený index R[A,B], dotaz na A</td><td>I(R,(A,B)) + n<sub>R(A=x)</sub>/b<sub>I(A,B)</sub> − 1</td><td>průchod listy podle prefixu klíče</td></tr>
<tr><td>Složený index R[A,B], A unikátní</td><td>I(R,(A,B))</td><td></td></tr></table>
<p>Čísla z cvičení: <code>SELECT * FROM EMP WHERE EMPNO = 745</code> → bez indexu 500 (nejhorší případ), s indexem 3 + 1 = <b>4</b>. <code>DEPT WHERE DEPTNO=40</code> → 3 vs 1 + 1 = <b>2</b>.</p>`,
  check: { q: 'Unikátní index s I = 3 nad heap tabulkou. Cena WHERE pk = 5?', opts: ['3', '4', '3 + p_R'], a: 1, why: '3 úrovně stromu + 1 datový blok = 4. (U IOT by to bylo 3.)' } },

{ t: 'Neunikátní index – kdy index prohrává', min: 3, html: `
<div class="tldr">Nízká selektivita (hodně řádků na hodnotu) ⇒ index může být horší než full scan.</div>
<p>Nad EMP.DEPTNO je index, V(DEPTNO,EMP)=100 ⇒ 30 000/100 = <b>300 řádků na oddělení</b>. b<sub>I</sub>=150, f<sub>I</sub>=100, I = ⌈log 300 / log 100⌉ = 2.</p>
${C('sql', `SELECT * FROM EMP WHERE DEPTNO = 30`)}
<p>Cena = I + (300/150 − 1) + 300 = 2 + 1 + 300 ≈ <b>303</b>.</p>
<p>V nejhorším případě ukazuje každé ROWID do jiného bloku → 300 čtení. Full scan = 500. Těsné! Při 600 řádcích na hodnotu by index už prohrál.</p>
<div class="tip">Pravidlo palce: neclusterovaný index platí ~1 I/O <b>za každý nalezený řádek</b>. Scan platí 1 I/O <b>za stránku</b> (≈ b<sub>R</sub> řádků). Index tedy vyhraje jen když nalezených řádků &lt; p<sub>R</sub>.</div>`,
  check: { q: 'p_R = 500, neclusterovaný index by vrátil 2 000 řádků. Lepší plán?', opts: ['Použít index', 'Full table scan', 'Je to stejné'], a: 1, why: '~2 000 I/O přes index vs 500 pro scan.' } },

{ t: 'Rozsahové dotazy: neclusterovaný vs clusterovaný', min: 4, html: `
<div class="tldr">Cena rozsahu = sestup (I) + průchod listy (k/b<sub>I</sub>) + data: k řádků (neclusterovaný) nebo k/b<sub>R</sub> stránek (clusterovaný).</div>
<table><tr><th>Dotaz (EMP, p=500, I=3, b<sub>I</sub>=150, b<sub>R</sub>=60)</th><th>bez indexu</th><th>neclusterovaný index</th><th>cluster index</th></tr>
<tr><td><code>EMPNO &gt; 150</code> (29 850 řádků)</td><td><b>500</b> ✅</td><td>3 + 199 + 29 850 = 30 052</td><td>3 + 199 + 498 ≈ 696</td></tr>
<tr><td><code>EMPNO &lt; 151</code> (150 řádků)</td><td>500</td><td>3 + 1 + 150 = 153</td><td>3 + 1 + 150/60 ≈ <b>7</b> ✅</td></tr></table>
<p>Počet vyhovujících řádků k odhadneme z MIN/MAX za předpokladu <b>rovnoměrného rozdělení</b>: k ≈ (MAX − hranice) nebo (hranice − MIN) pro klíče 1..30 000.</p>
<p><b>Dotaz jen nad indexem</b> (<code>SELECT A FROM R WHERE A &lt; x</code>, polovina rozsahu): I + p<sub>I</sub>/2 — tabulky se vůbec nedotkneme. Přes index na data pro polovinu řádků: I + p<sub>I</sub>/2 + n<sub>R</sub>/2.</p>
<div class="trap">Neclusterovaný index na široký rozsah je katastrofa (30 052 ≫ 500). Vždy porovnej s full scanem.</div>`,
  check: { q: 'Proč je cluster index na rozsahy tak levný?', opts: ['Má mělčí strom', 'Řádky se sousedními klíči leží ve stejných datových blocích', 'Cachuje tabulku'], a: 1, why: 'Clusterováno = data seřazená podle klíče, k řádků tak zabírá jen k/b_R bloků.' } },

{ t: 'Speciální struktury: IOT a indexovaný cluster', min: 3, html: `
<div class="tldr">IOT: řádek leží v listu indexu → cena I. Indexovaný cluster: řádky více tabulek se stejným klíčem uložené pohromadě → join je „zdarma".</div>
<p><b>IOT</b>: <code>SELECT * FROM EMP WHERE EMPNO = 1546</code> → cena = I(EMP,EMPNO) = <b>3</b>. (Příliš dlouhé řádky lze přesunout do zvláštního extentu.)</p>
<p><b>Indexovaný cluster X</b> s klíčem DEPTNO, obsahuje EMP + DEPT: na klíč 1 řádek DEPT + ~300 řádků EMP, b<sub>X</sub> ≈ 60, I(X,DEPTNO) = 1.</p>
${C('sql', `SELECT * FROM EMP E, DEPT D WHERE E.DEPTNO = D.DEPTNO AND D.DEPTNO = 30`)}
<p>Cena = I(X) + n<sub>EMP(DEPTNO=30)</sub>/b<sub>X</sub> = 1 + 300/60 = <b>6</b>. Spojení nás nic navíc nestojí.</p>
<p><code>SELECT * FROM EMP WHERE DEPTNO = 30</code> → také <b>6</b>. <code>WHERE EMPNO = 1745</code> (samostatný PK index) → 3 + 1 = <b>4</b>.</p>`,
  check: { q: 'Indexovaný cluster na DEPTNO, I = 1, 300 řádků na klíč, 60 řádků/blok. Cena?', opts: ['301', '6', '5'], a: 1, why: '1 (index) + 300/60 = 5 bloků clusteru = 6.' } },

{ t: 'Nested loops join a paměť M', min: 5, html: `
<div class="tldr">MENŠÍ relace jde do vnějšího cyklu. Paměť: 1 stránka výstup, 1 vnitřní relace, M−2 vnější. Cena = p<sub>R</sub> + ⌈p<sub>R</sub>/(M−2)⌉ · p<sub>S</sub>.</div>
<table><tr><th>M</th><th>vzorec (R vnější, p<sub>R</sub> ≤ p<sub>S</sub>)</th><th>DEPT(3) ⋈ EMP(500)</th></tr>
<tr><td>3 (minimum)</td><td>p<sub>R</sub> + p<sub>R</sub>·p<sub>S</sub></td><td>3 + 3·500 = 1503 (trik „tam a zpět": 1501)</td></tr>
<tr><td>4</td><td>p<sub>R</sub> + ⌈p<sub>R</sub>/2⌉·p<sub>S</sub></td><td>3 + 2·500 = 1003</td></tr>
<tr><td>≥ p<sub>R</sub>+2 = 5</td><td>p<sub>R</sub> + p<sub>S</sub></td><td>3 + 500 = 503</td></tr></table>
<p>Zápis výsledku (pokud se počítá): n<sub>R</sub>·n<sub>S</sub> / (V(A,S) · b<sub>RS</sub>), kde b<sub>RS</sub> = spojených řádků na stránku.</p>
<div class="tip">„Dopředu a dozadu": vnitřní relaci čti střídavě tam a zpět – stránka v úvrati už je v paměti, ušetříš 1 čtení na každou otočku.</div>
<div class="trap">Nezapomeň na první člen p<sub>R</sub> (jedno přečtení vnější relace).</div>`,
  check: { q: 'p_R = 10, p_S = 250, M = 5. Cena nested loops?', opts: ['10 + 10·250 = 2510', '10 + ⌈10/3⌉·250 = 1010', '10 + 250 = 260'], a: 1, why: 'M−2 = 3 stránky pro vnější → 4 dávky → 10 + 4·250 = 1010 (plán P3 z cvičení).' } },

{ t: 'Externí řazení', min: 5, html: `
<div class="tldr">běhy₀ = ⌈p/M⌉ · průchody = 1 + ⌈log<sub>M−1</sub>(běhy₀)⌉ · cena = 2 · průchody · p (každý průchod čtení + zápis)</div>
<ol><li><b>Průchod 0</b>: načti M stránek, seřaď v paměti, zapiš běh (run) → ⌈p/M⌉ seřazených běhů.</li>
<li><b>Slučovací průchody</b>: slučuj M−1 běhů naráz (1 stránka výstup), dokud nezbude jeden.</li></ol>
<p><b>Cvičení</b> (M=5): T1 = 10 stránek → 2 běhy → 1 sloučení → <b>2 průchody</b> → 2·2·10 = <b>40</b>. T2 = 250 stránek → 50 běhů → 13 → 4 → 1 → <b>4 průchody</b> → 2·4·250 = <b>2000</b>.</p>
<p>PDF poznámky: bez prioritní fronty <code>2 · (#průchodů) · p<sub>R</sub></code>; s prioritní frontou (replacement selection – běhy dlouhé ~2M, takže jich je méně) <code>2 · (#průchodů) · p<sub>R</sub> − 2M</code>.</p>
<div class="tip">Když seřazený výstup jde rovnou do dalšího operátoru (pipelining), poslední zápis odpadá: 2·průchody·p − p.</div>`,
  check: { q: 'p = 100, M = 10. Kolik průchodů?', opts: ['1', '2', '3'], a: 2, why: '⌈100/10⌉ = 10 běhů. Slučuji po 9: 10 → 2 → 1 = 2 slučovací průchody + průchod 0 = 3.' } },

{ t: 'Merge join (sort-merge)', min: 3, html: `
<div class="tldr">Seřaď oba vstupy, pak každý jednou přečti při slučování. Cena = sort(R) + sort(S) + p<sub>R</sub> + p<sub>S</sub>.</div>
<ul><li>M = 3: ~ 2p<sub>R</sub>·log p<sub>R</sub> + 2p<sub>S</sub>·log p<sub>S</sub> + p<sub>R</sub> + p<sub>S</sub></li>
<li>M ≥ √p<sub>S</sub>: každé řazení na 2 průchody → ~ <b>3(p<sub>R</sub> + p<sub>S</sub>)</b></li>
<li>M &lt; √p<sub>S</sub>: záleží na počtu běhů / průchodů.</li></ul>
<p>Cvičení plán P2: řazení T1 (40) + řazení T2 (2000) + čtení obou při slučování (10 + 250) = <b>2300</b>.</p>
<div class="tip">Je-li vstup už seřazený podle klíče spojení (cluster index, výstup předchozího řazení) — jeho řazení nepočítáš!</div>`,
  check: { q: 'Oba vstupy už jsou seřazené podle klíče spojení. Cena merge joinu?', opts: ['p_R + p_S', '3(p_R + p_S)', 'p_R · p_S'], a: 0, why: 'Není co řadit: jeden průchod každým vstupem.' } },

{ t: 'Prováděcí plány: příběh Sailors/Reserves', min: 6, html: `
<div class="tldr">Posuň selekce a projekce dolů, použij indexy, menší relaci dej ven. 501 000 → ~10 I/O.</div>
${C('sql', `SELECT S.sname FROM Reserves R, Sailors S
WHERE R.sid = S.sid AND R.bid = 100 AND S.rating > 5`)}
<p>Reserves: 1000 stránek (100 řádků/stránka). Sailors: 500 stránek (80 řádků/stránka). 100 lodí, rating 1..10.</p>
<table><tr><th>Plán</th><th>Myšlenka</th><th>Cena</th></tr>
<tr><td>P1</td><td>nejdřív NL join (M=3), selekce + projekce za běhu</td><td>1000 + 1000·500 = <b>501 000</b></td></tr>
<tr><td>P2</td><td>posun selekcí: scan R (1000) zápis T1 (10); scan S (500) zápis T2 (250) = 1760; merge join M=5 = 2300</td><td><b>4060</b></td></tr>
<tr><td>P3</td><td>stejné selekce, NL join T1(10) vně, T2(250): 10 + ⌈10/3⌉·250 = 1010</td><td>1760 + 1010 = <b>2770</b></td></tr>
<tr><td>P4</td><td>posun i projekcí (T1 = jen sid → 3 stránky; T2 = sid,sname)</td><td><b>&lt; 2000</b></td></tr>
<tr><td>P5</td><td>cluster index na R.bid (1000 řádků ≈ 10 stránek) + hash index na S.sid (1000 přístupů)</td><td><b>≈ 1010</b></td></tr>
<tr><td>Q2</td><td>navíc <code>R.day='8/9/94'</code>; index na R(bid,day,sid) → jen index (≈5) + S clusterovaná podle sid (≈5)</td><td><b>≈ 10</b></td></tr></table>
<p><b>Odkud selektivita:</b> bid=100 při 100 lodích → 1/100 z 1000 stránek = 10 stránek. rating &gt; 5 z 1..10 → polovina z 500 = 250 stránek.</p>`,
  check: { q: 'Selekce R.bid = 100 na 1000 stránkách, 100 různých lodí (rovnoměrně). Velikost výsledku?', opts: ['100 stránek', '10 stránek', '1 stránka'], a: 1, why: '1/V = 1/100 dat → 10 stránek.' } },

{ t: 'Strategie na SQL příklad', min: 2, html: `
<div class="tldr">Vzorec → čísla → výsledek → jedna věta s předpoklady. Vždy porovnej s full scanem.</div>
<ol>
<li>Nejdřív vyplň tabulku chybějících statistik (b, p, I). Snadné body.</li>
<li>U každého kroku napiš <b>vzorec symbolicky</b>, pak dosaď čísla.</li>
<li>Uveď předpoklady: rovnoměrné rozdělení, nejhorší případ, která relace je vnější, M.</li>
<li>Druhý plán: změň JEDNU věc (posun selekce, index, jiná metoda joinu, cluster) a přepočítej.</li>
<li>Neznámý operátor (UNION, GROUP BY, DISTINCT)? → obvykle „přečti vstupy + seřaď kvůli duplicitám/seskupení": p<sub>1</sub> + p<sub>2</sub> + 2·průchody·(p<sub>1</sub>+p<sub>2</sub>).</li></ol>
<div class="tip">Open book! Vytiskni si stránku 📄 Tahák z této aplikace a přines ji spolu s PDF poznámkami.</div>` }
];

LESSONS.mongo = [
{ t: 'Dokumentový model za 90 sekund', min: 2, html: `
<div class="tldr">Databáze → kolekce → JSON-like dokumenty (BSON). Každý dokument má unikátní <code>_id</code> (když ho nezadáš, vygeneruje se ObjectId).</div>
<ul><li><b>Embedding</b> (vnořené dokumenty/pole) vs <b>reference</b> (uložím id jiného dokumentu). Vnořuj, co čteš spolu; referencuj, když je to obří/sdílené/neomezeně rostoucí.</li>
<li>Extrémy, kterým se vyhnout: všechno v jedné kolekci / kolekce pro každou relační tabulku.</li>
<li>Volitelná <b>validace schématu</b> přes <code>$jsonSchema</code> v <code>createCollection</code> (povinná pole, enum, bsonType…).</li>
<li><code>$lookup</code> v aggregation pipeline je „join".</li></ul>`,
  check: { q: 'Vložím dokument bez _id. Co se stane?', opts: ['Chyba', 'MongoDB vygeneruje ObjectId _id', 'Dokument nebude mít _id'], a: 1, why: '_id je povinné; vygeneruje se automaticky.' } },

{ t: 'Signatury CRUD', min: 2, html: `
<div class="tldr">find(<b>query</b>, <b>projection</b>) — dva samostatné objekty. Update = (query, update operátory).</div>
${C('mongo', `db.c.insertOne(doc)          db.c.insertMany([doc, ...])
db.c.find(query, projection)  db.c.findOne(query, projection)
db.c.updateOne(query, update, {upsert: true})
db.c.updateMany(query, update)
db.c.replaceOne(query, wholeNewDoc)
db.c.deleteOne(query)         db.c.deleteMany(query)`)}
<div class="trap">Projekce v query: <code>find({name: 1})</code> hledá name rovné 1! Projekce je <b>druhý</b> argument.</div>`,
  check: { q: 'Vrať jen jména všech zvířat:', opts: ['db.animal.find({name: 1})', 'db.animal.find({}, {name: 1, _id: 0})', 'db.animal.find({name}, {})'], a: 1, why: 'Prázdná query {} = všechny dokumenty; projekce je 2. argument.' } },

{ t: 'Rovnost a tečková notace', min: 4, html: `
<div class="tldr">"a.b" (v uvozovkách!) sahá do vnořených dokumentů. Porovnání celého vnořeného dokumentu je PŘESNÉ a záleží na pořadí polí.</div>
${C('mongo', `db.actors.find({ year: 1966, "name.first": "Jiri" })   // implicitní AND

// INCORRECT – přesná shoda celého poddokumentu (pořadí polí rozhoduje!)
db.employee.find({ name: { last: "Johnson", first: "Alice" } })
// správně
db.employee.find({ "name.last": "Johnson", "name.first": "Alice" }, { _id: 0, email: 1 })`)}
<div class="trap">Uloženo jako <code>{first, last}</code>, dotaz <code>{last, first}</code> ≠ → nic. Pokazí to i jakékoli pole navíc v uloženém poddokumentu.</div>
<div class="tip">Vyzkoušej obojí v 🍃 Mongo sandboxu na datech zoo.</div>`,
  check: { q: 'Uloženo: name: {first:"Alice", last:"Johnson", middle:"B"}. Najde {name: {first:"Alice", last:"Johnson"}}?', opts: ['Ano', 'Ne'], a: 1, why: 'Rovnost celého poddokumentu musí sedět přesně – pole navíc to rozbije.' } },

{ t: 'Porovnání, $in, $exists, $regex', min: 3, html: `
<div class="tldr">{ pole: { $op: hodnota } }. Víc operátorů na jednom poli = AND (rozsah).</div>
${C('mongo', `db.enclosure.find({ capacity: { $gte: 3, $lte: 10 } }, { _id: 0 }).sort({ capacity: -1 })
db.animal.find({ species: { $regex: /sloth/ } })      // nebo { species: /sloth/ }
db.animal.find({ sex: { $exists: false } })
db.movies.find({ director: { $exists: 1 } })
db.animal.find({ food: { $in: ["leaves", "eggs"] } }) // jedno nebo druhé
db.animal.find({ food: { $nin: ["leaves"] } })`)}
<table><tr><th>op</th><th>význam</th></tr>
<tr><td>$eq $ne</td><td>= ≠</td></tr><tr><td>$lt $lte $gt $gte</td><td>&lt; ≤ &gt; ≥</td></tr>
<tr><td>$in / $nin</td><td>rovná se (ne)nějaké hodnotě ze seznamu; u pole: pole obsahuje aspoň jednu</td></tr>
<tr><td>$exists</td><td>pole existuje / chybí</td></tr><tr><td>$regex</td><td>regulární výraz (PCRE)</td></tr>
<tr><td>$text</td><td>fulltext — vyžaduje text index</td></tr></table>`,
  check: { q: 'Zvířata bez pole sex:', opts: ['{sex: null}', '{sex: {$exists: false}}', '{$not: {sex: 1}}'], a: 1, why: '$exists: false. ({sex: null} najde i chybějící, ale i explicitní null.)' } },

{ t: 'Pole: nejčastěji zkoušená věc', min: 5, html: `
<div class="tldr">{arr: v} = „pole OBSAHUJE v". $all = obsahuje všechny. $size = přesná délka. $elemMatch = JEDEN prvek splní VŠECHNY podmínky.</div>
${C('mongo', `db.actors.find({ movies: "medvidek" })                            // obsahuje
db.actors.find({ movies: { $in:  ["medvidek", "samotari"] } })     // aspoň jeden
db.actors.find({ movies: { $all: ["medvidek", "samotari"] } })     // oba
db.actors.find({ $and: [ {movies: "medvidek"}, {movies: "samotari"} ] }) // oba
db.actors.find({ movies: { $size: 0 } })                           // prázdné pole
db.actors.find({ "movies.0": { $exists: 1 } })                     // má ≥1 prvek
db.movies.find({ awards: { $elemMatch: { type: "Czech Lion", year: 2005 } } })`)}
<div class="trap"><code>{"awards.type": "Czech Lion", "awards.year": 2005}</code> může splnit <b>každý jiný prvek</b> (Český lev z 2004 + jiná cena z 2005). Použij <code>$elemMatch</code>! (Zoo: „krmeno zaměstnancem 1 larvami".)</div>
<div class="trap"><code>{food: "eggs", food: "leaves"}</code> – duplicitní klíč v JS objektu, první se tiše zahodí. Použij $all nebo $and.</div>
<div class="tip">„movies definované jako pole" (ne řetězec): <code>$or: [{movies: {$size: 0}}, {"movies.0": {$exists: 1}}]</code>.</div>`,
  check: { q: 'Zvířata krmená zaměstnancem 1 larvami (feedings je pole {employee_id, food}).', opts: ['{"feedings.employee_id":1, "feedings.food":"larvae"}', '{feedings: {$elemMatch: {employee_id:1, food:"larvae"}}}', '{feedings: {employee_id:1, food:"larvae"}}'], a: 1, why: 'Jen $elemMatch vynutí obě podmínky na STEJNÉM prvku. Varianta 3 je přesná shoda poddokumentu a selže kvůli poli timestamp.' } },

{ t: 'Logické operátory', min: 3, html: `
<div class="tldr">Čárky = implicitní AND. $or / $and berou POLE dotazů. $not obaluje JEDEN operátor a nesmí být na nejvyšší úrovni.</div>
${C('mongo', `db.movies.find({ $or: [ { title: "Vratne lahve" }, { "title.cs": "Vratne lahve" } ] }, { title: 1, _id: 0 })
db.movies.find({ $or: [ { genres: { $all: ["comedy", "drama"] } }, { rating: { $gte: 80 } } ] }, { _id: 1 })
db.movies.find({ rating: { $not: { $gte: 80 } } })   // najde i dokumenty BEZ ratingu!`)}
<ul><li><code>$and</code>, <code>$or</code>: pole s ≥ 2 dotazy (podle poznámek), na nejvyšší úrovni dotazu.</li>
<li><code>$not: {operátor: hodnota}</code> – neguje právě jeden operátorový výraz, nikdy na nejvyšší úrovni.</li>
<li><code>$nor</code> – žádný z dotazů.</li></ul>
<div class="trap"><code>$not</code> vrací i dokumenty, kde pole chybí.</div>`,
  check: { q: 'Co je NEPLATNÉ?', opts: ['{rating: {$not: {$gt: 5}}}', '{$not: {rating: 5}}', '{$or: [{a:1},{b:2}]}'], a: 1, why: '$not nesmí být na nejvyšší úrovni.' } },

{ t: 'Projekce: 1/0, $slice, $elemMatch, poziční $', min: 5, html: `
<div class="tldr">Buď vyjmenuj co ukázat (1), nebo co skrýt (0) — nikdy obojí, kromě _id. Pole se dají zkrátit přes $slice, $elemMatch nebo "arr.$".</div>
${C('mongo', `{ name: 1, species: 1, _id: 0 }        // inclusion (+ skrýt _id)
{ feedings: 0 }                         // exclusion – vše kromě feedings
{ _id: 1, movies: { $slice: [1, 2] } }   // přeskoč 1, vezmi 2  → 2. a 3.
{ food: { $slice: 2 } }   { food: { $slice: -1 } }   // první 2 / poslední 1
{ awards: { $elemMatch: { year: 2005 } } }  // jen první vyhovující prvek
db.movies.find({ actors: { $regex: /ova$/ } }, { "actors.$": 1 })  // první prvek, který splnil QUERY`)}
<ul><li><code>$elemMatch</code> (projekce): první prvek splňující vlastní podmínku; když žádný, pole se nevrátí.</li>
<li><code>"arr.$": 1</code> (poziční): první prvek, který splnil podmínku na to pole v <b>query</b>.</li>
<li><code>$slice: count | -count | [skip, count]</code>.</li></ul>
<div class="trap"><code>{name: 1, feedings: 0}</code> → chyba „cannot mix inclusion and exclusion".</div>`,
  check: { q: 'movies: ["a","b","c","d"]. Výsledek {movies: {$slice: [1, 2]}}?', opts: ['["a","b"]', '["b","c"]', '["b"]'], a: 1, why: 'Přeskoč 1, vezmi 2.' } },

{ t: 'Modifikátory: sort, skip, limit', min: 2, html: `
<div class="tldr">sort({f: 1}) vzestupně, -1 sestupně. Vždy se aplikuje v pořadí sort → skip → limit, ať je zřetězíš jakkoli.</div>
${C('mongo', `db.movies.find({ year: { $gte: 2000, $lte: 2005 }, director: { $exists: 1 } }, { _id: 1 })
  .sort({ rating: -1, year: 1 })
  .skip(0).limit(10)`)}
<div class="tip">Řadit jde i podle pole, které nepromítáš.</div>`,
  check: { q: 'rating sestupně:', opts: ['sort({rating: 1})', 'sort({rating: -1})', 'sort({rating: "desc"})'], a: 1, why: '-1 = sestupně.' } },

{ t: 'Update operátory', min: 4, html: `
<div class="tldr">$set $unset $rename $inc $mul pro pole; $push $addToSet $pop $pull pro pole-arraye. $each pro přidání více prvků.</div>
${C('mongo', `db.animal.updateOne({ name: "Joy" }, { $set: { sex: "F", "origin": "Australia" } })
db.animal.updateMany({}, { $rename: { is_endangered: "endangered" } })
db.enclosure.updateMany({ enclosure_type: "Barrier" }, { $inc: { capacity: 2 } })
db.animal.updateOne({ name: "Oskar" }, { $push: { food: { $each: ["apple", "pear"] } } })
db.animal.updateOne({ name: "Oskar" }, { $addToSet: { food: "bamboo" } })   // bez duplicit
db.animal.updateOne({ name: "Oskar" }, { $pop: { food: 1 } })              // odebere POSLEDNÍ
db.animal.updateMany({}, { $pull: { food: "leaves" } })
db.animal.updateMany({}, { $unset: { sex: "" } })`)}
<div class="fix">PDF píše, že <code>$pop: 1</code> odebere první prvek. V MongoDB je to naopak: <b><code>1</code> odebere POSLEDNÍ prvek, <code>-1</code> odebere PRVNÍ</b>.</div>
<div class="trap">updateOne bez operátoru (<code>{name: "X"}</code>) je v současném Mongu chyba – použij <code>$set</code> nebo <code>replaceOne</code>.</div>`,
  check: { q: 'Přidej "bamboo" jen pokud tam ještě není:', opts: ['$push', '$addToSet', '$set'], a: 1, why: '$addToSet ignoruje duplicity.' } },

{ t: '$expr a agregační operátory ve find', min: 3, html: `
<div class="tldr">Agregační operátory ($month, $size, porovnání dvou polí…) fungují v query jen zabalené do <code>$expr</code>. Na hodnoty polí se odkazuje "$pole".</div>
${C('mongo', `db.animal.find({ $expr: { $eq: [ { $month: "$birthday" }, 12 ] } },
                { _id: 0, name: 1, species: 1, birthday: 1 })

db.animal.find({}, { _id: 0, name: 1, food: { $slice: ["$food", 0, 2] } })  // agregační $slice`)}
<div class="trap">Uvnitř $expr je to <code>"$birthday"</code> (s dolarem). Mimo něj se názvy polí píšou bez $.</div>`,
  check: { q: 'Jak se v $expr odkážeš na pole birthday?', opts: ['birthday', '"$birthday"', '$$birthday'], a: 1, why: 'Cesty k polím v agregačních výrazech jsou řetězce začínající $.' } },

{ t: 'aggregate(): pipeline, $unwind, $group, $lookup', min: 6, html: `
<div class="tldr">aggregate([stage, stage, …]) – každá stage transformuje proud dokumentů. $unwind rozbalí pole, $group = GROUP BY, $lookup = LEFT OUTER JOIN do pole.</div>
${C('mongo', `db.orders.aggregate([
  { $match: { status: "shipped" } },                               // WHERE
  { $group: { _id: "$cust_id", total: { $sum: "$amount" } } },     // GROUP BY + SUM
  { $sort: { total: -1 } }                                          // ORDER BY
])

db.animal.aggregate([
  { $unwind: "$feedings" },             // jeden dokument na každé krmení
  { $match: { $expr: { $eq: [ { $dateToString: { format: "%Y-%m-%d", date: "$feedings.timestamp" } }, "2024-08-17" ] } } }
])

db.animal.aggregate([
  { $lookup: { from: "enclosure", localField: "enclosure_id", foreignField: "enclosure_id", as: "enclosure" } },
  { $project: { _id: 0, name: 1, species: 1, enclosure_id: 1,
                enclosure_type: "$enclosure.enclosure_type", capacity: "$enclosure.capacity" } }
])`)}
<ul><li><code>$group: {_id: &lt;výraz klíče&gt;, f: {$sum|$avg|$min|$max|$push|$addToSet|$first: výraz}}</code> · <code>{$sum: 1}</code> počítá.</li>
<li>Výstup <code>$lookup</code> je vždy <b>pole</b> (prázdné, když nic nesedí — jako left join).</li>
<li>$unwind zahodí dokumenty s chybějícím/prázdným polem (pokud není <code>preserveNullAndEmptyArrays: true</code>).</li></ul>`,
  check: { q: 'Co $lookup uloží do pole "as"?', opts: ['Jeden odpovídající dokument', 'Pole odpovídajících dokumentů', 'Referenci (id)'], a: 1, why: 'Vždy pole, případně prázdné.' } }
];

LESSONS.cypher = [
{ t: 'Property graph model', min: 2, html: `
<div class="tldr">Uzly mají 0+ labelů a properties. Hrany (relationships) mají právě JEDEN typ, směr a properties.</div>
<p>Schéma z přednášek: <code>(:MOVIE {id, title, year, genres, language})-[:PLAY]->(:ACTOR {name, year})</code>, <code>(:ACTOR)-[:KNOW]-(:ACTOR)</code>. Graf z cvičení: <code>(:AIRPORT {name, code})-[:DIRECT {price}]->(:AIRPORT)</code>.</p>
<div class="trap">Směr v datech z přednášek: <b>MOVIE ukazuje na ACTOR</b> (<code>(m:MOVIE)-[:PLAY]->(a:ACTOR)</code>). Vestavěný Neo4j movie guide je opačně: <code>(p:Person)-[:ACTED_IN]->(m:Movie)</code>. Čti schéma v zadání!</div>
<div class="tip">Neznámý graf? <code>CALL db.schema.visualization()</code>. Smazání: <code>MATCH (n) DETACH DELETE n</code>.</div>`,
  check: { q: 'Kolik typů může mít jedna hrana?', opts: ['0 a více', 'Právě jeden', 'Alespoň jeden'], a: 1, why: 'Uzly: víc labelů. Hrany: právě jeden typ.' } },

{ t: 'Node pattern', min: 2, html: `
<div class="tldr">( proměnná : LABEL1 : LABEL2 { prop: hodnota, ... } ) — každá část je volitelná.</div>
${C('cypher', `()                                  // libovolný uzel
(m)                                 // libovolný uzel navázaný na m
(:MOVIE)                            // label
(m:MOVIE {id: "medvidek"})          // label + property map
(m:MOVIE:COMEDY {year: 2007, language: "cs"})`)}
<ul><li>Property map musí sedět ve <b>všech</b> uvedených vlastnostech (na pořadí nezáleží).</li>
<li>Seznam labelů: uzel musí mít <b>všechny</b> uvedené labely.</li></ul>`,
  check: { q: '(a:ACTOR:DIRECTOR) najde uzly, které mají…', opts: ['ACTOR nebo DIRECTOR', 'oba labely ACTOR i DIRECTOR'], a: 1, why: 'Podmínky na labely uzlu jsou konjunkce.' } },

{ t: 'Relationship pattern', min: 3, html: `
<div class="tldr">-[ proměnná : TYP1 | TYP2 * délka { props } ]-&gt;   Šipka je volitelná (pak libovolný směr).</div>
${C('cypher', `(m)-->(a)                   // libovolný typ, m → a
(m)--(a)                    // libovolný typ i směr
(a)<-[:PLAY]-(m)            // typ PLAY, m → a
(m)-[r:PLAY|DIRECT]->(a)    // typ PLAY NEBO DIRECT, navázáno na r
(a)-[:DIRECT {price: 50}]->(b)`)}
<ul><li>Podmínka na typ: <b>jeden z</b> uvedených typů (OR, na rozdíl od labelů).</li>
<li>Property map: všechny vlastnosti musí sedět.</li></ul>
<p>Pět ekvivalentních způsobů, jak najít názvy filmů s Jiřím Macháčkem:</p>
${C('cypher', `MATCH (:ACTOR {name: "Jiri Machacek"})<--(n:MOVIE) RETURN n.title;
MATCH (:ACTOR {name: "Jiri Machacek"})--(n:MOVIE) RETURN n.title;
MATCH (:ACTOR {name: "Jiri Machacek"})<-[:PLAY]-(n:MOVIE) RETURN n.title;
MATCH (n:MOVIE)-[:PLAY]->(:ACTOR {name: "Jiri Machacek"}) RETURN n.title;
MATCH (n:MOVIE)-[:PLAY]->(a:ACTOR) WHERE a.name = "Jiri Machacek" RETURN n.title;`)}`,
  check: { q: '-[:PLAY|KNOW]- najde hranu typu…', opts: ['PLAY a zároveň KNOW', 'PLAY nebo KNOW'], a: 1, why: 'Seznam typů je disjunkce.' } },

{ t: 'Cesty proměnné délky  *', min: 4, html: `
<div class="tldr">*  = 1..∞ hran · *3 = přesně 3 · *2..5 · *..5 = 1..5 · *2.. = 2+ · *0.. zahrnuje i samotný počáteční uzel.</div>
${C('cypher', `MATCH (s:ACTOR {name: "Ivan Trojan"})-[:KNOW *]-(a:ACTOR)      // přátelé přátel ...
WHERE s <> a
RETURN DISTINCT a.name;

MATCH path = (s {code: 'sf'})-[:DIRECT *1..5]->(d {code: 'ny'})
RETURN [x IN nodes(path) | x.code] AS total_path,
       reduce(acc = 0, r IN relationships(path) | acc + r.price) AS total_price
ORDER BY total_price LIMIT 3;`)}
<div class="trap"><b>Hrany vs přestupy</b>: „maximálně 4 přestupy" = maximálně <b>5</b> letů = <code>*1..5</code>. Přestupy = hrany − 1.</div>
<div class="tip">V rámci jednoho MATCH se hrana v cestě nikdy nepoužije dvakrát (<b>relationship uniqueness</b>), ale uzly se opakovat MŮŽOU (sf → la → sf → ch je platné!). Vyzkoušej v 🕸️ průzkumníku cest.</div>
<div class="trap">Neorientované cesty <code>-[:KNOW*]-</code> se vrací do startu → přidej <code>WHERE s &lt;&gt; a</code> a <code>DISTINCT</code>.</div>`,
  check: { q: '„Lety s maximálně 2 přestupy"', opts: ['*..2', '*1..3', '*2'], a: 1, why: '2 přestupy = 3 lety (hrany).' } },

{ t: 'MATCH, OPTIONAL MATCH, více patternů', min: 4, html: `
<div class="tldr">Patterny oddělené čárkou v JEDNOM MATCH sdílí relationship uniqueness. Samostatné MATCH klauzule ne. OPTIONAL MATCH = left outer join (null).</div>
${C('cypher', `// herci, kteří hráli s Ivanem Trojanem
MATCH (s:ACTOR {name: "Ivan Trojan"})<-[:PLAY]-(m:MOVIE)-[:PLAY]->(a:ACTOR)
RETURN DISTINCT a;                            // a ≠ s automaticky (stejná hrana PLAY nejde použít 2×)

MATCH (s:ACTOR {name: "Ivan Trojan"})<-[:PLAY]-(m:MOVIE)
MATCH (m)-[:PLAY]->(a:ACTOR)
WHERE a <> s                                  // nutné! samostatný MATCH → a může být s
RETURN DISTINCT a;

// včetně filmů bez herců
MATCH (m:MOVIE)
OPTIONAL MATCH (m)-[:PLAY]->(a:ACTOR)
RETURN m.title, a.name;                       // a.name je null u filmů bez herců`)}
<div class="trap">Zapomenuté DISTINCT: herec, který s Trojanem hrál ve 2 filmech, se vypíše dvakrát.</div>`,
  check: { q: 'Proč verze se 2 MATCH potřebuje WHERE a <> s?', opts: ['Vyžaduje to syntaxe', 'Relationship uniqueness platí jen v rámci jednoho MATCH, takže a se může navázat na s', 'Nepotřebuje'], a: 1, why: 'V jednom patternu nejde hranu PLAY k s znovu použít pro a; mezi MATCH klauzulemi ano.' } },

{ t: 'Podmínky ve WHERE', min: 3, html: `
<div class="tldr">Porovnání, IS NULL, IN (funguje oběma směry), řetězcové operace, regex =~, pattern jako podmínka, EXISTS {}, predikáty ALL/ANY/NONE/SINGLE.</div>
${C('cypher', `WHERE m.year >= 2005 AND m.year <> 2010
WHERE a.year IS NULL
WHERE m.language IN ["cs", "sk"]          // hodnota v seznamu
WHERE "comedy" IN m.genres               // seznam obsahuje hodnotu
WHERE m.title STARTS WITH "Vrat"  /  CONTAINS "lah"  /  ENDS WITH "ve"
WHERE m.title =~ ".*Bobule"              // regex musí sedět na CELÝ řetězec
WHERE (m)-[:PLAY]->(:ACTOR)               // pattern jako podmínka
WHERE NOT (a)<-[:PLAY]-(:MOVIE)
WHERE EXISTS { (m)-[:PLAY]->(a:ACTOR) WHERE a.name = "Ivan Trojan" }
WHERE ANY (g IN m.genres WHERE g = "comedy")
WHERE ALL (g IN m.genres WHERE g <> "horror")`)}
<p>Čtyři způsoby, jak říct „filmy s aspoň jedním hercem":</p>
${C('cypher', `MATCH (m:MOVIE)-[:PLAY]->(:ACTOR) RETURN DISTINCT m;
MATCH (m:MOVIE) WHERE EXISTS { (m)-[:PLAY]->(:ACTOR) } RETURN m;
MATCH (m:MOVIE) WHERE (m)-[:PLAY]->(:ACTOR) RETURN m;
MATCH (m:MOVIE) WHERE SIZE([p = (m)-[:PLAY]->(:ACTOR) | p]) >= 1 RETURN m;`)}`,
  check: { q: 'm.title =~ "Bobule" na "Muzi v nadeji a Bobule"?', opts: ['true', 'false'], a: 1, why: '=~ musí sedět na celý řetězec → potřebuješ ".*Bobule".' } },

{ t: 'RETURN, řazení, agregace', min: 4, html: `
<div class="tldr">Neagregované sloupce v RETURN jsou implicitní klíče GROUP BY. COUNT, SUM, MIN, MAX, AVG, COLLECT.</div>
${C('cypher', `MATCH (a:ACTOR) WHERE a.year >= 1965
RETURN a.name, a.year ORDER BY a.year DESC, a.name ASC;

MATCH (m:MOVIE)-[:PLAY]->(a:ACTOR)
RETURN m.title, COUNT(a) AS actors, COLLECT(a.name) AS cast
ORDER BY actors DESC SKIP 0 LIMIT 5;`)}
<ul><li><code>RETURN *</code> — wildcard musí být první; uzly, hrany, cesty, properties, výrazy, aliasy <code>AS</code>.</li>
<li><code>COUNT(*)</code> počítá řádky; <code>COUNT(x)</code> přeskakuje null (hodí se po OPTIONAL MATCH → 0).</li>
<li><code>DISTINCT</code> hned za RETURN / uvnitř agregace: <code>COUNT(DISTINCT a)</code>.</li></ul>`,
  check: { q: 'Po OPTIONAL MATCH chci u filmů bez herců 0. Použiju…', opts: ['COUNT(*)', 'COUNT(a)'], a: 1, why: 'COUNT(*) by započítal řádek s null jako 1.' } },

{ t: 'WITH – řetězení částí dotazu', min: 4, html: `
<div class="tldr">WITH je jako RETURN uprostřed dotazu: pustí dál jen uvedené proměnné, umí agregovat a filtrovat agregace (jako HAVING).</div>
${C('cypher', `// herci ve filmech s nadprůměrným počtem herců
MATCH (m:MOVIE)
WITH m, SIZE([q = (m)-[:PLAY]->(:ACTOR) | q]) AS actors
WITH AVG(actors) AS average
MATCH (m:MOVIE)
  WHERE SIZE([p = (m)-[:PLAY]->(:ACTOR) | p]) > average
MATCH (m)-[:PLAY]->(a:ACTOR)
RETURN DISTINCT a.name;

// obdoba HAVING
MATCH (m:MOVIE)-[:PLAY]->(a:ACTOR)
WITH a, COUNT(m) AS n WHERE n >= 2
RETURN a.name, n;

// letiště dosažitelná z da s ≤ 5 lety, jako jeden řetězec
MATCH (s:AIRPORT {code: 'da'})-[:DIRECT *..5]->(c:AIRPORT) WHERE s <> c
WITH COLLECT(DISTINCT c) AS n
RETURN REDUCE(res = '', x IN n | res + x.code + ', ');`)}
<div class="trap">Po <code>WITH AVG(actors) AS average</code> proměnná <code>m</code> zmizí — proto <code>MATCH (m…)</code> začíná znovu.</div>`,
  check: { q: 'Které proměnné existují po "WITH a, COUNT(m) AS n"?', opts: ['a, m, n', 'a, n', 'jen n'], a: 1, why: 'Přežije jen to, co WITH vyjmenuje.' } },

{ t: 'Seznamy, comprehension a užitečné funkce', min: 4, html: `
<div class="tldr">[x IN seznam WHERE podm | výraz] · pattern comprehension [(a)-->(b) WHERE … | b.x] · slice je [od..do) (horní mez exkluzivní).</div>
${C('cypher', `m.genres            m["genres"]           // statický vs dynamický přístup k property
m.genres[0]   m.genres[-1]                  // první / poslední
range(1, 5)            // [1,2,3,4,5]   (oba konce včetně)
range(1, 5)[2..4]      // [3,4]         (dolní včetně, horní bez)
[i IN range(1, 5) WHERE i % 2 = 0 | i * 10]   // [20, 40]
[(m:MOVIE)-[:PLAY]->(a:ACTOR) WHERE m.year >= 2005 AND a.name = "Jiří Macháček" | m.title]
reduce(acc = 0, r IN relationships(p) | acc + r.price)
nodes(p)   relationships(p)   length(p)   size(list)   shortestPath((a)-[*]-(b))`)}
<div class="fix">PDF píše <code>ranges(1, 5)</code> — funkce se jmenuje <code>range(1, 5)</code>.</div>`,
  check: { q: '[10,20,30,40,50][1..3] = ?', opts: ['[10,20,30]', '[20,30]', '[20,30,40]'], a: 1, why: 'Index 1 včetně, 3 bez → prvky 1 a 2.' } },

{ t: 'Zápis dat (dobré vědět)', min: 2, html: `
<div class="tldr">CREATE vždy vytvoří; MERGE = najdi-nebo-vytvoř; SET/REMOVE mění properties; DETACH DELETE smaže uzel i s hranami.</div>
${C('cypher', `CREATE (m:MOVIE {id: "kolja", title: "Kolja", year: 1996})
MATCH (m:MOVIE {id: "kolja"}), (a:ACTOR {name: "Zdenek Sverak"})
CREATE (m)-[:PLAY]->(a)
MERGE (a:ACTOR {name: "Ivan Trojan"})
MATCH (m:MOVIE {id: "kolja"}) SET m.rating = 87, m:AWARDED
MATCH (m:MOVIE {id: "kolja"}) DETACH DELETE m`)}` }
];

LESSONS.xml = [
{ t: 'XML datový model a pořadí dokumentu', min: 2, html: `
<div class="tldr">Strom uzlů: dokument, element, atribut, text (+ komentáře, PI). Pořadí dokumentu (document order) = pořadí počátečních tagů v souboru.</div>
<p>V souboru s lety: <code>&lt;airport&gt;</code> (kořenový element) → <code>&lt;lines&gt;</code> → <code>&lt;line number="EK140"&gt;</code> → <code>&lt;airline&gt;</code> text „Emirates Airlines"… a <code>&lt;flights&gt;</code> → <code>&lt;flight date="…"&gt;</code> → <code>&lt;line&gt;EK140&lt;/line&gt;</code> (odkaz na linku!), <code>&lt;aircraft …/&gt;</code>, <code>&lt;tickets&gt;</code>.</p>
<div class="trap">Název <code>airport</code> je použitý dvakrát: KOŘENOVÝ element a <code>departure/airport</code>, <code>arrival/airport</code>. Takže <code>//airport</code> vrátí i kořen! Prohlédni si data v 🌲 sandboxu.</div>`,
  check: { q: 'V těchto datech vrací //airport/@code kódy z…', opts: ['jen kořene', 'elementů airport v departure/arrival (kořen @code nemá)', 'ničeho'], a: 1, why: 'Kořenový <airport> nemá atribut code, nic nepřidá.' } },

{ t: 'Anatomie cesty', min: 3, html: `
<div class="tldr">Cesta = kroky oddělené /. Každý krok = osa :: node test [predikát]*. Úvodní / = začni u kořene dokumentu.</div>
${C('xml', `/child::airport/child::lines/child::line/child::airline     (: plná syntaxe :)
/airport/lines/line/airline                                (: zkrácená :)
//line/airline
//airline`)}
<p>Každý krok se vyhodnotí pro <b>každý</b> uzel z předchozího kroku; výsledky se sloučí, odstraní se duplicity a vrátí se v pořadí dokumentu.</p>`,
  check: { q: 'Co je „lines" v "/airport/lines/line"?', opts: ['osa', 'node test (název elementu) na výchozí ose child', 'predikát'], a: 1, why: 'Vynechaná osa ⇒ child::.' } },

{ t: 'Osy', min: 3, html: `
<div class="tldr">Dopředné: self, child, descendant, descendant-or-self, following-sibling, following. Zpětné: parent, ancestor, ancestor-or-self, preceding-sibling, preceding. Plus attribute.</div>
<table><tr><th>osa</th><th>co vrací</th></tr>
<tr><td>child</td><td>přímé potomky (výchozí)</td></tr><tr><td>descendant(-or-self)</td><td>celý podstrom (včetně mě)</td></tr>
<tr><td>parent / ancestor(-or-self)</td><td>o úroveň výš / až nahoru</td></tr>
<tr><td>following-sibling / preceding-sibling</td><td>stejný rodič, za mnou / přede mnou</td></tr>
<tr><td>following / preceding</td><td>vše za / přede mnou v pořadí dokumentu, <b>bez</b> mých potomků/předků</td></tr>
<tr><td>attribute</td><td>moje atributy (@)</td></tr><tr><td>self</td><td>já (.)</td></tr></table>
<div class="tip">Na zpětných osách je pozice [1] <b>nejbližší</b> uzel (např. <code>ancestor::*[1]</code> = rodič).</div>`,
  check: { q: 'Která osa vrací všechny pozdější uzly v dokumentu, ale ne moje potomky?', opts: ['following-sibling', 'following', 'descendant'], a: 1, why: 'following = vše za mým koncovým tagem, na libovolné úrovni.' } },

{ t: 'Node testy a zkratky', min: 3, html: `
<div class="tldr">název · * · text() · node().  @ = attribute:: · // = /descendant-or-self::node()/ · . = self::node() · .. = parent::node() · [n] = [position() = n]</div>
${C('xml', `//airport/text()                           (: textový obsah :)
/descendant-or-self::airport/text()
//line/*/airport/text()                    (: * = libovolný element :)
//line/*[name() = "departure" or name() = "arrival"]/airport/text()
data(//airport/@code)                      (: hodnoty atributů :)
data(//child::airport/attribute::code)`)}
<div class="trap"><code>*</code> na ose attribute (<code>@*</code>) znamená všechny atributy; na ose child všechny elementy — nikdy nezachytí textové uzly.</div>`,
  check: { q: '"//" se rozepíše na…', opts: ['/descendant::', '/descendant-or-self::node()/', '/child::*/'], a: 1, why: 'Proto se //ticket[1] chová „po rodičích" (další kartička).' } },

{ t: 'Predikáty a pozice – past s [last()]', min: 5, html: `
<div class="tldr">Predikát filtruje uzly SVÉHO kroku, pozice se počítají pro každý kontextový uzel zvlášť. Pro indexaci celého výsledku použij závorky ( ).</div>
${C('xml', `/airport/flights/flight[3]/tickets/ticket[last()]       (: poslední ticket třetího letu :)
/airport/flights/flight[position() = 3]/tickets/ticket[position() = last()]

(: INCORRECT – poslední ticket v KAŽDÉM elementu <tickets> :)
//ticket[last()]/text()

(: CORRECT – úplně poslední ticket v souboru :)
(//ticket)[last()]/text()
/descendant::ticket[last()]/text()
//ticket[not(following::ticket)]/text()`)}
<p>Víc predikátů = AND, aplikují se zleva doprava (pozice se po každém přečíslují!):</p>
${C('xml', `/airport/flights/flight[@date = "2017-10-13"][aircraft/@registration = "A6-EOQ"]/line
/airport/flights/flight[@date = "2017-10-13" and aircraft/@registration = "A6-EOQ"]/line`)}
<div class="tip">Test existence cesty: <code>//flight[aircraft]</code> = lety, které mají potomka aircraft. <code>not(aircraft)</code> = bez něj.</div>`,
  check: { q: '//ticket[1] vrátí…', opts: ['první ticket v dokumentu', 'první ticket v každém elementu <tickets>'], a: 1, why: '// = descendant-or-self::node()/child::ticket[1] → po rodičích.' } },

{ t: 'General vs value comparisons (existenční!)', min: 5, html: `
<div class="tldr">=, !=, &lt; … porovnávají SEKVENCE: pravda, když vyhoví NĚJAKÁ dvojice. eq, ne, lt … potřebují jednotlivé hodnoty. Takže „!=" není „not =".</div>
${C('xml', `(1, 0) = (1, 0)    (: true :)
(1, 0) != (1, 0)   (: TAKÉ true – 1 != 0 :)
//flight[.//@class = ("F", "C")]          (: má ticket F nebo C :)

(: INCORRECT – pravda, když NĚJAKÝ ticket není F a nějaký není C :)
//flight[.//ticket][.//@class != "F" and .//@class != "C"]
(: CORRECT – žádný ticket není F ani C :)
//flight[.//ticket][not(.//@class = "F" or .//@class = "C")]`)}
<ul><li>Value comparison <code>eq ne lt le gt ge</code>: oba operandy musí být singletony; prázdný operand → prázdný výsledek; delší sekvence → <b>chyba</b>.</li>
<li>Porovnání uzlů: <code>is</code> (stejný uzel), <code>&lt;&lt;</code> / <code>&gt;&gt;</code> (před/za v pořadí dokumentu).</li></ul>
<div class="trap"><code>//flight[//@class = "F"]</code> – <code>//</code> uvnitř predikátu začíná od KOŘENE DOKUMENTU, projde tedy každý let. Použij <code>.//</code>.</div>
<div class="trap"><code>count(.//ticket/@class = "F")</code> počítá jednu boolean hodnotu → vždy 1. Piš <code>count(.//ticket[@class = "F"])</code>.</div>`,
  check: { q: 'Lety bez ticketu F (a s ≥1 ticketem):', opts: ['//flight[.//ticket][.//@class != "F"]', '//flight[.//ticket][not(.//@class = "F")]'], a: 1, why: '!= je existenční – let s tickety Y a F projde variantou 1.' } },

{ t: 'Funkce, které potřebuješ', min: 3, html: `
<div class="tldr">count, sum, avg, min, max, distinct-values, data, string-join, not, exists, empty, name, contains, starts-with, last, position.</div>
${C('xml', `distinct-values(//ticket/@class)                     (: Y F C :)
//line[duration > avg(//line/duration)]              (: nadprůměrně dlouhé linky :)
count(//flight[@date >= "2017-10-18" and not(aircraft)]/line)
string-join(//flight[1]/tickets/ticket/text(), ", ")
count(//flight[@date = "2017-10-18"][line = //line[arrival/airport/@country = "DEU"]/@number])`)}
<div class="tip">Poslední je <b>join</b>: <code>line = //line[…]/@number</code> je general comparison – pravda, když se linka letu rovná KTERÉMUKOLI z čísel. Tenhle idiom je v cvičení všude.</div>
<div class="tip">Datum v ISO formátu se správně porovnává i jako řetězec: <code>@date &gt;= "2017-10-18"</code>.</div>`,
  check: { q: 'Počet linek letících do Německa je…', opts: ['count(//line[arrival/airport/@country="DEU"])', 'count(//line/arrival/airport/@country="DEU")'], a: 0, why: 'Druhá varianta počítá jednu boolean hodnotu.' } },

{ t: 'XQuery FLWOR', min: 4, html: `
<div class="tldr">for (iterace) · let (navázání celé sekvence) · where (filtr) · order by · return. Každý XPath je zároveň platná XQuery.</div>
${C('xml', `let $a := //line[arrival/airport/@country = "DEU"]/@number
for $f in //flight
where ($f/@date = "2017-10-18") and ($f/line = $a)
order by $f/@date descending
return $f`)}
<ul><li><code>for $x in S</code> → jedna iterace na každou položku. <code>let $x := S</code> → jedno navázání celé sekvence.</li>
<li>Víc <code>for</code> = vnořené cykly (kartézský součin); víc klíčů v <code>order by</code> oddělených čárkou, každý s <code>ascending|descending</code>.</li>
<li>Kvantifikátory: <code>some $x in S satisfies C</code>, <code>every $x in S satisfies C</code>.</li>
<li>Podmínka: <code>if (C) then A else B</code> — <code>else</code> je povinné (pro „nic" použij <code>()</code>).</li></ul>
${C('xml', `for $a in distinct-values(//airline)
let $n := //line[airline = $a]/@number
where every $f in //flight[line = $n] satisfies $f/aircraft
return $a`)}`,
  check: { q: 'let $x := (1,2,3) return count($x) vrátí…', opts: ['1 1 1', '3'], a: 1, why: 'let naváže celou sekvenci jednou.' } },

{ t: 'Konstruktory (přímý vs počítaný)', min: 5, html: `
<div class="tldr">Přímý (direct) = píšeš XML doslova, dotazy vkládáš do { }. Počítaný (computed) = element jméno { … }, attribute jméno { … }, text { … } (jméno může být dynamické).</div>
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
<div class="trap"><code>&lt;code&gt;{ $n/@number }&lt;/code&gt;</code> — atributový UZEL v obsahu elementu se stane atributem &lt;code&gt;, ne jeho textem! <code>&lt;departure&gt;{ $n/departure/time }&lt;/departure&gt;</code> zkopíruje celý element &lt;time&gt;. Použij <code>data()</code> nebo <code>/text()</code>.</div>
<div class="tip">Uvnitř hodnoty atributu <code>"{ … }"</code> se hodnoty atomizují automaticky, takže <code>@code</code> bez data() je tam v pořádku.</div>`,
  check: { q: '<x>{ $f/@date }</x> vytvoří…', opts: ['<x>2017-10-12</x>', '<x date="2017-10-12"/>'], a: 1, why: 'Atributové uzly v obsahu se připojí ke konstruovanému elementu.' } }
];

/* ===================== PROCVIČOVÁNÍ ===================== */
const PRACTICE = {};
PRACTICE.sql = [
 { q: 'Statistiky (cvičení Úkol 1): BLOCKSIZE 4 kB. EMP: RowAvg 60 B, n=30 000, index nad EMPNO b<sub>I</sub>=150, f<sub>I</sub>=100. DEPT: RowAvg 100 B, n=100, index nad DEPTNO f<sub>I</sub>=100. Spočti b<sub>EMP</sub>, p<sub>EMP</sub>, I(EMP,EMPNO), b<sub>DEPT</sub>, p<sub>DEPT</sub>, I(DEPT,DEPTNO).', d: 'lehká',
   hint: 'b = ⌊4096/RowAvg⌋, p = ⌈n/b⌉, I = ⌈log n / log f⌉', sol: `b<sub>EMP</sub> ≈ 60 (4096/60 = 68, vyučující zaokrouhluje dolů kvůli režii bloku) · p<sub>EMP</sub> = 30 000/60 = <b>500</b> · I(EMP,EMPNO) = ⌈4,48/2⌉ = <b>3</b> · b<sub>DEPT</sub> = <b>40</b> · p<sub>DEPT</sub> = ⌈100/40⌉ = <b>3</b> · I(DEPT,DEPTNO) = log100/log100 = <b>1</b>` },
 { q: '<code>SELECT * FROM EMP WHERE EMPNO = 745</code> — cena bez indexu a s indexem.', d: 'lehká', hint: 'Scan v nejhorším případě vs sestup stromem + 1', sol: 'Bez indexu: p<sub>EMP</sub> = <b>500</b> (nejhorší případ; průměr 250). S indexem: I + 1 = 3 + 1 = <b>4</b>.' },
 { q: '<code>SELECT * FROM EMP WHERE EMPNO &gt; 150</code> (EMPNO 1..30 000, rovnoměrně) — bez indexu / neclusterovaný index / cluster index.', d: 'střední', hint: 'k = 29 850 řádků. Listy: k/b_I. Data: k (neclusterovaný) nebo k/b_R (cluster).', sol: 'Bez indexu: <b>500</b>. Neclusterovaný: 3 + 29 850/150 + 29 850 = 3 + 199 + 29 850 = <b>30 052</b>. Cluster: 3 + 199 + 29 850/60 ≈ 3 + 199 + 498 ≈ <b>700</b>. → vyhrává full scan.' },
 { q: '<code>SELECT * FROM EMP WHERE EMPNO &lt; 151</code> — bez indexu / neclusterovaný / cluster.', d: 'střední', hint: 'k = 150 řádků', sol: 'Bez indexu: <b>500</b>. Neclusterovaný: 3 + 150/150 + 150 = <b>154</b> (vyučující: 153). Cluster: 3 + 1 + ⌈150/60⌉ = <b>7</b>.' },
 { q: '<code>SELECT * FROM DEPT D, EMP E WHERE D.DEPTNO = E.DEPTNO</code> nested loops pro M = 3, M = 4, M ≥ 5.', d: 'střední', hint: 'DEPT (3 stránky) vnější. p_R + ⌈p_R/(M−2)⌉·p_S', sol: 'M=3: 3 + 3·500 = <b>1503</b> (1501 s „tam a zpět"). M=4: 3 + ⌈3/2⌉·500 = <b>1003</b>. M≥5: 3 + 1·500 = <b>503</b>.' },
 { q: 'EMP je indexově organizovaná tabulka (IOT) podle EMPNO. Cena <code>WHERE EMPNO = 1546</code>?', d: 'lehká', hint: 'Kde leží řádek?', sol: 'I(EMP,EMPNO) = <b>3</b> – řádek je v listu.' },
 { q: 'EMP a DEPT uložené v indexovaném clusteru X s klíčem DEPTNO (100 klíčů, I(X,DEPTNO) = 1, b<sub>X</sub> ≈ 60). Cena (a) joinu s <code>D.DEPTNO = 30</code>, (b) <code>EMP WHERE EMPNO = 1745</code>, (c) <code>EMP WHERE DEPTNO = 30</code>.', d: 'střední', hint: '300 řádků EMP na klíč', sol: '(a) 1 + 300/60 = <b>6</b> (join zdarma). (b) samostatný PK index: 3 + 1 = <b>4</b>. (c) stejně jako (a): <b>6</b>.' },
 { q: 'EMP není v clusteru; neunikátní index na EMP.DEPTNO (b<sub>I</sub>=150, f<sub>I</sub>=100, V=100). Cena <code>SELECT * FROM EMP WHERE DEPTNO = 30</code>? Vyplatí se index?', d: 'střední', hint: 'I = ⌈log 300/log 100⌉. Listy: 300/150 − 1 navíc. Pak 1 I/O na řádek (nejhorší případ).', sol: '2 + (300/150 − 1) + 300 ≈ <b>303</b> &lt; 500 → ano, ale těsně: nízká selektivita.' },
 { q: 'Sailors/Reserves Q1 — spočti plán P1 (nejdřív NL join, M=3) a plán P2 (posun selekcí, merge join s M=5). Reserves 1000 stránek, Sailors 500 stránek, 100 lodí, rating 1..10.', d: 'těžká', hint: 'P2: scan R + zápis T1 (10), scan S + zápis T2 (250); řazení T1 (2 průchody), T2 (4 průchody), čtení při slučování.', sol: 'P1: 1000 + 1000·500 = <b>501 000</b>. P2: selekce 1000+10+500+250 = 1760; řazení T1 2·2·10 = 40, T2 2·4·250 = 2000, sloučení 10+250 = 260 → 2300; celkem <b>4060</b>.' },
 { q: 'Stejné Q1 – plán P3: selekce posunuté, ale místo merge joinu nested loops s M=5.', d: 'střední', hint: 'T1 (10 stránek) vnější se 3 buffer stránkami', sol: '10 + ⌈10/3⌉·250 = 10 + 4·250 = 1010; celkem 1760 + 1010 = <b>2770</b>.' },
 { q: 'Improvizuj: <code>SELECT A FROM R UNION SELECT A FROM S</code>, p<sub>R</sub>=200, p<sub>S</sub>=100, M=11, žádné indexy. Odhadni.', d: 'těžká', hint: 'UNION odstraňuje duplicity → řazení.', sol: 'Jedna možnost: přečíst obě (300), zapsat promítnuté spojení T (≤300), seřadit T: běhy ⌈300/11⌉ = 28, průchody 1 + ⌈log<sub>10</sub>28⌉ = 3 → 2·3·300 = 1800, v posledním průchodu odstraníme duplicity za běhu. ≈ 300 + 300 + 1800 = <b>~2400</b> (méně, když seřadíš R a S zvlášť a sloučíš, nebo vynecháš poslední zápis). Body dostaneš za jakýkoli zdůvodněný odhad.' },
 { q: 'Seřaď relaci o 1 000 stránkách s M = 11. Počet průchodů a cena? A s M = 101?', d: 'střední', hint: 'běhy₀ = ⌈p/M⌉, slučuje se po M−1', sol: 'M=11: 91 běhů → 10 → 1 : průchodů = 1 + 2 = 3 → 2·3·1000 = <b>6000</b>. M=101: 10 běhů → 1 : 2 průchody → <b>4000</b>.' }
];

PRACTICE.mongo = [
 { q: 'Zoo: Vypiš jména a druhy zvířat (bez _id).', d: 'lehká', sol: C('mongo', `db.animal.find({}, { _id: 0, name: 1, species: 1 })`) },
 { q: 'Zoo: Najdi zvířata z Asie, která jsou ohrožená.', d: 'lehká', sol: C('mongo', `db.animal.find({ origin: "Asia", is_endangered: true })`) },
 { q: 'Zoo: Najdi e-mail zaměstnance Johnson Alice.', d: 'lehká', hint: 'name je vnořený dokument', sol: C('mongo', `db.employee.find({ "name.last": "Johnson", "name.first": "Alice" }, { _id: 0, email: 1 })
// INCORRECT: { name: { last: "Johnson", first: "Alice" } }  – přesná shoda, záleží na pořadí`) },
 { q: 'Zoo: Výběhy s kapacitou mezi 3 a 10, bez _id, od největší.', d: 'lehká', sol: C('mongo', `db.enclosure.find({ capacity: { $gte: 3, $lte: 10 } }, { _id: 0 }).sort({ capacity: -1 })`) },
 { q: 'Zoo: Najdi všechny lenochody (sloth).', d: 'lehká', hint: '$regex', sol: C('mongo', `db.animal.find({ species: { $regex: /sloth/ } })`) },
 { q: 'Zoo: Zvířata, která jedí leaves NEBO eggs (dvěma způsoby).', d: 'lehká', sol: C('mongo', `db.animal.find({ food: { $in: ["leaves", "eggs"] } })
db.animal.find({ $or: [ { food: "leaves" }, { food: "eggs" } ] })`) },
 { q: 'Zoo: Zvířata, která jedí leaves A ZÁROVEŇ eggs (dvěma způsoby). Proč je <code>{food:"eggs", food:"leaves"}</code> špatně?', d: 'lehká', sol: C('mongo', `db.animal.find({ food: { $all: ["leaves", "eggs"] } })
db.animal.find({ $and: [ { food: "leaves" }, { food: "eggs" } ] })
// INCORRECT: duplicitní klíč – JS si nechá jen poslední`) },
 { q: 'Zoo: Zvířata narozená v prosinci – vrať name, species, birthday.', d: 'střední', hint: '$month uvnitř $expr', sol: C('mongo', `db.animal.find({ $expr: { $eq: [ { $month: "$birthday" }, 12 ] } },
                { _id: 0, name: 1, species: 1, birthday: 1 })`) },
 { q: 'Zoo: Zvířata bez uvedeného pohlaví (sex).', d: 'lehká', sol: C('mongo', `db.animal.find({ sex: { $exists: false } })`) },
 { q: 'Zoo: První dvě jídla každého zvířete (se jménem).', d: 'lehká', sol: C('mongo', `db.animal.find({}, { _id: 0, animal_id: 1, name: 1, food: { $slice: [0, 2] } })
db.animal.find({}, { _id: 0, animal_id: 1, name: 1, food: { $slice: ["$food", 0, 2] } })   // agregační $slice`) },
 { q: 'Zoo: Zvířata jedící jakékoli „leaves" – vrať jméno a první vyhovující prvek food.', d: 'střední', hint: 'poziční $', sol: C('mongo', `db.animal.find({ food: { $regex: /leaves/ } }, { _id: 0, name: 1, "food.$": 1 })`) },
 { q: 'Zoo: Zvířata, která krmil zaměstnanec 1 larvami (larvae).', d: 'střední', hint: 'stejný prvek pole!', sol: C('mongo', `db.animal.find({ feedings: { $elemMatch: { employee_id: 1, food: "larvae" } } },
                { _id: 0, name: 1, feedings: 1 })
// INCORRECT: { "feedings.employee_id": 1, "feedings.food": "larvae" }  → vrátí i Oskara`) },
 { q: 'Zoo: Zvířata krmená 2024-08-17.', d: 'těžká', hint: '$unwind + $dateToString', sol: C('mongo', `db.animal.aggregate([
  { $unwind: "$feedings" },
  { $match: { $expr: { $eq: [ { $dateToString: { format: "%Y-%m-%d", date: "$feedings.timestamp" } }, "2024-08-17" ] } } }
])`) },
 { q: 'Zoo: Pro každé zvíře vrať jméno, druh, id výběhu, typ výběhu a kapacitu.', d: 'těžká', hint: '$lookup', sol: C('mongo', `db.animal.aggregate([
  { $lookup: { from: "enclosure", localField: "enclosure_id", foreignField: "enclosure_id", as: "enclosure" } },
  { $project: { _id: 0, name: 1, species: 1, enclosure_id: 1,
                enclosure_type: "$enclosure.enclosure_type", capacity: "$enclosure.capacity" } }
])`) },
 { q: 'Zoo: Kdo koho krmil – jméno zvířete, jméno zaměstnance, datum, jídlo.', d: 'těžká', sol: C('mongo', `db.animal.aggregate([
  { $unwind: "$feedings" },
  { $lookup: { from: "employee", localField: "feedings.employee_id", foreignField: "employee_id", as: "employee" } },
  { $project: { _id: 0, animal_name: "$name", employee_name: "$employee.name",
                date: { $dateToString: { format: "%Y-%m-%d", date: "$feedings.timestamp" } },
                food: "$feedings.food" } }
])`) },
 { q: 'NOVÉ (Zoo): Počet zvířat podle původu (origin), od nejčastějšího.', d: 'střední', sol: C('mongo', `db.animal.aggregate([
  { $group: { _id: "$origin", count: { $sum: 1 } } },
  { $sort: { count: -1 } }
])`) },
 { q: 'NOVÉ (Zoo): Přidej „bamboo" do food zvířete Speedy junior, jen pokud tam ještě není; pak mu odeber POSLEDNÍ jídlo.', d: 'střední', sol: C('mongo', `db.animal.updateOne({ name: "Speedy junior" }, { $addToSet: { food: "bamboo" } })
db.animal.updateOne({ name: "Speedy junior" }, { $pop: { food: 1 } })     // 1 = poslední, -1 = první`) },
 { q: 'NOVÉ (Zoo): Zvyš kapacitu všech výběhů typu Barrier o 2 a všude přejmenuj is_endangered → endangered.', d: 'lehká', sol: C('mongo', `db.enclosure.updateMany({ enclosure_type: "Barrier" }, { $inc: { capacity: 2 } })
db.animal.updateMany({}, { $rename: { is_endangered: "endangered" } })`) },
 { q: 'Filmy: Herci narození 1966 s křestním jménem Jiri.', d: 'lehká', sol: C('mongo', `db.actors.find({ year: 1966, "name.first": "Jiri" })`) },
 { q: 'Filmy: Herci jménem Jiri, kteří hráli v medvidek – jen jména.', d: 'lehká', sol: C('mongo', `db.actors.find({ "name.first": "Jiri", movies: "medvidek" }, { name: 1, _id: 0 })`) },
 { q: 'Filmy: Filmy z let 2000–2005, které mají režiséra; jen id; podle ratingu sestupně, pak roku vzestupně.', d: 'střední', sol: C('mongo', `db.movies.find({ year: { $gte: 2000, $lte: 2005 }, director: { $exists: 1 } }, { _id: 1 })
  .sort({ rating: -1, year: 1 })`) },
 { q: 'Filmy: Herci, kteří hráli v OBOU filmech samotari a medvidek (2 způsoby).', d: 'lehká', sol: C('mongo', `db.actors.find({ movies: { $all: ["medvidek", "samotari"] } }, { _id: 1 })
db.actors.find({ $and: [ { movies: "medvidek" }, { movies: "samotari" } ] }, { _id: 1 })`) },
 { q: 'Filmy: Filmy s českým názvem „Vratne lahve" (title je buď řetězec, nebo {cs, en}). Vrať jen title.', d: 'střední', sol: C('mongo', `db.movies.find({ $or: [ { title: "Vratne lahve" }, { "title.cs": "Vratne lahve" } ] }, { title: 1, _id: 0 })`) },
 { q: 'Filmy: Herci, jejichž movies je pole; vrať id a 2. + 3. film.', d: 'těžká', sol: C('mongo', `db.actors.find({ $or: [ { movies: { $size: 0 } }, { "movies.0": { $exists: 1 } } ] },
               { _id: 1, movies: { $slice: [1, 2] } })`) },
 { q: 'Filmy: Filmy, kde hrál herec s id končícím na „ova"; vrať id + prvního takového herce.', d: 'střední', sol: C('mongo', `db.movies.find({ actors: { $regex: /ova$/ } }, { "actors.$": 1 })`) },
 { q: 'Filmy: Filmy s cenou Czech Lion z roku 2005; vrať id + všechna ocenění. Proč ne tečková notace?', d: 'střední', sol: C('mongo', `db.movies.find({ awards: { $elemMatch: { type: "Czech Lion", year: 2005 } } }, { _id: 1, awards: 1 })
// { "awards.type": "Czech Lion", "awards.year": 2005 } by vrátilo i pupendo
// (Czech Lion 2004 + Audience award 2005)`) },
 { q: 'Filmy: Komedie, které jsou zároveň dramata, NEBO rating ≥ 80. Jen id.', d: 'lehká', sol: C('mongo', `db.movies.find({ $or: [ { genres: { $all: ["comedy", "drama"] } }, { rating: { $gte: 80 } } ] }, { _id: 1 })`) }
];

PRACTICE.cypher = [
 { q: 'Letiště: najdi letiště s kódem „sf".', d: 'lehká', sol: C('cypher', `MATCH (s {code: 'sf'}) RETURN s;
MATCH (s:AIRPORT) WHERE s.code = 'sf' RETURN s;`) },
 { q: 'Letiště: přímé lety ze San Francisca.', d: 'lehká', sol: C('cypher', `MATCH (s {code: 'sf'})-[:DIRECT]->(d) RETURN s, d;`) },
 { q: 'Letiště: cesty ze sf s maximálně 4 přestupy – vypiš je jako seznamy kódů.', d: 'střední', sol: C('cypher', `MATCH path = (s {code: 'sf'})-[:DIRECT*1..5]->(d)
RETURN [x IN nodes(path) | x.code];`) },
 { q: 'Letiště: sf → ny s max. 4 přestupy, zobraz cestu a celkovou cenu; jen 3 nejlevnější.', d: 'střední', sol: C('cypher', `MATCH path = (s {code: 'sf'})-[:DIRECT*1..5]->(d {code: 'ny'})
RETURN [x IN nodes(path) | x.code] AS total_path,
       reduce(acc = 0, x IN relationships(path) | acc + x.price) AS total_price
ORDER BY total_price
LIMIT 3;`) },
 { q: 'Letiště: kódy všech letišť dosažitelných z da (≤5 letů) jako jeden řetězec oddělený čárkami.', d: 'těžká', sol: C('cypher', `MATCH (s:AIRPORT {code: 'da'})-[:DIRECT *..5]->(c:AIRPORT)
WHERE s <> c
WITH COLLECT(DISTINCT c) AS n
RETURN REDUCE(res = '', x IN n | res + x.code + ', ');`) },
 { q: 'Filmy: film s id medvidek – vrať uzel a název (2 způsoby).', d: 'lehká', sol: C('cypher', `MATCH (m:MOVIE {id: "medvidek"}) RETURN m, m.title;
MATCH (m:MOVIE) WHERE m.id = "medvidek" RETURN m, m.title;`) },
 { q: 'Filmy: herci narození 1965 a později; jména + roky, podle roku sestupně, pak jména vzestupně.', d: 'lehká', sol: C('cypher', `MATCH (a:ACTOR) WHERE a.year >= 1965
RETURN a.name, a.year ORDER BY a.year DESC, a.name ASC;`) },
 { q: 'Filmy: názvy filmů, ve kterých hrál Jiri Machacek.', d: 'lehká', sol: C('cypher', `MATCH (n:MOVIE)-[:PLAY]->(:ACTOR {name: "Jiri Machacek"}) RETURN n.title;`) },
 { q: 'Filmy: filmy, ve kterých hrál aspoň jeden herec (3 přístupy).', d: 'střední', sol: C('cypher', `MATCH (m:MOVIE)-[:PLAY]->(:ACTOR) RETURN DISTINCT m;
MATCH (m:MOVIE) WHERE EXISTS { (m)-[:PLAY]->(:ACTOR) } RETURN m;
MATCH (m:MOVIE) WHERE (m)-[:PLAY]->(:ACTOR) RETURN m;`) },
 { q: 'Filmy: herci, kteří hráli s Ivanem Trojanem.', d: 'střední', sol: C('cypher', `MATCH (s:ACTOR {name: "Ivan Trojan"})<-[:PLAY]-(m:MOVIE)-[:PLAY]->(a:ACTOR)
RETURN DISTINCT a;
// nebo dvě MATCH klauzule + WHERE a <> s`) },
 { q: 'Filmy: všichni přátelé Ivana Trojana včetně přátel přátel atd. (hrany KNOW). Jména.', d: 'střední', sol: C('cypher', `MATCH (s:ACTOR {name: "Ivan Trojan"})-[:KNOW *]-(a:ACTOR)
WHERE s <> a
RETURN DISTINCT a.name;`) },
 { q: 'Filmy: dvojice (název filmu, jméno herce), včetně filmů bez herců.', d: 'lehká', sol: C('cypher', `MATCH (m:MOVIE)
OPTIONAL MATCH (m)-[:PLAY]->(a:ACTOR)
RETURN m.title, a.name;`) },
 { q: 'Filmy: herci, kteří hráli ve filmech s nadprůměrným počtem herců.', d: 'těžká', sol: C('cypher', `MATCH (m:MOVIE)
WITH m, SIZE([q = (m)-[:PLAY]->(:ACTOR) | q]) AS actors
WITH AVG(actors) AS average
MATCH (m:MOVIE) WHERE SIZE([p = (m)-[:PLAY]->(:ACTOR) | p]) > average
MATCH (m)-[:PLAY]->(a:ACTOR)
RETURN DISTINCT a.name;`) },
 { q: 'NOVÉ: počet herců v každém filmu (0 u filmů bez herců), od největšího.', d: 'střední', sol: C('cypher', `MATCH (m:MOVIE)
OPTIONAL MATCH (m)-[:PLAY]->(a:ACTOR)
RETURN m.title, COUNT(a) AS actors
ORDER BY actors DESC;`) },
 { q: 'NOVÉ: komedie (genres je property typu seznam).', d: 'lehká', sol: C('cypher', `MATCH (m:MOVIE) WHERE "comedy" IN m.genres RETURN m.title;
MATCH (m:MOVIE) WHERE ANY (g IN m.genres WHERE g = "comedy") RETURN m.title;`) },
 { q: 'NOVÉ: herci, kteří nehráli v žádném filmu.', d: 'lehká', sol: C('cypher', `MATCH (a:ACTOR) WHERE NOT (a)<-[:PLAY]-(:MOVIE) RETURN a.name;
MATCH (a:ACTOR) WHERE NOT EXISTS { (a)<-[:PLAY]-(:MOVIE) } RETURN a.name;`) },
 { q: 'NOVÉ: herci s aspoň 2 filmy, se seznamem názvů filmů.', d: 'střední', sol: C('cypher', `MATCH (m:MOVIE)-[:PLAY]->(a:ACTOR)
WITH a, COLLECT(m.title) AS titles
WHERE SIZE(titles) >= 2
RETURN a.name, titles;`) },
 { q: 'Neo4j movie guide (Person-ACTED_IN->Movie): lidé narození 1967, jejich filmy a případně producenti.', d: 'střední', sol: C('cypher', `MATCH (n:Person {born: 1967})-[:ACTED_IN]->(m:Movie)
OPTIONAL MATCH (m)<-[:PRODUCED]-(r)
RETURN n, m, r;`) }
];

PRACTICE.xml = [
 { q: 'XPath: názvy všech leteckých společností (celé elementy airline) – 3 způsoby.', d: 'lehká', sol: C('xml', `/airport/lines/line/airline
//line/airline
//airline`) },
 { q: 'XPath: plné názvy všech letišť (jen textový obsah).', d: 'lehká', sol: C('xml', `//airport/text()
//line/*/airport/text()`) },
 { q: 'XPath: kódy všech letišť (hodnoty).', d: 'lehká', sol: C('xml', `data(//airport/@code)`) },
 { q: 'XPath: poslední ticket třetího letu.', d: 'lehká', sol: C('xml', `/airport/flights/flight[3]/tickets/ticket[last()]`) },
 { q: 'XPath: různé třídy ticketů (bez duplicit).', d: 'lehká', sol: C('xml', `distinct-values(//ticket/@class)`) },
 { q: 'XPath: čísla letů obsluhovaných letadlem A6-EOQ dne 2017-10-13.', d: 'lehká', sol: C('xml', `/airport/flights/flight[@date = "2017-10-13"][aircraft/@registration = "A6-EOQ"]/line`) },
 { q: 'XPath: lety s aspoň jedním ticketem první (F) nebo business (C) třídy (víc způsobů). Co je špatně na <code>//flight[//@class = "F"]</code>?', d: 'střední', sol: C('xml', `//flight[tickets/ticket/@class = "F" or tickets/ticket/@class = "C"]
//flight[.//@class = ("F", "C")]
//flight[tickets/ticket[@class = "F" or @class = "C"]]
(: INCORRECT: //flight[//@class = "F" or //@class = "C"]  – // začíná u kořene :)`) },
 { q: 'XPath: lety s ≥1 ticketem, ale bez ticketu F i C.', d: 'střední', sol: C('xml', `//flight[.//ticket][not(.//@class = "F" or .//@class = "C")]
(: INCORRECT: [.//@class != "F" and .//@class != "C"]  – existenční != :)`) },
 { q: 'XPath: kolik letů odlétá 2017-10-18 nebo později a nemá přiřazené letadlo?', d: 'střední', sol: C('xml', `count(//flight[@date >= "2017-10-18" and not(aircraft)]/line)      (: = 3 :)`) },
 { q: 'XPath: linky s délkou letu nad celkovým průměrem.', d: 'lehká', sol: C('xml', `//line[duration > avg(//line/duration)]       (: avg = 145 → jen EK140 :)`) },
 { q: 'XPath: počet letů do Německa (DEU) dne 2017-10-18.', d: 'střední', sol: C('xml', `count(//flight[@date = "2017-10-18"][line = //line[arrival/airport/@country = "DEU"]/@number])   (: = 2 :)`) },
 { q: 'XPath: jméno cestujícího na úplně posledním ticketu v souboru.', d: 'střední', sol: C('xml', `(//ticket)[last()]/text()
/descendant::ticket[last()]/text()
//ticket[not(following::ticket)]/text()
(: INCORRECT: //ticket[last()]/text()  – poslední v každém <tickets> :)`) },
 { q: 'NOVÉ XPath: čísla linek Lufthansy.', d: 'lehká', sol: C('xml', `data(//line[airline = "Lufthansa"]/@number)     (: LH1691 LH1397 :)`) },
 { q: 'NOVÉ XPath: cestující sedící v řadě 72.', d: 'lehká', sol: C('xml', `//ticket[starts-with(@seat, "72")]/text()`) },
 { q: 'NOVÉ XPath: lety s více než 2 tickety; celková vzdálenost všech linek.', d: 'lehká', sol: C('xml', `//flight[count(tickets/ticket) > 2]
sum(//line/distance)              (: 6232 :)`) },
 { q: 'XQuery: lety do Německa 2017-10-18 pomocí let + for + where.', d: 'střední', sol: C('xml', `let $a := //line[arrival/airport/@country = "DEU"]/@number
for $f in //flight
where ($f/@date = "2017-10-18") and ($f/line = $a)
return $f`) },
 { q: 'XQuery: linky delší než 60 min jako &lt;line origin=".." destination=".."&gt;&lt;code/&gt;&lt;departure/&gt;&lt;arrival/&gt;&lt;/line&gt; – přímým I počítaným konstruktorem.', d: 'těžká', sol: C('xml', `for $n in /airport/lines/line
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
 { q: 'XQuery: letecké společnosti, jejichž VŠECHNY lety mají přiřazené letadlo.', d: 'těžká', sol: C('xml', `for $a in distinct-values(//airline)
let $n := //line[airline = $a]/@number
where every $f in //flight[line = $n] satisfies $f/aircraft
return $a

(: nebo :) where count(//flight[line = $n]) = count(//flight[line = $n][aircraft])`) },
 { q: 'XQuery: XHTML tabulka letů z PRG (Date, Time, Number, Aircraft nebo &lt;i&gt;Unknown&lt;/i&gt;), podle data sestupně, času vzestupně.', d: 'těžká', sol: C('xml', `<table>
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
 { q: 'XQuery: cestující letů EK140, které mají aspoň průměrný počet prodaných ticketů (přes všechny lety EK140): &lt;passengers date=".." tickets=".."&gt;seznam oddělený čárkami&lt;/passengers&gt;.', d: 'těžká', sol: C('xml', `let $c := for $f in //flight[line = "EK140"] return count($f/tickets/ticket)
let $a := avg($c)
for $f in //flight[line = "EK140"]
where count($f/tickets/ticket) >= $a
return
  <passengers date="{ $f/@date }" tickets="{ count($f/tickets/ticket) }">
    { string-join($f/tickets/ticket/text(), ", ") }
  </passengers>`) },
 { q: 'NOVÉ XQuery: pro každou leteckou společnost element &lt;airline name=".." lines=".."/&gt;.', d: 'střední', sol: C('xml', `for $a in distinct-values(//airline)
return <airline name="{ $a }" lines="{ count(//line[airline = $a]) }"/>`) },
 { q: 'NOVÉ XQuery: data letů, kde NĚJAKÝ ticket je první třídy (použij kvantifikátor).', d: 'střední', sol: C('xml', `for $f in //flight
where some $t in $f/tickets/ticket satisfies $t/@class = "F"
return data($f/@date)              (: 2017-10-13 2017-10-18 :)`) }
];

/* ===================== KARTIČKY ===================== */
const FLASH = [
 ['sql', 'Vzorec b<sub>R</sub>', '⌊BLOCKSIZE / ROWAVG⌋ (řádků na stránku)'],
 ['sql', 'Vzorec p<sub>R</sub>', '⌈n<sub>R</sub> / b<sub>R</sub>⌉'],
 ['sql', 'Hloubka indexu I(A,R)', '⌈ log(počet ne-NULL hodnot A) / log(f<sub>I</sub>) ⌉'],
 ['sql', 'Cena: rovnost přes unikátní index, heap tabulka', 'I(A,R) + 1'],
 ['sql', 'Cena: rovnost v IOT', 'I(A,R)'],
 ['sql', 'Cena: rovnost přes neunikátní index', 'I(A,R) + n<sub>R(A=x)</sub> (+ ⌈n<sub>x</sub>/b<sub>I</sub>⌉ − 1 listů navíc)'],
 ['sql', 'Cena: full scan, A unikátní / neunikátní', 'p<sub>R</sub>/2 průměrně (nejhůř p<sub>R</sub>) / p<sub>R</sub>'],
 ['sql', 'Rozsah přes neclusterovaný index (k řádků)', 'I + k/b<sub>I</sub> + k'],
 ['sql', 'Rozsah přes cluster index (k řádků)', 'I + k/b<sub>I</sub> + k/b<sub>R</sub>'],
 ['sql', 'Rozsahový dotaz jen nad indexem, polovina klíčů', 'I(A,R) + p<sub>I</sub>/2'],
 ['sql', 'Nested loops, obecné M', 'p<sub>R</sub> + ⌈p<sub>R</sub>/(M−2)⌉ · p<sub>S</sub>   (R = menší, vnější)'],
 ['sql', 'Nested loops, M ≥ p<sub>R</sub> + 2', 'p<sub>R</sub> + p<sub>S</sub>'],
 ['sql', 'Stránky paměti v NL joinu', '1 výstup, 1 vnitřní, M−2 vnější'],
 ['sql', 'Externí řazení: počet průchodů', '1 + ⌈log<sub>M−1</sub> ⌈p/M⌉⌉'],
 ['sql', 'Cena externího řazení', '2 · průchody · p  (−2M s prioritní frontou)'],
 ['sql', 'Merge join s M ≥ √p<sub>S</sub>', '≈ 3(p<sub>R</sub> + p<sub>S</sub>)'],
 ['sql', 'Selektivita A = x (rovnoměrně)', '1 / V(A,R)'],
 ['sql', 'Heuristiky pro lepší plán', 'posuň selekce a projekce dolů, použij indexy, menší relace vně, zvaž clustering/materializaci'],
 ['mongo', 'Argumenty find()', 'find(query, projection)'],
 ['mongo', 'Dotaz na vnořené pole', '"name.first": "Jiri" (tečková notace v uvozovkách)'],
 ['mongo', 'Pole obsahuje X', '{ arr: X }'],
 ['mongo', 'Pole obsahuje X i Y', '{ arr: { $all: [X, Y] } }'],
 ['mongo', 'Jeden prvek pole musí splnit víc podmínek', '$elemMatch'],
 ['mongo', 'Pole má přesně n prvků', '{ arr: { $size: n } }'],
 ['mongo', 'Pole (ne)existuje', '{ f: { $exists: true/false } }'],
 ['mongo', '$slice: [1, 2]', 'přeskoč 1, vezmi 2 → 2. a 3. prvek'],
 ['mongo', 'Poziční projekce', '{ "arr.$": 1 } → první prvek, který splnil query'],
 ['mongo', 'Míchání 1 a 0 v projekci', 'nejde, kromě _id: 0'],
 ['mongo', '$pop: 1 / $pop: -1', 'odebere POSLEDNÍ / PRVNÍ prvek'],
 ['mongo', '$push vs $addToSet', '$addToSet ignoruje duplicity; oba berou { $each: [...] }'],
 ['mongo', '$month ve find', 'zabalit: { $expr: { $eq: [ { $month: "$birthday" }, 12 ] } }'],
 ['mongo', 'Pole $lookup', 'from, localField, foreignField, as (výsledek je pole)'],
 ['mongo', '$unwind', 'jeden výstupní dokument na každý prvek pole'],
 ['mongo', 'Počet ve skupině', '{ $group: { _id: "$klic", n: { $sum: 1 } } }'],
 ['mongo', 'Omezení $not', 'obaluje právě jeden operátorový výraz, nikdy na nejvyšší úrovni'],
 ['cypher', 'Proměnná délka: *', '1 až ∞ hran'],
 ['cypher', 'Proměnná délka: *..5', '1 až 5 hran'],
 ['cypher', '„maximálně 4 přestupy"', '*1..5 (přestupy = hrany − 1)'],
 ['cypher', 'Relationship uniqueness', 'v rámci jednoho MATCH se hrana v cestě použije max. jednou; uzly se opakovat můžou'],
 ['cypher', 'Left outer join v Cypheru', 'OPTIONAL MATCH'],
 ['cypher', 'Obdoba HAVING', 'WITH x, COUNT(y) AS n WHERE n > ...'],
 ['cypher', 'Implicitní GROUP BY', 'všechny neagregované sloupce v RETURN/WITH'],
 ['cypher', 'Slice seznamu [2..4]', 'dolní mez včetně, horní bez'],
 ['cypher', 'List comprehension', '[x IN seznam WHERE podm | výraz]'],
 ['cypher', 'Součet cen podél cesty', 'reduce(acc = 0, r IN relationships(p) | acc + r.price)'],
 ['cypher', 'Operátor =~', 'regex, který musí sedět na celý řetězec'],
 ['cypher', 'Seznam labelů vs seznam typů', ':A:B = oba labely (AND); [:X|Y] = jeden z typů (OR)'],
 ['xml', '// znamená', '/descendant-or-self::node()/'],
 ['xml', '@ znamená', 'attribute::'],
 ['xml', '.. znamená', 'parent::node()'],
 ['xml', '[3] znamená', '[position() = 3]'],
 ['xml', 'Poslední ticket v celém dokumentu', '(//ticket)[last()]  — NE //ticket[last()]'],
 ['xml', 'Sémantika general comparison', 'existenční: pravda, když NĚJAKÁ dvojice položek vyhoví'],
 ['xml', 'Value comparisons', 'eq ne lt le gt ge — jen singletony; prázdné → (), delší → chyba'],
 ['xml', 'Porovnání uzlů', 'is, <<, >>'],
 ['xml', 'FLWOR', 'for, let, where, order by, return'],
 ['xml', 'for vs let', 'for iteruje po položkách; let naváže celou sekvenci jednou'],
 ['xml', 'Kvantifikované výrazy', 'some/every $x in S satisfies C'],
 ['xml', 'Přímý vs počítaný konstruktor', '<a>{…}</a> vs element a {…} (jméno může být dynamické)'],
 ['xml', '<code>{ $n/@number }</code> v obsahu elementu', 'přidá elementu ATRIBUT → použij data($n/@number)'],
 ['xml', 'Dopředné osy', 'self, child, descendant, descendant-or-self, following-sibling, following'],
 ['xml', 'Zpětné osy', 'parent, ancestor, ancestor-or-self, preceding-sibling, preceding']
].map(([t, q, a]) => ({ t, q, a }));

/* ===================== KVÍZ ===================== */
const QUIZ = [
 ['sql', 'n=40 000, ROWAVG=100 B, BLOCKSIZE=4096. p_R = ?', ['400', '1000', '976'], 1, 'b = ⌊4096/100⌋ = 40, p = 40 000/40 = 1000.'],
 ['sql', 'Které pořadí je lepší pro nested loops?', ['větší relace vně', 'menší relace vně', 'je to jedno'], 1, 'Vnější se čte jednou; vnitřní ⌈p_vnější/(M−2)⌉-krát.'],
 ['sql', 'Řazení 250 stránek s M = 5 stojí (bez PQ)…', ['1000', '2000', '1500'], 1, '50 běhů → 13 → 4 → 1: 4 průchody · 2 · 250 = 2000.'],
 ['sql', 'Složený index na (A,B). Dotaz jen na B =. Dá se použít jako běžný přístup přes index?', ['Ano', 'Ne – B není vedoucí sloupec'], 1, 'Přímý přístup podporuje jen prefix klíče (A nebo A,B); samotné B vyžaduje full index scan.'],
 ['sql', 'Cluster vs neclusterovaný pro EMPNO < 151 (150 řádků, b_R=60)', ['7 vs 153', '153 vs 7', 'stejné'], 0, 'Cluster: 3+1+3≈7. Neclusterovaný: 3+1+150.'],
 ['sql', 'Kolik navíc stojí materializace výsledku?', ['nic', 'zápis jeho stránek (a pozdější čtení)', 'řazení'], 1, 'Mezivýsledky zapsané na disk stojí tolik, kolik mají stránek.'],
 ['mongo', '{tags: "a"} na dokument {tags: ["a","b"]}', ['najde', 'nenajde'], 0, 'Rovnost na poli znamená „obsahuje".'],
 ['mongo', '{tags: ["a"]} na dokument {tags: ["a","b"]}', ['najde', 'nenajde'], 1, 'Rovnost celého pole musí být přesná.'],
 ['mongo', 'Projekce {name: 1}. Vrátí se _id?', ['ano', 'ne'], 0, '_id se vrací vždy, pokud není _id: 0.'],
 ['mongo', 'sort().limit() vs limit().sort() ve find()', ['různé výsledky', 'stejný výsledek – sort se aplikuje první'], 1, 'Modifikátory kurzoru se aplikují jako sort → skip → limit.'],
 ['mongo', '{rating: {$not: {$gte: 80}}} vrátí filmy bez pole rating?', ['ano', 'ne'], 0, '$not najde i dokumenty, kde pole chybí.'],
 ['mongo', 'Která stage je v MongoDB join?', ['$unwind', '$lookup', '$group'], 1, ''],
 ['mongo', '{ $pop: { food: -1 } }', ['odebere první prvek', 'odebere poslední prvek'], 0, '-1 první, 1 poslední.'],
 ['mongo', '$in na pole movies: ["x","y"] s { movies: {$in: ["y","z"]} }', ['najde', 'nenajde'], 0, 'Pole obsahuje aspoň jednu z uvedených hodnot.'],
 ['cypher', 'MATCH (a)-[:KNOW*]-(b) — může být b = a?', ['nikdy', 'ano (cesta se může vrátit na start)'], 1, 'Neorientované cesty proměnné délky se můžou vrátit → WHERE a <> b.'],
 ['cypher', 'Co zachová filmy bez herců?', ['MATCH (m)-[:PLAY]->(a)', 'OPTIONAL MATCH (m)-[:PLAY]->(a)'], 1, ''],
 ['cypher', 'range(0,10)[3..5]', ['[3,4]', '[3,4,5]', '[2,3,4]'], 0, 'range(0,10) = [0..10]; indexy 3,4.'],
 ['cypher', 'RETURN a.name, COUNT(m) seskupuje podle…', ['a.name', 'm', 'ničeho'], 0, 'Neagregované sloupce jsou klíče seskupení.'],
 ['cypher', 'Kde filtrovat agregovanou hodnotu?', ['WHERE hned za MATCH', 'WHERE za WITH', 'HAVING'], 1, 'Cypher nemá HAVING – použij WITH … WHERE.'],
 ['cypher', '"comedy" IN m.genres testuje…', ['m.genres se rovná "comedy"', 'seznam m.genres obsahuje "comedy"'], 1, ''],
 ['xml', '//flight[3] vrátí…', ['3. let v dokumentu', 'každý let, který je 3. potomkem flight svého rodiče'], 1, 'Tady to vyjde stejně (jeden <flights>), ale sémantika je po rodičích.'],
 ['xml', '(1,2) = (2,3)', ['true', 'false'], 0, 'Nějaká dvojice (2,2) je rovná.'],
 ['xml', '(1,2) eq 2', ['true', 'false', 'chyba'], 2, 'Value comparison potřebuje singletony.'],
 ['xml', 'Výsledek count(//flight) na datech z cvičení', ['9', '6', '4'], 0, '9 elementů flight.'],
 ['xml', 'Co vrátí HODNOTY atributů (řetězce)?', ['//airport/@code', 'data(//airport/@code)'], 1, 'Bez data() dostaneš atributové uzly.'],
 ['xml', 'Je v XQuery if-then-else větev else volitelná?', ['ano', 'ne'], 1, 'else je povinné; použij else ().']
].map(([t, q, opts, a, why]) => ({ t, q, opts, a, why }));

/* ===================== STUDIJNÍ PLÁN ===================== */
const PLAN = [
 { day: 'Den 1', items: ['SQL kartičky 1–6 (statistiky a selekce)', 'Kalkulačka statistik: 3 náhodné příklady', 'SQL příklady 1–4'] },
 { day: 'Den 2', items: ['SQL kartičky 7–12 (joiny, řazení, plány)', 'SQL příklady 5–12', 'Generátor příkladů: 5× aspoň 80 %'] },
 { day: 'Den 3', items: ['MongoDB kartičky', 'Všechny Zoo příklady v sandboxu', 'Příklady s filmy v sandboxu'] },
 { day: 'Den 4', items: ['Cypher kartičky', 'Průzkumník cest: odhadni cesty sf→ny', 'Cypher příklady'] },
 { day: 'Den 5', items: ['XPath/XQuery kartičky', 'XPath sandbox: všech 12 XPath příkladů', 'XQuery příklady na PAPÍR'] },
 { day: 'Den 6', items: ['Zkušební písemka #1 (60 min, na papír)', 'Projdi všechny pasti (⚠️)', 'Kartičky: všechny balíčky do „umím"'] },
 { day: 'Den 7', items: ['Zkušební písemka #2', 'Vytiskni tahák + PDF poznámky (open book!)', 'Vyspi se 😴'] }
];
