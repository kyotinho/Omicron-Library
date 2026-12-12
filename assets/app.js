// Omicron Library — app estático (sem build). Dados em /data, progresso no localStorage.
const VERSION = '1.5.0';
const KEY = 'qs:v1';
const AREA_COLORS = { mat: 'var(--a-mat)', prob: 'var(--a-prob)', prog: 'var(--a-prog)', ml: 'var(--a-ml)', fin: 'var(--a-fin)', rec: 'var(--a-rec)' };
const SRC = { qf: 'QuantFrame', qp: 'Quantopian', qe: 'QuantEcon', rc: 'Recurso' };
const KIND = { tool: 'Ferramenta', dataset: 'Dataset', paper: 'Paper', course: 'Curso' };
const WLAB = { E: 'Essencial', R: 'Recomendado', O: 'Opcional' };
const STAGES = ['Fundação', 'Núcleo', 'Aplicado', 'Avançado', 'Especialização', 'Fronteira'];
const ST_LABEL = { todo: 'Não iniciada', doing: 'Estudando', done: 'Concluída' };
const INTERVALS = [1, 3, 7, 16, 35, 90, 180];
const RANK = { E: 3, R: 2, O: 1 };

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const ymd = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return ymd(x); };
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);

function fmt(s) {
  let h = esc(s);
  h = h.replace(/`([^`]+)`/g, '<code>$1</code>');
  h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  h = h.replace(/(https?:\/\/[^\s<)]+[^\s<).,;])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  return h.replace(/\n/g, '<br>');
}

/* ---------------- estado ---------------- */
const DEFAULT = { items: {}, topics: {}, road: {}, adds: {}, activity: {}, recent: [], profile: 'researcher', started: false, theme: 'auto', showList: false, created: today(), eco: { accounts: [], folders: [], books: {} }, seenVersion: '', ui: { fold: {}, hideDone: false } };
let S = load();
function load() {
  try { const d = Object.assign(structuredClone(DEFAULT), JSON.parse(localStorage.getItem(KEY) || '{}')); d.eco = Object.assign({ accounts: [], folders: [], books: {} }, d.eco || {}); d.ui = Object.assign({ fold: {}, hideDone: false }, d.ui || {}); return d; }
  catch (e) { return structuredClone(DEFAULT); }
}
let saveT;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { if (!save.warned) { save.warned = true; toast('Não foi possível salvar: o armazenamento do navegador está bloqueado.'); } }
  }, 250);
}
const rec = id => S.items[id] || (S.items[id] = { status: 'todo' });
const status = id => (S.items[id] && S.items[id].status) || 'todo';
function bump() { const d = today(); S.activity[d] = (S.activity[d] || 0) + 1; }
function setStatus(id, st) {
  const r = rec(id); const was = r.status; r.status = st; r.updated = today();
  if (st === 'done' && was !== 'done') { r.doneAt = today(); if (!r.review) r.review = { step: 0, due: addDays(today(), INTERVALS[0]) }; bump(); }
  if (st !== 'done') { delete r.doneAt; }
  save();
}
function review(id, grade) {
  const r = rec(id); const rv = r.review || { step: 0 };
  if (grade === 'again') rv.step = 0; else if (grade === 'hard') rv.step = Math.max(0, rv.step); else if (grade === 'good') rv.step = Math.min(INTERVALS.length - 1, rv.step + 1); else rv.step = Math.min(INTERVALS.length - 1, rv.step + 2);
  rv.due = addDays(today(), grade === 'again' ? 1 : INTERVALS[rv.step]);
  rv.last = today(); (rv.hist = rv.hist || []).push([today(), grade]);
  r.review = rv; bump(); save();
}
function touch(id) { S.recent = [id, ...S.recent.filter(x => x !== id)].slice(0, 12); save(); }

/* ---------------- dados ---------------- */
let C, QP, QE, RC, ITEMS = {}, ORDER = [], CH = {}, QFCACHE = {};
async function getJSON(p) { const r = await fetch(p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); }
async function boot() {
  [C, QP, QE, RC] = await Promise.all([getJSON('data/catalog.json'), getJSON('data/quantopian.json'), getJSON('data/quantecon.json'), getJSON('data/recursos.json')]);
  for (const ch of C.chapters) {
    CH[ch.code] = ch;
    for (const l of ch.lessons) add({ id: l.id, src: 'qf', title: l.title, orig: l.orig, area: ch.area, ch: ch.code, chs: [ch.code], url: l.url, minutes: l.minutes, desc: l.desc, n: l.n, ntopics: l.ntopics });
  }
  for (const l of QP) add({ id: `qp:${l.n}`, src: 'qp', title: l.title, orig: l.orig, area: l.area, chs: l.cap, n: l.n, url: l.notebook, video: l.video, sum: l.sum, ntopics: l.topics.length, perfil: l.perfil });
  for (const e of QE) add({ id: e.id, src: 'qe', title: e.title, orig: e.orig, area: e.kind === 'lista' ? 'econ' : e.area, chs: e.cap, url: e.url, sum: e.r, course: e.course_name, section: e.section, kind: e.kind });
  for (const r of RC.items) add({ id: `rc:${r.id}`, src: 'rc', title: r.name, area: 'rec', chs: r.caps, url: r.url, sum: r.resumo, rkind: r.kind, tag: r.tag, perfis: r.perfis, rsrc: r.src, off: r.status === 'descontinuado' });
  if (!C.profiles.find(p => p.id === S.profile)) S.profile = 'researcher';
}
function add(it) { ITEMS[it.id] = it; ORDER.push(it.id); }
const counted = it => it.src !== 'qe' || it.kind === 'resumo' || S.showList;
async function qfChapter(code) { return QFCACHE[code] || (QFCACHE[code] = await getJSON(`data/qf_${code}.json`)); }
const profile = () => C.profiles.find(p => p.id === S.profile);
function prio(it, col = profile().col) {
  if (it.src === 'qe' && it.kind === 'lista') return null;
  if (it.src === 'rc') { const p = C.profiles.find(x => x.col === col); const k = (it.perfis || []).indexOf(p.id); return it.off ? 'O' : k < 0 ? 'O' : k < 2 ? 'E' : 'R'; }
  let best = null;
  for (const c of it.chs || []) { const w = CH[c] && CH[c].weights[col]; if (w && (!best || RANK[w] > RANK[best])) best = w; }
  return best;
}
// Tag da fonte: só aparece dentro da lição (pedido do usuário)
const srcBadge = it => it.src === 'rc' ? `<span class="badge src" title="Fonte do recurso">${esc(it.rsrc)}</span><span class="badge kind">${KIND[it.rkind]}</span>` : `<span class="badge src" title="Fonte da lição">${SRC[it.src]}${it.src === 'qp' ? ' · aula ' + it.n : it.src === 'qe' ? ' · ' + esc(it.course) : ''}</span>`;
const trackPos = (code, p = profile()) => { const i = p.track.findIndex(t => t.code === code); return i < 0 ? 99 : i; };
const trackStage = (code, p = profile()) => (p.track.find(t => t.code === code) || {}).stage;
const profIds = (ids, p = profile()) => ids.filter(i => { const w = prio(ITEMS[i], p.col); return w === 'E' || w === 'R'; });
function stats(ids) { const xs = ids.map(i => ITEMS[i]).filter(counted); const done = xs.filter(x => status(x.id) === 'done').length; const doing = xs.filter(x => status(x.id) === 'doing').length; return { total: xs.length, done, doing, p: pct(done, xs.length) }; }
const areaIds = a => ORDER.filter(i => ITEMS[i].area === a);
const dueList = () => ORDER.filter(i => S.items[i] && S.items[i].review && S.items[i].review.due <= today()).sort((a, b) => S.items[a].review.due.localeCompare(S.items[b].review.due));

/* ---------------- UI comum ---------------- */
/* ---------------- UI comum ---------------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), Math.max(2200, msg.length * 55)); }
function stBtn(id) { const s = status(id); return `<button class="st ${s}" data-cycle="${esc(id)}" title="${ST_LABEL[s]} (clique para mudar)" aria-label="Status: ${ST_LABEL[s]}">${s === 'done' ? '✓' : s === 'doing' ? '•' : ''}</button>`; }
const A = (h, t) => `<a href="${h}">${t}</a>`;
const crumbs = (...xs) => `<div class="crumbs">${xs.filter(Boolean).join(' <span>/</span> ')}</div>`;
const br = d => d.split('-').reverse().join('/');
const shortTitle = ch => ch.title.split(' · ').slice(1).join(' · ') || ch.title;
const vis = ids => (S.ui.hideDone ? ids.filter(i => status(i) !== 'done') : ids);
const hideBox = () => `<label class="chk small hidedone"><input type="checkbox" data-hidedone ${S.ui.hideDone ? 'checked' : ''}> Ocultar concluídas</label>`;
// Linha de lição: círculo de status, título e, à direita, só o que pede ação
function itemRow(id, o = {}) {
  const it = ITEMS[id]; const rv = S.items[id] && S.items[id].review;
  const due = rv && rv.due <= today() ? '<span class="badge due">Revisar</span>' : '';
  const sub = o.sub ? o.sub(id) : '';
  return `<div class="item">${stBtn(id)}<div><a class="t" href="#/item/${encodeURIComponent(id)}">${esc(it.title)}</a>${sub ? `<div class="sub muted tiny">${sub}</div>` : ''}</div><div class="meta">${it.off ? '<span class="badge off">Descontinuado</span>' : ''}${due}${it.minutes ? `<span class="muted tiny">${it.minutes} min</span>` : ''}${o.right ? o.right(id) : ''}</div></div>`;
}
const listOf = (ids, o) => ids.length ? `<div class="list">${ids.map(i => itemRow(i, o)).join('')}</div>` : '';
function bar(p, color) { return `<div class="bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%;${color ? `background:${color}` : ''}"></i></div>`; }
// Seção recolhível que lembra se ficou aberta
function sec(key, title, body, { open = false, right = '', cls = '' } = {}) {
  const o = key in S.ui.fold ? S.ui.fold[key] : open;
  return `<details class="fold ${cls}" data-fold="${esc(key)}" ${o ? 'open' : ''}><summary><span class="fold-t">${title}</span><span class="fold-r">${right}</span><span class="chev" aria-hidden="true"></span></summary><div class="fold-b">${body}</div></details>`;
}
// Subpáginas de verdade: cada aba é uma rota, então o botão voltar funciona
function subnav(items, cur) {
  return `<div class="subnav" role="navigation" aria-label="Seções">${items.map(([k, label, href, n]) => `<a class="${k === cur ? 'on' : ''}" href="${href}">${label}${n != null ? `<span>${n}</span>` : ''}</a>`).join('')}</div>`;
}
function cycle(id) { const s = status(id); setStatus(id, s === 'todo' ? 'doing' : s === 'doing' ? 'done' : 'todo'); }

const ICON = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

function renderNav() {
  const r = location.hash || '#/';
  const due = dueList().length; const p = profile();
  const on = (...pre) => pre.some(x => r === x || r.startsWith(x + '/') || r.startsWith(x + '?'));
  const link = (h, k, label, extra = '', act = on(h)) => `<a href="${h}" class="${act ? 'active' : ''}">${ico(k)}<span>${label}</span>${extra}</a>`;
  $('#nav').innerHTML =
    link('#/hoje', 'home', 'Hoje') + link('#/trilha', 'route', 'Trilha', '', on('#/trilha', '#/perfil')) +
    link('#/explorar', 'compass', 'Explorar', '', on('#/explorar', '#/area', '#/ch', '#/item', '#/biblioteca')) +
    link('#/revisoes', 'repeat', 'Revisões', due ? `<span class="badge count">${due}</span>` : '') +
    '<div class="nav-sep"></div>' +
    link('#/progresso', 'chart', 'Progresso') + link('#/ecossistema', 'link', 'Ecossistema') + link('#/ajustes', 'gear', 'Ajustes', '', on('#/ajustes', '#/dados', '#/novidades', '#/adicoes'));
  $('#sideProfile').innerHTML = `<span class="tiny">Seu perfil</span><b>${esc(p.name)}</b><a href="#/perfil">Mudar de perfil</a>`;
}

/* ---------------- trilha: dados ---------------- */
const coreCodes = (p = profile()) => p.track.filter(t => t.code && CH[t.code].weights[p.col] !== 'O').map(t => t.code);
const trackIds = (p = profile()) => coreCodes(p).flatMap(c => CH[c].lessons.map(l => l.id));
function stagesOf(p) {
  let cur = null;
  const list = STAGES.map(sg => {
    const ts = p.track.filter(t => t.stage === sg); if (!ts.length) return null;
    const rows = ts.filter(t => t.code); const soon = ts.filter(t => !t.code).map(t => t.soon);
    const st = stats(rows.filter(t => CH[t.code].weights[p.col] !== 'O').flatMap(t => CH[t.code].lessons.map(l => l.id)));
    const isCur = !cur && st.total > 0 && st.done < st.total; if (isCur) cur = sg;
    return { sg, rows, soon, st, cur: isCur };
  }).filter(Boolean);
  return { list, cur };
}
function nextSteps(p, n = 6) {
  // Dentro de cada etapa, começa pelos capítulos de maior foco do perfil; até 2 lições por capítulo a cada rodada.
  const out = ORDER.filter(i => ITEMS[i].src === 'qf' && status(i) === 'doing').slice(0, 2);
  for (const sg of STAGES) {
    const chs = p.track.filter(t => t.stage === sg && t.code && CH[t.code].weights[p.col] !== 'O').map(t => t.code).sort((a, b) => p.focus[b] - p.focus[a] || trackPos(a, p) - trackPos(b, p));
    const queues = chs.map(c => CH[c].lessons.map(l => l.id).filter(i => status(i) !== 'done' && !out.includes(i)));
    while (out.length < n && queues.some(q => q.length)) for (const q of queues) out.push(...q.splice(0, 2).slice(0, Math.max(0, n - out.length)));
    if (out.length >= n) break;
  }
  return out.slice(0, n);
}
const streakDays = () => { let n = 0, d = today(); if (!S.activity[d]) d = addDays(d, -1); while (S.activity[d]) { n++; d = addDays(d, -1); } return n; };
function chRow(code, p = profile()) {
  const ch = CH[code]; const st = stats(ch.lessons.map(l => l.id)); const opt = ch.weights[p.col] === 'O'; const fin = st.total && st.done === st.total;
  return `<a class="ch-row ${fin ? 'done' : ''} ${opt ? 'opt' : ''}" href="#/ch/${code}"><span class="ck">${fin ? '✓' : ''}</span><span class="nm">${esc(ch.title)}${opt ? ' <em>opcional</em>' : ''}</span><span class="mini-bar"><i style="width:${st.p}%"></i></span><span class="muted tiny">${st.done}/${st.total}</span></a>`;
}
const profQP = p => QP.filter(l => l.perfil === p.notecol || l.perfil === 'Todas').map(l => `qp:${l.n}`);
const profRC = p => RC.items.filter(r => r.status !== 'descontinuado' && r.perfis.slice(0, 2).includes(p.id)).map(r => `rc:${r.id}`);
const relRank = i => RANK[prio(ITEMS[i]) || 'O'];
const ringHTML = (p, cls = 'sm') => `<div class="ring ${cls}" style="--p:${p}"><span>${p}%</span></div>`;

/* ---------------- Hoje ---------------- */
function pageHoje() {
  const p = profile(); const tr = stats(trackIds(p)); const sg = stagesOf(p);
  const due = dueList(); const next = nextSteps(p, 4); const first = next[0]; const st = streakDays();
  let focus;
  if (first) {
    const it = ITEMS[first]; const doing = status(first) === 'doing'; const ch = CH[it.ch];
    focus = `<section class="focus-card"><div class="kicker">${doing ? 'Continue de onde parou' : tr.done ? 'Próxima lição' : 'Comece por aqui'}</div>
      <h2 class="fc-t">${esc(it.title)}</h2>${it.desc ? `<p class="fc-d">${esc(it.desc)}</p>` : ''}
      <div class="row fc-a"><a class="btn primary lg" href="#/item/${encodeURIComponent(first)}">${doing ? 'Continuar a lição' : 'Abrir a lição'} →</a><span class="small fc-m">${esc(it.ch)} · ${esc(shortTitle(ch))}${it.minutes ? ` · ${it.minutes} min` : ''}</span></div></section>`;
  } else {
    focus = `<section class="focus-card"><div class="kicker">Trilha concluída</div><h2 class="fc-t">Você terminou a trilha de ${esc(p.name)}</h2><p class="fc-d">Agora explore os capítulos opcionais, os recursos e as aulas do Quantopian e do QuantEcon.</p><div class="row fc-a"><a class="btn primary lg" href="#/explorar">Explorar →</a></div></section>`;
  }
  const dueBox = due.length ? `<a class="callout" href="#/revisoes"><span><b>${due.length} ${due.length > 1 ? 'revisões' : 'revisão'} para hoje</b><small>Releia e tente lembrar antes de ver a resposta.</small></span><span class="go">Revisar →</span></a>` : '';
  const rest = next.slice(1);
  return `<h1 class="page-h">Hoje</h1>${focus}${dueBox}
  ${rest.length ? `<h2>Em seguida</h2><div class="card">${listOf(rest)}</div>` : ''}
  <div class="card prog-card">${ringHTML(tr.p)}<div class="pc-t"><b>${esc(p.name)}</b><span class="muted small">${tr.done} de ${tr.total} lições da trilha${sg.cur ? ` · etapa ${esc(sg.cur)}` : ''}${st > 1 ? ` · ${st} dias seguidos` : ''}</span></div><div class="pc-l">${A('#/trilha', 'Ver trilha')}${A('#/progresso', 'Progresso')}</div></div>`;
}

/* ---------------- Trilha ---------------- */
function pageTrilha() {
  const p = profile(); const sg = stagesOf(p); const tr = stats(trackIds(p));
  const blocks = sg.list.map(s => sec(`tr:${p.id}:${s.sg}`, `${esc(s.sg)}${s.cur ? '<span class="here">você está aqui</span>' : ''}`,
    s.rows.map(t => chRow(t.code, p)).join('') + (s.soon.length ? `<div class="muted tiny soon">Em breve no QuantFrame: ${esc(s.soon.join(', '))}</div>` : ''),
    { open: s.cur, right: s.st.total ? `<span class="muted tiny">${s.st.p}%</span>` : s.rows.length ? '' : '<span class="muted tiny">em breve</span>', cls: `card-fold stage${s.cur ? ' cur' : ''}` })).join('');
  const hasRoad = !!(p.roteiro && C.roteiros[p.roteiro]);
  return `${crumbs(A('#/hoje', 'Hoje'), 'Trilha')}
  <div class="kicker">Sua trilha</div><h1 style="margin:.1em 0 .25em">${esc(p.name)}</h1>
  <p class="muted" style="max-width:720px">${esc(p.desc)}</p>
  <div class="row page-tools"><div class="prog"><strong>${tr.p}%</strong>${bar(tr.p)}<span class="muted tiny">${tr.done}/${tr.total} lições</span></div>
    <span class="row" style="gap:8px"><a class="btn small" href="#/perfil">Mudar de perfil</a>${hasRoad ? '<a class="btn small" href="#/trilha/carreira">Roteiro de carreira</a>' : ''}</span></div>
  ${blocks}`;
}
function pageCarreira() {
  const p = profile(); const r = p.roteiro && C.roteiros[p.roteiro];
  const head = `${crumbs(A('#/hoje', 'Hoje'), A('#/trilha', 'Trilha'), 'Roteiro de carreira')}<h1>Roteiro de carreira</h1><p class="muted">${esc(p.name)} · ${esc(p.track_src)}.</p>`;
  if (!r) return head + `<div class="card empty">Este perfil ainda não tem um roteiro de carreira. A <a href="#/trilha">trilha</a> já guia os estudos.</div>`;
  const chk = (k, text) => `<label class="chk" style="padding:5px 0"><input type="checkbox" data-road="${esc(k)}" ${S.road[k] ? 'checked' : ''} style="margin-top:4px"><span>${fmt(text)}</span></label>`;
  const rcs = RC.items.filter(x => x.perfis.includes(p.id) && x.status !== 'descontinuado');
  return head
    + r.phases.map((ph, i) => { const d = ph.items.filter((_, j) => S.road[`${p.id}:${i}:${j}`]).length; return sec(`rt:${p.id}:${i}`, esc(ph.title), ph.items.map((t, j) => chk(`${p.id}:${i}:${j}`, t)).join(''), { open: i === 0, right: `<span class="muted tiny">${d}/${ph.items.length}</span>`, cls: 'card-fold' }); }).join('')
    + (r.projects && r.projects.length ? sec(`rt:${p.id}:proj`, 'Projetos de portfólio', r.projects.map((t, j) => chk(`${p.id}:proj:${j}`, t)).join(''), { right: `<span class="muted tiny">${r.projects.length}</span>`, cls: 'card-fold' }) : '')
    + (r.interview && r.interview.length ? sec(`rt:${p.id}:int`, 'O que cai na entrevista', Array.isArray(r.interview) ? `<ul>${r.interview.map(t => `<li>${fmt(t)}</li>`).join('')}</ul>` : `<p style="margin:0">${fmt(r.interview)}</p>`, { cls: 'card-fold' }) : '')
    + sec(`rt:${p.id}:rc`, 'Recursos indicados', `<div class="list">${rcs.map(x => itemRow(`rc:${x.id}`, { sub: i => esc(ITEMS[i].tag) })).join('')}</div>`, { right: `<span class="muted tiny">${rcs.length}</span>`, cls: 'card-fold' });
}

/* ---------------- Perfil ---------------- */
function pagePerfil() {
  return `${crumbs(A('#/hoje', 'Hoje'), 'Perfil')}<h1>Escolha seu perfil</h1>
  <p class="muted" style="max-width:680px">O perfil define a ordem dos capítulos, o que é essencial e as notas práticas de cada lição. Você pode trocar quando quiser; o progresso continua salvo.</p>
  <div class="grid g2 pf-grid">${C.profiles.map(x => {
    const f0 = CH[x.track.find(t => t.code).code];
    return `<article class="card pf ${x.id === S.profile ? 'cur' : ''}"><h3>${esc(x.name)}</h3><p class="muted small">${esc(x.desc)}</p>
      <div class="chips">${x.skills.filter(k => /Masterizado/.test(k)).map(k => `<span class="top">${esc(k.replace(': Masterizado', ''))}: nível máximo</span>`).join('')}</div>
      <p class="small" style="margin:.3em 0 0"><b>Diferencial:</b> ${esc(x.dif)}</p>
      <div class="row spread pf-f"><span class="muted tiny">Começa por ${esc(shortTitle(f0))}</span>${x.id === S.profile ? '<span class="badge E">Perfil atual</span>' : `<button class="primary small" data-pick="${x.id}" data-go="#/trilha">Usar este perfil</button>`}</div></article>`;
  }).join('')}</div>`;
}

/* ---------------- Explorar, áreas e capítulos ---------------- */
function pageExplorar() {
  const tile = (href, title, sub, st, color) => `<a class="card tile" style="--c:${color}" href="${href}"><strong>${title}</strong><span class="muted small">${sub}</span>${st ? `<span class="tile-f">${bar(st.p)}<span class="muted tiny">${st.done}/${st.total}</span></span>` : ''}</a>`;
  return `${crumbs(A('#/hoje', 'Hoje'), 'Explorar')}<h1>Explorar</h1>
  <p class="muted">Tudo o que há no app, por assunto. Para seguir um caminho guiado, use a ${A('#/trilha', 'trilha')}.</p>
  <div class="grid g3">${Object.values(C.areas).map(a => tile(`#/area/${a.id}`, esc(a.name), esc(a.sub), stats(areaIds(a.id)), AREA_COLORS[a.id])).join('')}
  ${tile('#/biblioteca', 'Biblioteca', 'Livros, cursos, lacunas, bibliotecas de código e dados brasileiros', null, 'var(--amethyst)')}</div>`;
}
function pageArea(aid, sub) {
  if (aid === 'rec') return pageRecursos(sub);
  const a = C.areas[aid]; if (!a) return notFound();
  const p = profile(); const base = `#/area/${aid}`;
  const qpIds = ORDER.filter(i => ITEMS[i].src === 'qp' && ITEMS[i].area === aid).sort((x, y) => (ITEMS[y].perfil === p.notecol) - (ITEMS[x].perfil === p.notecol));
  const qeIds = ORDER.filter(i => ITEMS[i].src === 'qe' && ITEMS[i].area === aid && counted(ITEMS[i]));
  const chs = new Set(a.chapters.length ? a.chapters : ['C5', 'M3', 'M5', 'M9', 'C3']);
  const rcIds = ORDER.filter(i => ITEMS[i].src === 'rc' && (ITEMS[i].chs || []).some(c => chs.has(c))).sort((x, y) => relRank(y) - relRank(x));
  const first = a.chapters.length ? 'cap' : 'temas';
  const tabsAll = [[first, a.chapters.length ? 'Capítulos' : 'Temas', base, a.chapters.length || C.ml_themes.length], ['qp', 'Quantopian', `${base}/qp`, qpIds.length], ['qe', 'QuantEcon', `${base}/qe`, qeIds.length], ['rc', 'Recursos', `${base}/rc`, rcIds.length]].filter((t, k) => k === 0 || t[3]);
  const cur = tabsAll.some(t => t[0] === sub) ? sub : first;
  const st = stats(areaIds(aid));
  let body = '', tools = '';
  if (cur === 'cap') {
    const sorted = [...a.chapters].sort((x, y) => trackPos(x) - trackPos(y));
    const main = sorted.filter(c => CH[c].weights[p.col] !== 'O'); const opt = sorted.filter(c => CH[c].weights[p.col] === 'O');
    body = `<p class="muted small" style="margin:0 0 6px">Na ordem da trilha de ${esc(p.name)}. Abra um capítulo para ver as lições.</p><div class="card">${[...main, ...opt].map(c => chRow(c, p)).join('')}</div>`;
  } else if (cur === 'temas') {
    tools = hideBox();
    body = C.ml_themes.map(t => {
      const ids = vis([...t.qp, ...t.qe].filter(i => ITEMS[i]));
      const all = [...t.qp, ...t.qe].filter(i => ITEMS[i]); const done = all.filter(i => status(i) === 'done').length;
      const why = `<p class="muted small" style="margin-top:0">${esc(t.why)}${t.book.length ? ` Trechos do livro: ${t.book.map(b => `<a href="#/ch/${b.split(' ')[0]}">${b}</a>`).join(', ')}.` : ''}</p>`;
      return sec(`ml:${t.name}`, esc(t.name), why + (listOf(ids) || '<div class="muted small">Tudo concluído por aqui.</div>'), { right: `<span class="muted tiny">${done}/${all.length}</span>`, cls: 'card-fold' });
    }).join('');
  } else if (cur === 'qp') {
    tools = hideBox(); body = `<div class="card">${listOf(vis(qpIds)) || '<div class="muted small" style="padding:8px">Tudo concluído por aqui.</div>'}</div>`;
  } else if (cur === 'qe') {
    tools = hideBox(); const by = {}; vis(qeIds).forEach(i => (by[ITEMS[i].course] = by[ITEMS[i].course] || []).push(i));
    body = Object.entries(by).map(([k, v]) => sec(`qe:${aid}:${k}`, esc(k), listOf(v), { open: Object.keys(by).length === 1, right: `<span class="muted tiny">${v.length}</span>`, cls: 'card-fold' })).join('') || '<div class="card empty">Tudo concluído por aqui.</div>';
  } else {
    tools = hideBox(); body = `<div class="card">${listOf(vis(rcIds), { sub: i => esc(ITEMS[i].tag) })}</div><p class="small" style="margin:10px 0 0">${A('#/area/rec', 'Ver todos os recursos')}</p>`;
  }
  return `${crumbs(A('#/hoje', 'Hoje'), A('#/explorar', 'Explorar'), esc(a.name))}
  <div class="kicker" style="color:${AREA_COLORS[aid]}">Área</div><h1 style="margin:.1em 0 .2em">${esc(a.title)}</h1><p class="muted" style="margin:0 0 4px">${esc(a.sub)}</p>
  <div class="row page-tools"><div class="prog"><strong>${st.p}%</strong>${bar(st.p, AREA_COLORS[aid])}<span class="muted tiny">${st.done}/${st.total} aulas</span></div>${tools}</div>
  ${subnav(tabsAll, cur)}${body}`;
}
function pageRecursos(kind) {
  const a = C.areas.rec; const ks = Object.entries(RC.kinds);
  const cur = ks.some(([k]) => k === kind) ? kind : ks[0][0];
  const idsOf = k => ORDER.filter(i => ITEMS[i].src === 'rc' && ITEMS[i].rkind === k);
  const nav = ks.map(([k, label], n) => [k, label, n === 0 ? '#/area/rec' : `#/area/rec/${k}`, idsOf(k).length]);
  const xs = vis(idsOf(cur)).sort((x, y) => relRank(y) - relRank(x));
  const st = stats(ORDER.filter(i => ITEMS[i].src === 'rc'));
  return `${crumbs(A('#/hoje', 'Hoje'), A('#/explorar', 'Explorar'), esc(a.name))}
  <div class="kicker">Área</div><h1 style="margin:.1em 0 .2em">${esc(a.title)}</h1><p class="muted" style="margin:0 0 4px">${esc(a.sub)}. Logins e a pasta do MEGA ficam no ${A('#/ecossistema', 'Ecossistema')}.</p>
  <div class="row page-tools"><div class="prog"><strong>${st.p}%</strong>${bar(st.p, AREA_COLORS.rec)}<span class="muted tiny">${st.done}/${st.total} recursos</span></div>${hideBox()}</div>
  ${subnav(nav, cur)}<p class="muted small" style="margin:0 0 6px">Os mais indicados para ${esc(profile().name)} vêm primeiro.</p>
  <div class="card">${listOf(xs, { sub: i => esc(ITEMS[i].tag) }) || '<div class="muted small" style="padding:8px">Tudo concluído por aqui.</div>'}</div>`;
}
function pageChapter(code) {
  const ch = CH[code]; if (!ch) return notFound();
  const p = profile(); const w = ch.weights[p.col];
  const st = stats(ch.lessons.map(l => l.id));
  const qps = ORDER.filter(i => ITEMS[i].src === 'qp' && ITEMS[i].chs.includes(code)).sort((x, y) => (ITEMS[y].perfil === p.notecol) - (ITEMS[x].perfil === p.notecol));
  const qes = ORDER.filter(i => ITEMS[i].src === 'qe' && ITEMS[i].kind === 'resumo' && ITEMS[i].chs.includes(code));
  const rcs = ORDER.filter(i => ITEMS[i].src === 'rc' && ITEMS[i].chs.includes(code)).sort((x, y) => relRank(y) - relRank(x));
  const stage = trackStage(code);
  const cnt = ids => `<span class="muted tiny">${ids.filter(i => status(i) === 'done').length}/${ids.length}</span>`;
  const where = stage ? `${esc(stage)} na trilha de ${esc(p.name)}${w === 'O' ? ' · opcional' : w === 'E' ? ' · essencial' : ''}` : `Fora da trilha de ${esc(p.name)}`;
  return `${crumbs(A('#/hoje', 'Hoje'), A('#/explorar', 'Explorar'), A(`#/area/${ch.area}`, esc(C.areas[ch.area].name)), esc(code))}
  <div class="kicker">Capítulo do QuantFrame</div><h1 style="margin:.1em 0 .2em">${esc(ch.title)}</h1>
  ${ch.orig ? `<div class="orig">Título original: <span>${esc(ch.orig)}</span></div>` : ''}<p class="muted small" style="margin:0">${where}</p>
  <div class="row page-tools"><div class="prog"><strong>${st.p}%</strong>${bar(st.p)}<span class="muted tiny">${st.done}/${st.total} lições</span></div>${hideBox()}</div>
  <div class="card" style="margin-top:8px">${listOf(vis(ch.lessons.map(l => l.id))) || '<div class="muted small" style="padding:8px">Todas as lições concluídas.</div>'}</div>
  <div style="margin-top:10px">${qps.length ? sec(`chqp:${code}`, 'Aulas do Quantopian', listOf(vis(qps)), { right: cnt(qps), cls: 'card-fold' }) : ''}
  ${qes.length ? sec(`chqe:${code}`, 'Aulas do QuantEcon', listOf(vis(qes)), { right: cnt(qes), cls: 'card-fold' }) : ''}
  ${rcs.length ? sec(`chrc:${code}`, 'Recursos ligados', listOf(vis(rcs), { sub: i => esc(ITEMS[i].tag) }), { right: cnt(rcs), cls: 'card-fold' }) : ''}</div>`;
}

/* ---------------- lição ---------------- */
function blk(label, text, cls = '') { return text ? `<div class="blk ${cls}"><div class="lab">${label}</div><div>${fmt(text)}</div></div>` : ''; }
function codeBlk(text, cls = 'code') { return text ? `<pre class="${cls}">${cls === 'code' ? '<button class="small copy" data-copy>Copiar</button>' : ''}<code>${esc(text)}</code></pre>` : ''; }
function revealBlk(q, a, label = 'Exercício') { return q ? `<div class="blk"><div class="lab">${label}</div><div>${fmt(q)}</div>${a ? `<div class="reveal"><button class="small" data-reveal>Mostrar gabarito</button><div class="ans">${fmt(a)}</div></div>` : ''}</div>` : ''; }
function profNotes(map) {
  const p = profile(); const col = p.notecol;
  const entries = Object.entries(map).filter(([, v]) => v);
  if (!entries.length) return '';
  const mine = entries.find(([k]) => k === col); const others = entries.filter(([k]) => k !== col);
  const label = k => k === p.col ? `Para você · ${k}` : `Para você · nota de ${k}, a mais próxima de ${p.name}`;
  const one = ([k, v], dim) => `<div class="blk prof ${dim ? 'dim' : ''}"><div class="lab">${dim ? 'Na prática · ' + k : label(k)}</div><div>${fmt(v)}</div></div>`;
  return (mine ? one(mine, false) : '') + (others.length ? `<details class="others"><summary>Ver a nota para ${others.map(([k]) => k).join(' e ')}</summary>${others.map(e => one(e, true)).join('')}</details>` : '');
}
// Botões pequenos que abrem conteúdo secundário só quando pedido
function minis(list) {
  const xs = list.filter(([, v]) => v);
  return xs.length ? `<div class="minis">${xs.map(([k, v]) => `<details class="mini"><summary>${k}</summary><div class="mini-b">${v}</div></details>`).join('')}</div>` : '';
}
function statusBar(id) {
  const s = status(id); const rv = S.items[id] && S.items[id].review; const it = ITEMS[id];
  const label = it.src === 'rc' ? (it.rkind === 'paper' ? 'Abrir o paper ↗' : it.rkind === 'course' ? 'Abrir o curso ↗' : 'Abrir o site ↗') : 'Abrir original ↗';
  return `<div class="statusbar"><button class="${s === 'done' ? 'done-btn' : 'primary'}" data-toggle-done="${esc(id)}">${s === 'done' ? '✓ Concluída' : 'Marcar como concluída'}</button>
    ${s === 'done' && rv ? `<span class="muted small">Próxima revisão em <strong>${br(rv.due)}</strong>${rv.due <= today() ? ' · ' + A('#/revisoes', 'revisar agora') : ''}</span>` : s === 'doing' ? '<span class="muted small">Em andamento</span>' : ''}
    <span style="flex:1"></span>${it.url ? `<a class="btn small" href="${esc(it.url)}" target="_blank" rel="noopener">${label}</a>` : ''}${it.video ? `<a class="btn small" href="${esc(it.video)}" target="_blank" rel="noopener">Vídeo ↗</a>` : ''}</div>`;
}
function notesBox(id) { const v = (S.items[id] && S.items[id].notes) || ''; return sec('notes', `Minhas anotações${v ? ' <span class="tab-n">✓</span>' : ''}`, `<textarea data-notes="${esc(id)}" placeholder="Escreva aqui o que entendeu, dúvidas e ligações com outras aulas. Salva sozinho.">${esc(v)}</textarea>`, { open: !!v, cls: 'card-fold' }); }
function neighbors(id) {
  const it = ITEMS[id]; let list;
  if (it.src === 'qf') list = C.chapters.flatMap(c => c.lessons.map(l => l.id)); else if (it.src === 'rc') list = ORDER.filter(i => ITEMS[i].src === 'rc' && ITEMS[i].rkind === it.rkind); else list = ORDER.filter(i => ITEMS[i].src === it.src && counted(ITEMS[i]) && (it.src === 'qp' || ITEMS[i].course === it.course));
  const k = list.indexOf(id); const p = list[k - 1], n = list[k + 1];
  return `<div class="navpair">${p ? `<a href="#/item/${encodeURIComponent(p)}">← ${esc(ITEMS[p].title)}</a>` : '<span></span>'}${n ? `<a href="#/item/${encodeURIComponent(n)}">${esc(ITEMS[n].title)} →</a>` : ''}</div>`;
}
function nextCard(id) {
  const n = nextSteps(profile(), 6).find(i => i !== id);
  return n ? `<a class="callout next" href="#/item/${encodeURIComponent(n)}"><span><small>Próxima na sua trilha</small><b>${esc(ITEMS[n].title)}</b></span><span class="go">Abrir →</span></a>` : '';
}
function related(it) {
  const chs = (it.chs || []).filter(c => CH[c]);
  if (!chs.length) return '';
  const qps = ORDER.filter(i => i !== it.id && ITEMS[i].src === 'qp' && ITEMS[i].chs.some(c => chs.includes(c))).slice(0, 8);
  const qes = ORDER.filter(i => i !== it.id && ITEMS[i].src === 'qe' && ITEMS[i].kind === 'resumo' && ITEMS[i].chs.some(c => chs.includes(c))).slice(0, it.src === 'rc' ? 4 : 8);
  const rcs = ORDER.filter(i => i !== it.id && ITEMS[i].src === 'rc' && ITEMS[i].chs.some(c => chs.includes(c))).sort((x, y) => relRank(y) - relRank(x)).slice(0, it.src === 'rc' ? 6 : 4);
  const body = `<div class="row" style="margin-bottom:8px">${chs.map(c => `<a class="btn small" href="#/ch/${c}">${esc(CH[c].title)}</a>`).join('')}</div>${listOf([...qps, ...qes])}${rcs.length ? `<div class="kicker" style="margin-top:12px">Recursos</div>${listOf(rcs)}` : ''}`;
  return `<div style="margin-top:22px">${sec('rel', 'Relacionado', body, { right: `<span class="muted tiny">${qps.length + qes.length + rcs.length}</span>`, cls: 'card-fold' })}</div>`;
}
function resourceBody(r) {
  let h = `<p class="lead">${fmt(r.resumo)}</p>`;
  const meta = [r.kind === 'paper' ? ['Referência', `${r.title} — ${r.ref}`] : null, r.custo ? ['Acesso', r.custo] : null, r.carga ? ['Carga', r.carga] : null,
    ['Perfis', r.perfis.map(x => (C.profiles.find(p => p.id === x) || {}).name).filter(Boolean).join(', ')]].filter(Boolean);
  h += sec('rcmeta', 'Detalhes', `<table class="t small">${meta.map(([k, v]) => `<tr><th>${k}</th><td>${fmt(v)}</td></tr>`).join('')}</table>`, { cls: 'card-fold' });
  if (r.programa) h += sec(`prog:${r.id}`, 'Programa do curso', `<ol class="prog-list">${r.programa.map(([t, d]) => `<li><b>${esc(t)}</b><br><span class="small">${fmt(d)}</span></li>`).join('')}</ol>`, { right: `<span class="muted tiny">${r.programa.length} blocos</span>`, cls: 'card-fold' });
  h += `<h2 style="margin-top:1.4em">${r.kind === 'paper' ? 'Notas de estudo' : 'O que estudar aqui'}</h2>`;
  h += r.secoes.map(([t, b], k) => `<details class="topic" id="t-${k + 1}" ${k < (r.kind === 'paper' ? 3 : 2) ? 'open' : ''}><summary><span>${esc(t)}</span></summary><div class="body"><div>${fmt(b)}</div></div></details>`).join('');
  const links = [];
  if (r.qp && r.qp.length) links.push(...r.qp.map(n => `qp:${n}`).filter(i => ITEMS[i]));
  if (r.qe && r.qe.length) links.push(...r.qe.map(t => ORDER.find(i => ITEMS[i].src === 'qe' && (ITEMS[i].orig === t || ITEMS[i].title === t))).filter(Boolean));
  if (links.length) h += sec('rclinks', 'Aulas ligadas', listOf(links), { right: `<span class="muted tiny">${links.length}</span>`, cls: 'card-fold' });
  h += `<h2>Pratique</h2><div class="card">${revealBlk(r.exercicio, r.gab, r.gab ? 'Exercício (números calculados em Python)' : 'Exercício prático')}${minis([[r.kind === 'dataset' ? 'Código de acesso (Python)' : 'Código do exercício (Python)', r.code && codeBlk(r.code)]])}</div>`;
  return h;
}
async function pageItem(id, q) {
  const it = ITEMS[id]; if (!it) return notFound();
  touch(id);
  const area = C.areas[it.area];
  const head = `${crumbs(A('#/hoje', 'Hoje'), A('#/explorar', 'Explorar'), area ? A(`#/area/${it.area}`, esc(area.name)) : '', it.src === 'qf' ? A(`#/ch/${it.ch}`, it.ch) : '')}
    <div class="row">${srcBadge(it)}${it.off ? '<span class="badge off">Descontinuado</span>' : ''}${it.minutes ? `<span class="badge">${it.minutes} min</span>` : ''}</div>
    <h1 style="margin:.35em 0 .15em">${esc(it.title)}</h1>${it.orig && it.orig !== it.title ? `<div class="orig">Título original: <span>${esc(it.orig)}</span></div>` : ''}`;
  let body = '';
  if (it.src === 'qf') {
    const data = await qfChapter(it.ch); const les = data.find(l => l.id === id);
    if (it.desc) body += `<p class="muted">${esc(it.desc)}</p>`;
    for (const t of les.topics) {
      const b = t.blocks; const tk = `${id}#${t.n}`;
      body += `<details class="topic" id="t-${t.n}" ${q.t === t.n || les.topics.length <= 2 || t === les.topics[0] ? 'open' : ''}><summary><span>${esc(t.n)} ${esc(t.title)}</span><span style="flex:1"></span><label class="tiny muted" onclick="event.stopPropagation()"><input type="checkbox" data-topic="${esc(tk)}" ${S.topics[tk] ? 'checked' : ''}> entendi</label></summary><div class="body">
        ${blk('Resumo da aula', b['Resumo'])}${blk('Ponto central', b['Ponto central'])}${b['Fórmulas'] ? `<div class="blk"><div class="lab">Fórmulas-chave</div>${codeBlk(b['Fórmulas'], 'code formula')}</div>` : ''}
        ${profNotes({ Trader: b['Trader'], Developer: b['Developer'], Researcher: b['Researcher'] })}
        ${minis([['Exemplo', b['Exemplo da aula'] && fmt(b['Exemplo da aula'])], ['Intuição', b['Intuição'] && fmt(b['Intuição'])], ['Entrevista', b['Entrevista'] && fmt(b['Entrevista'])], ['Exercício', b['Exercício'] && revealBlk(b['Exercício'], b['Gabarito'], 'Exercício')], ['Código', b['Código'] && codeBlk(b['Código'])]])}
      </div></details>`;
    }
  } else if (it.src === 'qp') {
    const l = QP.find(x => x.n === it.n);
    body += `<p>${fmt(l.sum)}</p><div class="box" style="--c:var(--qp)"><div class="lab">O que acrescenta ao livro</div>${fmt(l.novo)}</div>`;
    l.topics.forEach((t, k) => {
      const tk = `${id}#${k + 1}`;
      body += `<details class="topic" id="t-${k + 1}" ${String(q.t) === String(k + 1) || k === 0 ? 'open' : ''}><summary><span>${esc(t.t)}</span><span style="flex:1"></span><label class="tiny muted" onclick="event.stopPropagation()"><input type="checkbox" data-topic="${esc(tk)}" ${S.topics[tk] ? 'checked' : ''}> entendi</label></summary><div class="body">
        ${blk('Resumo da aula', t.r)}${blk('O que a aula destaca', t.d)}${t.f ? `<div class="blk"><div class="lab">Fórmulas</div>${codeBlk(t.f, 'code formula')}</div>` : ''}${minis([['Exemplo', t.e && fmt(t.e)], ['Intuição', t.i && fmt(t.i)]])}
        ${profNotes({ Trader: t.tr !== '—' ? t.tr : '', Developer: t.dv !== '—' ? t.dv : '', Researcher: t.rs !== '—' ? t.rs : '' })}</div></details>`;
    });
    body += `<h2>Pratique</h2><div class="card">${revealBlk(l.ex, l.gab, 'Exercício (Claude)')}${minis([['Pergunta de entrevista', l.q && fmt(l.q)], ['Código em Python 3', l.code && codeBlk(l.code)]])}</div>`;
  } else if (it.src === 'rc') {
    body += resourceBody(RC.items.find(r => `rc:${r.id}` === id));
  } else {
    const e = QE.find(x => x.id === id);
    body += `<p class="muted">${esc(e.course_name)} · ${esc(e.section)}</p>`;
    body += e.r ? `<div class="box" style="--c:var(--qe)"><div class="lab">Resumo (Claude)</div>${fmt(e.r)}</div>` : `<p class="muted">Aula só listada: tem menos ligação direta com o trabalho de quant. O texto completo está no link.</p>`;
    body += `<p><a class="btn primary" href="${esc(e.url)}" target="_blank" rel="noopener">Ler a aula no QuantEcon ↗</a></p>`;
  }
  return head + statusBar(id) + body + related(it) + notesBox(id) + nextCard(id) + neighbors(id);
}

