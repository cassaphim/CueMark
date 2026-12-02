/* ---------- Pages: the script as a real .pages file, written into a blank document that was saved from Pages ---------- */
/* Nothing is added to the document's object graph. The body text is swapped for the script, and ten of the blank
   document's own paragraph styles take on the script's names and columns (see tools/bake_pages_template.py). */
function bytesOf(parts) { let n = 0; for (const p of parts) n += p.length; const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; }
function pbVar(n) { const o = []; for (;;) { const c = n % 128; n = Math.floor(n / 128); if (n) o.push(c | 128); else { o.push(c); return o; } } }
const pbBytes = (f, body) => bytesOf([pbVar(f * 8 + 2), pbVar(body.length), body]);
function pbFields(u) {                                 // the fields of one message, each with its own bytes
  const out = [];
  for (let p = 0; p < u.length;) {
    const s = p; let key, n, v = null; [key, p] = varint(u, p);
    const f = Math.floor(key / 8), w = key % 8;
    if (w === 0) [v, p] = varint(u, p);
    else if (w === 2) { [n, p] = varint(u, p); v = u.subarray(p, p + n); p += n; }
    else if (w === 5) { v = u.subarray(p, p + 4); p += 4; } else if (w === 1) { v = u.subarray(p, p + 8); p += 8; } else throw new Error('unreadable field');
    out.push({f, w, v, raw: u.subarray(s, p)});
  }
  return out;
}
const pbPacked = u => { const out = []; for (let p = 0, v; p < u.length;) { [v, p] = varint(u, p); out.push(v); } return out; };

