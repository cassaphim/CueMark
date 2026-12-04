/* ---------- GitHub: every script is also kept in a private repository of the writer's own, so it is there on any device ----------
   No server of CueMark's is involved. The writer makes a key on GitHub that opens one repository, and this page talks to GitHub with it.
   scripts/<id>.cuemark.json is one script, the same file Save writes. scripts/removed.json lists scripts removed in CueMark,
   so the other devices remove them too: a script is only ever taken off a device because it is on that list. */
const GH_API = 'https://api.github.com', GH_DIR = 'scripts', GH_EXT = '.cuemark.json', GH_RM = 'removed.json', GH_ID = /^[A-Za-z0-9_-]{1,64}$/;
const GH_STOP = /^(key|missing|denied)$/;              // nothing will work again until the writer reconnects
const ghFresh = repo => ({repo, files: {}, gone: {}, rm: {sha: '', ids: {}}, when: 0});
/* on: {token, owner, repo, login}. s: what was last seen in the repository. files: id -> {sha: the file there, at: the script's updatedAt when both sides matched}.
   gone: scripts removed here that the repository has not been told about yet, id -> title. rm: the removed list as last read. */
const GH = {on: null, s: ghFresh(''), kept: true, busy: false, more: false, err: '', soon: 0, warned: '', step: 1};
const ghName = c => { c = c || GH.on; return c ? c.owner + '/' + c.repo : ''; };
const ghFile = id => GH_DIR + '/' + id + GH_EXT;
const ghPath = (c, p) => '/repos/' + encodeURIComponent(c.owner) + '/' + encodeURIComponent(c.repo) + (p ? '/contents/' + p : '');
const ghTitle = d => clean(d && d.title && d.title.title).trim() || 'Untitled script';
const ghOK = s => /^[A-Za-z0-9._-]{1,100}$/.test(s);
const ghWhen = t => new Date(t).toDateString() === new Date().toDateString() ? 'at ' + clock(t) : 'on ' + new Date(t).toLocaleDateString([], {month: 'short', day: 'numeric'});
function ghRead() {                                    // the key and the notes are in this browser's storage, shared by every CueMark tab
  if (hosted()) return;                                // the Claude page cannot reach GitHub
  const c = store.get('cuemark.gh'), s = store.get('cuemark.gh.sync');
  GH.on = c && c.token && c.owner && c.repo ? {token: String(c.token), owner: String(c.owner), repo: String(c.repo), login: String(c.login || '')} : null;
  if (s && s.files && typeof s.files === 'object') GH.s = Object.assign(ghFresh(''), s, {gone: s.gone || {}, rm: s.rm && s.rm.ids ? s.rm : {sha: '', ids: {}}});
  if (GH.on && GH.s.repo !== ghName()) GH.s = ghFresh(ghName());
}
const ghKeep = () => { GH.kept = store.set('cuemark.gh.sync', GH.s); };
function ghErr(kind, msg) { const e = new Error(msg || kind); e.kind = kind; return e; }
function ghB64(text) {
  const u = new TextEncoder().encode(text); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
/* One request to GitHub. Changes to a repository are made one at a time, never side by side: GitHub turns away overlapping writes. */
async function ghCall(c, method, path, body, raw) {
  const headers = {Authorization: 'Bearer ' + c.token, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json'};
  if (body) headers['Content-Type'] = 'application/json';
  let r;
  try { r = await fetch(GH_API + path, {method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store'}); }
  catch (e) { throw ghErr('net'); }
  if (r.ok) return raw ? r.text() : r.json();
  let msg = '';
  try { msg = String((await r.json()).message || ''); } catch (e) { /* no explanation came with it */ }
  const s = r.status, slow = s === 429 || (s === 403 && (/rate limit|abuse/i.test(msg) || r.headers.get('x-ratelimit-remaining') === '0'));
  throw ghErr(s === 401 ? 'key' : slow ? 'rate' : s === 403 ? 'denied' : s === 404 ? 'missing' : s === 409 || s === 422 ? 'clash' : 'server', msg);
}
function ghSaid(kind, name) {
  return kind === 'key' ? `GitHub no longer accepts the key for ${name}. It may have run out. Your scripts are safe on this device.`
    : kind === 'missing' ? `CueMark can no longer find ${name} with this key. Your scripts are safe on this device.`
    : kind === 'denied' ? `GitHub would not let this key save to ${name}. Your scripts are safe on this device.`
    : kind === 'net' ? 'Could not reach GitHub. Your scripts are safe on this device and will sync when it is back.'
    : kind === 'rate' ? 'GitHub is turning requests away for now. CueMark will try again in a few minutes.'
    : 'GitHub had a problem. CueMark will try again in a few minutes.';
}

/* ---------- the band on the home page ---------- */
function ghShow() {
  const bar = $('#gh-bar'), c = GH.on, name = ghName(), stop = GH_STOP.test(GH.err);
  bar.hidden = hosted(); if (bar.hidden) return;
  bar.dataset.state = !c ? 'off' : GH.busy ? 'busy' : GH.err ? 'error' : 'ok';
  $('#gh-t').textContent = !c ? 'Keep your scripts in a private GitHub repository of your own, and open them on any device.'
    : GH.busy ? `Syncing with ${name}`
    : GH.err ? ghSaid(GH.err, name)
    : `Scripts sync with ${name}.` + (GH.s.when ? ` Up to date ${ghWhen(GH.s.when)}.` : '');
  const go = $('#gh-go'), sy = $('#gh-sync');
  go.textContent = !c ? 'Connect' : stop ? 'Reconnect' : 'Manage'; go.className = 'btn ' + (!c || stop ? 'solid' : 'line');
  sy.hidden = !c || stop; sy.disabled = GH.busy; sy.textContent = GH.err && !GH.busy ? 'Try again' : 'Sync now';
  if ($('#dlg-gh').open && !$('#gh-linked').hidden) ghLinked();
}
function ghNote() {                                    // what the status bar says about this script's copy on GitHub
  if (!GH.on || !P || P.sample) return null;
  const f = GH.s.files[P.id], name = ghName();
  if (GH.err) return {text: 'GitHub sync paused', tip: ghSaid(GH.err, name)};
  if (f && (P.updatedAt || 0) <= f.at) return {text: 'Synced with GitHub', tip: `Kept in this browser and in ${name}.`};
  return {text: 'Goes to GitHub at ' + clock(autoNext), tip: `Kept in this browser now. The copy in ${name} is brought up to date every 5 minutes, and when you go to the home page.`};
}

/* ---------- sync ---------- */
async function ghDoc(c, id) {
  let doc = null;
  try { doc = JSON.parse(await ghCall(c, 'GET', ghPath(c, ghFile(id)), null, true)); }
  catch (e) { if (e.kind && e.kind !== 'missing') throw e; }                     // gone a moment ago, or not a script: left alone
  if (!doc || typeof doc !== 'object' || !Array.isArray(doc.blocks)) return null;
  doc.id = id; doc.sample = false;
  return doc;
}
async function ghTake(id, doc, m) {                    // the repository's copy becomes the one on this device. False: the writer typed in it meanwhile, so nothing is settled yet
  const meta = metaOf(doc, Math.max((m && m.openedAt) || 0, doc.updatedAt || 0) || Date.now()), was = P && P.id === id ? P.updatedAt || 0 : null;
  await lib.put(doc, meta);
  if (was !== null && P && P.id === id && (P.updatedAt || 0) !== was) return false;   // what is on the page is saved again in a moment, and the next sync keeps both
  STASH.delete(id);
  const t = tabOf(id); if (t) { t.title = meta.title; t.format = meta.format; }
  if (P && P.id === id) {                              // it is the script in the editor: show the new one, or the old one would be saved back over it
    const top = stage.scrollTop, view = app.dataset.view;
    app.dataset.view = 'doc';                          // the page has to be on screen to be measured
    loadProject(Object.assign({}, doc, {openedAt: P.openedAt}));
    app.dataset.view = view; stage.scrollTop = top;
    if (VIEW === 'doc') toast('This script was updated from GitHub.');
  }
  return true;
}
async function ghSync(why) {                           // why: 'ask' the writer pressed a button, 'edit' something here changed, 'tick' a routine look
  const c = GH.on; if (!c) return;
  if (GH.busy) { if (why !== 'tick') GH.more = true; return; }
  if (why !== 'ask' && GH_STOP.test(GH.err)) return;  // only the writer can try a key that has stopped working
  GH.busy = true;
  if (GH.kept) { const st = store.get('cuemark.gh.sync'); if (st && st.repo === GH.s.repo && st.files) GH.s = Object.assign(ghFresh(st.repo), st, {gone: Object.assign({}, st.gone, GH.s.gone)}); }   // another tab may have synced since
  ghShow();
  const s = GH.s, name = ghName(c), both = [];
  let changed = false, err = null;
  try {
    try { await flushSave(); } catch (e) { /* what is already stored is still worth syncing */ }
    const metas = new Map((await lib.list()).filter(m => GH_ID.test(m.id)).map(m => [m.id, m]));
    let list = [];
    try { list = await ghCall(c, 'GET', ghPath(c, GH_DIR)); } catch (e) { if (e.kind !== 'missing') throw e; }   // no folder yet: nothing has been saved there
    const remote = new Map(); let rmSha = '';
    for (const f of Array.isArray(list) ? list : []) {
      if (!f || f.type !== 'file' || typeof f.name !== 'string') continue;
      const id = f.name.endsWith(GH_EXT) ? f.name.slice(0, -GH_EXT.length) : '';
      if (f.name === GH_RM) rmSha = String(f.sha); else if (GH_ID.test(id)) remote.set(id, String(f.sha));
    }
    if (rmSha !== s.rm.sha) {                          // the removed list changed since it was last read
      let ids = {};
      if (rmSha) try { const j = JSON.parse(await ghCall(c, 'GET', ghPath(c, GH_DIR + '/' + GH_RM), null, true)); if (j && j.removed && typeof j.removed === 'object') ids = j.removed; } catch (e) { if (e.kind && e.kind !== 'missing') throw e; }
      s.rm = {sha: rmSha, ids};
    }
    const tomb = Object.assign({}, s.rm.ids);
    const tombSave = async () => {
      const cut = Date.now() - 180 * 864e5; for (const k of Object.keys(tomb)) if (!(tomb[k] > cut)) delete tomb[k];
      const text = JSON.stringify({about: 'Scripts removed in CueMark. Other devices connected to this repository remove them too.', removed: tomb}, null, 1) + '\n';
      try {
        const r = await ghCall(c, 'PUT', ghPath(c, GH_DIR + '/' + GH_RM), Object.assign({message: 'Update the list of removed scripts', content: ghB64(text)}, s.rm.sha ? {sha: s.rm.sha} : {}));
        s.rm = {sha: String(r.content.sha), ids: Object.assign({}, tomb)}; return true;
      } catch (e) { if (e.kind !== 'clash') throw e; return false; }             // another device wrote it this second: next round
    };
    const push = async (id, sha) => {
      const doc = await lib.get(id); if (!doc) return;
      try {
        const r = await ghCall(c, 'PUT', ghPath(c, ghFile(id)), Object.assign({message: (sha ? 'Save ' : 'Add ') + ghTitle(doc), content: ghB64(fileText(doc))}, sha ? {sha} : {}));
        s.files[id] = {sha: String(r.content.sha), at: doc.updatedAt || 0};
      } catch (e) { if (e.kind !== 'clash') throw e; }                           // it changed on GitHub this second: sorted out next round
    };

    /* scripts removed here: listed as removed first, then taken out of the repository */
    const out = [];
    for (const id of Object.keys(s.gone)) {
      const f = s.files[id], sha = remote.get(id);
      if (metas.has(id) || !f || (sha && f.sha !== sha)) { delete s.gone[id]; continue; }   // put back, never sent, or changed on another device since: it stays
      out.push(id); tomb[id] = Date.now();
    }
    if (out.length && await tombSave()) for (const id of out) {
      if (remote.has(id)) {
        try { await ghCall(c, 'DELETE', ghPath(c, ghFile(id)), {message: 'Remove ' + s.gone[id], sha: remote.get(id)}); }
        catch (e) { if (e.kind === 'clash') continue; if (e.kind !== 'missing') throw e; }
        remote.delete(id);
      }
      delete s.gone[id]; delete s.files[id];
    }

    /* scripts in the repository */
    let lift = false;
    for (const [id, sha] of remote) {
      const m = metas.get(id), f = s.files[id];
      if (!m && s.gone[id]) continue;
      if (tomb[id]) { delete tomb[id]; lift = true; }  // it is there, so it is not removed: an edit somewhere else outlived the removal
      if (m && f && f.sha === sha) { if ((m.updatedAt || 0) > f.at) await push(id, sha); continue; }   // the copy there is the one last seen: send this one if it has changed
      const doc = await ghDoc(c, id); if (!doc) continue;
      const mine = m ? m.updatedAt || 0 : 0, theirs = doc.updatedAt || 0;
      if (m && theirs === mine) { s.files[id] = {sha, at: mine}; continue; }
      if (m && P && P.id === id && (P.updatedAt || 0) !== mine) continue;        // being typed in this second: next round
      if (!m || (f && mine <= f.at)) {                 // new to this device, or changed only over there
        try { if (!(await ghTake(id, doc, m))) continue; } catch (e) { continue; }   // a file CueMark cannot make sense of is left alone
        s.files[id] = {sha, at: theirs}; changed = true; continue;
      }
      const copy = JSON.parse(JSON.stringify(doc));    // changed in both places: this device's stays, the other is kept beside it
      copy.id = rid(); copy.title = Object.assign({}, copy.title, {title: ghTitle(doc) + ' (version from GitHub)'});
      let cm; try { cm = metaOf(copy, Date.now()); await lib.put(copy, cm); } catch (e) { continue; }
      metas.set(copy.id, cm); both.push(ghTitle(doc)); changed = true;
      await push(id, sha);
    }

    /* scripts only on this device */
    for (const [id, m] of metas) {
      if (remote.has(id)) continue;
      const f = s.files[id];
      if (tomb[id] && f && (m.updatedAt || 0) <= f.at && !tabOf(id)) {            // removed on another device, and untouched here since
        await lib.del(id); fileDrop(id); delete s.files[id]; changed = true; continue;
      }
      if (tomb[id]) { delete tomb[id]; lift = true; }                            // edited or open here: it lives on
      await push(id, '');
    }
    if (lift) await tombSave();
  } catch (e) { err = e; if (!e.kind && window.console) console.error(e); }
  GH.busy = false;
  if (GH.on !== c) { ghShow(); return; }               // disconnected while this ran
  GH.err = err ? err.kind || 'server' : '';
  if (!err) s.when = Date.now();
  ghKeep();
  if (changed) { renderTabs(); if (VIEW === 'home') renderHome(); }
  ghShow(); if (P) setSave(saveState);
  if (both.length) toast(both.length === 1 ? `${both[0]} was changed in two places. Both versions were kept.` : `${both.length} scripts were changed in two places. Both versions of each were kept.`);
  else if (why === 'ask') toast(err ? ghSaid(GH.err, name) : `Up to date with ${name}.`);
  if (GH.more) { GH.more = false; if (!err) ghSync('edit'); }
}
function ghSoon(ms) { clearTimeout(GH.soon); GH.soon = setTimeout(() => ghSync('edit'), ms); }
function ghVisit() { if (GH.on) ghSoon(200); }       // arriving at the home page: send what changed, fetch what is new
function ghGone(id, title) {                           // a script was removed here: the repository hears about it on the next sync
  if (!GH.on || !GH.s.files[id]) return;
  GH.s.gone[id] = title || 'Untitled script'; ghKeep(); ghSoon(10000);           // long enough for Undo
}
function ghBack(id) { if (GH.s.gone[id]) { delete GH.s.gone[id]; ghKeep(); } if (GH.on) ghSoon(1500); }

/* ---------- connecting: three steps, two of them on GitHub ---------- */
const dlgGh = $('#dlg-gh');
function ghMsg(text) { const m = $('#gh-msg'); m.textContent = text; m.hidden = !text; }
function ghTyped() {                                   // "name", or "owner/name" for a repository on another account
  const m = $('#gh-repo').value.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '').split('/');
  return m.length === 2 ? {owner: m[0], repo: m[1]} : {owner: '', repo: m.length === 1 ? m[0] : ''};
}
function ghLinks() {                                   // GitHub fills in its forms from the address, so each step opens ready to confirm
  const t = ghTyped(), repo = ghOK(t.repo) ? t.repo : 'cuemark-scripts', owner = ghOK(t.owner) ? t.owner : '';
  const ua = navigator.userAgent, dev = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : isMac ? 'Mac' : /Win/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'a browser';
  const day = new Date().toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
  $('#gh-pick').textContent = repo;
  $('#gh-new').href = 'https://github.com/new?' + new URLSearchParams(Object.assign({name: repo, visibility: 'private', description: 'Scripts written in CueMark'}, owner ? {owner} : {}));
  $('#gh-key').href = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams(Object.assign({
    name: `CueMark on ${dev}, ${day}`.slice(0, 40),
    description: `Lets CueMark save scripts to ${repo}. Under Repository access, choose Only select repositories and pick ${repo}.`,
    expires_in: '366', contents: 'write'}, owner ? {target_name: owner} : {}));
}
function ghStep(n) {
  GH.step = n;
  $$('#gh-steps .step').forEach(li => {
    const k = +li.dataset.step; li.dataset.state = k < n ? 'done' : k === n ? 'now' : 'next';
    if (k === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
  [['#gh-new', 1], ['#gh-key', 2], ['#gh-connect', 3]].forEach(([q, k]) => { $(q).className = 'btn ' + (k === n ? 'solid' : 'line'); });
}
function ghLinked() {
  const c = GH.on; if (!c) return;
  const n = Object.keys(GH.s.files).length;
  $('#gh-l1').innerHTML = `Connected to <a href="https://github.com/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}" target="_blank" rel="noopener">${esc(ghName(c))}</a>` + (c.login ? ` as ${esc(c.login)}.` : '.');
  $('#gh-l2').textContent = GH.busy ? 'Syncing now.' : GH.err ? ghSaid(GH.err, ghName(c)) : GH.s.when ? `Up to date ${ghWhen(GH.s.when)}, with ${plural(n, 'script')} in the repository.` : 'Not synced yet.';
  $('#gh-now').disabled = GH.busy;
}
function ghOpen() {
  const c = GH.on, linked = !!c && !GH_STOP.test(GH.err);
  $('#gh-setup').hidden = linked; $('#gh-linked').hidden = !linked;
  if (linked) ghLinked();
  else {
    if (c) $('#gh-repo').value = c.owner === c.login ? c.repo : ghName(c);
    $('#gh-token').value = ''; GH.warned = ''; $('#gh-connect').textContent = 'Connect';
    ghMsg(c ? (GH.err === 'key' ? 'GitHub no longer accepts the old key. Make a new one in step 2 and paste it here.' : ghSaid(GH.err, ghName(c))) : '');
    ghLinks(); ghStep(c ? 2 : 1);
  }
  dlgGh.showModal();
  (linked ? $('#gh-done') : $(GH.step === 1 ? '#gh-new' : '#gh-key')).focus();
}
/* A short note for anyone who opens the folder on GitHub. Writing it is also the proof that this key can save there. */
async function ghHello(c) {
  const path = ghPath(c, GH_DIR + '/README.md'); let sha = '';
  try { sha = String((await ghCall(c, 'GET', path)).sha || ''); } catch (e) { if (e.kind !== 'missing') throw e; }
  const text = ['# CueMark scripts', '',
    'Each `.cuemark.json` file in this folder is one script written in [CueMark](https://cassaphim.github.io/CueMark/). CueMark saves them here and brings them into any browser connected to this repository.', '',
    '- To read or change a script, open it in CueMark. A file downloaded from here opens there with Open.',
    '- `removed.json` lists scripts removed in CueMark, so the other devices remove them too.',
    '- Earlier versions of every script are in the history of this repository.', '',
    'Last connected ' + new Date().toISOString().slice(0, 16).replace('T', ' at ') + ' UTC.', ''].join('\n');
  await ghCall(c, 'PUT', path, Object.assign({message: 'Connect CueMark', content: ghB64(text)}, sha ? {sha} : {}));
}
async function ghConnect() {
  const t = ghTyped(), token = $('#gh-token').value.trim(), btn = $('#gh-connect');
  if (!ghOK(t.repo) || (t.owner && !ghOK(t.owner))) { ghMsg('Type the name of your repository in step 1, the way GitHub shows it.'); return $('#gh-repo').focus(); }
  ghStep(3);
  if (!token) { ghMsg('Paste the key from GitHub first.'); return $('#gh-token').focus(); }
  if (/\s/.test(token) || token.length < 20) { ghMsg('That does not look like a key from GitHub. A key is one long word that starts with github_pat_.'); return $('#gh-token').focus(); }
  const c = {token, owner: t.owner, repo: t.repo, login: ''};
  btn.disabled = true; btn.textContent = 'Checking'; ghMsg('');
  try {
    const me = await ghCall(c, 'GET', '/user');
    c.login = String((me && me.login) || ''); if (!c.owner) c.owner = c.login;
    let info;
    try { info = await ghCall(c, 'GET', ghPath(c)); } catch (e) { if (e.kind === 'missing' || e.kind === 'denied') e.kind = 'norepo'; throw e; }
    if (info && info.owner && info.owner.login && info.name) { c.owner = String(info.owner.login); c.repo = String(info.name); }   // spelled the way GitHub spells it
    const warn = [], sig = token + ' ' + ghName(c);
    if (info && info.private === false) warn.push(`${ghName(c)} is public, so anyone can read the scripts saved there. To keep them to yourself, make it private on GitHub first.`);
    if (!/^github_pat_/.test(token)) warn.push('This key is not limited to one repository. It will work, but a key made in step 2 is safer.');
    if (warn.length && GH.warned !== sig) { GH.warned = sig; ghMsg(warn.join(' ')); btn.textContent = 'Connect anyway'; return; }
    try { await ghHello(c); } catch (e) { if (e.kind === 'missing' || e.kind === 'denied' || e.kind === 'clash') e.kind = 'nosave'; throw e; }
    const kept = store.set('cuemark.gh', c);
    GH.on = c; GH.err = ''; GH.warned = '';
    if (GH.s.repo !== ghName(c)) GH.s = ghFresh(ghName(c));
    ghKeep(); $('#gh-token').value = ''; dlgGh.close();
    toast(kept ? `Connected to ${ghName(c)}.` : `Connected to ${ghName(c)} until this tab closes. This browser would not keep the key.`);
    if (VIEW === 'home') renderHome(); else ghShow();
    ghSync('edit');
  } catch (e) {
    const name = c.owner ? ghName(c) : c.repo;
    ghMsg(e.kind === 'key' ? 'GitHub did not accept that key. Copy it again from the page where you made it, all of it, starting with github_pat_.'
      : e.kind === 'norepo' ? `That key cannot see ${name}. Check the name in step 1, and that you picked this repository under Repository access when you made the key.`
      : e.kind === 'nosave' ? `That key can open ${name} but cannot save to it. Make a new key in step 2 and leave Contents set to Read and write.`
      : e.kind === 'net' ? 'Could not reach GitHub. Check your connection and try again.'
      : e.kind === 'rate' ? 'GitHub is turning requests away for now. Wait a few minutes and try again.'
      : 'GitHub had a problem. Try again in a moment.');
  } finally { btn.disabled = false; if (btn.textContent === 'Checking') btn.textContent = 'Connect'; }
}
function ghOff() {
  const name = ghName(); GH.on = null; GH.err = ''; GH.more = false; clearTimeout(GH.soon);
  try { localStorage.removeItem('cuemark.gh'); } catch (e) { /* nothing was kept */ }
  dlgGh.close(); if (P) setSave(saveState);
  if (VIEW === 'home') renderHome(); else ghShow();
  toast(`Disconnected from ${name}. The key is gone from this browser.`);
}
$('#gh-go').addEventListener('click', ghOpen);
$('#gh-sync').addEventListener('click', () => ghSync('ask'));
$('#gh-now').addEventListener('click', () => ghSync('ask'));
$('#gh-off').addEventListener('click', ghOff);
$('#gh-done').addEventListener('click', () => dlgGh.close());
$('#gh-cancel').addEventListener('click', () => dlgGh.close());
$('#gh-new').addEventListener('click', () => ghStep(2));
$('#gh-key').addEventListener('click', () => ghStep(3));
$('#gh-token').addEventListener('focus', () => ghStep(3));
$('#gh-token').addEventListener('input', () => { GH.warned = ''; $('#gh-connect').textContent = 'Connect'; ghMsg(''); });
$('#gh-repo').addEventListener('input', () => { GH.warned = ''; $('#gh-connect').textContent = 'Connect'; ghLinks(); });
$('#gh-repo').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $(GH.step === 1 ? '#gh-new' : '#gh-key').focus(); } });
$('#gh-setup').addEventListener('submit', e => { e.preventDefault(); ghConnect(); });
window.addEventListener('storage', e => { if (e.key === 'cuemark.gh') { ghRead(); ghShow(); if (P) setSave(saveState); if (VIEW === 'home') renderHome(); } });   // connected or disconnected in another tab
ghRead();
