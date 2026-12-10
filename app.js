/* ===================== state ===================== */
const isTouch = matchMedia('(hover: none)').matches;
function onSwipe(node, left, right) {
  if (!node) return; let x0 = null, y0 = null;
  node.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
  node.addEventListener('touchend', e => {
    if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (e.target.closest('pre, table, textarea, .out, .stepper')) return;   // let those scroll sideways
    if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) (dx < 0 ? left : right)();
  });
}
const KEY = 'ni-pdb-study-v1';
const S = Object.assign({ xp: 0, done: {}, checks: {}, solved: {}, answers: {}, flash: {}, plan: {}, pos: {}, theme: 'dark', exam: '', mocks: [], quizBest: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => { S.updated = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); if (typeof Sync !== 'undefined') Sync.schedule(); };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
if (S.theme === 'light') document.body.classList.add('light');

function toast(msg) { const t = $('#toast'); t.innerHTML = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1800); }
function confetti(n = 24) {
  const em = ['🎉', '✨', '⭐', '🟡', '🟣', '🟢', '🔵'];
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div'); d.className = 'confetti'; d.textContent = pick(em);
    d.style.left = (40 + Math.random() * 20) + 'vw'; d.style.top = '40vh';
    d.style.setProperty('--dx', (Math.random() * 600 - 300) + 'px'); d.style.setProperty('--dy', (Math.random() * -400 - 50) + 'px'); d.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
    document.body.appendChild(d); setTimeout(() => d.remove(), 1200);
  }
}
function addXP(n, why) { S.xp += n; save(); toast('+' + n + ' XP ' + (why || '')); renderTop(); }
const level = () => Math.floor(S.xp / 100) + 1;

/* ===================== progress helpers ===================== */
function topicProgress(t) {
  const L = LESSONS[t].length, P = PRACTICE[t].length;
  const l = LESSONS[t].filter((_, i) => S.done[t + ':' + i]).length;
  const p = PRACTICE[t].filter((_, i) => S.solved[t + ':' + i]).length;
  return { l, L, p, P, pct: Math.round(100 * (l + p) / (L + P)) };
}

