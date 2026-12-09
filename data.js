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

