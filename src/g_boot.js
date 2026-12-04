/* ---------- putting a script on the page ---------- */
function loadProject(p) {
  const fmt = p.format === 'stage' ? 'stage' : 'film';
  P = {
    v: 1, id: String(p.id || rid()), format: fmt, sample: !!p.sample, updatedAt: p.updatedAt || 0, openedAt: p.openedAt || Date.now(),
    title: Object.assign({title: '', credit: fmt === 'film' ? 'Written by' : 'by', author: '', based: '', desc: '', contact: '', draft: ''}, p.title),
    cast: (Array.isArray(p.cast) ? p.cast : []).map(c => ({id: String(c.id || rid()).replace(/[^a-z0-9]/gi, '') || rid(), name: String(c.name || ''), desc: String(c.desc || ''), aliases: String(c.aliases || ''), color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : PALETTE[0]})),
    castMeta: Object.assign({scene: '', time: ''}, p.castMeta)
  };
  applyFormat(fmt);
  buildMatchers(); tagCSS(); renderCast();
  render((Array.isArray(p.blocks) ? p.blocks : []).map(b => ({t: String(b.t || ''), x: clean(b.x)})));
  H.stack = [snap()]; H.i = 0; H.kind = ''; CUR = root.firstElementChild; chipAt.clear();
  refresh(); applyZoom(); $('#toast').hidden = true;
  setSave(P.sample ? 'idle' : LIB.mode === 'mem' ? 'fail' : 'local');
}
document.addEventListener('keydown', e => {
  const mod = e.metaKey || e.ctrlKey; if (!mod) return;
  const k = e.key.toLowerCase();
  if (k === 's') { e.preventDefault(); if (VIEW === 'doc' && P && !e.repeat) saveToFile(e.shiftKey); }
  else if (k === 'e' && e.shiftKey) { e.preventDefault(); if (VIEW === 'doc') $('#b-export').click(); }
  else if (k === 'o' && !e.shiftKey && !e.altKey) { e.preventDefault(); $('#file').click(); }
});
window.addEventListener('pagehide', () => { flushSave(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) autosave(); });   // leaving the tab: the library and any linked file are brought up to date

/* The Claude page used to keep one script in the viewer's account. Bring it into the library once; nothing is written back. */
const within = (p, ms) => Promise.race([p, new Promise((res, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
let cloudBusy = false;
async function importCloud() {
  if (!hosted() || cloudBusy || store.get('cuemark.cloud1')) return;
  cloudBusy = true;
  try {
    const [db, user] = await Promise.all([cap('db'), cap('user')]);
    const id = db && user ? await user.id() : null;
    if (id) {
      const col = db.collection('data/users/' + id), head = await within(col.doc('script').get(), 10000);
      if (head.exists) {
        const parts = [];
        for (let i = 0; i < head.data().parts; i++) { const d = await within(col.doc('script-part-' + i).get(), 10000); if (!d.exists) throw new Error('missing part'); parts.push(String(d.data().json || '')); }
        const p = JSON.parse(parts.join(''));
        if (p && Array.isArray(p.blocks)) {
          const title = clean(p.title && p.title.title).trim();
          if (!(await lib.list()).some(m => m.updatedAt === p.updatedAt && m.title === title)) { p.id = rid(); p.sample = false; await lib.put(p, metaOf(p, p.updatedAt || Date.now())); if (VIEW === 'home') renderHome(); }
        }
      }
      store.set('cuemark.cloud1', 1);
    }
  } catch (e) { /* try again on the next visit */ }
  cloudBusy = false;
}

/* ---------- start ---------- */
async function start(hot) {
  app.classList.toggle('tags-on', ui.tags); $('#tags').checked = ui.tags;
  app.classList.toggle('no-side', !ui.side);
  await lib.init();
  const old = store.get('cuemark.project.v1');                       // the one script that versions before 1.3 kept
  if (old && Array.isArray(old.blocks) && !store.get('cuemark.moved')) {
    old.id = rid(); old.sample = false;
    try { await lib.put(old, metaOf(old, old.updatedAt || Date.now())); store.set('cuemark.moved', 1); } catch (e) { /* it stays where it was */ }
  }
  let ses = null, have = new Set();
  try { ses = JSON.parse(sessionStorage.getItem('cuemark.session') || 'null'); } catch (e) { ses = null; }
  try { have = new Set((await lib.list()).map(m => m.id)); } catch (e) { have = new Set(); }
  if (ses && Array.isArray(ses.tabs)) for (const t of ses.tabs) if (t && have.has(t.id) && !tabOf(t.id)) TABS.push({id: t.id, title: t.title || '', format: t.format});
  const hp = hot && hot.project && Array.isArray(hot.project.blocks) ? hot.project : null;
  if (hp) await openDoc(hp.sample ? 'example' : String(hp.id || rid()), hp);
  else if (ses && ses.view === 'doc' && ses.active && tabOf(ses.active)) await openDoc(ses.active);
  else setView('home');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { scaleMinis(); if (VIEW === 'doc') { applyZoom(); $$('#cast-rows .ds').forEach(grow); } });
  try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => (VIEW === 'doc' && P ? {project: projectJSON()} : {})); } catch (e) { /* not in the viewer */ }
  importCloud(); setTimeout(importCloud, 1500);
  ghShow(); ghVisit();
}
const hotApi = window.claude && window.claude.hot;
if (hotApi && typeof hotApi.ready === 'function') hotApi.ready(start); else start((hotApi && hotApi.data) || {});