/* Walk an unpacked .iwa stream, swapping the one message of some archives for a new one. swaps: id -> {b: bytes, refs: old list -> new list} */
function iwaSwap(raw, swaps) {
  const parts = []; let done = 0;
  for (let p = 0; p < raw.length;) {
    const s = p; let n; [n, p] = varint(raw, p);
    const info = pbFields(raw.subarray(p, p + n)); p += n;
    const id = (info.find(x => x.f === 1) || {}).v, msgs = info.filter(x => x.f === 2), sizes = msgs.map(m => (pbFields(m.v).find(y => y.f === 3) || {v: 0}).v), total = sizes.reduce((a, b) => a + b, 0), sw = swaps.get(id);
    if (!sw || msgs.length !== 1) { parts.push(raw.subarray(s, p + total)); p += total; continue; }
    const mi = pbFields(msgs[0].v), old = mi.find(y => y.f === 5), refs = sw.refs(old ? pbPacked(old.v) : []);
    const fresh = mi.filter(y => y.f !== 3 && y.f !== 5).map(y => ({f: y.f, raw: y.raw}));
    fresh.push({f: 3, raw: Uint8Array.from([0x18].concat(pbVar(sw.b.length)))});
    if (refs.length) fresh.push({f: 5, raw: pbBytes(5, Uint8Array.from([].concat(...refs.map(pbVar))))});
    fresh.sort((a, b) => a.f - b.f);                   // stable: repeated fields keep their order
    const head = bytesOf(info.map(x => (x.f === 2 ? pbBytes(2, bytesOf(fresh.map(y => y.raw))) : x.raw)));
    parts.push(pbVar(head.length), head, sw.b); p += total; done++;
  }
  if (done !== swaps.size) throw new Error('template mismatch');
  return bytesOf(parts);
}
/* .iwa framing with the data stored as it is: Snappy "literal" runs, 64 KB to a chunk. */
function iwaPack(raw) {
  const parts = [];
  for (let i = 0; i < raw.length; i += 65536) {
    const d = raw.subarray(i, Math.min(raw.length, i + 65536)), n = d.length;
    const head = pbVar(n).concat(n <= 60 ? [(n - 1) << 2] : n <= 256 ? [0xf0, n - 1] : [0xf4, (n - 1) & 255, (n - 1) >> 8]), size = head.length + n;
    parts.push([0, size & 255, (size >> 8) & 255, (size >> 16) & 255], head, d);
  }
  return bytesOf(parts);
}
let pagesTpl = null;
async function pagesTemplate() {
  if (!pagesTpl) {
    const bin = atob(PAGES_TPL), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const files = await unzip(u.buffer, () => true);
    pagesTpl = {files, m: JSON.parse(new TextDecoder().decode(files.get('m.json')))};
  }
  return pagesTpl;
}
const PAGES_SLOT = {
  film: {scene: 'scene', action: 'action', character: 'character', paren: 'paren', dialogue: 'dialogue', transition: 'transition', sub: 'sub', shot: 'sub'},
  stage: {act: 'act', scene: 'scene', setting: 'setting', atrise: 'setting', character: 'character', paren: 'paren', dialogue: 'dialogue', direction: 'direction'}
};
async function makePages(withTitle, withCast) {
  const tpl = await pagesTemplate(), M = tpl.m, film = P.format === 'film', Fm = F[P.format], slot = PAGES_SLOT[P.format], T = P.title, st = {};
  for (const s of M.styles[P.format]) st[s.key] = s;
  const plain = s => clean(s).replace(/[\x00-\x1f\x7f\u2028\u2029\ufffc\ufeff]/g, ' ').trim();    // control and break characters mean something to Pages
  const paras = [];                                    // {k: style, t: text, f: emphasis per character, brk: starts a new page}
  const blank = n => { for (let i = 0; i < n; i++) paras.push({k: 'front', t: ''}); };

  /* front matter, on the same lines of the page as the PDF: every paragraph here is one 12-point line */
  if (withTitle) {
    let r = TOPROW, row = 21;
    const at = (line, k, t) => { blank(Math.max(0, line - r)); paras.push({k, t}); r = Math.max(r, line) + 1; };
    const title = (plain(T.title) || 'Untitled').toUpperCase(), by = plainLines(plain(T.author), film ? 50 : 35), credit = plain(T.credit);
    const foot = String(T.contact || '').split('\n').map(plain).filter(Boolean).slice(0, 8);
    if (film && plain(T.draft)) foot.push(plain(T.draft));
    if (film) {
      plainLines(title, 50).forEach(l => at(row++, 'title', l));
      row += 3; if (by.length && credit) { at(row, 'titlepage', credit); row += 2; }
      by.forEach(l => at(row++, 'titlepage', l));
      if (plain(T.based)) { row += 3; plainLines(plain(T.based), 50).forEach(l => at(row++, 'titlepage', l)); }
    } else {
      at(row, 'title', title.slice(0, 35)); row += 3;
      plainLines(plain(T.desc), 35).forEach(l => at(row++, 'titlepage', l)); if (plain(T.desc)) row++;
      if (by.length) { at(row, 'titlepage', credit || 'by'); row += 2; }
      by.forEach(l => at(row++, 'titlepage', l));
    }
    foot.forEach((l, i) => at(58 - foot.length + i, film ? 'front' : 'titlepage', l.slice(0, 40)));
  }
  if (withCast && P.cast.some(c => plain(c.name))) {
    const first = paras.length;
    paras.push({k: 'titlepage', t: 'Cast of Characters'});
    for (const c of P.cast) { const name = plain(c.name), desc = plain(c.desc); if (name) { blank(1); paras.push({k: 'front', t: desc ? name + ': ' + desc : name}); } }
    if (!film) [['Scene', P.castMeta.scene], ['Time', P.castMeta.time]].forEach(([h, v]) => { v = plain(v); if (v) { blank(2); paras.push({k: 'titlepage', t: h}); blank(1); paras.push({k: 'front', t: v}); } });
    if (first) paras[first].brk = true;
  }
  const front = paras.length;

  /* the script: one paragraph per element, flowing; Pages breaks the pages */
  let was = '';
  for (const b of H.stack[H.i].b) {
    const d = Fm.types[b.t]; let x = plain(b.x);
    if (!d || d.skip || !x) continue;
    if (d.wrap) x = x.replace(/^\(\s*/, '').replace(/\s*\)$/, '');
    if (d.caps) x = x.toUpperCase();
    const e = emph(x), pre = (d.lab ? d.lab + '\t' : '') + (d.wrap ? '(' : ''), c = pre + e.c + (d.wrap ? ')' : '');
    let f = null;
    if (e.f) { f = new Uint8Array(c.length); f.set(e.f, pre.length); }
    paras.push({k: film && b.t === 'transition' && /^FADE IN:?$/.test(c) ? 'action' : slot[b.t], t: c, f,
      brk: paras.length === front ? front > 0 : !film && (b.t === 'act' || b.t === 'scene') && !(b.t === 'scene' && was === 'act')});
    was = b.t;
  }
  if (!paras.length) paras.push({k: film ? 'action' : 'dialogue', t: ''});

  /* the text, with a page-break character where a page starts, and the tables that say where each style applies */
  let text = ''; const pstyle = [], pdata = [], runs = [], usedP = [], usedC = []; let lastId = 0, cur = 0;
  const entry = (ci, id) => Uint8Array.from([0x0a].concat(pbVar(pbVar(ci).length + 1 + (id ? pbVar(id).length + 3 : 0)), [0x08], pbVar(ci), id ? [0x12].concat(pbVar(pbVar(id).length + 1), [0x08], pbVar(id)) : []));
  paras.forEach((p, i) => {
    if (i) text += p.brk ? '\x05' : '\n';
    const at = text.length, id = st[p.k].id;
    pstyle.push(entry(at, id === lastId ? 0 : id)); lastId = id;       // every paragraph has an entry; the style is named only where it changes
    if (usedP.indexOf(id) < 0) usedP.push(id);
    pdata.push(Uint8Array.from([0x0a].concat(pbVar(pbVar(at).length + 5), [0x08], pbVar(at), [0x10, 0, 0x18, 0])));
    if (p.f) for (let j = 0; j <= p.t.length; j++) {
      const bits = j < p.t.length ? p.f[j] : 0, want = bits & 1 ? M.char.b : bits & 2 ? M.char.i : bits & 4 ? M.char.u : 0;
      if (want !== cur) { runs.push(entry(at + j, want)); cur = want; if (want && usedC.indexOf(want) < 0) usedC.push(want); }
    }
    text += p.t;
  });
  if (runs.length && !(runs[0][2] === 0x08 && runs[0][3] === 0)) runs.unshift(entry(0, 0));   // character styles: a run table starts at the first character
  const doc = tpl.files.get('Document.raw'); let body = null;
  for (let p = 0; p < doc.length && !body;) {                                       // find the body text's message in the blank document
    let n; [n, p] = varint(doc, p);
    const info = pbFields(doc.subarray(p, p + n)); p += n;
    const len = info.filter(x => x.f === 2).reduce((a, m) => a + ((pbFields(m.v).find(y => y.f === 3) || {v: 0}).v), 0);
    if ((info.find(x => x.f === 1) || {}).v === M.body) body = doc.subarray(p, p + len);
    p += len;
  }
  if (!body) throw new Error('template mismatch');
  const fresh = pbFields(body).filter(x => x.f !== 3 && x.f !== 5 && x.f !== 6 && x.f !== 8).map(x => ({f: x.f, raw: x.raw}));
  fresh.push({f: 3, raw: pbBytes(3, new TextEncoder().encode(text))}, {f: 5, raw: pbBytes(5, bytesOf(pstyle))}, {f: 6, raw: pbBytes(6, bytesOf(pdata))});
  if (runs.length) fresh.push({f: 8, raw: pbBytes(8, bytesOf(runs))});
  fresh.sort((a, b) => a.f - b.f);
  const docSwap = new Map([[M.body, {b: bytesOf(fresh.map(x => x.raw)), refs: old => { const rest = old.filter(id => id !== M.bodyStyle && usedP.indexOf(id) < 0); return usedP.concat(rest.slice(0, 1), usedC, rest.slice(1)); }}]]);
  const sheetSwap = new Map(M.styles[P.format].map(s => [s.id, {b: Uint8Array.from(atob(s.b), ch => ch.charCodeAt(0)), refs: () => s.refs}]));
  const parts = {'Index/Document.iwa': iwaPack(iwaSwap(doc, docSwap)), 'Index/DocumentStylesheet.iwa': iwaPack(iwaSwap(tpl.files.get('DocumentStylesheet.raw'), sheetSwap))};
  return zipOf(M.order.map(name => [name, parts[name] || tpl.files.get(name)]), true);
}