/* ---------------- revisões e progresso ---------------- */
function pageRevisoes() {
  const due = dueList();
  const soon = ORDER.filter(i => S.items[i] && S.items[i].review && S.items[i].review.due > today() && S.items[i].review.due <= addDays(today(), 7));
  const card = id => `<div class="card" style="margin:10px 0"><div class="row spread"><div><a href="#/item/${encodeURIComponent(id)}"><strong>${esc(ITEMS[id].title)}</strong></a><div class="muted tiny">deveria ser revista em ${br(S.items[id].review.due)}</div></div>
    <div class="row"><span class="muted tiny">Como foi lembrar?</span><button class="small" data-review="${esc(id)}:again">Esqueci</button><button class="small" data-review="${esc(id)}:hard">Difícil</button><button class="small primary" data-review="${esc(id)}:good">Bom</button><button class="small" data-review="${esc(id)}:easy">Fácil</button></div></div></div>`;
  return `${crumbs(A('#/hoje', 'Hoje'), 'Revisões')}<h1>Revisões</h1>
  <p class="muted" style="max-width:700px">Ao concluir uma aula, ela volta aqui em 1 dia; depois em 3, 7, 16, 35, 90 e 180 dias, conforme você responde. Abra a aula, releia o resumo e tente o exercício antes de avaliar.</p>
  ${due.length ? due.map(card).join('') : '<div class="card empty">Nenhuma revisão pendente hoje.</div>'}
  ${soon.length ? `<h2>Próximos 7 dias</h2><div class="card">${listOf(soon, { right: i => `<span class="muted tiny">${br(S.items[i].review.due)}</span>` })}</div>` : ''}`;
}
function pageProgresso() {
  const base = ORDER.filter(i => counted(ITEMS[i])); const all = stats(base); const st = streakDays(); const p = profile(); const tr = stats(trackIds(p));
  const cells = []; const start = addDays(today(), -7 * 18 + 1);
  for (let i = 0; i < 7 * 18; i++) { const d = addDays(start, i); const v = S.activity[d] || 0; cells.push(`<i class="${v >= 6 ? 'l3' : v >= 3 ? 'l2' : v ? 'l1' : ''}" title="${br(d)}: ${v}"></i>`); }
  const srcs = [['qf', 'QuantFrame'], ['qp', 'Quantopian'], ['qe', 'QuantEcon'], ['rc', 'Recursos']].map(([k, n]) => [n, stats(base.filter(i => ITEMS[i].src === k))]);
  const row = (name, s, color) => `<div class="arearow"><span>${name}</span>${bar(s.p, color)}<span class="muted tiny">${s.done}/${s.total}</span></div>`;
  return `${crumbs(A('#/hoje', 'Hoje'), 'Progresso')}<h1>Progresso</h1>
  <div class="kpis"><div class="card kpi-card"><span class="kpi">${tr.p}%</span><span class="muted small">da trilha de ${esc(p.name)}</span></div><div class="card kpi-card"><span class="kpi">${all.done}</span><span class="muted small">aulas concluídas de ${all.total}</span></div><div class="card kpi-card"><span class="kpi">${st}</span><span class="muted small">${st === 1 ? 'dia' : 'dias'} seguidos</span></div></div>
  <h2>Atividade</h2><div class="card"><div class="heat" aria-label="Atividade das últimas 18 semanas">${cells.join('')}</div></div>
  <h2>Por área</h2><div class="card">${Object.values(C.areas).map(a => row(`<a href="#/area/${a.id}">${esc(a.name)}</a>`, stats(areaIds(a.id)), AREA_COLORS[a.id])).join('')}</div>
  <h2>Por fonte</h2><div class="card">${srcs.map(([n, s]) => row(n, s)).join('')}</div>`;
}