/* ===================== layout ===================== */
function renderNav() {
  const h = location.hash || '#/home';
  const link = (href, label, c, mini) => `<a class="nav ${h.startsWith(href) ? 'active' : ''}" href="${href}" style="--c:${c || 'var(--accent)'}"><span class="dot"></span>${label}${mini ? `<span class="mini">${mini}</span>` : ''}</a>`;
  $('#side').innerHTML = `
  <h1>NI-PDB písemka</h1><div class="sub">SQL · Mongo · Cypher · XPath — 30 b.</div>
  ${link('#/home', '🏠 Začni tady')}
  <div class="grp">Témata</div>
  ${Object.entries(TOPICS).map(([k, t]) => link('#/t/' + k, t.icon + ' ' + t.short, t.color, topicProgress(k).pct + '%')).join('')}
  <div class="grp">Trénink</div>
  ${link('#/flash', '🃏 Kartičky')}${link('#/quiz', '❓ Rychlý kvíz')}${link('#/mock', '⏱️ Zkušební písemka')}
  <div class="grp">Na písemku</div>
  ${link('#/cheat', '📄 Tahák (tisk)')}
  <div class="grp">Zařízení</div>
  ${link('#/sync', '🔄 Synchronizace', null, Sync.on() ? '✓' : '')}
  ${inClaude() ? '' : '<a class="nav" href="https://claude.ai/artifact/Dg7mVDnaE5aHKLTCKKgZX8" target="_blank" rel="noopener"><span class="dot"></span>🤖 Verze s AI (Claude)</a>'}
  <div class="grp">Nastavení</div>
  <a class="nav" href="javascript:void(0)" id="themeBtn"><span class="dot"></span>🌓 Světlý / tmavý</a>
  <a class="nav" href="javascript:void(0)" id="focusBtn"><span class="dot"></span>🎯 Režim soustředění</a>`;
  $('#themeBtn').onclick = () => { document.body.classList.toggle('light'); S.theme = document.body.classList.contains('light') ? 'light' : 'dark'; save(); };
  $('#focusBtn').onclick = () => { document.body.classList.toggle('focus'); toast(document.body.classList.contains('focus') ? '🎯 Režim soustředění zapnut – menu ztlumeno' : 'Režim soustředění vypnut'); };
}
function renderTop() {
  const el = $('.topbar'); if (!el) return;
  const pct = S.xp % 100;
  el.innerHTML = `<button class="pill" id="menuBtn" aria-label="Menu">☰</button><div class="xp">⚡ Lv ${level()} <div class="xpbar"><i style="width:${pct}%"></i></div> ${S.xp} XP</div>
   <button class="pill" id="oneThing" title="Zahlcený/á? Dej mi jeden malý krok">🎲<span class="hide-m"> Dej mi JEDNU věc</span><span class="show-m"> 1 věc</span></button>
   <button class="pill ai-only" id="aiBtn" title="Zeptej se Claude na cokoli z obrazovky">🤖<span class="hide-m"> Zeptej se AI</span></button>
   <span class="spacer"></span>${examCountdown()}${Sync.on() ? `<a class="pill" href="#/sync" id="syncPill" title="Synchronizace postupu" style="text-decoration:none">${Sync.badge()}</a>` : ''}`;
  $('#oneThing').onclick = oneThing;
  $('#aiBtn').onclick = () => aiOpen(true);
  $('#menuBtn').onclick = () => document.body.classList.toggle('menu');
}
function examCountdown() {
  if (!S.exam) return '<span class="muted hide-m" style="font-size:.85rem">Nastav datum písemky na úvodní stránce</span>';
  const d = Math.round((new Date(S.exam + 'T00:00') - new Date(new Date().toDateString())) / 864e5);
  return `<span class="pill">📅 ${d > 0 ? d + '<span class="hide-m"> ' + (d === 1 ? 'den' : d < 5 ? 'dny' : 'dní') + ' do písemky</span><span class="show-m"> d</span>' : d === 0 ? 'Písemka DNES – zvládneš to 💪' : 'písemka za tebou'}</span>`;
}
function oneThing() {
  for (const t of Object.keys(TOPICS)) { const i = LESSONS[t].findIndex((_, i) => !S.done[t + ':' + i]); if (i >= 0) { S.pos[t] = i; save(); location.hash = '#/t/' + t + '/learn'; route(); toast('👉 Jedna kartička. ~' + LESSONS[t][i].min + ' min. Nic víc.'); return; } }
  for (const t of Object.keys(TOPICS)) { const i = PRACTICE[t].findIndex((_, i) => !S.solved[t + ':' + i]); if (i >= 0) { location.hash = '#/t/' + t + '/practice'; route(); setTimeout(() => { const d = $('#task-' + i); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 50); toast('👉 Jeden příklad. Jen tenhle.'); return; } }
  location.hash = '#/mock'; route(); toast('Všechno hotovo – zkus zkušební písemku!');
}

/* ===================== router ===================== */
function route() {
  document.body.classList.remove('menu', 'has-navrow');
  document.onkeydown = null;
  renderNav();
  const parts = (location.hash || '#/home').slice(2).split('/');
  const main = $('#main');
  main.innerHTML = '<div class="topbar noprint"></div><div id="view"></div>';
  renderTop();
  const v = $('#view');
  const [p0, p1, p2] = parts;
  if (p0 === 't' && TOPICS[p1]) renderTopic(v, p1, p2 || 'learn');
  else if (p0 === 'flash') renderFlash(v);
  else if (p0 === 'quiz') renderQuiz(v);
  else if (p0 === 'mock') renderMock(v);
  else if (p0 === 'cheat') renderCheat(v);
  else if (p0 === 'sync') renderSync(v);
  else renderHome(v);
  addCopyButtons(v);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
function addCopyButtons(root) {
  $$('pre.code', root).forEach(pre => { if (pre.querySelector('.copy')) return; const b = document.createElement('button'); b.className = 'copy'; b.textContent = 'copy'; b.onclick = e => { e.stopPropagation(); navigator.clipboard.writeText(pre.innerText.replace(/copy$/, '').trim()); b.textContent = '✓'; setTimeout(() => b.textContent = 'copy', 900); }; pre.appendChild(b); });
}

/* ===================== HOME ===================== */
function renderHome(v) {
  v.innerHTML = `
  <h1 class="page">Ahoj 👋 Pojďme dát zápočtovou písemku z NI-PDB.</h1>
  <div class="page-sub">Malé kroky. Jedna kartička po druhé. Všechno tu pochází z cvičení předmětu + tvých PDF poznámek.</div>
  <div class="card"><div class="row"><b>📅 Datum písemky:</b> <input type="date" id="examDate" value="${S.exam}"> <span class="muted">– příští týden; nastav ho a budu odpočítávat.</span></div></div>
  <h2>Co bude v písemce</h2>
  <div class="grid g4">${Object.entries(TOPICS).map(([k, t]) => { const p = topicProgress(k); return `
    <a href="#/t/${k}" style="text-decoration:none;color:inherit"><div class="card topic-card" style="--c:${t.color};margin:0">
      <div class="points">${t.points} b.</div><div><b>${t.icon} ${t.name}</b></div>
      <div class="muted" style="font-size:.85rem;margin:6px 0">${p.l}/${p.L} kartiček · ${p.p}/${p.P} příkladů</div>
      <div class="prog"><i style="width:${p.pct}%"></i></div></div></a>`; }).join('')}</div>
  <div class="card">
    <h3>📌 Pravidla (ze stránky předmětu)</h3>
    <ul>
      <li><b>Maximum 30 bodů</b>, 4 typy příkladů: SQL vyhodnocování a optimalizace (max <b>9</b>), MongoDB (<b>7</b>), Cypher (<b>7</b>), XPath/XQuery (<b>7</b>).</li>
      <li>Příklady „v rozsahu příkladů řešených na cvičení" + může být <b>doplňující otázka na princip / vyhodnocení</b>.</li>
      <li><b>Na papír, open book</b> – tištěné a psané materiály OK, <b>bez webu a elektroniky</b>. ➜ vytiskni si <a href="#/cheat">tahák</a> a PDF poznámky!</li>
      <li>Cca <b>60 minut</b> (max 90).</li>
      <li><b>Důležité jsou správně použité konstrukce a principy, syntaktické chyby nejsou tak významné.</b> 🙌</li>
    </ul>
  </div>
  <div class="card plan"><h3>🗓️ Plán na 7 dní <span class="muted" style="font-size:.85rem;font-weight:400">— odškrtávej, dělá to radost</span></h3>
    <div class="grid g2">${PLAN.map((d, di) => `<div><b>${d.day}</b>${d.items.map((it, ii) => { const k = di + ':' + ii; return `<label><input type="checkbox" data-k="${k}" ${S.plan[k] ? 'checked' : ''}><span class="${S.plan[k] ? 'done' : ''}">${it}</span></label>`; }).join('')}</div>`).join('')}</div>
  </div>
  <div class="card"><h3>🧠 Jak to používat a nevyhořet</h3>
    <ul><li>Spusť 🍅 časovač (vpravo dole). 25 min práce, 5 min pauza. Po 2–3 kolech skonči.</li>
    <li>Každé téma má <b>Učení</b> (krátké kartičky, 2–6 min), <b>Příklady</b> (skutečné příklady z cvičení s řešením), <b>Laboratoř</b> (sandboxy / kalkulačky) a <b>Pasti</b> (všechny klasické chyby na jednom místě).</li>
    <li>Zasekl/a ses nebo nudíš? Klikni na <b>🎲 Dej mi JEDNU věc</b>.</li>
    <li>Občas piš odpovědi rukou – písemka je na papír.</li></ul></div>`;
  $('#examDate').onchange = e => { S.exam = e.target.value; save(); renderTop(); };
  $$('.plan input').forEach(cb => cb.onchange = () => { S.plan[cb.dataset.k] = cb.checked; save(); cb.nextElementSibling.className = cb.checked ? 'done' : ''; if (cb.checked) addXP(5, '✔'); });
}

/* ===================== TOPIC ===================== */
function renderTopic(v, t, tab) {
  const T = TOPICS[t];
  const tabs = [['learn', '📖 Učení'], ['practice', '✍️ Příklady'], ['lab', t === 'sql' ? '🧮 Kalkulačky' : t === 'mongo' ? '🍃 Sandbox' : t === 'cypher' ? '🕸️ Průzkumník cest' : '🌲 XPath sandbox'], ['traps', '⚠️ Pasti']];
  v.style.setProperty('--c', T.color);
  v.innerHTML = `<h1 class="page">${T.icon} ${T.name} <span class="tag">max ${T.points} b.</span></h1>
   <div class="row tabs noprint" style="margin:10px 0 4px">${tabs.map(([k, l]) => `<a class="btn ${k === tab ? '' : 'ghost'} small" href="#/t/${t}/${k}" style="${k === tab ? 'background:' + T.color : ''};text-decoration:none">${l}</a>`).join('')}</div>
   <div id="tab"></div>`;
  const el = $('#tab');
  if (tab === 'practice') renderPractice(el, t);
  else if (tab === 'lab') ({ sql: renderSqlLab, mongo: renderMongoLab, cypher: renderCypherLab, xml: renderXmlLab })[t](el);
  else if (tab === 'traps') renderTraps(el, t);
  else renderLearn(el, t);
}

function renderLearn(el, t) {
  document.body.classList.add('has-navrow');
  const Ls = LESSONS[t];
  let i = Math.min(S.pos[t] || 0, Ls.length - 1);
  const draw = () => {
    S.pos[t] = i; save();
    const c = Ls[i], key = t + ':' + i;
    el.innerHTML = `
     <div class="stepper">${Ls.map((_, j) => `<button data-j="${j}" class="${S.done[t + ':' + j] ? 'done' : ''} ${j === i ? 'cur' : ''}" title="${esc(Ls[j].t)}">${j + 1}</button>`).join('')}</div>
     <div class="card chunk">
       <div class="row"><h2 style="margin:0">${c.t}</h2><span class="spacer"></span><span class="time">⏱ ~${c.min} min · kartička ${i + 1}/${Ls.length}</span></div>
       <div>${c.html}</div>
       ${c.check ? `<div class="check"><b>⚡ Rychlá kontrola:</b> ${c.check.q}<div id="opts">${c.check.opts.map((o, j) => `<button class="opt" data-j="${j}">${esc(o)}</button>`).join('')}</div><div class="why" id="why"></div></div>` : ''}
       <div class="row navrow" style="margin-top:18px">
         <button class="btn ghost" id="prev" ${i === 0 ? 'disabled' : ''}>← Zpět</button>
         <button class="btn ghost ai-only" id="aiExplain">🤖 Vysvětli jinak</button>
         <span class="spacer"></span>
         <button class="btn" id="next" style="background:${TOPICS[t].color}">${S.done[key] ? 'Další →' : '✓ Rozumím, další →'}</button>
       </div>
     </div>
     <p class="muted" style="font-size:.85rem">${isTouch ? 'Mezi kartičkami se přesouvej tažením ← →.' : 'Klávesnice: ← / → pro přechod mezi kartičkami.'}</p>`;
    onSwipe($('.chunk', el), () => next(), () => { if (i > 0) { i--; draw(); } });
    addCopyButtons(el);
    $$('.stepper button', el).forEach(b => b.onclick = () => { i = +b.dataset.j; draw(); });
    $('#prev').onclick = () => { if (i > 0) { i--; draw(); } };
    $('#next').onclick = next;
    $('#aiExplain').onclick = () => aiAsk('Tuhle kartičku úplně nechápu. Vysvětli mi ji jinak a jednodušeji, s jedním malým příkladem.');
    if (c.check) $$('#opts .opt', el).forEach(b => b.onclick = () => {
      const j = +b.dataset.j, ok = j === c.check.a;
      $$('#opts .opt', el).forEach(x => x.classList.remove('wrong'));
      b.classList.add(ok ? 'right' : 'wrong');
      $('#why').innerHTML = (ok ? '✅ ' : '❌ Ne tak úplně. ') + (ok ? c.check.why : 'Zkus to znovu!');
      if (ok) { $$('#opts .opt', el)[c.check.a].classList.add('right'); if (!S.checks[key]) { S.checks[key] = 1; addXP(5, 'správně!'); } }
    });
  };
  const next = () => {
    const key = t + ':' + i;
    if (!S.done[key]) { S.done[key] = true; addXP(10, '📖'); }
    if (Ls.every((_, j) => S.done[t + ':' + j]) && !S.done[t + ':all']) { S.done[t + ':all'] = true; save(); confetti(40); toast('🎉 Všechny kartičky ' + TOPICS[t].short + ' hotové! Teď procvičuj.'); }
    if (i < Ls.length - 1) { i++; draw(); } else { location.hash = '#/t/' + t + '/practice'; }
    renderNav();
  };
  document.onkeydown = e => { if (!location.hash.includes('/learn') && location.hash !== '#/t/' + t) return; if (e.target.matches('input,textarea')) return; if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft' && i > 0) { i--; draw(); } };
  draw();
}

function renderTraps(el, t) {
  const box = document.createElement('div');
  let html = '';
  LESSONS[t].forEach((c, i) => {
    box.innerHTML = c.html;
    const traps = $$('.trap, .fix', box);
    if (traps.length) html += `<div class="card"><h3 style="margin-bottom:4px">${c.t}</h3>${traps.map(x => x.outerHTML).join('')}<a href="#/t/${t}/learn" data-i="${i}" class="goto" style="font-size:.85rem">→ otevřít kartičku</a></div>`;
  });
  el.innerHTML = `<p class="muted">Všechny klasické chyby z řešení cvičení (varianty „INCORRECT") a z lekcí na jednom místě. Přečti si to večer před písemkou.</p>` + html;
  $$('.goto', el).forEach(a => a.onclick = () => { S.pos[t] = +a.dataset.i; save(); });
}

/* ===================== PRACTICE ===================== */
let practiceDB = null;
function loadAll(db) { for (const s of splitStatements(ZOO_SCRIPT + '\n' + MOVIES_SCRIPT)) MiniMongo.run(s, db); return db; }
function splitStatements(src) {
  src = src.split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
  const out = []; let depth = 0, cur = '', q = null;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) { cur += ch; if (ch === '\\') { cur += src[++i] || ''; continue; } if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { q = ch; cur += ch; continue; }
    if ('([{'.includes(ch)) depth++;
    if (')]}'.includes(ch)) depth--;
    if (depth === 0 && ch === ';') { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
    if (depth === 0 && ch === '\n' && /^\s*db\./.test(src.slice(i + 1)) && cur.trim()) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function runMongo(src, db) {
  const parts = splitStatements(src);
  if (!parts.length) return '<span class="meta">(nic ke spuštění)</span>';
  return parts.map(p => {
    let h = parts.length > 1 ? `<span class="meta">&gt; ${esc(p.split('\n')[0].slice(0, 90))}${p.includes('\n') ? ' …' : ''}</span>\n` : '';
    try {
      const r = MiniMongo.run(p, db);
      if (r.docs) h += r.docs.length ? r.docs.map(d => esc(MiniMongo.fmt(d))).join('\n') + `\n<span class="meta">(${r.docs.length} dokument${r.docs.length === 1 ? '' : r.docs.length < 5 ? 'y' : 'ů'})</span>` : '<span class="meta">(žádné dokumenty)</span>';
      else h += esc(MiniMongo.fmt(r.value));
    } catch (e) { h += '<span class="err">⛔ ' + esc(e.message) + '</span>'; }
    return h;
  }).join('\n\n');
}
function runXPathHTML(expr) {
  try { const r = evalXPath(expr); return r; } catch (e) { return '<span class="err">⛔ ' + esc(e.message) + '</span>'; }
}

function renderPractice(el, t) {
  const P = PRACTICE[t];
  const solvedN = P.filter((_, i) => S.solved[t + ':' + i]).length;
  el.innerHTML = `<div class="row"><p class="muted" style="margin:6px 0">Nejdřív napiš odpověď (na papír nebo do pole), <i>pak</i> se podívej. ${t === 'mongo' ? 'Odpověď můžeš <b>spustit</b> nad daty zoo + filmů.' : t === 'xml' ? 'XPath odpovědi jde <b>spustit</b> nad XML s lety (engine XPath 1.0 – omezení viz Laboratoř). XQuery: na papír.' : t === 'cypher' ? 'Neo4j v prohlížeči neběží – piš na papír. S otázkami typu *1..5 pomůže průzkumník cest v Laboratoři.' : 'Výpočty si ověř v záložce Kalkulačky.'}</p>
   <span class="spacer"></span><b>${solvedN}/${P.length} ✅</b></div>
   ${t === 'sql' ? `<div class="card" id="gen"></div>` : ''}
   ${P.map((p, i) => {
     const k = t + ':' + i; const runnable = t === 'mongo' || (t === 'xml' && /XPath/.test(p.q));
     return `<details class="task ${S.solved[k] ? 'solved' : ''}" id="task-${i}">
     <summary><span class="num">${S.solved[k] ? '✓' : i + 1}</span><span>${p.q}</span><span class="diff">${p.d}</span></summary>
     <div class="body">
       <textarea data-k="${k}" placeholder="Tvoje odpověď…">${esc(S.answers[k] || '')}</textarea>
       <div class="row" style="margin-top:8px">
         ${runnable ? `<button class="btn small run" data-i="${i}">▶ Spustit moji odpověď</button>` : ''}
         ${p.hint ? `<button class="btn ghost small hint" data-i="${i}">💡 Nápověda</button>` : ''}
         <button class="btn ghost small show" data-i="${i}">👀 Ukázat řešení</button>
         <button class="btn ghost small ai-only aichk" data-i="${i}">🤖 Zkontroluj s AI</button>
       </div>
       <div class="out" id="out-${i}" style="display:none"></div>
       <div class="tip" id="hint-${i}" style="display:none">${p.hint || ''}</div>
       <div class="sol" id="sol-${i}"><h4 style="margin:12px 0 4px">Řešení</h4>${p.sol}
         <div class="row" style="margin-top:10px"><span>Jak to šlo?</span>
          <button class="btn good small got" data-i="${i}">✅ Zvládl/a jsem</button>
          <button class="btn bad small nope" data-i="${i}">🔁 Ještě ne</button>
          ${runnable ? `<button class="btn ghost small runsol" data-i="${i}">▶ Spustit řešení</button>` : ''}</div>
       </div>
     </div></details>`; }).join('')}`;
  $$('textarea', el).forEach(ta => ta.oninput = () => { S.answers[ta.dataset.k] = ta.value; save(); });
  const runIt = (i, src) => {
    const o = $('#out-' + i); o.style.display = 'block';
    o.innerHTML = t === 'mongo' ? runMongo(src, loadAll(new MiniMongo.DB())) : splitAlternatives(src).map(x => (splitAlternatives(src).length > 1 ? '<span class="meta">&gt; ' + esc(x) + '</span>\n' : '') + runXPathHTML(x)).join('\n\n');
  };
  $$('.run', el).forEach(b => b.onclick = () => { const i = +b.dataset.i; runIt(i, $(`textarea[data-k="${t}:${i}"]`).value); });
  $$('.runsol', el).forEach(b => b.onclick = () => { const i = +b.dataset.i; const pre = $('#sol-' + i + ' pre'); runIt(i, pre.innerText.replace(/copy$/, '')); });
  $$('.hint', el).forEach(b => b.onclick = () => { const h = $('#hint-' + b.dataset.i); h.style.display = h.style.display === 'none' ? 'block' : 'none'; });
  $$('.show', el).forEach(b => b.onclick = () => $('#sol-' + b.dataset.i).classList.toggle('show'));
  $$('.got', el).forEach(b => b.onclick = () => { const i = +b.dataset.i, k = t + ':' + i; if (!S.solved[k]) { S.solved[k] = true; addXP(15, '✍️'); } const d = $('#task-' + i); d.classList.add('solved'); d.querySelector('.num').textContent = '✓'; d.open = false; const n = $('#task-' + (i + 1)); if (n) { n.open = true; n.scrollIntoView({ behavior: 'smooth', block: 'center' }); } renderNav(); if (PRACTICE[t].every((_, j) => S.solved[t + ':' + j])) confetti(40); });
  $$('.aichk', el).forEach(b => b.onclick = () => {
    const i = +b.dataset.i, p = P[i], ans = (S.answers[t + ':' + i] || '').trim();
    const ctx = `Příklad (${TOPICS[t].name}): ${htmlText(p.q)}\n\nVzorové řešení (celé ho studentovi neukazuj, pokud o něj výslovně nežádá):\n${htmlText(p.sol)}\n\nOdpověď studenta:\n${ans || '(zatím nic nenapsal/a)'}`;
    aiAsk(ans ? 'Zkontroluj moji odpověď.' : 'Nevím, jak začít. Dej mi nápovědu, ne celé řešení.', ctx);
  });
  $$('.nope', el).forEach(b => b.onclick = () => { toast('🔁 V pohodě. Projdi si řešení a zkus to zítra znovu.'); });
  if (t === 'sql') renderGenerator($('#gen'));
}
function splitAlternatives(src) {
  return src.replace(/\(:[\s\S]*?:\)/g, '').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean).flatMap(block => {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    // treat each line starting with / or ( or a function as separate expression when lines look independent
    const starts = lines.filter(l => /^(\/|\(|[a-z-]+\()/.test(l));
    return starts.length === lines.length ? lines : [lines.join(' ')];
  });
}

/* ===================== SQL generator ===================== */
function genProblem() {
  const B = pick([4096, 8192]), row = pick([50, 64, 80, 100, 128, 200]), n = pick([20000, 30000, 50000, 80000, 100000, 120000]);
  const bR = Math.floor(B / row), pR = Math.ceil(n / bR), fI = pick([50, 100, 200]), bI = pick([100, 150, 200]);
  const I = Math.ceil(Math.log(n) / Math.log(fI));
  const nS = pick([500, 1000, 2000, 5000]), rowS = pick([64, 100, 128, 200]), bS = Math.floor(B / rowS), pS = Math.ceil(nS / bS);
  const M = pick([3, 4, 5, 7, 12]);
  const k = Math.round(n * pick([0.005, 0.01, 0.1, 0.5]));
  const outer = Math.min(pR, pS), inner = Math.max(pR, pS);
  const nl = outer + Math.ceil(outer / Math.max(M - 2, 1)) * inner;
  const runs0 = Math.ceil(pR / M); let passes = 1, r = runs0; const seq = [runs0]; while (r > 1) { r = Math.ceil(r / (M - 1)); seq.push(r); passes++; }
  const qs = [
    { q: 'b<sub>R</sub> (řádků na stránku)', a: bR, s: `⌊${B}/${row}⌋ = ${bR}` },
    { q: 'p<sub>R</sub>', a: pR, s: `⌈${n}/${bR}⌉ = ${pR}` },
    { q: 'I(A,R) – hloubka indexu (A unikátní)', a: I, s: `⌈log ${n} / log ${fI}⌉ = ⌈${(Math.log10(n)).toFixed(2)}/${Math.log10(fI).toFixed(2)}⌉ = ${I}` },
    { q: '<code>WHERE A = x</code> přes unikátní index (heap tabulka)', a: I + 1, s: `I + 1 = ${I + 1}` },
    { q: `<code>WHERE A &lt; ${k + 1}</code> (A = 1..${n}, rovnoměrně) přes <b>neclusterovaný</b> index`, a: I + Math.ceil(k / bI) + k, s: `I + ⌈k/b<sub>I</sub>⌉ + k = ${I} + ${Math.ceil(k / bI)} + ${k} = ${I + Math.ceil(k / bI) + k} (vs full scan ${pR} → ${I + Math.ceil(k / bI) + k < pR ? 'vyhrává index' : 'vyhrává scan'})` },
    { q: `stejný rozsah přes <b>cluster</b> index`, a: I + Math.ceil(k / bI) + Math.ceil(k / bR), s: `I + ⌈k/b<sub>I</sub>⌉ + ⌈k/b<sub>R</sub>⌉ = ${I} + ${Math.ceil(k / bI)} + ${Math.ceil(k / bR)} = ${I + Math.ceil(k / bI) + Math.ceil(k / bR)}` },
    { q: 'p<sub>S</sub>', a: pS, s: `b<sub>S</sub> = ⌊${B}/${rowS}⌋ = ${bS}; p<sub>S</sub> = ⌈${nS}/${bS}⌉ = ${pS}` },
    { q: `Nested loops join R ⋈ S s M = ${M} (vhodně zvol vnější relaci)`, a: nl, s: `vnější = menší (${outer} stránek): ${outer} + ⌈${outer}/${M - 2}⌉·${inner} = ${nl}` },
    { q: `Externí řazení R s M = ${M}: celkem I/O (2·průchody·p)`, a: 2 * passes * pR, s: `běhy: ${seq.join(' → ')} ⇒ ${passes} průchody; 2·${passes}·${pR} = ${2 * passes * pR}` }
  ];
  const text = `BLOCKSIZE = ${B} B. Relace <b>R</b>: n<sub>R</sub> = ${n}, ROWAVG = ${row} B, unikátní atribut A s B+tree indexem: f<sub>I</sub> = ${fI}, b<sub>I</sub> = ${bI}. Relace <b>S</b>: n<sub>S</sub> = ${nS}, ROWAVG = ${rowS} B. Paměť M = ${M} stránek.`;
  return { text, qs };
}
function renderGenerator(el, opts, fresh) {
  opts = opts || {};
  const keep = !opts.mock;                       // the practice generator remembers its problem + answers; the mock exam does not
  if (keep && (fresh || !S.gen || !S.gen.P)) { S.gen = { P: genProblem(), vals: {}, checked: false }; save(); }
  const P = keep ? S.gen.P : genProblem();
  el.innerHTML = `<h3 style="margin-top:0">🎲 Náhodný příklad na cenu ${opts.mock ? '' : '<span class="muted" style="font-size:.85rem;font-weight:400">(pokaždé nová čísla – neomezené procvičování)</span>'}</h3>
   <p>${P.text}</p><p class="muted" style="font-size:.85rem">Uznává se odchylka ±10 % (zaokrouhlování se liší — vyučujícímu jde o postup). Tady počítej řádků/stránku = ⌊BLOCKSIZE/ROWAVG⌋.</p>
   <table>${P.qs.map((q, i) => `<tr><td>${i + 1}. ${q.q}</td><td style="width:140px"><input type="number" data-i="${i}" value="${keep && S.gen.vals[i] != null ? S.gen.vals[i] : ''}"></td><td style="width:44%" class="res" id="gr-${i}"></td></tr>`).join('')}</table>
   <div class="row"><button class="btn" id="gcheck">Zkontrolovat</button><button class="btn ghost" id="gnew">Nový příklad</button><span id="gscore" class="big"></span></div>`;
  $('#gnew', el).onclick = () => renderGenerator(el, opts, true);
  if (keep) $$('input[data-i]', el).forEach(inp => inp.oninput = () => { S.gen.vals[inp.dataset.i] = inp.value; save(); });
  const check = award => {
    let ok = 0;
    P.qs.forEach((q, i) => { const v = +$(`input[data-i="${i}"]`, el).value; const good = v && Math.abs(v - q.a) <= Math.max(2, 0.1 * q.a); if (good) ok++; $('#gr-' + i, el).innerHTML = (good ? '✅ ' : '❌ ') + q.s; });
    $('#gscore', el).textContent = ` ${ok}/${P.qs.length}`;
    if (award && !opts.mock) { addXP(ok * 2, '🧮'); if (ok >= P.qs.length * 0.8) confetti(); }
    if (keep && !S.gen.checked) { S.gen.checked = true; save(); }
  };
  $('#gcheck', el).onclick = () => check(true);
  if (keep && S.gen.checked) check(false);       // coming back to an already-checked problem: show the results again, no extra XP
}

/* ===================== SQL LAB ===================== */
function renderSqlLab(el) {
  const F = (id, label, val, hint) => `<label class="fld"><span>${label}</span><input type="number" id="${id}" value="${val}" min="0">${hint ? `<small>${hint}</small>` : ''}</label>`;
  el.innerHTML = `${LEGEND()}<div class="lab">
   <section class="card lab-c"><h3>📊 Statistiky</h3><p class="lab-d">Z BLOCKSIZE, ROWAVG a počtu řádků spočítá ${sym.b()}, ${sym.p()} a hloubku indexu ${sym.I('')}.</p>
    <div class="lab-body"><div class="lab-in"><div class="flds">
      ${F('s_bs', 'BLOCKSIZE (B)', 4096)}${F('s_ra', 'ROWAVG (B)', 60)}${F('s_n', sym.n() + ' řádků', 30000)}${F('s_f', sym.fI() + ' větvení', 100)}${F('s_v', 'různých klíčů', 30000, 'ne-NULL hodnoty v indexu')}
    </div></div><div class="lab-out" id="s_out"></div></div><div class="lab-vis" id="s_vis"></div></section>

   <section class="card lab-c"><h3>🔎 Selekce / rozsah</h3><p class="lab-d">Porovná full scan a přístupy přes index pro ${sym.k()} vyhovujících řádků.</p>
    <div class="lab-body"><div class="lab-in"><div class="flds">
      ${F('r_p', sym.p() + ' stránek', 442)}${F('r_b', sym.b() + ' řádků/str.', 68)}${F('r_i', sym.I('') + ' hloubka', 3)}${F('r_bi', sym.bI() + ' klíčů/list', 150)}${F('r_k', sym.k() + ' shod', 150)}
    </div><button class="btn ghost small" id="r_take">⤴ převzít ${sym.p()}, ${sym.b()}, ${sym.I('')} ze Statistik</button></div>
    <div class="lab-out" id="r_out"></div></div><div class="lab-vis" id="r_vis"></div></section>

   <section class="card lab-c"><h3>🔁 Nested loops join</h3><p class="lab-d">Bloková varianta: 1 stránka na výstup, 1 na vnitřní relaci, zbytek (${sym.M()} − 2) pro vnější.</p>
    <div class="lab-body"><div class="lab-in"><div class="flds">
      ${F('j_r', sym.p('R') + ' stránek', 3)}${F('j_s', sym.p('S') + ' stránek', 500)}${F('j_m', sym.M() + ' paměť', 4, 'stránek, ≥ 3')}
    </div></div><div class="lab-out" id="j_out"></div></div><div class="lab-vis" id="j_vis"></div></section>

   <section class="card lab-c"><h3>🗂️ Externí řazení / merge join</h3><p class="lab-d">Průchod 0 vytvoří běhy po ${sym.M()} stránkách, další průchody slučují po ${sym.M()} − 1.</p>
    <div class="lab-body"><div class="lab-in"><div class="flds">
      ${F('o_p', sym.p() + ' stránek', 250)}${F('o_m', sym.M() + ' paměť', 5, 'stránek, ≥ 3')}${F('o_p2', sym.p('S') + ' stránek', 10, 'druhý vstup merge joinu')}
    </div></div><div class="lab-out" id="o_out"></div></div><div class="lab-vis" id="o_vis"></div></section>
  </div>`;
  const g = id => +$('#' + id).value || 0;
  const err = m => `<div class="lab-err">⚠️ ${m}</div>`;
  const calc = () => {
    // statistiky
    const bs = g('s_bs'), ra = g('s_ra'), n = g('s_n'), f = g('s_f'), vv = g('s_v');
    const b = ra > 0 ? Math.floor(bs / ra) : 0, p = b > 0 ? Math.ceil(n / b) : 0, Iraw = vv > 1 && f > 1 ? Math.log10(vv) / Math.log10(f) : 0;
    $('#s_out').innerHTML = !(b > 0) ? err('ROWAVG musí být kladné a ≤ BLOCKSIZE.') : f < 2 ? err(sym.fI() + ' musí být ≥ 2.') : CALC(null, [
      ['řádků na stránku', `${sym.b()} = ⌊${fmtN(bs)} / ${ra}⌋`, b],
      ['stránek relace', `${sym.p()} = ⌈${fmtN(n)} / ${b}⌉`, p],
      ['hloubka indexu', `${sym.I('')} = ⌈log ${fmtN(vv)} / log ${f}⌉ = ⌈${Math.log10(vv).toFixed(2)} / ${Math.log10(f).toFixed(2)}⌉ = ⌈${Iraw.toFixed(2)}⌉`, Math.ceil(Iraw)]
    ]);
    $('#s_vis').innerHTML = b > 0 && vv > 1 && f > 1 ? `<div class="lab-vg">${PAGE(b)}${TREE(vv, f)}</div>` : '';
    // selekce
    const P = g('r_p'), bR = Math.max(g('r_b'), 1), I = g('r_i'), bI = Math.max(g('r_bi'), 1), k = g('r_k');
    const lf = Math.ceil(k / bI);
    const rows = [
      ['full scan', `${sym.p()}`, P, true],
      ['neclusterovaný index', `${sym.I('')} + ⌈${sym.k()}/${sym.bI()}⌉ + ${sym.k()} = ${I} + ${lf} + ${k}`, I + lf + k, true],
      ['cluster index', `${sym.I('')} + ⌈${sym.k()}/${sym.bI()}⌉ + ⌈${sym.k()}/${sym.b()}⌉ = ${I} + ${lf} + ${Math.ceil(k / bR)}`, I + lf + Math.ceil(k / bR), true],
      ['jen index (index-only)', `${sym.I('')} + ⌈${sym.k()}/${sym.bI()}⌉ = ${I} + ${lf}`, I + lf],
      ['unikátní index, k = 1 (heap)', `${sym.I('')} + 1`, I + 1],
      ['přístup do IOT', `${sym.I('')}`, I]
    ];
    const best = Math.min(...rows.filter(r => r[3]).map(r => r[2]));
    $('#r_out').innerHTML = `<table class="lab-t"><thead><tr><th>způsob</th><th>vzorec</th><th>cena</th></tr></thead><tbody>${rows.map(([l, fm, c, full], i) =>
      `${i === 3 ? '<tr class="sep"><td colspan="3">jiné situace (nevrací celé řádky / jen k = 1)</td></tr>' : ''}<tr class="${full && c === best ? 'best' : ''}"><td>${full && c === best ? '⭐ ' : ''}${l}</td><td>${fm}</td><td class="num">${fmtN(c)}</td></tr>`).join('')}</tbody></table>
      <p class="lab-note">⭐ = nejlevnější způsob, jak získat celé řádky pro ${sym.k()} = ${fmtN(k)} shod.</p>`;
    $('#r_vis').innerHTML = BARS(rows.filter(r => r[3]).map(r => [r[0], r[2]]), { title: 'Celé řádky pro k = ' + fmtN(k), log: true });
    // nested loops
    const r = g('j_r'), s = g('j_s'), M = g('j_m'), o = Math.min(r, s), in_ = Math.max(r, s);
    if (M < 3) { $('#j_out').innerHTML = err(sym.M() + ' musí být ≥ 3.'); $('#j_vis').innerHTML = ''; }
    else {
      const chunks = Math.ceil(o / (M - 2)), cost = o + chunks * in_, rev = in_ + Math.ceil(in_ / (M - 2)) * o;
      $('#j_out').innerHTML = CALC(null, [
        ['vnější = menší relace', `vnější ${fmtN(o)} str., vnitřní ${fmtN(in_)} str.`],
        ['počet dávek vnější relace', `⌈${fmtN(o)} / (${sym.M()} − 2)⌉ = ⌈${fmtN(o)} / ${M - 2}⌉`, chunks],
        ['cena = vnější + dávky · vnitřní', `${fmtN(o)} + ${chunks} · ${fmtN(in_)}`, cost]
      ]) + `<p class="lab-note">${M >= o + 2 ? `${sym.M()} ≥ menší + 2 → obě relace se čtou jen jednou. ` : ''}Opačné pořadí by stálo ${fmtN(rev)}.</p>`;
      $('#j_vis').innerHTML = `<div class="lab-vg">${MEM(Math.min(M, 14))}${NLVIS(o, in_, M)}</div>`;
    }
    // řazení
    const p1 = g('o_p'), Mo = g('o_m'), p2 = g('o_p2');
    if (Mo < 3 || p1 < 1) { $('#o_out').innerHTML = err(sym.M() + ' musí být ≥ 3 a ' + sym.p() + ' ≥ 1.'); $('#o_vis').innerHTML = ''; }
    else {
      const sortInfo = pp => { if (pp < 1) return { seq: [0], passes: 0, cost: 0 }; const seq = [Math.ceil(pp / Mo)]; while (seq[seq.length - 1] > 1) seq.push(Math.ceil(seq[seq.length - 1] / (Mo - 1))); return { seq, passes: seq.length, cost: 2 * seq.length * pp }; };
      const a = sortInfo(p1), b2 = sortInfo(p2);
      $('#o_out').innerHTML = CALC(null, [
        ['běhy po průchodu 0', `⌈${fmtN(p1)} / ${Mo}⌉`, a.seq[0]],
        [`slučování po ${sym.M()} − 1 = ${Mo - 1}`, `běhy: ${a.seq.join(' → ')} ⇒ ${a.passes} ${a.passes === 1 ? 'průchod' : a.passes < 5 ? 'průchody' : 'průchodů'}`],
        ['cena řazení = 2 · průchody · p', `2 · ${a.passes} · ${fmtN(p1)}`, a.cost],
        ['merge join = sort(R) + sort(S) + p_R + p_S', `${fmtN(a.cost)} + ${fmtN(b2.cost)} + ${fmtN(p1)} + ${fmtN(p2)}`, a.cost + b2.cost + p1 + p2]
      ]);
      $('#o_vis').innerHTML = RUNS(p1, Mo);
    }
  };
  $('#r_take').onclick = () => {
    const bs = g('s_bs'), ra = g('s_ra'), n = g('s_n'), f = g('s_f'), vv = g('s_v'), b = Math.floor(bs / ra);
    if (!(b > 0) || f < 2 || vv < 2) return toast('Nejdřív vyplň Statistiky.');
    $('#r_p').value = Math.ceil(n / b); $('#r_b').value = b; $('#r_i').value = Math.ceil(Math.log10(vv) / Math.log10(f)); calc();
  };
  $$('input', el).forEach(i => i.oninput = calc); calc();
}

/* ===================== MONGO LAB ===================== */
let sandboxDB = null;
function renderMongoLab(el) {
  if (!sandboxDB) sandboxDB = loadAll(new MiniMongo.DB());
  const examples = ['db.animal.find()', 'db.animal.find({}, {_id: 0, name: 1, food: 1})', 'db.animal.find({food: {$all: ["leaves", "eggs"]}})', 'db.animal.find({"feedings.employee_id": 1, "feedings.food": "larvae"}, {name: 1})', 'db.animal.find({feedings: {$elemMatch: {employee_id: 1, food: "larvae"}}}, {name: 1})', 'db.employee.find({name: {last: "Johnson", first: "Alice"}})', 'db.actors.find({movies: {$size: 0}})', 'db.movies.find({actors: {$regex: /ova$/}}, {"actors.$": 1})', 'db.movies.find({"awards.type": "Czech Lion", "awards.year": 2005}, {awards: 1})', 'db.animal.aggregate([{$group: {_id: "$origin", n: {$sum: 1}}}, {$sort: {n: -1}}])', 'db.animal.updateOne({name: "Oskar"}, {$pop: {food: 1}})'];
  el.innerHTML = `
  <div class="card sandbox">
    <div class="row"><h3 style="margin:0">🍃 Mongo sandbox</h3><span class="spacer"></span><button class="btn ghost small" id="mreset">↺ Obnovit data</button><button class="btn ghost small" id="mdata">📦 Zobrazit data</button></div>
    <p class="muted" style="font-size:.88rem">Kolekce: <code>animal</code>, <code>enclosure</code>, <code>employee</code> (zoo z cvičení) a <code>actors</code>, <code>movies</code> (malý vzorek podle příkladů z přednášek). Podporuje find/projekci/sort/skip/limit, všechny query a update operátory z předmětu a aggregate se $match $project $group $unwind $lookup $sort $limit… Ctrl/⌘+Enter spustí.</p>
    <textarea id="mcode" class="code" spellcheck="false">${esc(S.mongoCode || 'db.animal.find({ food: "leaves" }, { _id: 0, name: 1, food: 1 })')}</textarea>
    <div class="row" style="margin-top:8px"><button class="btn" id="mrun">▶ Spustit</button><span class="muted" style="font-size:.85rem">Zkus třeba:</span></div>
    <div class="chips">${examples.map(e => `<button class="chip">${esc(e)}</button>`).join('')}</div>
    <div class="out" id="mout"><span class="meta">Tady se objeví výstup.</span></div>
  </div>
  <div class="card" id="mdatabox" style="display:none"></div>`;
  const run = () => { S.mongoCode = $('#mcode').value; save(); $('#mout').innerHTML = runMongo($('#mcode').value, sandboxDB); };
  $('#mrun').onclick = run;
  $('#mcode').onkeydown = e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') run(); };
  $$('.chip', el).forEach(c => c.onclick = () => { $('#mcode').value = c.textContent; run(); });
  $('#mreset').onclick = () => { sandboxDB = loadAll(new MiniMongo.DB()); toast('Data obnovena'); };
  $('#mdata').onclick = () => { const b = $('#mdatabox'); b.style.display = b.style.display === 'none' ? 'block' : 'none'; b.innerHTML = '<h3>Aktuální data</h3>' + ['animal', 'enclosure', 'employee', 'actors', 'movies'].map(c => `<details><summary><b>${c}</b> (${sandboxDB.getCollection(c).docs.length})</summary><div class="out">${esc(sandboxDB.getCollection(c).docs.map(d => MiniMongo.fmt(d)).join('\n'))}</div></details>`).join(''); };
}

/* ===================== CYPHER LAB ===================== */
function trails(from, to, min, max, directed) {
  const E = AIRPORT_GRAPH.edges.map((e, i) => ({ a: e[0], b: e[1], price: e[2], i }));
  const res = [];
  const dfs = (node, path, used) => {
    if (path.length >= min && (!to || node === to)) res.push(path.slice());
    if (path.length === max) return;
    for (const e of E) {
      if (used.has(e.i)) continue;
      let nxt = null;
      if (e.a === node) nxt = e.b; else if (!directed && e.b === node) nxt = e.a;
      if (!nxt) continue;
      used.add(e.i); path.push({ e, to: nxt }); dfs(nxt, path, used); path.pop(); used.delete(e.i);
    }
  };
  dfs(from, [], new Set());
  return res.map(p => ({ nodes: [from, ...p.map(x => x.to)], price: p.reduce((s, x) => s + x.e.price, 0), edges: p.map(x => x.e) }));
}
function renderCypherLab(el) {
  const N = AIRPORT_GRAPH.nodes;
  const opts = (sel, any) => (any ? '<option value="">(libovolné)</option>' : '') + Object.keys(N).map(k => `<option ${k === sel ? 'selected' : ''}>${k}</option>`).join('');
  el.innerHTML = `
  <div class="card"><h3 style="margin-top:0">🕸️ Průzkumník cest – graf letišť z cvičení</h3>
   <p class="muted" style="font-size:.9rem">Uvidíš přesně, co vrátí MATCH s proměnnou délkou. Sémantika Cypheru: hrana se v jedné cestě nesmí opakovat, uzly ano.</p>
   <svg class="graph" viewBox="0 0 720 340" width="100%" id="gsvg"></svg>
   <div class="row">z <select id="cf">${opts('sf')}</select> do <select id="ct">${opts('ny', true)}</select>
     hran <input type="number" id="cmin" value="1" min="0" style="width:60px"> .. <input type="number" id="cmax" value="5" min="1" max="7" style="width:60px">
     <label><input type="checkbox" id="cdir" checked> orientovaně (-&gt;)</label>
     řazení <select id="csort"><option value="price">podle ceny</option><option value="len">podle délky</option><option value="none">žádné</option></select>
     limit <input type="number" id="clim" value="0" style="width:60px"></div>
   <div class="chips"><button class="chip" data-p="sf,,1,1">Dotaz 2: přímé lety ze sf</button><button class="chip" data-p="sf,,1,5">Dotaz 3: ze sf, ≤4 přestupy</button><button class="chip" data-p="sf,ny,1,5">Dotaz 4: sf→ny ≤4 přestupy</button><button class="chip" data-p="sf,ny,1,5,3">Dotaz 5: 3 nejlevnější</button><button class="chip" data-p="da,,1,5,0,1">dosažitelné z da</button></div>
   <pre class="code" id="cq"></pre>
   <div class="out" id="cout"></div>
  </div>
  <div class="card"><h3>🧩 Nejdřív odhadni!</h3><p>Než klikneš: kolik cest vrátí <code>(sf)-[:DIRECT*1..2]-&gt;(ny)</code>? A <code>*1..3</code>? <button class="btn ghost small" id="cpred">Odhalit</button> <span id="cpredout"></span></p></div>`;
  const drawGraph = (hot) => {
    const hotE = new Set((hot || []).map(e => [e.a, e.b].sort().join('-')));
    const hotN = new Set(); (hot || []).forEach(e => { hotN.add(e.a); hotN.add(e.b); });
    const pairs = {}; AIRPORT_GRAPH.edges.forEach(([a, b, p]) => pairs[[a, b].sort().join('-')] = p);
    $('#gsvg').innerHTML = Object.entries(pairs).map(([k, p]) => { const [a, b] = k.split('-'); const A = N[a], B = N[b]; return `<line class="edge ${hotE.has(k) ? 'hot' : ''}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/><text x="${(A.x + B.x) / 2 + 6}" y="${(A.y + B.y) / 2 - 6}" font-size="14" opacity=".8">$${p}</text>`; }).join('') +
      Object.entries(N).map(([k, n]) => `<circle class="${hotN.has(k) ? 'hot' : ''}" cx="${n.x}" cy="${n.y}" r="24"/><text x="${n.x}" y="${n.y + 5}" text-anchor="middle" font-weight="700">${k}</text><text x="${n.x}" y="${n.y + 42}" text-anchor="middle" font-size="12" opacity=".7">${n.name}</text>`).join('');
  };
  let distinctMode = false;
  const run = () => {
    const f = $('#cf').value, t = $('#ct').value, mn = +$('#cmin').value, mx = +$('#cmax').value, dir = $('#cdir').checked, srt = $('#csort').value, lim = +$('#clim').value;
    let r = trails(f, t, mn, mx, dir);
    if (srt === 'price') r.sort((a, b) => a.price - b.price); else if (srt === 'len') r.sort((a, b) => a.nodes.length - b.nodes.length);
    const total = r.length; if (lim) r = r.slice(0, lim);
    const arrow = dir ? '->' : '-';
    const range = mn === mx ? `*${mn}` : `*${mn}..${mx}`;
    if (distinctMode) {
      $('#cq').innerHTML = hl(`MATCH (s {code: '${f}'})-[:DIRECT ${range}]${arrow}(c)\nWHERE s <> c\nRETURN DISTINCT c.code;`, 'cypher');
      const set = [...new Set(r.flatMap(p => [p.nodes[p.nodes.length - 1]]))].filter(x => x !== f);
      $('#cout').innerHTML = `${total} cest, ale jen ${set.length} různých koncových uzlů:\n${set.join(', ')}`; drawGraph([]); return;
    }
    $('#cq').innerHTML = hl(`MATCH path = (s {code: '${f}'})-[:DIRECT ${range}]${arrow}(d${t ? ` {code: '${t}'}` : ''})\nRETURN [x IN nodes(path) | x.code] AS total_path,\n       reduce(acc = 0, x IN relationships(path) | acc + x.price) AS total_price${srt === 'price' ? '\nORDER BY total_price' : ''}${lim ? '\nLIMIT ' + lim : ''};`, 'cypher');
    $('#cout').innerHTML = `<span class="meta">${total} řádků${lim ? ', zobrazeno ' + r.length : ''} — kliknutím na řádek ho zvýrazníš</span>\n` + r.slice(0, 300).map((p, i) => `<span class="prow" data-i="${i}" style="cursor:pointer">[${p.nodes.map(n => '"' + n + '"').join(', ')}]  ${p.price}</span>`).join('\n') + (r.length > 300 ? '\n…' : '');
    $$('.prow').forEach(s => s.onclick = () => drawGraph(r[+s.dataset.i].edges));
    drawGraph(r[0] ? r[0].edges : []);
  };
  $$('select,input', el).forEach(x => x.onchange = () => { distinctMode = false; run(); });
  $$('.chip', el).forEach(c => c.onclick = () => { const [f, t, mn, mx, lim, dist] = c.dataset.p.split(','); $('#cf').value = f; $('#ct').value = t; $('#cmin').value = mn; $('#cmax').value = mx; $('#clim').value = lim || 0; $('#csort').value = lim && +lim ? 'price' : 'none'; $('#cdir').checked = true; distinctMode = !!dist; run(); });
  $('#cpred').onclick = () => { $('#cpredout').innerHTML = `*1..2 → <b>${trails('sf', 'ny', 1, 2, true).length}</b>, *1..3 → <b>${trails('sf', 'ny', 1, 3, true).length}</b>, *1..5 → <b>${trails('sf', 'ny', 1, 5, true).length}</b> (uzly se můžou opakovat: např. sf→la→sf→ch→ny)`; };
  run();
}

/* ===================== XML LAB ===================== */
let XDOC = null;
function xdoc() { if (!XDOC) XDOC = new DOMParser().parseFromString(FLIGHTS_XML, 'application/xml'); return XDOC; }
function matchParen(s, open) { let d = 0, q = null; for (let i = open; i < s.length; i++) { const c = s[i]; if (q) { if (c === q) q = null; continue; } if (c === '"' || c === "'") { q = c; continue; } if (c === '(') d++; else if (c === ')') { d--; if (!d) return i; } } return -1; }
function rewriteXPath(e) {
  // XPath 2.0 compares ISO date strings as strings; XPath 1.0 would turn them into NaN -> emulate
  e = e.replace(/((?:[^\s\[\(\)]|\(\))+)\s*(>=|<=|>|<)\s*["'](\d{4})-(\d{2})-(\d{2})["']/g, 'translate($1, "-", "") $2 $3$4$5');
  // avg(X) -> (sum(X) div count(X)); data(X) -> (X) inside expressions
  let changed = true;
  while (changed) {
    changed = false;
    const m = /\b(avg|data)\(/.exec(e);
    if (m) { const o = m.index + m[1].length, c = matchParen(e, o); if (c < 0) break; const inner = e.slice(o + 1, c); e = e.slice(0, m.index) + (m[1] === 'avg' ? `(sum(${inner}) div count(${inner}))` : `(${inner})`) + e.slice(c + 1); changed = true; }
  }
  return e;
}
const nodeStr = n => n.nodeType === 2 ? n.value : n.textContent;
function serial(n) {
  if (n.nodeType === 2) return `@${n.name}="${n.value}"`;
  if (n.nodeType === 3) return `text: "${n.nodeValue}"`;
  if (n.nodeType === 9) return '(uzel dokumentu)';
  return new XMLSerializer().serializeToString(n);
}
function evalXPath(expr) {
  let e = expr.replace(/\(:[\s\S]*?:\)/g, '').trim();
  if (!e) return '<span class="meta">(prázdné)</span>';
  let wrap = null;
  const outer = /^(data|distinct-values|string-join)\(/.exec(e);
  if (outer && matchParen(e, outer[1].length) === e.length - 1) {
    wrap = outer[1]; e = e.slice(outer[1].length + 1, -1);
    if (wrap === 'string-join') { const m2 = /,\s*(["'])(.*?)\1\s*$/.exec(e); if (!m2) throw new Error('string-join potřebuje oddělovač, např. string-join(//x, ", ")'); wrap = { sep: m2[2] }; e = e.slice(0, m2.index); }
    const inner = /^(data)\(/.exec(e.trim()); if (inner && matchParen(e.trim(), 4) === e.trim().length - 1) e = e.trim().slice(5, -1);
  }
  if (/\b(eq|ne|lt|le|gt|ge)\b\s/.test(e) || /=\s*\(\s*["']/.test(e) || /\b(for|let|some|every|if)\s/.test(e)) throw new Error('Tohle používá syntaxi XPath 2.0 / XQuery (value comparisons, sekvence jako ("F","C"), FLWOR…). Prohlížeč umí jen XPath 1.0 – porovnej s řešením na papíře.');
  const doc = xdoc(); let r;
  try { r = doc.evaluate(rewriteXPath(e), doc, null, XPathResult.ANY_TYPE, null); }
  catch (er) { throw new Error('Chyba XPath: ' + er.message.replace(/^.*?: /, '') + (/distinct-values|string-join|avg/.test(e) ? ' (funkce XPath 2.0 tu fungují jen jako VNĚJŠÍ volání)' : '')); }
  if (r.resultType === XPathResult.NUMBER_TYPE) return String(r.numberValue);
  if (r.resultType === XPathResult.STRING_TYPE) return '"' + esc(r.stringValue) + '"';
  if (r.resultType === XPathResult.BOOLEAN_TYPE) return String(r.booleanValue);
  const nodes = []; let n; while ((n = r.iterateNext())) nodes.push(n);
  if (wrap === 'data' || wrap === 'distinct-values' || (wrap && wrap.sep !== undefined)) {
    let vals = nodes.map(nodeStr);
    if (wrap === 'distinct-values') vals = [...new Set(vals)];
    if (wrap.sep !== undefined) return '"' + esc(vals.join(wrap.sep)) + '"';
    return `<span class="meta">${vals.length} hodnot</span>\n` + vals.map(v => '"' + esc(v) + '"').join('\n');
  }
  return `<span class="meta">${nodes.length} uzlů</span>\n` + (nodes.length ? nodes.map((x, i) => `<span class="meta">${i + 1}.</span> ` + esc(serial(x))).join('\n') : '');
}
function renderXmlLab(el) {
  const ex = ['//airline', '//airport/text()', 'data(//airport/@code)', '//ticket[last()]/text()', '(//ticket)[last()]/text()', 'distinct-values(//ticket/@class)', '//flight[.//ticket][.//@class != "F" and .//@class != "C"]/@date', '//flight[.//ticket][not(.//@class = "F" or .//@class = "C")]/@date', '//flight[//@class = "F"]/@date', 'count(//flight[@date >= "2017-10-18" and not(aircraft)]/line)', '//line[duration > avg(//line/duration)]/@number', 'count(//flight[@date = "2017-10-18"][line = //line[arrival/airport/@country = "DEU"]/@number])', '//ticket[@seat="72C"]/following-sibling::ticket/text()', '//ticket[@class="F"]/ancestor::flight/@date'];
  el.innerHTML = `
  <div class="card sandbox"><h3 style="margin-top:0">🌲 XPath sandbox nad XML s lety</h3>
   <p class="muted" style="font-size:.88rem">Spouští skutečný XPath v prohlížeči (engine XPath <b>1.0</b>). Navíc jsem přidal: <code>data()</code>, <code>distinct-values()</code>, <code>string-join(…, ", ")</code> jako vnější volání a <code>avg()</code> kdekoli. Věci z XPath 2.0 (<code>eq</code>, <code>("F","C")</code>, FLWOR) nepoběží – ty dělej na papír. Ctrl/⌘+Enter spustí.</p>
   <textarea id="xcode" class="code" spellcheck="false" style="min-height:70px">${esc(S.xCode || '//flight[tickets/ticket/@class = "F"]/@date')}</textarea>
   <div class="row" style="margin-top:8px"><button class="btn" id="xrun">▶ Spustit</button><span class="muted" style="font-size:.85rem">Příklady (včetně těch INCORRECT – porovnej!):</span></div>
   <div class="chips">${ex.map(e => `<button class="chip">${esc(e)}</button>`).join('')}</div>
   <div class="out" id="xout"></div></div>
  <div class="card"><details><summary><b>📄 XML s lety (klikni pro otevření)</b></summary>${C('xml', FLIGHTS_XML)}</details></div>`;
  const run = () => { S.xCode = $('#xcode').value; save(); $('#xout').innerHTML = runXPathHTML($('#xcode').value); };
  $('#xrun').onclick = run;
  $('#xcode').onkeydown = e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } };
  $$('.chip', el).forEach(c => c.onclick = () => { $('#xcode').value = c.textContent; run(); });
  run();
}

/* ===================== FLASHCARDS ===================== */
function renderFlash(v) {
  let topic = S.flashTopic || 'all';
  const deck = () => FLASH.map((c, i) => ({ ...c, i })).filter(c => topic === 'all' || c.t === topic);
  let cur = null;
  const nextCard = () => { const d = deck(); const minBox = Math.min(...d.map(c => S.flash[c.i] || 0)); const cand = d.filter(c => (S.flash[c.i] || 0) === minBox && c !== cur); cur = pick(cand.length ? cand : d); };
  const draw = () => {
    const d = deck(); const known = d.filter(c => (S.flash[c.i] || 0) >= 2).length;
    v.innerHTML = `<h1 class="page">🃏 Kartičky</h1><div class="page-sub">${isTouch ? 'Ťukni pro otočení. Táhni → = umím, ← = znovu.' : 'Klikni na kartičku (nebo mezerník) pro otočení. 1 = znovu, 2 = umím.'} Kartičky, které umíš, se ukazují méně.</div>
    <div class="row">${['all', ...Object.keys(TOPICS)].map(k => `<button class="btn small ${k === topic ? '' : 'ghost'}" data-t="${k}">${k === 'all' ? 'Vše' : TOPICS[k].icon + ' ' + TOPICS[k].short}</button>`).join('')}<span class="spacer"></span><b>${known}/${d.length} umím</b></div>
    <div class="prog" style="margin:10px 0"><i style="width:${100 * known / d.length}%"></i></div>
    <div class="flash" id="fc" style="--c:${TOPICS[cur.t].color}"><div class="inner">
      <div class="face"><span class="tag">${TOPICS[cur.t].short}</span><div class="q" style="margin-top:10px">${cur.q}</div><div class="muted" style="margin-top:14px;font-size:.85rem">vybav si odpověď, pak otoč</div></div>
      <div class="face back"><div class="big" style="font-weight:600">${cur.a}</div></div></div></div>
    <div class="row" style="justify-content:center"><button class="btn bad" id="fa">1 · Znovu 🔁</button><button class="btn good" id="fk">2 · Umím ✅</button></div>`;
    $$('[data-t]', v).forEach(b => b.onclick = () => { topic = b.dataset.t; S.flashTopic = topic; save(); nextCard(); draw(); });
    $('#fc').onclick = () => $('#fc').classList.toggle('flipped');
    onSwipe($('#fc'), () => rate(1), () => rate(0));
    $('#fa').onclick = () => rate(0); $('#fk').onclick = () => rate(1);
  };
  const rate = good => { S.flash[cur.i] = good ? Math.min((S.flash[cur.i] || 0) + 1, 3) : 0; save(); if (good) addXP(2, '🃏'); nextCard(); draw(); };
  document.onkeydown = e => { if (!location.hash.startsWith('#/flash')) return; if (e.code === 'Space') { e.preventDefault(); $('#fc').classList.toggle('flipped'); } if (e.key === '1') rate(0); if (e.key === '2') rate(1); };
  nextCard(); draw();
}

/* ===================== QUIZ ===================== */
function renderQuiz(v) {
  let topic = 'all', qs = [], i = 0, score = 0, answered = false;
  const start = () => { qs = shuffle(QUIZ.filter(q => topic === 'all' || q.t === topic)).slice(0, 10); i = 0; score = 0; draw(); };
  const draw = () => {
    if (i >= qs.length) {
      const pct = Math.round(100 * score / qs.length);
      if (pct > S.quizBest) S.quizBest = pct; save(); if (pct >= 80) confetti(50);
      v.innerHTML = `<h1 class="page">❓ Kvíz hotový</h1><div class="card" style="text-align:center"><div class="points" style="--c:var(--accent)">${score}/${qs.length}</div><p>${pct >= 80 ? 'Výborně! 🎉' : pct >= 50 ? 'Solidní. Co ti uteklo, najdeš v záložkách Pasti.' : 'Od toho je procvičování. Projdi si Pasti a zkus to znovu 💪'}</p><button class="btn" id="again">Další kolo</button></div>`;
      $('#again').onclick = start; addXP(score * 3, '❓'); return;
    }
    const q = qs[i]; answered = false;
    v.innerHTML = `<h1 class="page">❓ Rychlý kvíz</h1>
     <div class="row">${['all', ...Object.keys(TOPICS)].map(k => `<button class="btn small ${k === topic ? '' : 'ghost'}" data-t="${k}">${k === 'all' ? 'Mix' : TOPICS[k].short}</button>`).join('')}<span class="spacer"></span>Otázka ${i + 1}/${qs.length} · skóre ${score}</div>
     <div class="prog" style="margin:10px 0"><i style="width:${100 * i / qs.length}%"></i></div>
     <div class="card check" style="--c:${TOPICS[q.t].color}"><span class="tag">${TOPICS[q.t].short}</span><p class="big" style="font-weight:600">${esc(q.q)}</p>
      ${q.opts.map((o, j) => `<button class="opt" data-j="${j}">${esc(o)}</button>`).join('')}<div class="why" id="why"></div>
      <div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn" id="qn" style="display:none">Další →</button></div></div>`;
    $$('[data-t]', v).forEach(b => b.onclick = () => { topic = b.dataset.t; start(); });
    $$('.opt', v).forEach(b => b.onclick = () => {
      if (answered) return; answered = true;
      const j = +b.dataset.j, ok = j === q.a; if (ok) score++;
      b.classList.add(ok ? 'right' : 'wrong'); $$('.opt', v)[q.a].classList.add('right');
      $('#why').innerHTML = (ok ? '✅ ' : '❌ ') + esc(q.why || ''); $('#qn').style.display = 'inline-block';
    });
    $('#qn').onclick = () => { i++; draw(); };
  };
  start();
}

/* ===================== MOCK EXAM ===================== */
let mockTimer = null;
function renderMock(v) {
  v.innerHTML = `<h1 class="page">⏱️ Zkušební písemka</h1><div class="page-sub">Jako naostro: 4 části, 30 bodů, 60 minut. Piš na PAPÍR s vytištěnými poznámkami, pak odhal řešení a ohodnoť se.</div>
   <div class="card"><p>Dostaneš: náhodný SQL příklad na cenu (9 b.), 2 příklady MongoDB (7 b.), 2 příklady Cypher (7 b.), 1 XPath + 1 XQuery (7 b.).</p>
   <button class="btn" id="mstart">Spustit 60minutovou písemku</button></div>
   ${S.mocks.length ? `<div class="card"><h3>Předchozí pokusy</h3>${S.mocks.map(m => `<div>${m.date}: <b>${m.total}/30</b> (SQL ${m.s.sql}, Mongo ${m.s.mongo}, Cypher ${m.s.cypher}, XML ${m.s.xml})</div>`).join('')}</div>` : ''}`;
  $('#mstart').onclick = () => startMock(v);
}
function startMock(v) {
  const pickTasks = (t, n, filt) => shuffle(PRACTICE[t].map((p, i) => ({ ...p, i })).filter(filt || (p => p.d !== 'lehká'))).slice(0, n);
  const sec = {
    mongo: pickTasks('mongo', 2),
    cypher: pickTasks('cypher', 2),
    xml: [...pickTasks('xml', 1, p => /XPath/.test(p.q) && p.d !== 'lehká'), ...pickTasks('xml', 1, p => /XQuery/.test(p.q))]
  };
  let left = 60 * 60;
  v.innerHTML = `<div class="row" style="position:sticky;top:0;background:var(--bg);padding:8px 0;z-index:5"><span class="timer-big" id="mt">60:00</span><span class="spacer"></span><button class="btn" id="mfin">Odevzdat a odhalit</button></div>
   <div class="card" style="--c:var(--sql)"><h2>1 · SQL vyhodnocování a optimalizace <span class="tag">9 b.</span></h2><div id="msql"></div></div>
   ${['mongo', 'cypher', 'xml'].map((t, si) => `<div class="card" style="border-top:4px solid ${TOPICS[t].color}"><h2>${si + 2} · ${TOPICS[t].name} <span class="tag">7 b.</span></h2>
     ${sec[t].map((p, j) => `<p><b>${String.fromCharCode(97 + j)})</b> ${p.q}</p><textarea placeholder="(nebo piš na papír)"></textarea><div class="sol msol">${p.sol}</div>`).join('')}
     <div class="sol msol row"><b>Moje body:</b> <input type="number" min="0" max="7" class="ms" data-t="${t}" style="width:70px"> / 7</div></div>`).join('')}
   <div class="card sol msol" id="mres"><div class="row"><b>Body za SQL:</b> <input type="number" min="0" max="9" class="ms" data-t="sql" style="width:70px"> / 9 <span class="spacer"></span><button class="btn" id="msave">Uložit výsledek</button></div></div>`;
  renderGenerator($('#msql'), { mock: true });
  clearInterval(mockTimer);
  mockTimer = setInterval(() => { left--; const el = $('#mt'); if (!el) { clearInterval(mockTimer); return; } el.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'); if (left === 600) toast('⏰ Zbývá 10 minut'); if (left <= 0) { clearInterval(mockTimer); reveal(); } }, 1000);
  const reveal = () => { clearInterval(mockTimer); $$('.msol').forEach(x => x.classList.add('show')); $('#gcheck') && $('#gcheck').click(); toast('Řešení odhalena – hodnoť se laskavě 💛'); addCopyButtons(v); };
  $('#mfin').onclick = reveal;
  $('#msave').onclick = () => { const s = {}; $$('.ms').forEach(i => s[i.dataset.t] = Math.min(+i.value || 0, +i.max)); const total = s.sql + s.mongo + s.cypher + s.xml; S.mocks.unshift({ date: new Date().toLocaleString(), s, total }); save(); addXP(30, '⏱️ písemka hotová'); if (total >= 20) confetti(60); route(); };
}

/* ===================== CHEAT SHEET ===================== */
function renderCheat(v) {
  v.innerHTML = `<div class="row noprint"><h1 class="page">📄 Tahák</h1><span class="spacer"></span><button class="btn" onclick="window.print()">🖨️ Tisk</button></div>
  <p class="muted noprint">Písemka je open book ⇒ vytiskni si tohle (2 sloupce, kompaktní). Přibal i PDF poznámky.</p>
  <div class="card cheat">
  <h3 style="--c:var(--sql)">Cena SQL (I/O stránek)</h3>
  <table><tr><td>b<sub>R</sub> = ⌊BLOCK/ROWAVG⌋</td><td>p<sub>R</sub> = ⌈n<sub>R</sub>/b<sub>R</sub>⌉</td><td>I = ⌈log n / log f<sub>I</sub>⌉</td></tr></table>
  <table><tr><th>A = x</th><th>cena</th></tr><tr><td>scan, unikátní / neunikátní</td><td>p/2 (nejhůř p) / p</td></tr><tr><td>unikátní index, heap</td><td>I + 1</td></tr><tr><td>IOT</td><td>I</td></tr><tr><td>neunikátní index</td><td>I + n<sub>x</sub> (+⌈n<sub>x</sub>/b<sub>I</sub>⌉−1)</td></tr><tr><td>složený (A,B), dotaz na A</td><td>I + n<sub>x</sub>/b<sub>I</sub> − 1</td></tr>
  <tr><th>rozsah, k řádků</th><th></th></tr><tr><td>neclusterovaný</td><td>I + k/b<sub>I</sub> + k</td></tr><tr><td>cluster</td><td>I + k/b<sub>I</sub> + k/b<sub>R</sub></td></tr><tr><td>jen index (polovina)</td><td>I + p<sub>I</sub>/2</td></tr><tr><td>indexovaný cluster (klíč)</td><td>I + n<sub>x</sub>/b<sub>X</sub></td></tr></table>
  <table><tr><th>join / řazení</th><th>cena</th></tr><tr><td>NL (R menší, vnější)</td><td>p<sub>R</sub> + ⌈p<sub>R</sub>/(M−2)⌉·p<sub>S</sub></td></tr><tr><td>NL, M=3</td><td>p<sub>R</sub> + p<sub>R</sub>·p<sub>S</sub></td></tr><tr><td>NL, M ≥ p<sub>R</sub>+2</td><td>p<sub>R</sub> + p<sub>S</sub></td></tr>
  <tr><td>průchody řazení</td><td>1 + ⌈log<sub>M−1</sub>⌈p/M⌉⌉</td></tr><tr><td>cena řazení</td><td>2·průchody·p (−2M s PQ)</td></tr><tr><td>merge join</td><td>sort R + sort S + p<sub>R</sub> + p<sub>S</sub>; M ≥ √p<sub>S</sub>: ≈3(p<sub>R</sub>+p<sub>S</sub>)</td></tr>
  <tr><td>selektivita A = x</td><td>1/V(A,R); rozsah: rovnoměrně z MIN/MAX</td></tr></table>
  <p>Tipy k plánům: σ a π posunout dolů · menší relace vně · indexy/clustery · započítej zápisy při materializaci · uveď předpoklady · improvizuj (UNION ≈ čtení + řazení kvůli duplicitám).</p>
  <p>EMP/DEPT z cvičení: p<sub>EMP</sub>=500, I=3; p<sub>DEPT</sub>=3, I=1 · NL M=3/4/5: 1503/1003/503 · cluster join: 6. Sailors: P1 501 000 · P2 4060 · P3 2770 · P5 ≈1010 · Q2 ≈10.</p>

  <h3 style="--c:var(--mongo)">MongoDB</h3>
  ${C('mongo', `find(query, projection).sort({f: 1|-1}).skip(n).limit(n)      // pořadí: sort→skip→limit
{"a.b": v}  {f: {$gt|$gte|$lt|$lte|$ne|$eq: v}}  {f: {$in|$nin: [..]}}  {f: {$exists: true}}
{f: {$regex: /x$/}}  {arr: v} contains  {arr: {$all: [..]}}  {arr: {$size: n}}  {"arr.0": {$exists: 1}}
{arr: {$elemMatch: {a: 1, b: 2}}}   // STEJNÝ prvek      $or/$and: [q, q]   {f: {$not: {$gt: 5}}}
{$expr: {$eq: [{$month: "$d"}, 12]}}   {$dateToString: {format: "%Y-%m-%d", date: "$d"}}
proj: {a: 1, _id: 0} | {a: 0}  {arr: {$slice: n | -n | [skip, n]}}  {arr: {$elemMatch: q}}  {"arr.$": 1}
$set $unset $rename $inc $mul | $push/$addToSet {$each: [..]} | $pop 1=POSLEDNÍ -1=PRVNÍ | $pull v|query
aggregate([{$match}, {$unwind: "$arr"}, {$lookup: {from, localField, foreignField, as}},
  {$group: {_id: "$k", n: {$sum: 1}, avg: {$avg: "$x"}, all: {$push: "$y"}}}, {$project}, {$sort}, {$limit}])`)}

  <h3 style="--c:var(--cypher)">Cypher</h3>
  ${C('cypher', `(m:MOVIE:L2 {id: "x"})   -[r:T1|T2 *min..max {p: v}]->   -- any dir   --> any type
* = 1..∞   *3   *..5 = 1..5   *2..   *0..      přestupy = hrany − 1  (≤4 přestupy = *1..5)
MATCH p = ... OPTIONAL MATCH ... WHERE ... WITH x, COUNT(y) AS n WHERE n > 1 RETURN DISTINCT ...
ORDER BY a DESC, b SKIP n LIMIT n   COUNT(*) vs COUNT(x)  SUM AVG MIN MAX COLLECT
WHERE x IN [..] / "v" IN list  STARTS WITH | CONTAINS | ENDS WITH  =~ ".*re"  IS NULL
WHERE (a)-[:T]->(:L)   NOT (...)   EXISTS { (m)-->(a) WHERE ... }   ANY|ALL|NONE|SINGLE (x IN l WHERE ..)
[x IN l WHERE c | e]   [(a)-->(b) WHERE c | b.p]   l[0] l[-1] l[1..3] (horní bez)   range(1,5)
nodes(p) relationships(p) length(p) size(l)  reduce(acc = 0, r IN relationships(p) | acc + r.price)
1 MATCH → rel. uniqueness (a ≠ s samo); oddělené MATCH → přidej WHERE a <> s
CREATE  MERGE  SET n.p = v  REMOVE  DETACH DELETE n`)}

  <h3 style="--c:var(--xml)">XPath / XQuery</h3>
  ${C('xml', `osy: self child descendant descendant-or-self following-sibling following | parent ancestor
      ancestor-or-self preceding-sibling preceding | attribute      testy: name * text() node()
// = /descendant-or-self::node()/   @ = attribute::   . = self::node()   .. = parent::node()   [n] = [position()=n]
//ticket[last()] = poslední v rodiči   (//ticket)[last()] = poslední celkově   v predikátu .// ne //
= != < (general, existenční: nějaká dvojice)   eq ne lt (singletony, jinak chyba)   is << >>
not(X = "F")  ≠  X != "F"      count(.//t[@c = "F"])  ne  count(.//t/@c = "F")
count sum avg min max distinct-values data string-join(seq, ", ") exists empty name contains starts-with
idiom joinu: //flight[line = //line[arrival/airport/@country = "DEU"]/@number]
for $x in S  let $y := S  where C  order by $a descending, $b  return E
some|every $x in S satisfies C       if (C) then A else B   (else povinné)
<e a="{ $x/@code }">{ data($x/@n) }</e>     element e { attribute a { .. }, element c { .. }, text { .. } }
{ $n/@number } v obsahu → stane se ATRIBUTEM; použij data() / text()`)}
  </div>`;
}

/* ===================== POMODORO ===================== */
(function pomodoro() {
  let left = 25 * 60, running = false, brk = false, id = null;
  const el = $('#pomoT'), box = $('#pomo');
  const show = () => { el.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'); };
  const beep = () => { try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 660; g.gain.value = .08; o.start(); o.stop(a.currentTime + .35); } catch (e) { } };
  $('#pomoGo').onclick = () => {
    running = !running; $('#pomoGo').textContent = running ? '⏸' : '▶';
    if (running) id = setInterval(() => {
      left--; show();
      if (left <= 0) { beep(); brk = !brk; left = (brk ? 5 : 25) * 60; box.classList.toggle('break', brk); toast(brk ? '☕ Pauza! Protáhni se, napij se, 5 min.' : '🍅 Zpátky do toho – jen jedna kartička.'); if (brk) addXP(20, '🍅 sprint hotový'); }
    }, 1000); else clearInterval(id);
  };
  $('#pomoReset').onclick = () => { clearInterval(id); running = false; brk = false; left = 25 * 60; box.classList.remove('break'); $('#pomoGo').textContent = '▶'; show(); };
  show();
})();

document.getElementById('scrim').onclick = () => document.body.classList.remove('menu');
/* ===================== AI (jen ve verzi na claude.ai – capability "sample") ===================== */
var AI = { fn: null, msgs: [], busy: null, lastCtx: '' };
const AI_RULES = `Jsi trpělivý tutor pro zápočtovou písemku z NI-PDB (FIT ČVUT). Témata: odhad ceny SQL dotazů a prováděcích plánů (v I/O operacích se stránkami), MongoDB (MQL: find, projekce, update, aggregate), Neo4j Cypher, XPath/XQuery.
Pravidla:
- Odpovídej česky. Odborné termíny, které se v češtině běžně říkají anglicky (index, join, query, projection, pipeline, node, predicate, FLWOR…), nech anglicky.
- Student má ADHD: začni jednou větou s jádrem odpovědi, pak nejvýš 5 krátkých odrážek. Žádné dlouhé úvody. Když je téma velké, nabídni pokračování místo zahlcení.
- Kód dávej do bloků se třemi zpětnými apostrofy. Písemka se píše na papír a syntaktické chyby moc nevadí – hodnoť hlavně konstrukce a princip.
- Konvence předmětu: b_R = ⌊BLOCKSIZE/ROWAVG⌋, p_R = ⌈n/b_R⌉, I = ⌈log n / log f_I⌉; rovnost přes unikátní index (heap) I+1, IOT I; rozsah neclusterovaný I + k/b_I + k, cluster I + k/b_I + k/b_R; nested loops p_R + ⌈p_R/(M−2)⌉·p_S (menší relace vně); externí řazení: průchody 1+⌈log_{M−1}⌈p/M⌉⌉, cena 2·průchody·p; merge join ≈ 3(p_R+p_S).
- Pozor na chyby v poznámkách: $pop: 1 odebere POSLEDNÍ prvek; v Cypheru je funkce range(), ne ranges(); „max. k přestupů" = *1..(k+1).
- Při kontrole odpovědi: nejdřív co je dobře, pak co je špatně a proč, nakonec jedna konkrétní rada. Buď laskavý a povzbuzující.`;
function inClaude() { try { return !!(window.claude && typeof window.claude.use === 'function'); } catch (e) { return false; } }
function aiNotes() {
  if (typeof AI_NOTES === 'undefined') return '';
  const t = (location.hash.match(/^#\/t\/(\w+)/) || [])[1];
  const keys = AI_NOTES[t] ? [t, ...Object.keys(AI_NOTES).filter(k => k !== t)] : Object.keys(AI_NOTES);
  return '\n\nPodklady z přednášek předmětu (vycházej z nich a z konvencí výše; když se přednáška a cvičení liší, řekni to):\n' + keys.map(k => AI_NOTES[k]).join('\n\n');
}
function htmlText(h) { const d = document.createElement('div'); d.innerHTML = h; $$('.copy', d).forEach(x => x.remove()); return d.textContent.trim(); }
function aiScreen() { const v = $('#view'); return v ? v.innerText.replace(/\n{3,}/g, '\n\n').trim().slice(0, 4000) : ''; }
function aiMd(src) {
  return src.split(/(```[\s\S]*?(?:```|$))/).map(part => {
    if (part.startsWith('```')) return '<pre class="code">' + esc(part.replace(/^```[^\n]*\n?/, '').replace(/```$/, '').replace(/\n$/, '')) + '</pre>';
    return esc(part).replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/^#{1,4} +(.*)$/gm, '<b>$1</b>');
  }).join('');
}
function aiPanel() {
  let p = $('#ai'); if (p) return p;
  p = document.createElement('div'); p.id = 'ai'; p.className = 'noprint'; p.hidden = true;
  p.innerHTML = `<div class="aihead"><b>🤖 Zeptej se AI</b><span class="spacer"></span>
    <button class="btn ghost small" id="aiclear">Nový rozhovor</button><button class="btn ghost small" id="aiclose" aria-label="Zavřít">✕</button></div>
   <div id="ailog"></div>
   <div class="aichips">${['Vysvětli mi to jednoduše', 'Dej mi podobný příklad na procvičení', 'Na co si u tohohle dát pozor v písemce?'].map(q => `<button class="chip">${q}</button>`).join('')}</div>
   <form id="aiform"><textarea id="aiq" rows="2" placeholder="Na co se chceš zeptat? (Enter odešle)"></textarea><button class="btn" id="aisend">Poslat</button></form>`;
  document.body.appendChild(p);
  $('#aiclose').onclick = () => { p.hidden = true; };
  $('#aiclear').onclick = () => { if (AI.busy) AI.busy.abort(); AI.msgs = []; AI.lastCtx = ''; aiDraw(); };
  $$('.aichips .chip', p).forEach(c => c.onclick = () => aiAsk(c.textContent));
  $('#aiform').onsubmit = e => { e.preventDefault(); if (AI.busy) { AI.busy.abort(); return; } const q = $('#aiq').value.trim(); if (q) { $('#aiq').value = ''; aiAsk(q); } };
  $('#aiq').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#aiform').requestSubmit(); } };
  return p;
}
function aiOpen(focus) { const p = aiPanel(); p.hidden = false; aiDraw(); if (focus && !isTouch) $('#aiq').focus(); }
function aiDraw() {
  const log = $('#ailog'); if (!log) return;
  log.innerHTML = AI.msgs.length ? AI.msgs.map(m => `<div class="aimsg ${m.role === 'user' ? 'me' : 'bot'}${m.err ? ' err' : ''}">${m.role === 'user' ? esc(m.shown) : m.content ? aiMd(m.content) : '<span class="muted">Přemýšlím…</span>'}</div>`).join('')
    : '<p class="muted" style="margin:4px 2px">Zeptej se na cokoli z písemky. AI vidí obsah stránky, na které právě jsi. ' + (inClaude() ? 'Odpovídá přes tvůj Claude účet.' : aiKey() ? 'Odpovídá přes tvůj API klíč (' + esc(aiModelName()) + '). <a href="#" id="aiset">Nastavení</a>' : 'Napiš otázku – nabídnu ti, jak ji poslat.') + '</p>';
  const set = $('#aiset'); if (set) set.onclick = e => { e.preventDefault(); aiSetup(); };
  log.scrollTop = log.scrollHeight;
  $('#aisend').textContent = AI.busy ? '⏹ Stop' : 'Poslat';
}
async function aiAsk(q, ctx) {
  if (!AI.fn && !inClaude() && aiKey()) AI.fn = apiSample;
  if (!AI.fn) { if (inClaude()) return; aiOpen(); aiSetup(q, ctx); return; }
  aiOpen(); if (AI.busy) return;
  ctx = ctx || aiScreen();
  const withCtx = ctx && ctx !== AI.lastCtx; AI.lastCtx = ctx;
  const first = !AI.msgs.some(m => !m.skip);
  const user = { role: 'user', shown: q, content: (first ? AI_RULES + aiNotes() + '\n\n' : '') + (withCtx ? 'Kontext (co student právě vidí v aplikaci):\n"""\n' + ctx + '\n"""\n\n' : '') + 'Otázka studenta: ' + q };
  const bot = { role: 'assistant', content: '' };
  AI.msgs.push(user, bot);
  const ac = new AbortController(); AI.busy = ac; aiDraw();
  const input = AI.msgs.filter(m => !m.skip && m !== bot).map(m => ({ role: m.role, content: m.content }));
  try {
    const r = await AI.fn(input, { signal: ac.signal, cache: false, onText: ({ text }) => { bot.content = text; const last = $('#ailog .aimsg:last-child'); if (last) { last.innerHTML = aiMd(text); $('#ailog').scrollTop = 1e9; } } });
    bot.content = (r.text || bot.content) + (r.truncated ? '\n…(odpověď zkrácena)' : '');
  } catch (e) {
    const partial = (e && e.text) || bot.content;
    if (e && e.code === 'not_granted') { document.body.classList.remove('has-ai'); AI.fn = null; }
    const why = ac.signal.aborted ? '⏹ Zastaveno.' : e && e.code === 'not_granted' ? '⚠️ Přístup ke Claude nebyl povolen.' : e && e.code === 'rate_limited' ? '⚠️ Moc dotazů najednou – chvilku počkej a zkus to znovu.' : '⚠️ ' + ((e && e.message) || 'Něco se pokazilo.');
    if (partial.trim()) bot.content = partial + '\n\n' + why; else { bot.content = why; bot.err = user.skip = bot.skip = true; if (withCtx) AI.lastCtx = ''; }
  }
  AI.busy = null; aiDraw();
}
(function aiInit() {
  let c; try { c = window.claude; } catch (e) { return; }
  if (!c || typeof c.use !== 'function') { document.body.classList.add('has-ai'); if (aiKey()) AI.fn = apiSample; return; }
  c.use('sample').then(fn => { if (fn) { AI.fn = fn; document.body.classList.add('has-ai'); } }).catch(() => {});
  const sc = document.createElement('script'); sc.src = 'knowledge.js'; document.head.appendChild(sc);   // výtahy z přednášek – jen ve verzi na claude.ai
})();

/* --- AI mimo claude.ai: vlastní API klíč (zůstává jen v tomhle prohlížeči) nebo předání do claude.ai --- */
const AI_MODELS = { 'claude-opus-5-5': 'Claude Opus 5.5 (nejchytřejší)', 'claude-sonnet-5-5': 'Claude Sonnet 5.5 (levnější)', 'claude-haiku-5-5': 'Claude Haiku 5.5 (nejlevnější, nejrychlejší)' };
function aiKey() { try { return localStorage.getItem('pdb-ai-key') || ''; } catch (e) { return ''; } }
function aiModel() { try { const m = localStorage.getItem('pdb-ai-model'); return AI_MODELS[m] ? m : 'claude-opus-5-5'; } catch (e) { return 'claude-opus-5-5'; } }
function aiModelName() { return AI_MODELS[aiModel()].replace(/ \(.*/, ''); }
function aiPrompt(q, ctx) {
  ctx = ctx || aiScreen();
  return AI_RULES + '\n\nKontext (co student právě vidí ve studijní aplikaci):\n"""\n' + ctx + '\n"""\n\nOtázka studenta: ' + q;
}
async function aiHandoff(q, ctx) {
  const prompt = aiPrompt(q, ctx);
  try { await navigator.clipboard.writeText(prompt); toast('📋 Otázka i s kontextem zkopírovaná'); } catch (e) { }
  window.open('https://claude.ai/new?q=' + encodeURIComponent(prompt.length > 6000 ? prompt.slice(0, 6000) + '…' : prompt), '_blank', 'noopener');
}
function aiSetup(q, ctx) {
  const log = $('#ailog'); if (!log) return;
  const has = !!aiKey();
  log.innerHTML = `<div class="aisetup">
   ${q ? `<p><b>Otázka:</b> ${esc(q)}</p>` : ''}
   <h4>① Zdarma přes claude.ai</h4>
   <p class="muted">Otevře nový chat na claude.ai s otázkou a obsahem obrazovky (a zkopíruje je i do schránky). Platí se tvým běžným Claude předplatným.</p>
   <button class="btn" id="aiho" ${q ? '' : 'disabled'}>🔗 Zeptat se v claude.ai</button>
   <h4>② Přímo tady přes vlastní API klíč</h4>
   <p class="muted">Odpovědi se zobrazí rovnou v aplikaci. Klíč z <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">Claude Console</a> se uloží <b>jen v tomhle prohlížeči</b> (nesynchronizuje se, nikam jinam se neposílá). API se platí zvlášť podle spotřeby, ne z předplatného claude.ai.</p>
   <input type="password" id="aikey" placeholder="${has ? '•••••••• (uložený klíč)' : 'sk-ant-…'}" autocomplete="off">
   <select id="aimodel">${Object.entries(AI_MODELS).map(([k, v]) => `<option value="${k}" ${k === aiModel() ? 'selected' : ''}>${v}</option>`).join('')}</select>
   <div class="row"><button class="btn" id="aisave">💾 Uložit${q ? ' a zeptat se' : ''}</button>${has ? '<button class="btn ghost" id="aidel">🗑️ Smazat klíč</button>' : ''}</div>
  </div>`;
  $('#aiho').onclick = () => aiHandoff(q, ctx);
  $('#aisave').onclick = () => {
    const k = $('#aikey').value.trim();
    if (k) localStorage.setItem('pdb-ai-key', k);
    localStorage.setItem('pdb-ai-model', $('#aimodel').value);
    if (!aiKey()) { toast('Vlož API klíč'); return; }
    AI.fn = apiSample; toast('✅ Uloženo');
    if (q) aiAsk(q, ctx); else aiDraw();
  };
  if (has) $('#aidel').onclick = () => { localStorage.removeItem('pdb-ai-key'); AI.fn = null; toast('Klíč smazán'); aiSetup(q, ctx); };
}
let _sdk;
async function apiSample(input, { signal, onText }) {
  if (!_sdk) _sdk = import('https://esm.sh/@anthropic-ai/sdk@1.19.0');
  const { default: Anthropic } = await _sdk;
  const client = new Anthropic({ apiKey: aiKey(), dangerouslyAllowBrowser: true });   // klíč patří uživateli a zůstává v jeho prohlížeči
  const model = aiModel(), opus = model === 'claude-opus-5-5', sonnet = model === 'claude-sonnet-5-5';
  const params = { model, max_tokens: 16000, output_config: { effort: 'low' },
    system: AI_RULES, messages: input.map(m => ({ role: m.role, content: m.role === 'user' ? m.content.replace(AI_RULES, '').trim() : m.content })) };
  if (opus || sonnet) { params.betas = ['server-side-fallback-2026-07-01']; params.fallbacks = 'default'; }
  let text = '';
  try {
    const stream = client.beta.messages.stream(params, { signal });
    stream.on('text', d => { text += d; onText({ text }); });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') throw Object.assign(new Error('Model odmítl odpovědět – zkus otázku přeformulovat.'), { text });
    return { text, truncated: msg.stop_reason === 'max_tokens' };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw Object.assign(new Error('Neplatný API klíč – zkontroluj ho v nastavení (odkaz pod chatem).'), { text });
    if (e instanceof Anthropic.PermissionDeniedError) throw Object.assign(new Error('Klíč nemá přístup k modelu ' + aiModelName() + '.'), { text });
    if (e instanceof Anthropic.RateLimitError) throw Object.assign(new Error('Moc dotazů najednou nebo došel kredit – chvilku počkej.'), { text, code: 'rate_limited' });
    if (e instanceof Anthropic.APIError && /credit|billing/i.test(e.message)) throw Object.assign(new Error('Na API účtu došel kredit.'), { text });
    if (e && !e.text) e.text = text;
    throw e;
  }
}

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
/* ===================== SYNC (private GitHub Gist + manual code) ===================== */
const SKEY = 'ni-pdb-sync-v1';
const FILE = 'ni-pdb-progress.json';
function mergeState(a, b) {            // combine progress from two devices without losing anything
  const m = Object.assign({}, b, a);
  const orMap = k => { m[k] = Object.assign({}, b[k] || {}, a[k] || {}); for (const x in b[k] || {}) if (b[k][x]) m[k][x] = b[k][x]; };
  ['done', 'checks', 'solved', 'plan'].forEach(orMap);
  m.xp = Math.max(a.xp || 0, b.xp || 0);
  m.quizBest = Math.max(a.quizBest || 0, b.quizBest || 0);
  m.flash = Object.assign({}, b.flash || {}); for (const k in a.flash || {}) m.flash[k] = Math.max(a.flash[k], m.flash[k] || 0);
  const newer = (a.updated || 0) >= (b.updated || 0) ? a : b, older = newer === a ? b : a;
  m.answers = Object.assign({}, older.answers || {}, newer.answers || {});
  for (const k in m.answers) if (!m.answers[k]) m.answers[k] = (older.answers || {})[k] || '';
  const seen = new Set(); m.mocks = [...(a.mocks || []), ...(b.mocks || [])].filter(x => !seen.has(x.date) && seen.add(x.date)).sort((x, y) => new Date(y.date) - new Date(x.date));
  m.exam = newer.exam || older.exam || '';
  m.theme = a.theme; m.pos = a.pos; m.mongoCode = a.mongoCode; m.xCode = a.xCode; m.flashTopic = a.flashTopic;   // per-device stuff
  m.updated = Math.max(a.updated || 0, b.updated || 0);
  return m;
}
function applyState(m) { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, m); localStorage.setItem(KEY, JSON.stringify(S)); }
var Sync = {
  cfg: JSON.parse(localStorage.getItem(SKEY) || '{}'),
  status: 'idle', last: null, err: '', timer: null,
  on() { return !!(this.cfg.token && this.cfg.gist); },
  store() { localStorage.setItem(SKEY, JSON.stringify(this.cfg)); },
  badge() { return this.status === 'busy' ? '🔄' : this.status === 'error' ? '⚠️ sync' : '☁️ ✓'; },
  async api(path, opts) {
    const r = await fetch('https://api.github.com' + path, Object.assign({}, opts, { headers: { Authorization: 'Bearer ' + this.cfg.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' } }));
    if (!r.ok) throw new Error(r.status === 401 ? 'Token odmítnut (vypršel nebo je špatně).' : r.status === 403 || r.status === 404 ? 'Token nemá oprávnění ke gistům.' : 'Chyba GitHubu ' + r.status);
    return r.json();
  },
  async connect(token) {
    this.cfg = { token: token.trim() }; this.store();
    const gists = await this.api('/gists?per_page=100');
    const g = gists.find(x => x.files && x.files[FILE]);
    if (g) this.cfg.gist = g.id;
    else { const c = await this.api('/gists', { method: 'POST', body: JSON.stringify({ description: 'NI-PDB study progress (synced by the study app)', public: false, files: { [FILE]: { content: JSON.stringify(S) } } }) }); this.cfg.gist = c.id; }
    this.store(); await this.now();
  },
  disconnect() { this.cfg = {}; this.store(); this.status = 'idle'; },
  schedule() { if (!this.on()) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.now(), 8000); },
  async now() {
    if (!this.on() || this.running) return; this.running = true; this.status = 'busy'; this.paint();
    try {
      const g = await this.api('/gists/' + this.cfg.gist);
      const f = g.files[FILE]; let remote = {};
      if (f) remote = JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content || '{}');
      const merged = mergeState(JSON.parse(JSON.stringify(S)), remote);
      const changedLocal = JSON.stringify(merged) !== JSON.stringify(S);
      applyState(merged);
      if (JSON.stringify(merged) !== JSON.stringify(remote)) await this.api('/gists/' + this.cfg.gist, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(merged) } } }) });
      this.status = 'ok'; this.err = ''; this.last = new Date();
      if (changedLocal && !document.querySelector('textarea:focus, input:focus')) route();
    } catch (e) { this.status = 'error'; this.err = e.message; }
    this.running = false; this.paint();
  },
  paint() { const p = document.getElementById('syncPill'); if (p) p.textContent = this.badge(); const s = document.getElementById('syncState'); if (s) s.innerHTML = syncStateHTML(); }
};
function syncStateHTML() {
  if (!Sync.on()) return '<span class="muted">Na tomto zařízení není připojeno.</span>';
  return Sync.status === 'error' ? `<span style="color:var(--bad)">⚠️ ${esc(Sync.err)}</span>` : Sync.status === 'busy' ? '🔄 Synchronizuji…' : `✅ Připojeno${Sync.last ? ' · poslední synchronizace ' + Sync.last.toLocaleTimeString() : ''}`;
}
function renderSync(v) {
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
  v.innerHTML = `<h1 class="page">🔄 Synchronizace postupu</h1><div class="page-sub">Notebook a mobil budou mít stejný postup. Postup se slučuje, nikdy nepřepisuje: co dokončíš na jednom zařízení, zůstane hotové.</div>
  ${inClaude() ? '<div class="tip">Ve verzi na claude.ai stránka nesmí volat jiné servery, takže automatická synchronizace přes GitHub tu nefunguje. Postup sem přeneseš <b>ručním kódem</b> níže (z GitHub verze → sem a zpět).</div>' : ''}
  <div class="card" ${inClaude() ? 'style="display:none"' : ''}><h3 style="margin-top:0">☁️ Automatická synchronizace přes tvůj GitHub (doporučeno)</h3>
   <p>Postup se ukládá do <b>soukromého (secret) Gistu</b> na tvém vlastním GitHub účtu. Žádný jiný server. Synchronizuje se automaticky pár sekund po každé změně a při otevření aplikace.</p>
   <p id="syncState">${syncStateHTML()}</p>
   ${Sync.on() ? `<div class="row"><button class="btn" id="snow">Synchronizovat teď</button><button class="btn ghost" id="soff">Odpojit toto zařízení</button></div>` : `
   <ol><li>Otevři <a href="https://github.com/settings/tokens/new?scopes=gist&description=NI-PDB%20study%20sync" target="_blank" rel="noopener">GitHub → nový token (classic)</a>. Scope <b>gist</b> je předvybraný a nic jiného není potřeba. Nastav expiraci až po písemce a klikni na <b>Generate token</b>.</li>
   <li>Token zkopíruj a vlož sem. Na druhém zařízení udělej totéž (stejný token je OK).</li></ol>
   <div class="row"><input type="password" id="stok" placeholder="ghp_…" autocomplete="off" style="flex:1;min-width:200px"><button class="btn" id="scon">Připojit</button></div>
   <p class="muted" style="font-size:.85rem">Token se ukládá jen v tomto prohlížeči a posílá se jen na api.github.com. Má přístup jen ke gistům. Kdykoli ho můžeš zrušit v nastavení GitHubu.</p>`}
  </div>
  <div class="card"><h3 style="margin-top:0">📋 Ručně: synchronizační kód (bez účtu)</h3>
   <p>Zkopíruj kód na jednom zařízení, vlož ho na druhém a stiskni <b>Sloučit</b>.</p>
   <textarea id="mycode" readonly style="min-height:70px">${code}</textarea>
   <div class="row" style="margin-top:6px"><button class="btn ghost small" id="ccopy">📋 Kopírovat můj kód</button>${navigator.share ? '<button class="btn ghost small" id="cshare">📤 Sdílet…</button>' : ''}</div>
   <textarea id="incode" placeholder="Vlož kód z druhého zařízení…" style="min-height:70px;margin-top:12px"></textarea>
   <div class="row" style="margin-top:6px"><button class="btn small" id="cmerge">Sloučit do tohoto zařízení</button></div>
  </div>`;
  if (Sync.on()) { $('#snow').onclick = () => Sync.now(); $('#soff').onclick = () => { Sync.disconnect(); route(); }; }
  else $('#scon').onclick = async () => { const t = $('#stok').value; if (!t.trim()) return; $('#syncState').innerHTML = '🔄 Připojuji…'; try { await Sync.connect(t); toast('☁️ Připojeno – postup synchronizován'); route(); } catch (e) { Sync.disconnect(); $('#syncState').innerHTML = `<span style="color:var(--bad)">⚠️ ${esc(e.message)}</span>`; } };
  $('#ccopy').onclick = () => { navigator.clipboard.writeText(code); toast('Zkopírováno'); };
  if ($('#cshare')) $('#cshare').onclick = () => navigator.share({ title: 'NI-PDB postup', text: code }).catch(() => {});
  $('#cmerge').onclick = () => { try { const other = JSON.parse(decodeURIComponent(escape(atob($('#incode').value.trim())))); applyState(mergeState(JSON.parse(JSON.stringify(S)), other)); save(); toast('✅ Sloučeno'); route(); } catch (e) { toast('⚠️ Tenhle kód není platný'); } };
}
if (Sync.on()) Sync.now();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Sync.now(); else if (Sync.timer) { clearTimeout(Sync.timer); Sync.now(); } });

route();

/* ===================== Slovníček: najeď / klepni na veličinu nebo zkratku ===================== */
const GLOSS = {
  n: ['Počet řádků', 'kolik záznamů (řádků) má relace {R}'],
  b: ['Blokovací faktor', 'kolik řádků relace {R} se vejde na 1 stránku: ⌊BLOCKSIZE / ROWAVG⌋'],
  p: ['Počet stránek', 'na kolika stránkách leží relace {R}: ⌈n / b⌉ – čtení celé relace stojí p I/O'],
  bI: ['Záznamů indexu na stránku', 'kolik položek indexu (klíč + ROWID) se vejde do 1 listové stránky'],
  fI: ['Větvení indexu (fan-out)', 'kolik potomků má vnitřní uzel B+ stromu'],
  pI: ['Stránky indexu', 'počet listových stránek indexu'],
  I: ['Hloubka indexu', 'kolik I/O stojí sestup od kořene k listu: ⌈log n / log f_I⌉'],
  M: ['Paměť', 'počet stránek (bufferů) v paměti, které má operace k dispozici'],
  k: ['Vyhovující řádky', 'kolik řádků splní podmínku (výsledek selekce)'],
  V: ['Počet různých hodnot', 'kolik různých hodnot má atribut A v relaci R; rovnost vybere ≈ n / V řádků'],
  BLOCKSIZE: ['Velikost stránky', 'velikost jednoho bloku na disku v bajtech'],
  ROWAVG: ['Průměrná délka řádku', 'průměrná velikost jednoho záznamu v bajtech'],
  IOT: ['Index-Organized Table', 'tabulka uložená přímo v listech B+ stromu primárního klíče – rovnost na klíči stojí jen I'],
  FLWOR: ['FLWOR', 'kostra XQuery: for – let – where – order by – return'],
  MQL: ['MongoDB Query Language', 'dotazovací jazyk MongoDB (find, update, aggregate…)'],
  'I/O': ['I/O operace', 'přečtení nebo zápis jedné stránky z disku – jednotka, ve které počítáme cenu'],
};
function glossLookup(letter, sub) {
  const g = GLOSS[letter + (sub || '')] || GLOSS[letter]; if (!g) return null;
  const rel = sub && !GLOSS[letter + sub] && sub !== 'R' ? sub : 'R';
  return { t: g[0], d: g[1].replace('{R}', rel) };
}
function glossOf(el) {
  if (el.dataset.g) { const [a, b] = el.dataset.g.split('|'); return glossLookup(a, b); }
  const m = (el.className.match(/\bk-(\w)\b/) || [])[1]; if (!m) return null;
  const sub = (el.querySelector('sub') || {}).textContent || '';
  return glossLookup({ n: 'n', b: 'b', p: 'p', i: 'I', m: 'M', k: 'k', f: 'f', v: 'V' }[m] || m, sub.split(',')[0]);
}
const GL_RE = /\b([nbpf])_([A-Za-z]{1,6})\b|\b(IOT|FLWOR|BLOCKSIZE|ROWAVG|MQL)\b|\bI\/O\b/g;
function glossify(root) {
  if (!root) return;
  const skip = 'pre,textarea,input,button,a,svg,.k,.gl,code.nogl,#ai';
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
  while (tw.nextNode()) { const t = tw.currentNode; if (t.parentElement && !t.parentElement.closest(skip) && (GL_RE.lastIndex = 0, GL_RE.test(t.data))) nodes.push(t); }
  nodes.forEach(t => {
    const f = document.createDocumentFragment(); let last = 0; GL_RE.lastIndex = 0; let m;
    while ((m = GL_RE.exec(t.data))) {
      f.append(t.data.slice(last, m.index));
      const s = document.createElement('span'); s.className = 'gl'; s.textContent = m[0];
      s.dataset.g = m[1] ? (m[1] === 'f' || m[1] === 'b' || m[1] === 'p') && m[2] === 'I' ? m[1] + 'I|' : m[1] + '|' + m[2] : m[0];
      f.append(s); last = m.index + m[0].length;
    }
    f.append(t.data.slice(last)); t.replaceWith(f);
  });
  // x<sub>Y</sub> mimo barevné symboly
  $$('sub', root).forEach(sub => {
    if (sub.closest(skip)) return;
    const prev = sub.previousSibling; if (!prev || prev.nodeType !== 3) return;
    const m = prev.data.match(/(^|[^A-Za-z])([nbpf])$/); if (!m) return;
    prev.data = prev.data.slice(0, -1);
    const s = document.createElement('span'); s.className = 'gl'; s.textContent = m[2];
    const key = m[2] + (sub.textContent === 'I' ? 'I' : '');
    s.dataset.g = GLOSS[key] && key.length > 1 ? key + '|' : m[2] + '|' + sub.textContent;
    sub.replaceWith(s); s.appendChild(sub);
  });
}
(function glossInit() {
  const tip = document.createElement('div'); tip.id = 'gltip'; tip.hidden = true; document.body.appendChild(tip);
  let cur = null;
  const show = el => {
    const g = glossOf(el); if (!g) return;
    cur = el; tip.innerHTML = `<b>${el.innerHTML.replace(/<button[\s\S]*$/, '')}</b> · ${esc(g.t)}<br><span>${esc(g.d)}</span>`; tip.hidden = false;
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    tip.style.top = (r.top - h - 8 > 0 ? r.top - h - 8 : r.bottom + 8) + 'px';
  };
  const hide = () => { tip.hidden = true; cur = null; };
  const target = e => e.target.closest && e.target.closest('.k, .gl');
  document.addEventListener('mouseover', e => { if (isTouch) return; const el = target(e); if (el) show(el); else if (cur) hide(); });
  document.addEventListener('click', e => { const el = target(e); if (el && el !== cur) { show(el); } else hide(); });
  addEventListener('scroll', hide, { passive: true });
  let q = false;
  new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; glossify($("#view")); }); }).observe($("#main") || document.body, { childList: true, subtree: true });
})();

/* --- Slovníček pro MongoDB, Cypher a XPath (platí na stránce daného tématu; na kartičkách/kvízu všechny kromě klíčových slov Cypheru) --- */
const TERMS = {
  mongo: {
    '$eq': 'rovná se (stejné jako { pole: hodnota })', '$ne': 'nerovná se – vrátí i dokumenty, kde pole chybí', '$gt': 'větší než', '$gte': 'větší nebo rovno', '$lt': 'menší než', '$lte': 'menší nebo rovno',
    '$in': 'hodnota je KTERÁKOLI ze seznamu', '$nin': 'hodnota není žádná ze seznamu (vrátí i dokumenty bez pole)',
    '$and': 'všechny podmínky musí platit (víc polí v jednom objektu = AND automaticky)', '$or': 'aspoň jedna podmínka platí', '$nor': 'žádná z podmínek neplatí', '$not': 'negace operátoru – vrátí i dokumenty, kde pole chybí',
    '$exists': 'pole v dokumentu existuje (true) / chybí (false)', '$type': 'pole má daný BSON typ', '$regex': 'shoda s regulárním výrazem',
    '$all': 'pole obsahuje VŠECHNY uvedené hodnoty (na pořadí nezáleží)', '$size': 'pole má přesně tolik prvků (nejde > ani <)', '$elemMatch': 'JEDEN prvek pole splní všechny podmínky naráz; v projekci vrátí první vyhovující prvek',
    '$slice': 'projekce části pole: n = prvních n, −n = posledních n, [skip, n]',
    '$set': 'nastaví hodnotu pole (vytvoří ho, když není)', '$unset': 'odstraní pole', '$inc': 'přičte číslo', '$mul': 'vynásobí', '$rename': 'přejmenuje pole',
    '$push': 'přidá prvek na konec pole (i duplicitu)', '$addToSet': 'přidá prvek, jen když v poli ještě není', '$each': 'přidej víc prvků naráz (s $push / $addToSet)',
    '$pop': '1 odebere POSLEDNÍ prvek, −1 první', '$pull': 'odebere všechny prvky splňující podmínku',
    '$expr': 'umožní v dotazu výrazy z agregace – porovnat dvě pole téhož dokumentu; pole se píše "$jméno"',
    '$match': 'agregace: filtr dokumentů (jako find)', '$group': 'agregace: seskupí podle _id a spočítá akumulátory ($sum, $avg…)', '$project': 'agregace: vyber / dopočítej pole', '$addFields': 'agregace: přidá pole, ostatní nechá',
    '$sort': 'seřaď: 1 vzestupně, −1 sestupně', '$limit': 'vezmi jen prvních n', '$skip': 'přeskoč prvních n', '$count': 'spočítá dokumenty',
    '$unwind': 'rozbalí pole: z 1 dokumentu s n prvky udělá n dokumentů', '$lookup': 'left outer join s jinou kolekcí – výsledek je vždy POLE',
    '$sum': 'akumulátor součtu ({$sum: 1} = počet)', '$avg': 'průměr', '$min': 'minimum', '$max': 'maximum', '$first': 'první hodnota ve skupině', '$last': 'poslední hodnota ve skupině',
    '$month': 'měsíc z data (1–12)', '$year': 'rok z data',
    '_id': 'povinný unikátní identifikátor dokumentu; v projekci se vrací, dokud nenapíšeš _id: 0; v $group = klíč skupiny',
    'upsert': 'update, který dokument vytvoří, když žádný nevyhovuje', 'insertOne': 'vloží 1 dokument', 'insertMany': 'vloží pole dokumentů',
    'updateOne': 'upraví PRVNÍ vyhovující dokument', 'updateMany': 'upraví všechny vyhovující', 'deleteOne': 'smaže první vyhovující', 'deleteMany': 'smaže všechny vyhovující', 'replaceOne': 'nahradí celý dokument (kromě _id)',
    'find': 'dotaz: find(query, projection) – vrací kurzor', 'aggregate': 'pipeline: pole fází, dokumenty jimi tečou postupně', 'countDocuments': 'počet dokumentů vyhovujících dotazu',
    'embedding': 'vnořená data přímo v dokumentu (1 čtení, ale duplicity)',
  },
  cypher: {
    'OPTIONAL': 'OPTIONAL MATCH = left outer join: když pattern nesedí, proměnné budou null',
    'MATCH': 'najdi všechny výskyty patternu v grafu', 'WHERE': 'podmínka na nalezené výsledky (nebo pattern)', 'RETURN': 'co vrátit; neagregované sloupce jsou klíče seskupení',
    'WITH': 'jako RETURN uprostřed dotazu – pustí dál jen vyjmenované proměnné, umí agregovat a filtrovat (HAVING)',
    'DISTINCT': 'odstraní duplicitní řádky', 'ORDER': 'ORDER BY – řazení (ASC / DESC)', 'SKIP': 'přeskoč n řádků', 'LIMIT': 'vezmi n řádků',
    'COLLECT': 'agregace do seznamu', 'COUNT': 'počet (COUNT(*) řádků, COUNT(x) ne-null hodnot)', 'AVG': 'průměr', 'SUM': 'součet', 'MIN': 'minimum', 'MAX': 'maximum',
    'UNWIND': 'rozbalí seznam na řádky', 'CREATE': 'vždy vytvoří nový uzel / hranu', 'MERGE': 'najdi celý pattern, a když není, vytvoř ho', 'SET': 'nastaví property nebo label', 'REMOVE': 'odebere property nebo label',
    'DETACH': 'DETACH DELETE – smaže uzel i s jeho hranami', 'DELETE': 'smaže uzel/hranu (uzel s hranami nejde bez DETACH)',
    'EXISTS': 'EXISTS { pattern } – existuje aspoň jedno napojení', 'SIZE': 'délka seznamu / řetězce', 'ALL': 'ALL(x IN seznam WHERE …) – platí pro všechny', 'ANY': 'platí aspoň pro jeden', 'NONE': 'neplatí pro žádný', 'SINGLE': 'platí právě pro jeden',
    'STARTS': 'STARTS WITH – řetězec začíná', 'ENDS': 'ENDS WITH – řetězec končí', 'CONTAINS': 'řetězec obsahuje', 'IN': 'prvek je v seznamu (seznam může být i property)',
    'IS': 'IS NULL / IS NOT NULL – test na chybějící hodnotu (= null nefunguje)',
    'range': 'range(od, do, krok) – seznam čísel VČETNĚ horní meze', 'labels': 'seznam labelů uzlu', 'type': 'typ hrany', 'nodes': 'uzly na cestě', 'relationships': 'hrany na cestě', 'length': 'počet hran cesty',
    'shortestPath': 'nejkratší cesta (podle počtu hran)', 'coalesce': 'první ne-null hodnota',
  },
  xml: {
    'child': 'osa: přímí potomci (výchozí, když osu nenapíšeš)', 'descendant': 'osa: všichni potomci v podstromu', 'descendant-or-self': 'osa: já + všichni potomci (// je zkratka)',
    'parent': 'osa: rodič (zkratka ..)', 'ancestor': 'osa: všichni předci až ke kořeni', 'ancestor-or-self': 'osa: já + předci',
    'following-sibling': 'osa: sourozenci ZA mnou (stejný rodič)', 'preceding-sibling': 'osa: sourozenci PŘEDE mnou', 'following': 'osa: vše za mnou v dokumentu kromě mých potomků', 'preceding': 'osa: vše přede mnou kromě mých předků',
    'self': 'osa: já (zkratka .)', 'attribute': 'osa: moje atributy (zkratka @)',
    'text': 'text() – textový uzel uvnitř elementu', 'node': 'node() – libovolný uzel', 'data': 'data() – atomizace: z uzlu udělá hodnotu (v konstruktoru text místo atributu/elementu)',
    'count': 'počet položek sekvence', 'position': 'pořadí uzlu v aktuálním kontextu (od 1)', 'last': 'pozice posledního – [last()]',
    'contains': 'contains(řetězec, podřetězec)', 'starts-with': 'řetězec začíná', 'string': 'textová hodnota uzlu', 'name': 'jméno elementu/atributu', 'not': 'negace – not(@x = "F") ≠ @x != "F"',
    'distinct-values': 'unikátní hodnoty sekvence', 'sum': 'součet', 'avg': 'průměr', 'min': 'minimum', 'max': 'maximum', 'doc': 'doc("soubor.xml") – otevře dokument', 'exists': 'sekvence není prázdná', 'empty': 'sekvence je prázdná',
    'for': 'FLWOR: iterace – return se vyhodnotí pro každou položku', 'let': 'FLWOR: naváže CELOU sekvenci najednou', 'return': 'FLWOR: co vrátit (pro každou iteraci)', 'where': 'FLWOR: filtr iterací', 'satisfies': 'some/every $x in … satisfies podmínka – kvantifikátor',
    'eq': 'value comparison: porovná 2 singletony (delší sekvence = chyba)', 'ne': 'value comparison: nerovná se', 'lt': 'value comparison: menší', 'gt': 'value comparison: větší', 'le': 'value comparison: menší nebo rovno', 'ge': 'value comparison: větší nebo rovno',
    '//': 'zkratka /descendant-or-self::node()/ – „kdekoli pod"', '@': 'zkratka osy attribute::',
  },
};
const T_FUNCS = new Set(['range', 'labels', 'type', 'nodes', 'relationships', 'length', 'shortestPath', 'coalesce', 'text', 'node', 'data', 'count', 'position', 'last', 'contains', 'starts-with', 'string', 'name', 'not', 'distinct-values', 'sum', 'avg', 'min', 'max', 'doc', 'exists', 'empty', 'find', 'aggregate', 'countDocuments', 'insertOne', 'insertMany', 'updateOne', 'updateMany', 'deleteOne', 'deleteMany', 'replaceOne']);
const T_AXES = new Set(['child', 'descendant', 'descendant-or-self', 'parent', 'ancestor', 'ancestor-or-self', 'following-sibling', 'preceding-sibling', 'following', 'preceding', 'self', 'attribute']);
const T_FLWOR = new Set(['for', 'let', 'return', 'where', 'satisfies', 'eq', 'ne', 'lt', 'gt', 'le', 'ge']);
const _termRe = {};
function termRe(topic) {
  if (_termRe[topic]) return _termRe[topic];
  const sets = TERMS[topic] ? [topic] : ['mongo', 'xml'];
  const alts = [];
  sets.forEach(t => Object.keys(TERMS[t]).forEach(k => {
    const e = k.replace(/[$/.*+?^()[\]{}|\\-]/g, '\\$&');
    if (k === '//' || k === '@') alts.push([k, `(?<!/)${e}(?=[A-Za-z*])`]);
    else if (T_AXES.has(k) && t === 'xml') alts.push([k, `(?<![\\w-])${e}(?=::)`]);
    else if (T_FUNCS.has(k)) alts.push([k, `(?<![\\w$-])${e}(?=\\()`]);
    else if (T_FLWOR.has(k)) alts.push([k, `(?<![\\w$@/-])${e}(?= [$\\w"'(])`]);
    else if (k === 'WITH') alts.push([k, '(?<!(?:STARTS|ENDS)\\s+)(?<![\\w$-])WITH(?![\\w-])']);
    else alts.push([k, `(?<![\\w$-])${e}(?![\\w-])`]);
  }));
  alts.sort((a, b) => b[0].length - a[0].length);
  return (_termRe[topic] = { re: new RegExp(alts.map(a => `(${a[1]})`).join('|'), 'g'), keys: alts.map(a => a[0]), sets });
}
function termsify(root) {
  if (!root) return;
  const topic = (location.hash.match(/^#\/t\/(\w+)/) || [])[1];
  if (topic === 'sql') return;
  const { re, keys, sets } = termRe(topic);
  const skip = 'textarea,input,button,a,svg,.k,.gl,#ai,.copy,.tblv';
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
  while (tw.nextNode()) { const t = tw.currentNode; if (t.parentElement && !t.parentElement.closest(skip) && (re.lastIndex = 0, re.test(t.data))) nodes.push(t); }
  nodes.forEach(t => {
    const f = document.createDocumentFragment(); let last = 0, m; re.lastIndex = 0;
    while ((m = re.exec(t.data))) {
      const k = keys[m.slice(1).findIndex(x => x !== undefined)];
      const set = sets.find(s => TERMS[s][k]);
      f.append(t.data.slice(last, m.index));
      const s = document.createElement('span'); s.className = 'gl'; s.textContent = m[0]; s.dataset.t = set + '|' + k;
      f.append(s); last = m.index + m[0].length;
    }
    f.append(t.data.slice(last)); t.replaceWith(f);
  });
  // „STARTS WITH" / „ENDS WITH" v obarveném kódu (slova jsou v různých spanech) není klauzule WITH
  $$('.gl[data-t="cypher|WITH"]', root).forEach(el => {
    let txt = '', n = el; while (txt.length < 12) { n = n.previousSibling || (n.parentElement !== root && n.parentElement ? n.parentElement.previousSibling : null); if (!n) break; txt = n.textContent + txt; }
    const m = txt.match(/(STARTS|ENDS)\s+$/); if (m) el.dataset.t = 'cypher|' + m[1];
  });
}
(function termsInit() {
  const prev = glossOf;
  glossOf = el => {
    if (el.dataset.t) { const [s, k] = el.dataset.t.split('|'); const d = TERMS[s] && TERMS[s][k]; return d ? { t: { mongo: 'MongoDB', cypher: 'Cypher', xml: 'XPath / XQuery' }[s], d } : null; }
    return prev(el);
  };
  let q = false;
  new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; termsify($('#view')); }); }).observe($('#main') || document.body, { childList: true, subtree: true });
})();
