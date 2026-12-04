/* ---------- a file of your own: Save writes the script to a file you choose, and auto-save keeps that file current ---------- */
const AUTO_MS = 5 * 60 * 1000;
const FILES = new Map();                               // script id -> {h: the file's handle, or null where the browser can only download; name; at: the script's updatedAt when the file was written; when; wait: needs a click before it can be written again}
let autoNext = Date.now() + AUTO_MS, autoTold = false;
const asked = new Set();                               // scripts already offered a file by the timer
const pick = () => !hosted() && typeof window.showSaveFilePicker === 'function';   // Chrome and Edge: the browser's own Save window, which hands back a file that can be written again later
const clock = t => new Date(t).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});

function fileKeep(id, rec) {                           // remember which file a script was saved to
  FILES.set(id, rec);
  if (LIB.files) idbRun(['files'], 'readwrite', t => { t.objectStore('files').put({id, h: rec.h, name: rec.name, at: rec.at, when: rec.when}); }).catch(() => {});
  if (P && P.id === id) setSave(saveState);
}
function fileDrop(id) {
  const rec = FILES.get(id); FILES.delete(id);
  if (LIB.files) idbRun(['files'], 'readwrite', t => { t.objectStore('files').delete(id); }).catch(() => {});
  return rec;
}
async function fileMay(h, ask) {                       // may CueMark write to this file right now? Asking the browser takes a click.
  try {
    let s = h.queryPermission ? await h.queryPermission({mode: 'readwrite'}) : 'granted';
    if (s === 'prompt' && ask && h.requestPermission) s = await h.requestPermission({mode: 'readwrite'});
    return s === 'granted';
  } catch (e) { return false; }
}
async function fileWrite(h, text) {
  const w = await h.createWritable();
  try { await w.write(text); await w.close(); }
  catch (e) { try { await w.abort(); } catch (x) { /* already closed */ } throw e; }
}
const fileText = doc => JSON.stringify(doc, null, 1);

/* Save: the first time, the browser asks where. After that the same file is written again. */
async function saveToFile(as) {                        // as: ask where, even when this script already has a file
  if (VIEW !== 'doc' || !P) return;
  if (P.sample) touch();                               // saving the example makes it a script of your own
  await saveDoc();                                     // a saved script belongs on the home page too
  const doc = projectJSON(), id = doc.id, f = FILES.get(id), name = fileStem() + '.cuemark.json';
  const done = (h, n) => fileKeep(id, {h, name: n, at: doc.updatedAt || 0, when: Date.now(), wait: false});
  if (pick()) {
    let h = !as && f && f.h ? f.h : null;
    if (h) {
      if (!(await fileMay(h, true))) return toast(`The browser did not let CueMark write to ${f.name}. Choose Save as in the More menu to pick a place.`);
      try { await fileWrite(h, fileText(doc)); done(h, h.name); return toast(`Saved to ${h.name}.`); }
      catch (e) { h = null; }                          // the file was moved or deleted: ask where again
    }
    try {
      h = await window.showSaveFilePicker({id: 'cuemark', startIn: 'documents', suggestedName: (f && f.name) || name, types: [{description: 'CueMark script', accept: {'application/json': ['.json']}}]});
    } catch (e) {
      if (e && e.name === 'AbortError') return;        // the Save window was closed
      h = null;                                        // no Save window here (a frame, or too long since the click): download instead
    }
    if (h) {
      try { await fileWrite(h, fileText(doc)); done(h, h.name); return toast(`Saved to ${h.name}. Changes go into it every 5 minutes.`); }
      catch (e) { return toast('That file could not be written. Try another place.'); }
    }
  }
  if (await saveFile(name, fileText(doc), 'application/json')) done(null, name);
}

/* Auto-save: bring a script's file up to date when the script has changed since the file was written. */
async function fileSync(id, doc) {
  const f = FILES.get(id);
  if (!f || !f.h || !doc || (doc.updatedAt || 0) <= f.at) return;
  if (!(await fileMay(f.h, false))) { f.wait = true; return; }
  try { await fileWrite(f.h, fileText(doc)); fileKeep(id, {h: f.h, name: f.name, at: doc.updatedAt || 0, when: Date.now(), wait: false}); }
  catch (e) { f.wait = true; }
}
async function autosave() {
  try { await flushSave(); } catch (e) { /* the file can still be written */ }
  for (const id of Array.from(FILES.keys())) {
    const doc = P && P.id === id ? projectJSON() : STASH.has(id) ? STASH.get(id).p : null;   // only open scripts can have changed
    await fileSync(id, doc);
  }
  ghSync('tick');                                      // the same moment brings the GitHub copies up to date
  if (!P) return;
  setSave(saveState);
  const f = FILES.get(P.id);
  if (VIEW !== 'doc' || document.hidden) return;
  if (f && f.wait && !autoTold) { autoTold = true; toast(`CueMark needs a click to keep saving to ${f.name}.`, {label: 'Save', run() { saveToFile(); }}); }
  else if (!f && !P.sample && H.stack.length > 1 && !asked.has(P.id)) {          // a browser opens its Save window only from a click, so the timer can only offer it
    asked.add(P.id); toast('This script is only in this browser so far.', {label: 'Save to a file', run() { saveToFile(); }});
  }
}
setInterval(() => { autoNext = Date.now() + AUTO_MS; autosave(); }, AUTO_MS);

function fileNote() {                                  // what the status bar says about this script's file
  const f = P && !P.sample ? FILES.get(P.id) : null;
  if (!f) return null;
  if ((P.updatedAt || 0) <= f.at) return {behind: false, text: 'Saved to ' + f.name, tip: `Written at ${clock(f.when)}.` + (f.h ? ' Changes go into this file every 5 minutes.' : ' Press Save after changes for a fresh copy.')};
  if (!f.h) return {behind: true, text: 'Edited since last file save', tip: `${f.name} was saved at ${clock(f.when)}. This browser writes a file only when you press Save. Your changes are kept in this browser in the meantime.`};
  if (f.wait) return {behind: true, text: 'File auto-save paused', tip: `The browser needs a click before CueMark can write to ${f.name} again. Press Save.`};
  return {behind: true, text: 'Auto-saves to file at ' + clock(autoNext), tip: `Changes since ${clock(f.when)} go into ${f.name} at ${clock(autoNext)}. They are already kept in this browser.`};
}

$('#b-save').addEventListener('click', () => saveToFile());
if (pick()) $('#k-save').textContent += '. Add Shift to choose a new place';