/* ---------------- adições e biblioteca ---------------- */
function pageAdicoes() {
  const by = {}; C.additions.forEach(x => (by[x.area] = by[x.area] || []).push(x));
  const n = v => C.additions.filter(x => S.adds[x.id] && S.adds[x.id].v === v).length;
  return `${crumbs(A('#/hoje', 'Hoje'), A('#/ajustes', 'Ajustes'), 'Adições sugeridas')}<h1>Adições sugeridas</h1>
  <p class="muted">São os temas que eu propus para além das três fontes, nos documentos de área. Marque o que quer incluir no estudo; o botão de resumo copia a sua avaliação para você me mandar.</p>
  <div class="row" style="margin-bottom:10px"><span class="badge E">Quero: ${n('sim')}</span><span class="badge due">Talvez: ${n('talvez')}</span><span class="badge">Não: ${n('nao')}</span><button class="small" data-copyadds>Copiar resumo da avaliação</button></div>
  ${Object.entries(by).map(([a, xs]) => `<h2 style="color:${AREA_COLORS[a]}">${esc(C.areas[a].name)}</h2>${xs.map(x => { const v = (S.adds[x.id] || {}).v; return `<div class="card" style="margin:10px 0"><div class="row spread"><div><strong>${esc(x.title)}</strong> <span class="badge">${esc(x.kind)}</span></div><div class="seg verdict">${[['sim', 'Quero'], ['talvez', 'Talvez'], ['nao', 'Não']].map(([k, l]) => `<button class="small ${k} ${v === k ? 'on' : ''}" data-add="${x.id}:${k}">${l}</button>`).join('')}</div></div><p class="small" style="margin:.5em 0">${fmt(x.text)}</p><input type="text" style="width:100%" placeholder="Comentário (opcional)" data-addnote="${x.id}" value="${esc((S.adds[x.id] || {}).note || '')}"></div>`; }).join('')}`).join('')}`;
}
function pageBiblioteca() {
  const tbl = (head, rows) => `<div style="overflow:auto"><table class="t"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return `${crumbs(A('#/hoje', 'Hoje'), A('#/explorar', 'Explorar'), 'Biblioteca')}<h1>Biblioteca</h1>
  <p class="muted">Livros, cursos, lacunas e fontes de dados do Guia. Ferramentas, datasets, papers e cursos estudáveis estão em ${A('#/area/rec', 'Recursos')}.</p>
  ${sec('bib:books', 'Livros', tbl(['Livro', 'Capítulos', 'Perfis', 'Para quê', 'Link'], C.books.map(r => [r[0], r[2], r[3], r[4], S.eco.books[r[0]] || '—'])) + `<p class="muted tiny">Links dos livros: página ${A('#/ecossistema', 'Ecossistema')}.</p>`, { open: true, right: `<span class="muted tiny">${C.books.length}</span>`, cls: 'card-fold' })}
  ${sec('bib:courses', 'Cursos', tbl(['Curso', 'Onde', 'Tema', 'Capítulos', 'Comentário'], C.courses.map(r => [r[0], r[1], r[2], r[4], r[5]])), { right: `<span class="muted tiny">${C.courses.length}</span>`, cls: 'card-fold' })}
  ${sec('bib:gaps', 'Lacunas da biblioteca', tbl(['Tema', 'Sugestão', 'Capítulo', 'Perfis'], C.gaps), { right: `<span class="muted tiny">${C.gaps.length}</span>`, cls: 'card-fold' })}
  ${sec('bib:libs', 'Bibliotecas de código', tbl(['Biblioteca', 'O que faz', 'Capítulos'], C.libs), { right: `<span class="muted tiny">${C.libs.length}</span>`, cls: 'card-fold' })}
  ${sec('bib:br', 'Dados brasileiros', tbl(['Fonte', 'O que tem', 'Capítulos'], C.data_br), { right: `<span class="muted tiny">${C.data_br.length}</span>`, cls: 'card-fold' })}`;
}

/* ---------------- landing ---------------- */
function pageLanding() {
  const p = profile(); const started = !!S.started; const sg = stagesOf(p);
  const nQF = C.chapters.reduce((a, c) => a + c.lessons.length, 0);
  const nRK = k => RC.items.filter(r => r.kind === k).length;
  const logo = (LOGO || '').replace('class="brand-logo"', 'class="brand-logo"');
  const stats4 = [[nQF, 'lições do QuantFrame'], [QP.length, 'aulas do Quantopian'], [QE.length, 'aulas do QuantEcon'], [RC.items.length, 'ferramentas, datasets, papers e cursos']];
  const steps = [
    ['1', 'Escolha seu perfil', 'Trader, Developer, Researcher, Risco e mais cinco. O perfil define a ordem dos capítulos e o que é essencial para você.'],
    ['2', 'Siga a trilha', 'O app mostra a próxima lição. Você lê o resumo, tenta o exercício e marca como concluída. Sem decidir por onde começar.'],
    ['3', 'Revise no tempo certo', 'Cada lição concluída volta para revisão em 1, 3, 7, 16, 35, 90 e 180 dias, para o conteúdo ficar de vez.'],
  ];
  const inside = [
    ['QuantFrame', `${nQF} lições em ${C.chapters.length} capítulos, com resumo, exercício, código e perguntas de entrevista.`],
    ['Quantopian', `${QP.length} aulas com notas por perfil e exercícios próprios, ligadas aos capítulos do livro.`],
    ['QuantEcon', 'Resumos dos cursos de Python e economia computacional, com link para a aula completa.'],
    ['Recursos', `${nRK('tool')} ferramentas, ${nRK('dataset')} datasets, ${nRK('paper')} papers e ${nRK('course')} cursos gratuitos, com notas para estudar.`],
  ];
  const cta1 = started
    ? `<a class="lp-btn solid" href="#/hoje">Continuar estudando →</a><a class="lp-btn ghost" href="#/trilha">Ver minha trilha</a>`
    : `<button class="lp-btn solid" data-scroll="perfis">Escolher meu perfil →</button><button class="lp-btn ghost" data-scroll="como">Como funciona</button>`;
  return `<div class="lp">
  <div class="lp-wrap">
    <header class="lp-nav"><a class="lp-brand" href="#/" aria-label="Omicron Library">${logo}</a>
      <div class="lp-links"><button class="lp-link" data-scroll="como">Como funciona</button><button class="lp-link" data-scroll="perfis">Perfis</button><a class="lp-btn small outline" href="#/hoje">${started ? 'Abrir o app' : 'Entrar no app'}</a></div></header>
    <section class="lp-hero">
      <div class="lp-copy">
        <div class="lp-kicker">Estudo para carreiras quant</div>
        <h1>Estude para quant com um <span class="gold">caminho claro</span>.</h1>
        <p class="lp-sub">Aulas do QuantFrame, do Quantopian e do QuantEcon, mais papers, datasets e cursos, em português e organizados pela carreira que você escolher.</p>
        <div class="lp-cta">${cta1}</div>
        <p class="lp-note">Sem cadastro. Seu progresso fica salvo neste navegador.</p>
      </div>
      <aside class="lp-card lp-trail" aria-label="Exemplo de trilha">
        <div class="lp-trail-h"><span>Exemplo de trilha</span><b>${esc(p.name)}</b></div>
        <ol>${sg.list.filter(s => s.rows.length).map((s, k) => `<li class="${k === 0 ? 'first' : ''}"><i></i><div><b>${esc(s.sg)}</b><span>${s.rows.length} ${s.rows.length === 1 ? 'capítulo' : 'capítulos'}: ${esc(s.rows.slice(0, 2).map(t => shortTitle(CH[t.code])).join(', '))}${s.rows.length > 2 ? '…' : ''}</span></div></li>`).join('')}</ol>
      </aside>
    </section>
    <section class="lp-stats">${stats4.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</section>
    <section class="lp-sec" id="como"><h2>Como funciona</h2><div class="lp-steps">${steps.map(([n, t, d]) => `<div class="lp-card"><span class="lp-n">${n}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}</div></section>
    <section class="lp-sec" id="perfis"><h2>Escolha seu perfil</h2><p class="lp-lead">Você pode trocar a qualquer momento; o progresso fica salvo.</p>
      <div class="lp-pfs">${C.profiles.map(x => `<button class="lp-pf ${started && x.id === S.profile ? 'cur' : ''}" data-pick="${x.id}" data-go="#/hoje"><b>${esc(x.name)}</b><span>${esc(x.desc)}</span><em>Começa por ${esc(shortTitle(CH[x.track.find(t => t.code).code]))} →</em></button>`).join('')}</div></section>
    <section class="lp-sec"><h2>O que você encontra</h2><div class="lp-inside">${inside.map(([t, d]) => `<div class="lp-card"><h3>${t}</h3><p>${d}</p></div>`).join('')}</div></section>
    <section class="lp-end"><h2>Pronto para começar?</h2><p>A primeira lição já está esperando.</p><a class="lp-btn solid" href="#/hoje">${started ? 'Abrir o app' : 'Entrar no app'} →</a></section>
    <footer class="lp-foot"><span>Omicron Library · v${VERSION}</span><span>Seus dados ficam só neste navegador.</span><a href="#/novidades">Novidades</a></footer>
  </div></div>`;
}

/* ---------------- ecossistema ---------------- */
const ECO_SUGGEST = [['QuantFrame', 'https://www.quantframe.io'], ['QuantConnect', 'https://www.quantconnect.com'], ['WorldQuant BRAIN', 'https://platform.worldquant.com'], ['Numerai', 'https://numer.ai'],
  ['Kaggle', 'https://www.kaggle.com'], ['SSRN', 'https://www.ssrn.com'], ['FRED (chave de API)', 'https://fredaccount.stlouisfed.org'], ['Nasdaq Data Link', 'https://data.nasdaq.com'],
  ['Alpha Vantage', 'https://www.alphavantage.co'], ['Massive (ex-Polygon)', 'https://massive.com'], ['Tiingo', 'https://www.tiingo.com'], ['SimFin', 'https://www.simfin.com'],
  ['Coursera', 'https://www.coursera.org'], ['QuantNet', 'https://quantnet.com'], ['GitHub', 'https://github.com'], ['Vercel', 'https://vercel.com']];
const FOLDER_TYPES = ['MEGA', 'Google Drive', 'Dropbox', 'OneDrive', 'GitHub', 'Notion', 'Zotero', 'Local', 'Outro'];
const ACC_STATUS = ['Ativa', 'Criar', 'Pausada', 'Encerrada'];
// Bloqueia o que parece senha, token ou chave de API em campos de texto livre
const looksSecret = v => /(senha|password|passwd|token|api[ _-]?key|secret|chave)\s*[:=]/i.test(v) || /(^|\s)(?=[A-Za-z0-9_\-]{24,}(\s|$))(?=[^\s]*\d)(?=[^\s]*[A-Za-z])[A-Za-z0-9_\-]{24,}/.test(v) || /^(sk|pk|ghp|gho|xox[abp])[-_][A-Za-z0-9]/.test(v.trim());
function ecoRow(kind, x, k) {
  const inp = (f, ph, type = 'text') => `<input type="${type}" data-eco="${kind}:${k}:${f}" value="${esc(x[f] || '')}" placeholder="${ph}" aria-label="${ph}">`;
  const sel = (f, opts) => `<select data-eco="${kind}:${k}:${f}" aria-label="${f}">${opts.map(o => `<option ${x[f] === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  const open = x.url ? `<a class="btn small" href="${esc(x.url)}" target="_blank" rel="noopener" title="Abrir">↗</a>` : '';
  if (kind === 'accounts') return `<div class="eco-row">${inp('name', 'Plataforma')}${inp('url', 'Link (https://...)')}${inp('user', 'Usuário ou e-mail')}${sel('status', ACC_STATUS)}${inp('note', 'Observação (sem senhas)')}<span class="row" style="gap:4px;flex-wrap:nowrap">${open}<button class="small" data-eco-del="${kind}:${k}" title="Remover">✕</button></span></div>`;
  return `<div class="eco-row f">${inp('name', 'Nome (ex.: Livros quant)')}${sel('type', FOLDER_TYPES)}${inp('url', 'Link da pasta')}${inp('note', 'Observação')}<span class="row" style="gap:4px;flex-wrap:nowrap">${open}<button class="small" data-eco-del="${kind}:${k}" title="Remover">✕</button></span></div>`;
}
function pageEcossistema() {
  const E = S.eco; const have = new Set(E.accounts.map(a => a.name));
  const tools = RC.items.filter(r => r.kind === 'tool' || (r.kind === 'dataset' && r.status !== 'descontinuado'));
  const megaKey = E.folders.some(f => /mega\.(nz|io)/i.test(f.url || '') && /#./.test(f.url || ''));
  return `${crumbs(A('#/hoje', 'Hoje'), 'Ecossistema')}<h1>Ecossistema</h1>
  <p class="muted">Um lugar para ligar o app às outras peças do seu estudo: as contas que você usa em cada plataforma, as pastas onde guarda livros e materiais (MEGA, Drive...) e o link de cada livro da biblioteca. Tudo fica neste navegador e entra no backup JSON.</p>
  <div class="warnbox"><strong>Não guarde senhas, chaves de API ou tokens aqui.</strong> Os dados ficam no armazenamento local do navegador, sem criptografia, e são copiados no backup. Use um gerenciador de senhas (Bitwarden, 1Password, KeePassXC) e, para chaves de API, variáveis de ambiente em um arquivo <code>.env</code> fora do controle de versão. O app recusa textos que parecem senha ou chave.</div>
  <h2>Contas e logins</h2>
  <div class="card"><div class="eco-row head"><span>Plataforma</span><span>Link</span><span>Usuário / e-mail</span><span>Status</span><span>Observação</span><span></span></div>
    ${E.accounts.map((x, k) => ecoRow('accounts', x, k)).join('') || '<p class="muted small">Nenhuma conta ainda. Adicione abaixo ou use um atalho.</p>'}
    <div class="row" style="margin-top:10px"><button class="small primary" data-eco-add="accounts">+ Conta</button><span class="muted tiny">Atalhos:</span></div>
    <div class="quick">${ECO_SUGGEST.filter(([n]) => !have.has(n)).map(([n, u]) => `<button class="chip" data-eco-add="accounts" data-eco-preset="${esc(n)}|${esc(u)}">+ ${esc(n)}</button>`).join('')}</div></div>
  <h2>Pastas e bibliotecas</h2>
  <div class="card"><div class="eco-row f head"><span>Nome</span><span>Tipo</span><span>Link</span><span>Observação</span><span></span></div>
    ${E.folders.map((x, k) => ecoRow('folders', x, k)).join('') || '<p class="muted small">Nenhuma pasta ainda. Exemplo: "Livros quant" no MEGA, "Notebooks" no GitHub, "Papers" no Zotero.</p>'}
    <div class="row" style="margin-top:10px"><button class="small primary" data-eco-add="folders">+ Pasta</button><button class="small" data-eco-add="folders" data-eco-preset="Livros quant|https://mega.nz/|MEGA">+ Pasta do MEGA com livros</button></div>
    ${megaKey ? '<p class="muted tiny" style="margin-top:8px">Link do MEGA com chave depois do “#”: quem tiver o link abre a pasta. Ele fica salvo aqui e no backup — não compartilhe o arquivo de backup.</p>' : ''}</div>
  <h2>Link de cada livro</h2>
  <div class="card" style="overflow:auto"><p class="muted small" style="margin-top:0">Cole o link do arquivo (por exemplo, dentro da sua pasta do MEGA) ou da página do livro. Ele aparece na Biblioteca.</p><table class="t"><thead><tr><th>Livro</th><th>Capítulos</th><th style="width:45%">Link</th></tr></thead><tbody>
    ${C.books.map(b => `<tr><td>${esc(b[0])}</td><td class="muted small">${esc(b[2])}</td><td><div class="row" style="flex-wrap:nowrap;gap:6px"><input type="text" style="width:100%" data-ecobook="${esc(b[0])}" value="${esc(E.books[b[0]] || '')}" placeholder="https://...">${E.books[b[0]] ? `<a class="btn small" href="${esc(E.books[b[0]])}" target="_blank" rel="noopener">↗</a>` : ''}</div></td></tr>`).join('')}</tbody></table></div>
  <h2>Atalhos para as plataformas e dados</h2>
  <div class="launch">${tools.map(r => `<a href="${esc(r.url)}" target="_blank" rel="noopener"><strong>${esc(r.name)}</strong><small>${esc(r.tag)}</small></a>`).join('')}</div>
  <h2>Próximas integrações</h2>
  <div class="card small"><p style="margin-top:0">Hoje o app é estático e guarda tudo no navegador. Quando você quiser, dá para evoluir em três passos, sem mudar o conteúdo:</p>
    <ul><li><strong>Login e sincronização entre aparelhos</strong>: autenticação e banco gerenciados (por exemplo, Supabase ou Firebase) guardando progresso, anotações e este ecossistema por usuário.</li>
    <li><strong>Pastas</strong>: leitura da lista de arquivos de uma pasta do Google Drive ou Dropbox pela API oficial, para ligar livros automaticamente. O MEGA não tem API web simples para isso; o caminho é manter os links aqui.</li>
    <li><strong>Plataformas</strong>: importar automaticamente o que tiver API pública (por exemplo, estatísticas do Kaggle ou do Numerai); chaves ficam no servidor, nunca no navegador.</li></ul></div>`;
}
const CHANGELOG = [
  { v: '1.5.0', d: '2026-12-06', t: 'Nova paleta', items: ['Cores trocadas para #222831, #393E46, #FFD369 e #EEEEEE, no app, na landing page, na logo e no ícone.'] },
  { v: '1.4.1', d: '2026-12-06', t: 'Dica nos códigos de capítulo', items: ['Passe o mouse (ou toque) sobre um código como **C1**, **M4** ou **F3** para ver o módulo, a fase e o nome do capítulo, por exemplo "M8 – Matemática, Fase 8 – Cálculo estocástico".'] },
  { v: '1.4.0', d: '2026-12-06', t: 'Landing page e navegação enxuta', items: [
    '**Landing page** na entrada do app: proposta, como funciona, escolha de perfil e o que há dentro. Quem já estuda vê "Continuar estudando".',
    '**Hoje**: uma tela só com a próxima lição, as revisões do dia e o seu progresso. O app diz por onde continuar.',
    '**Menu com 4 itens principais** (Hoje, Trilha, Explorar, Revisões) e 3 de apoio (Progresso, Ecossistema, Ajustes).',
    '**Trilha** por etapas, com a etapa atual aberta; **Perfil** em página própria, com tudo visível; roteiro de carreira em subpágina.',
    '**Explorar** reúne áreas e biblioteca; cada área tem subpáginas (Capítulos, Quantopian, QuantEcon, Recursos) e os recursos se dividem por tipo.',
    'Saíram: botão de etiquetas, abas e pop-ups da tela inicial, faixa de etapas, filtros em pop-up, "Abrir/Fechar todos" e o seletor de perfil do topo.',
    'Na lição, um botão único "Marcar como concluída" e, no fim, a próxima lição da sua trilha.',
  ] },
  { v: '1.3.0', d: '2026-12-06', t: 'Visual mais limpo', items: [
    'Explicações longas viraram pop-ups, seções recolhíveis em todo o app e etiquetas das listas ocultas por padrão.',
    'Nas lições, exemplo, intuição, entrevista, exercício e código abrem em botões pequenos.',
  ] },
  { v: '1.2.0', d: '2026-12-06', t: 'Omicron Library e títulos em português', items: [
    'O app passou a se chamar **Omicron Library**, com nova marca (ο dourado).',
    'Títulos traduzidos para português: os 18 capítulos e as 128 lições do QuantFrame (com as descrições), as 56 aulas do Quantopian e as 375 aulas do QuantEcon, além dos nomes dos cursos e das seções.',
    'O título original aparece pequeno dentro de cada lição e capítulo, para achar a aula no site da fonte; a busca encontra pelos dois títulos.',
    'Corrigidas descrições trocadas de lugar em M4 e M5 que vinham do site do QuantFrame.',
  ] },
  { v: '1.1.0', d: '2026-12-05', t: 'Recursos, perfis de verdade, Ecossistema e nova paleta', items: [
    '**Nova paleta**: preto, branco e dourado, com toques de roxo ametista. Temas claro e escuro.',
    '**Perfis que mudam o app**: cada perfil tem descrição, competências, diferencial, uma trilha em etapas (Fundação → Fronteira) e um grau de foco por capítulo.',
    '**Área Recursos** com 53 itens estudáveis: 15 ferramentas online, 15 datasets, 12 papers e 11 cursos gratuitos, com notas, exercícios e revisão espaçada.',
    '**Ecossistema**: contas e logins (sem senha), pastas (MEGA, Drive...), link de cada livro da biblioteca e atalhos para as plataformas. O app recusa textos que parecem senha ou chave de API.',
  ] },
  { v: '1.0.0', d: '2026-12-05', t: 'Primeira versão', items: ['Áreas, capítulos e lições do QuantFrame; 56 aulas do Quantopian; aulas do QuantEcon; roteiros, revisões espaçadas, adições sugeridas, biblioteca, busca e backup.'] },
];
function pageNovidades() {
  if (S.seenVersion !== VERSION) { S.seenVersion = VERSION; save(); }
  return `${crumbs(A('#/hoje', 'Hoje'), A('#/ajustes', 'Ajustes'), 'Novidades')}<h1>Novidades</h1>
  <div class="log">${CHANGELOG.map(c => `<div class="card" style="margin:12px 0"><h3 style="margin-top:0"><span class="badge E">v${c.v}</span>${esc(c.t)} <span class="muted tiny">${br(c.d)}</span></h3><ul>${c.items.map(x => `<li>${fmt(x)}</li>`).join('')}</ul></div>`).join('')}</div>`;
}
function pageAjustes() {
  const n = Object.values(S.items).filter(x => x.status === 'done').length; const p = profile();
  const row = (t, d, ctl) => `<div class="setrow"><div><b>${t}</b><div class="muted small">${d}</div></div><div>${ctl}</div></div>`;
  return `${crumbs(A('#/hoje', 'Hoje'), 'Ajustes')}<h1>Ajustes</h1>
  <div class="card">
    ${row('Perfil', `Agora: ${esc(p.name)}.`, '<a class="btn small" href="#/perfil">Mudar de perfil</a>')}
    ${row('Tema', 'Claro, escuro ou o do seu aparelho.', '<select data-theme><option value="auto">Automático</option><option value="light">Claro</option><option value="dark">Escuro</option></select>')}
    ${row('Aulas só listadas do QuantEcon', `Contar as ${QE.filter(e => e.kind === 'lista').length} aulas de macroeconomia no progresso.`, `<input type="checkbox" data-showlist ${S.showList ? 'checked' : ''} aria-label="Contar aulas só listadas">`)}
  </div>
  <h2>Seus dados</h2>
  <div class="card"><p class="muted small" style="margin-top:0">O progresso fica guardado neste navegador (${n} aulas concluídas, ${Object.values(S.items).filter(x => x.notes).length} com anotações). Exporte para guardar uma cópia ou levar para outro aparelho.</p>
    <div class="row"><button class="primary" data-export>Exportar backup</button><label class="btn">Importar backup<input type="file" accept="application/json" data-import hidden></label><button class="small" data-reset style="color:var(--danger);margin-left:auto">Apagar todo o progresso</button></div></div>
  <h2>Mais</h2>
  <div class="card">
    ${row('Adições sugeridas', 'Temas que propus além das três fontes. Diga o que quer incluir.', '<a class="btn small" href="#/adicoes">Abrir</a>')}
    ${row('Novidades', `Versão ${VERSION}. O que mudou no app.`, '<a class="btn small" href="#/novidades">Abrir</a>')}
    ${row('Página de apresentação', 'A landing page do app.', '<a class="btn small" href="#/">Abrir</a>')}
  </div>
  <p class="muted small" style="margin-top:18px">Conteúdo: notas das lições do QuantFrame, notas das 56 aulas do Quantopian (notebooks públicos em github.com/quantopian/research_public, parafraseadas, sem usar as pastas de respostas), resumos das aulas dos cursos de Python do QuantEcon (quantecon.org) e notas próprias dos ${RC.items.length} recursos. Exercícios e gabaritos marcados "(Claude)" ou "calculados em Python" são próprios. Atalhos: <code>/</code> busca, <code>Esc</code> fecha a busca, <code>↑ ↓ Enter</code> navegam nos resultados.</p>`;
}
function notFound() { return `<div class="empty"><h1>Página não encontrada</h1><p>${A('#/hoje', 'Voltar ao início')}</p></div>`; }

/* ---------------- busca ---------------- */
let IDX = null, idxLoading = null;
async function buildIndex() {
  if (IDX) return IDX; if (idxLoading) return idxLoading;
  idxLoading = (async () => {
    const out = [];
    await Promise.all(C.chapters.map(c => qfChapter(c.code)));
    for (const c of C.chapters) for (const les of QFCACHE[c.code]) {
      const it = ITEMS[les.id];
      out.push({ id: les.id, t: it.title, sub: `${c.code} · lição`, f: fold(it.title + ' ' + it.desc + ' ' + (it.orig || '')), raw: it.desc || '' });
      for (const t of les.topics) { const txt = Object.values(t.blocks).join(' '); out.push({ id: les.id, tp: t.n, t: `${t.n} ${t.title}`, sub: `${c.code} · ${it.title}`, f: fold(t.title + ' ' + txt), raw: txt }); }
    }
    for (const l of QP) {
      out.push({ id: `qp:${l.n}`, t: `Q${l.n} · ${l.title}`, sub: 'Quantopian', f: fold(l.title + ' ' + l.orig + ' ' + l.sum), raw: l.sum });
      l.topics.forEach((t, k) => { const txt = [t.r, t.d, t.e, t.i, t.f].join(' '); out.push({ id: `qp:${l.n}`, tp: k + 1, t: t.t, sub: `Quantopian Q${l.n}`, f: fold(t.t + ' ' + txt), raw: txt }); });
    }
    for (const e of QE) out.push({ id: e.id, t: e.title, sub: `QuantEcon · ${e.course_name}`, f: fold(e.title + ' ' + e.orig + ' ' + e.r + ' ' + e.section), raw: e.r || e.section });
    for (const r of RC.items) { const txt = [r.resumo, r.tag, ...(r.secoes || []).map(x => x[1]), ...(r.programa || []).map(x => x[0] + ' ' + x[1])].join(' '); out.push({ id: `rc:${r.id}`, t: r.name, sub: `Recurso · ${KIND[r.kind]}`, f: fold(r.name + ' ' + r.src + ' ' + txt), raw: r.resumo + ' ' + txt }); }
    for (const a of C.additions) out.push({ id: null, href: '#/adicoes', t: a.title, sub: 'Adição sugerida', f: fold(a.title + ' ' + a.text), raw: a.text });
    return (IDX = out);
  })();
  return idxLoading;
}
function snippet(raw, terms) {
  const f = fold(raw); let k = -1; for (const t of terms) { k = f.indexOf(t); if (k >= 0) break; }
  const s = Math.max(0, k - 50); let txt = raw.slice(s, s + 150); if (s > 0) txt = '…' + txt; if (raw.length > s + 150) txt += '…';
  let h = esc(txt); for (const t of terms) { if (t.length < 2) continue; h = h.replace(new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split('').map(ch => `[${ch}${{ a: 'áàâã', e: 'éê', i: 'í', o: 'óôõ', u: 'úü', c: 'ç' }[ch] || ''}]`).join('')})`, 'gi'), '<mark>$1</mark>'); }
  return h;
}
async function search(qs) {
  const terms = fold(qs).split(/\s+/).filter(Boolean); if (!terms.length) return [];
  const idx = await buildIndex();
  const res = [];
  for (const e of idx) {
    let sc = 0, ok = true;
    for (const t of terms) { const tf = fold(e.t); const inT = tf.includes(t); const inF = e.f.includes(t); if (!inT && !inF) { ok = false; break; } sc += inT ? 10 : 1; if (inF) sc += Math.min(5, e.f.split(t).length - 1); }
    if (ok) res.push([sc + (e.tp ? 0 : 3), e]);
  }
  res.sort((a, b) => b[0] - a[0]);
  return res.slice(0, 40).map(([, e]) => ({ ...e, html: snippet(e.raw, terms) }));
}
let searchSel = -1;
function setupSearch() {
  const inp = $('#search'), pop = $('#searchPop'); let t;
  const href = r => r.href || `#/item/${encodeURIComponent(r.id)}${r.tp ? `?t=${r.tp}` : ''}`;
  inp.addEventListener('input', () => {
    clearTimeout(t); const v = inp.value.trim();
    if (!v) { pop.hidden = true; return; }
    t = setTimeout(async () => {
      if (!IDX) { pop.hidden = false; pop.innerHTML = '<div class="muted small" style="padding:10px">Montando o índice de busca…</div>'; }
      const rs = await search(v); searchSel = -1;
      pop.hidden = false;
      pop.innerHTML = rs.length ? rs.map(r => `<a href="${href(r)}"><strong>${esc(r.t)}</strong> <span class="muted tiny">${esc(r.sub)}</span><span class="snip">${r.html}</span></a>`).join('') : '<div class="muted small" style="padding:10px">Nada encontrado.</div>';
    }, 140);
  });
  inp.addEventListener('keydown', e => {
    const as = $$('a', pop);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); searchSel = Math.max(0, Math.min(as.length - 1, searchSel + (e.key === 'ArrowDown' ? 1 : -1))); as.forEach((a, i) => a.classList.toggle('sel', i === searchSel)); as[searchSel] && as[searchSel].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter') { const a = as[searchSel >= 0 ? searchSel : 0]; if (a) { location.hash = a.getAttribute('href'); pop.hidden = true; inp.blur(); } }
    if (e.key === 'Escape') { pop.hidden = true; inp.blur(); }
  });
  pop.addEventListener('click', e => { if (e.target.closest('a')) { pop.hidden = true; } });
  document.addEventListener('click', e => { if (!e.target.closest('.search-wrap')) pop.hidden = true; });
  inp.addEventListener('focus', () => buildIndex());
}

/* ---------------- dica ao passar o mouse sobre códigos de capítulo (M1, C1, F1...) ---------------- */
const MOD = { M: 'Matemática', C: 'Computação', F: 'Finanças' };
const codeTip = c => `${c} – ${MOD[c[0]]}, Fase ${c.slice(1)} – ${CH[c].title.split(' · ').slice(1).join(' · ')}`;
function annotateCodes(root) {
  const codes = Object.keys(CH); if (!codes.length) return;
  const re = new RegExp(`\\b(${codes.join('|')})\\b(?! ·)`, 'g');
  const skip = el => el.closest('code,pre,textarea,input,select,button,.chcode,script,style');
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (re.lastIndex = 0, re.test(n.nodeValue) && !skip(n.parentElement)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    const frag = document.createDocumentFragment(); let last = 0; const t = n.nodeValue; re.lastIndex = 0; let m;
    while ((m = re.exec(t))) {
      if (m.index > last) frag.append(t.slice(last, m.index));
      const sp = document.createElement('span'); sp.className = 'chcode'; sp.textContent = m[1]; sp.tabIndex = 0;
      const tipTxt = codeTip(m[1]); sp.dataset.tip = tipTxt; sp.setAttribute('aria-label', tipTxt);
      frag.append(sp); last = m.index + m[1].length;
    }
    if (last < t.length) frag.append(t.slice(last));
    n.replaceWith(frag);
  }
}
function wireTips() {
  const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; tip.setAttribute('role', 'tooltip'); document.body.append(tip);
  const show = el => {
    const t = el.dataset.tip; const k = t.indexOf(' – '); tip.innerHTML = k > 0 ? `<b>${esc(t.slice(0, k))}</b>${esc(t.slice(k))}` : esc(t); tip.hidden = false;
    const r = el.getBoundingClientRect(); const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = r.left + r.width / 2 - w / 2; x = Math.max(8, Math.min(x, innerWidth - w - 8));
    let y = r.top - h - 8; if (y < 8) y = r.bottom + 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  };
  const hide = () => (tip.hidden = true);
  document.addEventListener('mouseover', e => { const el = e.target.closest('[data-tip]'); el ? show(el) : hide(); });
  document.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); el ? show(el) : hide(); });
  document.addEventListener('click', e => { const el = e.target.closest('.chcode'); if (el && !el.closest('a')) show(el); });
  window.addEventListener('scroll', hide, { passive: true }); window.addEventListener('hashchange', hide);
}
/* ---------------- roteamento ---------------- */
let LOGO = '';
async function route() {
  const [path, qstr] = (location.hash.slice(1) || '/').split('?');
  const q = Object.fromEntries(new URLSearchParams(qstr || ''));
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const main = $('#main');
  if (parts[0] === 'roteiros') { location.replace('#/trilha'); return; }
  if (parts[0] === 'recursos') { location.replace('#/area/rec'); return; }
  const landing = !parts.length;
  document.body.classList.toggle('is-landing', landing);
  if (!landing && !S.started) { S.started = true; save(); }
  let html;
  try {
    if (landing) html = pageLanding();
    else if (parts[0] === 'hoje') html = pageHoje();
    else if (parts[0] === 'trilha') html = parts[1] === 'carreira' ? pageCarreira() : pageTrilha();
    else if (parts[0] === 'perfil') html = pagePerfil();
    else if (parts[0] === 'explorar') html = pageExplorar();
    else if (parts[0] === 'area') html = pageArea(parts[1], parts[2]);
    else if (parts[0] === 'ch') html = pageChapter(parts[1]);
    else if (parts[0] === 'item') html = await pageItem(parts.slice(1).join('/'), q);
    else if (parts[0] === 'revisoes') html = pageRevisoes();
    else if (parts[0] === 'progresso') html = pageProgresso();
    else if (parts[0] === 'adicoes') html = pageAdicoes();
    else if (parts[0] === 'biblioteca') html = pageBiblioteca();
    else if (parts[0] === 'ecossistema') html = pageEcossistema();
    else if (parts[0] === 'novidades') html = pageNovidades();
    else if (parts[0] === 'ajustes' || parts[0] === 'dados') html = pageAjustes();
    else html = notFound();
  } catch (e) { console.error(e); html = `<div class="empty"><h1>Algo deu errado</h1><p class="muted">${esc(e.message)}</p></div>`; }
  main.innerHTML = html;
  annotateCodes(main);
  const sp = $('#searchPop'); if (sp) sp.hidden = true;
  if (!landing) renderNav();
  const sel = $('select[data-theme]'); if (sel) sel.value = S.theme;
  if (q.t) { const el = document.getElementById('t-' + q.t); if (el) { el.open = true; el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); } }
  else if (route.last !== path) window.scrollTo(0, 0);
  route.last = path;
  closeMenu();
}
function setProfile(id, go) {
  S.started = true;
  if (id !== S.profile) { S.profile = id; const p = profile(); toast(`Perfil: ${p.name}. Trilha, pesos e notas atualizados.`); }
  save();
  if (go && location.hash !== go) location.hash = go; else rerender();
}
const rerender = () => { const y = window.scrollY; route().then(() => window.scrollTo(0, y)); };

