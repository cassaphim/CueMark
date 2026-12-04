/* ---------- library: every script opened here is kept in this browser (IndexedDB), with a card for the home page ---------- */
const LIB = {db: null, mode: 'mem', files: false};                 // idb: IndexedDB. ls: localStorage, when IndexedDB is refused. mem: nothing lasts past this tab.
const MEM = {docs: new Map(), meta: new Map()};
function idbOpen() {
  return new Promise(res => {
    let done = false; const end = v => { if (!done) { done = true; res(v); } };
    try {
      const rq = indexedDB.open('cuemark', 1);
      rq.onupgradeneeded = () => { const d = rq.result; for (const s of ['docs', 'meta', 'files']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, {keyPath: 'id'}); };
      rq.onsuccess = () => { rq.result.onversionchange = () => rq.result.close(); end(rq.result); }; rq.onerror = () => end(null); rq.onblocked = () => end(null);
    } catch (e) { end(null); }
    setTimeout(() => end(null), 3000);
  });
}
const rqp = rq => new Promise((res, rej) => { rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
function idbRun(stores, mode, work) {
  return new Promise((res, rej) => {
    try { const t = LIB.db.transaction(stores, mode); let out; t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error || new Error('storage')); out = work(t); }
    catch (e) { rej(e); }
  });
}
const lib = {
  async init() {
    LIB.db = await idbOpen();
    LIB.mode = LIB.db ? 'idb' : store.set('cuemark.probe', 1) ? 'ls' : 'mem';
    LIB.files = !!LIB.db && LIB.db.objectStoreNames.contains('files');           // which file each script was saved to
    if (LIB.files) try { for (const r of await idbRun(['files'], 'readonly', t => rqp(t.objectStore('files').getAll()))) FILES.set(r.id, {h: r.h || null, name: r.name || '', at: r.at || 0, when: r.when || 0, wait: false}); } catch (e) { /* Save will ask where again */ }
  },
  async list() {
    const all = LIB.mode === 'idb' ? await idbRun(['meta'], 'readonly', t => rqp(t.objectStore('meta').getAll())) : LIB.mode === 'ls' ? (store.get('cuemark.lib') || []) : Array.from(MEM.meta.values());
    return all.sort((a, b) => (b.openedAt || 0) - (a.openedAt || 0));
  },
  async get(id) {
    if (LIB.mode === 'idb') return idbRun(['docs'], 'readonly', t => rqp(t.objectStore('docs').get(id)));
    return (LIB.mode === 'ls' ? store.get('cuemark.doc.' + id) : MEM.docs.get(id)) || null;
  },
  async put(doc, meta) {
    if (LIB.mode === 'idb') return idbRun(['docs', 'meta'], 'readwrite', t => { t.objectStore('docs').put(doc); t.objectStore('meta').put(meta); });
    if (LIB.mode === 'ls') {
      const rest = (store.get('cuemark.lib') || []).filter(m => m.id !== meta.id); rest.push(meta);
      if (!store.set('cuemark.doc.' + doc.id, doc) || !store.set('cuemark.lib', rest)) throw new Error('full');
      return;
    }
    MEM.docs.set(doc.id, doc); MEM.meta.set(meta.id, meta);
  },
  async mark(id, patch) {                                                        // change a card without rewriting the script
    if (LIB.mode === 'idb') return idbRun(['meta'], 'readwrite', t => { const s = t.objectStore('meta'); s.get(id).onsuccess = e => { if (e.target.result) s.put(Object.assign(e.target.result, patch)); }; });
    if (LIB.mode === 'ls') { const all = store.get('cuemark.lib') || [], m = all.find(x => x.id === id); if (m) { Object.assign(m, patch); store.set('cuemark.lib', all); } return; }
    if (MEM.meta.has(id)) Object.assign(MEM.meta.get(id), patch);
  },
  async del(id) {
    if (LIB.mode === 'idb') return idbRun(['docs', 'meta'], 'readwrite', t => { t.objectStore('docs').delete(id); t.objectStore('meta').delete(id); });
    if (LIB.mode === 'ls') { try { localStorage.removeItem('cuemark.doc.' + id); } catch (e) { /* nothing to remove */ } store.set('cuemark.lib', (store.get('cuemark.lib') || []).filter(m => m.id !== id)); return; }
    MEM.docs.delete(id); MEM.meta.delete(id);
  }
};

/* The first page of a script, small: the text where it sits on the page, plus each speaker's color in the margin. */
function thumbOf(doc) {
  const blocks = doc.blocks || [], pg = paginate(blocks, doc.format).pages[0] || [], colors = new Map(), who = [];
  for (const c of doc.cast || []) for (const n of [c.name].concat(String(c.aliases || '').split(','))) { const k = clean(n).trim().toUpperCase(); if (k && !colors.has(k)) colors.set(k, c.color); }
  let cur = '';
  blocks.forEach((b, i) => {
    if (b.t === 'character') cur = colors.get(cueName(b.x)) || ''; else if (b.t !== 'paren' && b.t !== 'dialogue' && b.t !== 'note') cur = '';
    who[i] = b.t === 'character' || b.t === 'paren' || b.t === 'dialogue' ? cur : '';
  });
  const t = [], r = [];
  pg.forEach((l, row) => { if (!l) return; t.push([row, l.col, l.segs.map(s => s.t).join('')]); if (l.pre) t.push([row, l.pre.col, l.pre.t]); if (l.bi != null && who[l.bi]) r.push([row, who[l.bi]]); });
  return {t, r};
}
function metaOf(doc, openedAt) {
  return {id: doc.id, title: clean(doc.title && doc.title.title).trim(), format: doc.format === 'stage' ? 'stage' : 'film', updatedAt: doc.updatedAt || 0, openedAt: openedAt || Date.now(), thumb: thumbOf(doc)};
}
function miniHTML(thumb, format) {
  const rail = format === 'stage' ? 8 : 23;
  return '<span class="mini">' + (thumb.r || []).map(([row, c]) => `<i style="top:${row + 6}em;left:${rail}ch;background:${esc(c)}"></i>`).join('') +
    (thumb.t || []).map(([row, col, x]) => `<span style="top:${row + 6}em;left:${col}ch">${esc(x)}</span>`).join('') + '</span>';
}
/* A blank page drawn as bars where each element sits, for the New tiles. */
function skeletonHTML(format) {
  const T2 = F[format].types, seq = format === 'stage'
    ? [['act', 7], ['scene', 10], ['setting', 35], ['setting', 28], ['atrise', 35], ['atrise', 20], ['character', 9], ['dialogue', 65], ['dialogue', 40], ['direction', 38], ['character', 12], ['paren', 16], ['dialogue', 58], ['character', 9], ['dialogue', 65], ['dialogue', 24]]
    : [['transition', 9, 'l'], ['scene', 42], ['action', 60], ['action', 52], ['character', 9], ['dialogue', 35], ['dialogue', 27], ['character', 12], ['paren', 16], ['dialogue', 33], ['action', 60], ['action', 31], ['character', 9], ['dialogue', 35], ['dialogue', 18], ['transition', 9]];
  let row = 6, prev = '', h = '<span class="mini">';
  for (const [t, w, left] of seq) {
    const d = T2[t]; if (t !== prev || !/dialogue|action|setting|atrise/.test(t)) row += d.before;
    const col = d.right && !left ? d.col + d.w - w : d.col;
    if (d.lab && t !== prev) h += `<b style="top:${row}em;left:10ch;width:8ch"></b>`;
    h += `<b style="top:${row}em;left:${col}ch;width:${w}ch"></b>`; row += 1; prev = t;
  }
  return h + '</span>';
}

/* ---------- open scripts: one tab each ---------- */
const TABS = [];                                       // {id, title, format}, in tab order
const STASH = new Map();                               // open scripts that are not on screen: id -> {p, h, i, scroll}
let VIEW = 'home', saveT = 0, saveState = '', saving = Promise.resolve(), askedPersist = false, showAll = false;
const tabOf = id => TABS.find(t => t.id === id);
function setSave(st) {
  saveState = st;
  const el = $('#st-save'), note = st === 'local' || st === 'fail' ? fileNote() || ghNote() : null;
  el.textContent = note ? note.text : {idle: 'Example script', saving: 'Saving', local: 'Saved on this device', fail: 'Not saved'}[st] || '';
  el.title = note ? note.tip : {idle: 'The example is not kept until you change it.', local: 'Kept in this browser on this device. Press Save for a file you can move or back up.', fail: 'This browser would not store the script. Press Save to keep your work in a file.'}[st] || '';
  const f = P && !P.sample ? FILES.get(P.id) : null;
  $('#b-save').classList.toggle('behind', !!f && (P.updatedAt || 0) > f.at);
  $('#b-save').title = f ? 'Save to ' + f.name : 'Save to a file';
}
function touch() {
  if (!P) return;
  P.updatedAt = Date.now();
  if (P.sample) { const t = tabOf(P.id); P.sample = false; P.id = rid(); P.openedAt = Date.now(); if (t) t.id = P.id; saveSession(); }   // an edited example becomes a script of its own
  if (saveState !== 'saving') setSave('saving');
  clearTimeout(saveT); saveT = setTimeout(saveDoc, 600);
}
function saveDoc() {
  clearTimeout(saveT); saveT = 0;
  if (!P || P.sample) return saving;
  const doc = projectJSON(), meta = metaOf(doc, P.openedAt), t = tabOf(doc.id);
  if (t) { t.title = meta.title; t.format = meta.format; }
  saving = saving.then(() => lib.put(doc, meta)).then(() => {
    if (P && P.id === doc.id && !saveT) setSave(LIB.mode === 'mem' ? 'fail' : 'local');
    if (!askedPersist && navigator.storage && navigator.storage.persist) { askedPersist = true; navigator.storage.persist().catch(() => {}); }   // ask the browser not to clear this site's data on its own
  }, () => { setSave('fail'); });
  return saving;
}
const flushSave = () => (saveT ? saveDoc() : saving);
function saveSession() {
  try { sessionStorage.setItem('cuemark.session', JSON.stringify({tabs: TABS.filter(t => t.id !== 'example'), active: P && tabOf(P.id) ? P.id : '', view: VIEW})); } catch (e) { /* tabs just will not survive a reload */ }
}
function renderTabs() {
  $('#tabs').innerHTML = TABS.map(t => {
    const on = VIEW === 'doc' && P && P.id === t.id, name = esc(t.title || 'Untitled script');
    return `<div class="tab${on ? ' on' : ''}" data-id="${esc(t.id)}"><button type="button" class="tab-b" role="tab" aria-selected="${on}" title="${name}">${name}</button><button type="button" class="tab-x" aria-label="Close ${name}" title="Close">×</button></div>`;
  }).join('');
  $('#b-home').setAttribute('aria-pressed', String(VIEW === 'home'));
  const on = $('#tabs .tab.on'); if (on && on.scrollIntoView) on.scrollIntoView({block: 'nearest', inline: 'nearest'});
}
function setView(v) {
  VIEW = v; app.dataset.view = v;
  hideAC(); closeMenu(); hideTip();
  if (v === 'home') { renderHome(); ghVisit(); } else { applyZoom(); status(); }
  renderTabs(); saveSession();
}
async function openDoc(id, fresh) {                    // fresh: a script that is not in the library yet (new, imported, the example)
  if (P && P.id === id) { if (!tabOf(id)) TABS.push({id, title: clean(P.title.title).trim(), format: P.format}); return setView('doc'); }
  const s = STASH.get(id);
  let p = s ? s.p : fresh;
  if (!p) { try { p = await lib.get(id); } catch (e) { p = null; } }
  if (!p) { const i = TABS.findIndex(t => t.id === id); if (i >= 0) TABS.splice(i, 1); toast('That script is no longer on this device.'); return setView('home'); }
  if (P && tabOf(P.id)) { flushSave(); STASH.set(P.id, {p: projectJSON(), h: H.stack, i: H.i, scroll: stage.scrollTop}); }
  STASH.delete(id);
  VIEW = 'doc'; app.dataset.view = 'doc';              // the page has to be on screen to be measured
  p.id = id; loadProject(p);
  if (s) { H.stack = s.h; H.i = s.i; }
  if (!tabOf(id)) TABS.push({id, title: clean(P.title.title).trim(), format: P.format});
  setView('doc');
  stage.scrollTop = s ? s.scroll : scriptTop();
  if (!P.sample) { P.openedAt = Date.now(); lib.mark(id, {openedAt: P.openedAt}).catch(() => {}); }
  const f = FILES.get(id);                             // after a reload the browser may want a click before the file can be written again
  if (f && f.h) fileMay(f.h, false).then(ok => { f.wait = !ok; if (P && P.id === id) setSave(saveState); });
}
function closeTab(id) {
  const i = TABS.findIndex(t => t.id === id); if (i < 0) return;
  const cur = P && P.id === id;
  if (cur) flushSave();
  fileSync(id, cur ? projectJSON() : (STASH.get(id) || {}).p);
  if (GH.on) ghSoon(1500);                             // a script that was just closed goes to GitHub now
  TABS.splice(i, 1); STASH.delete(id);
  if (cur && VIEW === 'doc') { const next = TABS[i] || TABS[i - 1]; if (next) return openDoc(next.id); return setView('home'); }
  renderTabs(); saveSession();
}
function newDoc(format) { const p = blank(format); p.id = rid(); return openDoc(p.id, p).then(() => { const el = root.lastElementChild; if (el) caretEnd(el); showAC(); }); }
function openExample() { const p = sample('film'); p.id = 'example'; return openDoc('example', p); }
async function openAsNew(np, label) {                  // an imported or opened file becomes a new script in the library
  np.id = rid(); np.sample = false;
  await openDoc(np.id, np);
  touch(); toast(label);
}

$('#tabs').addEventListener('click', e => { const tab = e.target.closest('.tab'); if (!tab) return; if (e.target.closest('.tab-x')) closeTab(tab.dataset.id); else openDoc(tab.dataset.id); });
$('#tabs').addEventListener('auxclick', e => { const tab = e.target.closest('.tab'); if (tab && e.button === 1) { e.preventDefault(); closeTab(tab.dataset.id); } });
$('#b-home').addEventListener('click', () => { flushSave(); setView('home'); });
$('#b-newtab').addEventListener('click', () => {
  if (justShut('newtab')) return;
  const r = $('#b-newtab').getBoundingClientRect(), it = (a, l, hint) => `<button type="button" role="menuitem" data-act="${a}"><span class="lab">${l}</span>${hint ? `<span class="hint">${hint}</span>` : ''}</button>`;
  openMenu(it('film', 'New screenplay') + it('stage', 'New stage play') + it('open', 'Open a file', 'Word, Pages, PDF, text or project'), r.left, r.bottom + 6, {kind: 'new', owner: 'newtab', pick(b) {
    const a = b.dataset.act; closeMenu();
    if (a === 'open') $('#file').click(); else newDoc(a);
  }});
});

/* ---------- home ---------- */
let HOME = [];
function tileHTML(m, example) {
  const name = esc(m.title || 'Untitled script'), kind = example ? 'Example screenplay' : F[m.format === 'stage' ? 'stage' : 'film'].name;
  return `<div class="tile" data-id="${esc(m.id)}"><button type="button" class="tile-open" title="Open ${name}"><span class="sheet">${miniHTML(m.thumb || {}, m.format)}</span><span class="tile-t">${name}</span><span class="tile-k">${kind}</span></button>` +
    (example ? '' : `<button type="button" class="tile-x" aria-label="Remove ${name} from ${GH.on ? 'this device and GitHub' : 'this device'}" title="Remove from ${GH.on ? 'this device and GitHub' : 'this device'}">×</button>`) + '</div>';
}
async function renderHome() {
  let metas = [];
  try { await flushSave(); metas = await lib.list(); } catch (e) { metas = []; }   // wait for the script being left, so its card is current
  HOME = metas;
  if (VIEW !== 'home') return;
  ghShow();
  const shown = showAll ? metas : metas.slice(0, 5);
  if (metas.length) $('#recent').innerHTML = shown.map(m => tileHTML(m)).join('');
  else { const p = sample('film'); p.id = 'example'; $('#recent').innerHTML = tileHTML(metaOf(p, 0), true) + '<p class="home-none">Scripts you write or open show up here, most recent first. The example is a place to look around.</p>'; }
  const all = $('#b-all'); all.hidden = metas.length <= 5; all.textContent = showAll ? 'Show the five most recent' : `Show all ${metas.length}`;
  $('#starts').innerHTML =
    `<div class="tile" data-new="film"><button type="button" class="tile-open"><span class="sheet blank">${skeletonHTML('film')}<span class="plus" aria-hidden="true"></span></span><span class="tile-t">New screenplay</span><span class="tile-k">Blank, in film layout</span></button></div>` +
    `<div class="tile" data-new="stage"><button type="button" class="tile-open"><span class="sheet blank">${skeletonHTML('stage')}<span class="plus" aria-hidden="true"></span></span><span class="tile-t">New stage play</span><span class="tile-k">Blank, in playscript layout</span></button></div>` +
    `<div class="tile" data-new="open"><button type="button" class="tile-open"><span class="sheet drop"><span class="arrow" aria-hidden="true"></span><span class="drop-t">Choose a file, or drop one anywhere</span></span><span class="tile-t">Open a file</span><span class="tile-k">Word, Pages, PDF, text or project file</span></button></div>`;
  $('#home-foot').textContent = LIB.mode === 'mem'
    ? 'This browser is not letting CueMark store anything, so scripts last only until this tab closes. Save each script to a file to keep your work.'
    : GH.on ? `Scripts are kept in this browser, and in ${ghName()} on GitHub. Save a script to a file for a copy of your own.`
    : 'Scripts are kept in this browser, on this device. Save a script to a file to back it up or move it to another computer.';
  scaleMinis();
}
function scaleMinis() {
  const sheet = $('#home .sheet'), mini = $('#home .mini');
  if (sheet && mini && mini.offsetWidth) $('#home').style.setProperty('--k', (sheet.clientWidth / mini.offsetWidth).toFixed(4));
}
$('#home').addEventListener('click', async e => {
  const tile = e.target.closest('.tile'); if (!tile) return;
  if (tile.dataset.new) return tile.dataset.new === 'open' ? $('#file').click() : newDoc(tile.dataset.new);
  const id = tile.dataset.id;
  if (!e.target.closest('.tile-x')) return id === 'example' ? openExample() : openDoc(id);
  let doc = null; const meta = HOME.find(m => m.id === id);
  try { doc = await lib.get(id); await lib.del(id); } catch (err) { return toast('That script could not be removed.'); }
  if (tabOf(id)) closeTab(id);
  const file = fileDrop(id), synced = !!GH.on && !!GH.s.files[id];
  ghGone(id, meta && meta.title);
  renderHome();
  toast((meta && meta.title ? meta.title : 'Untitled script') + (synced ? ' removed from this device and GitHub.' : ' removed from this device.'), doc && meta ? {label: 'Undo', run() { if (file) fileKeep(id, file); lib.put(doc, meta).then(() => { ghBack(id); renderHome(); }, () => {}); }} : null);
});
$('#b-all').addEventListener('click', () => { showAll = !showAll; renderHome(); });
if (window.ResizeObserver) new ResizeObserver(scaleMinis).observe($('#home'));