/* ---------------- eventos ---------------- */
function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
function applyTheme() { const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; }
function closeMenu() { $('#sidebar').classList.remove('open'); $('#backdrop').hidden = true; }
function wire() {
  document.addEventListener('click', async e => {
    const fs = e.target.closest('details.fold[data-fold] > summary');
    if (fs && !e.target.closest('a,button,input,label')) { const d = fs.parentElement; S.ui.fold[d.dataset.fold] = !d.open; save(); }
    const sc = e.target.closest('[data-scroll]');
    if (sc) { const t = document.getElementById(sc.dataset.scroll); if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); return; }
    const el = e.target.closest('[data-cycle],[data-toggle-done],[data-pick],[data-reveal],[data-copy],[data-review],[data-add],[data-export],[data-reset],[data-copyadds],[data-eco-add],[data-eco-del]');
    if (!el) return;
    if (el.dataset.cycle) { cycle(el.dataset.cycle); rerender(); }
    else if (el.dataset.toggleDone) { const id = el.dataset.toggleDone; const done = status(id) === 'done'; setStatus(id, done ? 'todo' : 'done'); toast(done ? 'Marcada como não concluída' : 'Concluída. A primeira revisão fica para amanhã.'); rerender(); }
    else if (el.dataset.pick) { setProfile(el.dataset.pick, el.dataset.go); }
    else if ('reveal' in el.dataset) { const r = el.closest('.reveal'); r.classList.toggle('open'); el.textContent = r.classList.contains('open') ? 'Esconder gabarito' : 'Mostrar gabarito'; }
    else if ('copy' in el.dataset) { const txt = el.parentElement.querySelector('code').textContent; try { await navigator.clipboard.writeText(txt); toast('Código copiado'); } catch (_) { toast('Não foi possível copiar'); } }
    else if (el.dataset.review) { const k = el.dataset.review.lastIndexOf(':'); review(el.dataset.review.slice(0, k), el.dataset.review.slice(k + 1)); toast('Revisão registrada'); rerender(); }
    else if (el.dataset.add) { const [id, v] = [el.dataset.add.slice(0, el.dataset.add.lastIndexOf(':')), el.dataset.add.split(':').pop()]; const a = S.adds[id] || (S.adds[id] = {}); a.v = a.v === v ? undefined : v; save(); rerender(); }
    else if (el.dataset.ecoAdd) { const kind = el.dataset.ecoAdd; const [n, u, t] = (el.dataset.ecoPreset || '').split('|'); S.eco[kind].push(kind === 'accounts' ? { name: n || '', url: u || '', user: '', status: n ? 'Criar' : 'Ativa', note: '' } : { name: n || '', type: t || 'MEGA', url: u || '', note: '' }); save(); rerender(); }
    else if (el.dataset.ecoDel) { const [kind, k] = el.dataset.ecoDel.split(':'); S.eco[kind].splice(+k, 1); save(); rerender(); }
    else if ('export' in el.dataset) download(`omicron-library-backup-${today()}.json`, JSON.stringify(S, null, 1));
    else if ('reset' in el.dataset) { if (confirm('Apagar todo o progresso deste navegador? Isso não pode ser desfeito.')) { S = structuredClone(DEFAULT); save(); applyTheme(); toast('Progresso apagado'); rerender(); } }
    else if ('copyadds' in el.dataset) {
      const lab = { sim: 'QUERO', talvez: 'TALVEZ', nao: 'NÃO' };
      const txt = C.additions.filter(x => S.adds[x.id] && S.adds[x.id].v).map(x => `[${lab[S.adds[x.id].v]}] ${C.areas[x.area].name}: ${x.title}${S.adds[x.id].note ? ' — ' + S.adds[x.id].note : ''}`).join('\n') || 'Nenhuma adição avaliada ainda.';
      try { await navigator.clipboard.writeText(txt); toast('Resumo copiado'); } catch (_) { prompt('Copie o resumo:', txt); }
    }
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.topic) { S.topics[el.dataset.topic] = el.checked || undefined; if (el.checked) bump(); const id = el.dataset.topic.split('#')[0]; if (el.checked && status(id) === 'todo') setStatus(id, 'doing'); save(); }
    else if (el.dataset.road) { S.road[el.dataset.road] = el.checked || undefined; if (el.checked) bump(); save(); }
    else if (el.dataset.hidedone !== undefined) { S.ui.hideDone = el.checked; save(); rerender(); }
    else if (el.dataset.import !== undefined && el.files && el.files[0]) {
      const fr = new FileReader(); fr.onload = () => { try { const d = JSON.parse(fr.result); if (!d.items) throw 0; S = Object.assign(structuredClone(DEFAULT), d); S.ui = Object.assign({ fold: {}, hideDone: false }, S.ui || {}); save(); applyTheme(); toast('Progresso importado'); rerender(); } catch (_) { toast('Arquivo inválido'); } }; fr.readAsText(el.files[0]);
    }
    else if (el.dataset.theme !== undefined && el.tagName === 'SELECT') { S.theme = el.value; applyTheme(); save(); }
    else if (el.dataset.showlist !== undefined) { S.showList = el.checked; save(); rerender(); }
    else if (el.dataset.eco && /:(user|note|name)$/.test(el.dataset.eco) && looksSecret(el.value)) { const [kind, k, f] = el.dataset.eco.split(':'); el.value = ''; S.eco[kind][+k][f] = ''; save(); toast('Isso parece uma senha ou chave de API — não foi salvo'); }
    else if (el.dataset.eco && el.tagName === 'SELECT') { const [kind, k, f] = el.dataset.eco.split(':'); S.eco[kind][+k][f] = el.value; save(); }
    else if (el.dataset.eco && /:url$/.test(el.dataset.eco)) rerender();
    else if (el.dataset.ecobook !== undefined) { if (looksSecret(el.value) && !/^https?:/.test(el.value)) { el.value = ''; delete S.eco.books[el.dataset.ecobook]; toast('Isso parece uma senha ou chave — não foi salvo'); } save(); rerender(); }
  });
  let nt;
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.notes) { clearTimeout(nt); nt = setTimeout(() => { rec(el.dataset.notes).notes = el.value; save(); }, 400); }
    else if (el.dataset.addnote) { const a = S.adds[el.dataset.addnote] || (S.adds[el.dataset.addnote] = {}); a.note = el.value; save(); }
    else if (el.dataset.eco && el.tagName === 'INPUT') { const [kind, k, f] = el.dataset.eco.split(':'); if (S.eco[kind][+k]) { S.eco[kind][+k][f] = el.value; save(); } }
    else if (el.dataset.ecobook !== undefined) { const v = el.value.trim(); if (v) S.eco.books[el.dataset.ecobook] = v; else delete S.eco.books[el.dataset.ecobook]; save(); }
  });
  document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.body.classList.contains('is-landing')) { e.preventDefault(); $('#search').focus(); } });
  $('#menuBtn').addEventListener('click', () => { $('#sidebar').classList.add('open'); $('#backdrop').hidden = false; });
  $('#backdrop').addEventListener('click', closeMenu);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  window.addEventListener('hashchange', route);
}

(async function main() {
  applyTheme();
  LOGO = ($('.brand-logo') || {}).outerHTML || '';
  try { await boot(); }
  catch (e) { $('#main').innerHTML = `<div class="empty"><h1>Não foi possível carregar os dados</h1><p class="muted">${esc(e.message)}. Se abriu o arquivo direto do disco, sirva a pasta com um servidor (por exemplo, <code>npx serve</code>) ou faça o deploy.</p></div>`; return; }
  setupSearch(); wire(); wireTips(); await route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();

