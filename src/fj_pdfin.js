/* Tables for reading the text of PDF fonts that carry no Unicode map. Generated; ASCII only. */
const PDF_MAC = '\u00c4\u00c5\u00c7\u00c9\u00d1\u00d6\u00dc\u00e1\u00e0\u00e2\u00e4\u00e3\u00e5\u00e7\u00e9\u00e8\u00ea\u00eb\u00ed\u00ec\u00ee\u00ef\u00f1\u00f3\u00f2\u00f4\u00f6\u00f5\u00fa\u00f9\u00fb\u00fc\u2020\u00b0\u00a2\u00a3\u00a7\u2022\u00b6\u00df\u00ae\u00a9\u2122\u00b4\u00a8\u2260\u00c6\u00d8\u221e\u00b1\u2264\u2265\u00a5\u00b5\u2202\u2211\u220f\u03c0\u222b\u00aa\u00ba\u03a9\u00e6\u00f8\u00bf\u00a1\u00ac\u221a\u0192\u2248\u2206\u00ab\u00bb\u2026\u00a0\u00c0\u00c3\u00d5\u0152\u0153\u2013\u2014\u201c\u201d\u2018\u2019\u00f7\u25ca\u00ff\u0178\u2044\u20ac\u2039\u203a\ufb01\ufb02\u2021\u00b7\u201a\u201e\u2030\u00c2\u00ca\u00c1\u00cb\u00c8\u00cd\u00ce\u00cf\u00cc\u00d3\u00d4\uf8ff\u00d2\u00da\u00db\u00d9\u0131\u02c6\u02dc\u00af\u02d8\u02d9\u02da\u00b8\u02dd\u02db\u02c7';
const PDF_STD = {39: '\u2019', 96: '\u2018', 161: '\u00a1', 162: '\u00a2', 163: '\u00a3', 164: '/', 165: '\u00a5', 166: '\u0192', 167: '\u00a7', 168: '\u00a4', 169: '\u0027', 170: '\u201c', 171: '\u00ab', 172: '\u2039', 173: '\u203a', 174: 'fi', 175: 'fl', 177: '\u2013', 178: '\u2020', 179: '\u2021', 180: '\u00b7', 182: '\u00b6', 183: '\u2022', 184: '\u201a', 185: '\u201e', 186: '\u201d', 187: '\u00bb', 188: '\u2026', 189: '\u2030', 191: '\u00bf', 208: '\u2014', 225: '\u00c6', 233: '\u00d8', 234: '\u0152', 241: '\u00e6', 249: '\u00f8', 250: '\u0153', 251: '\u00df'};
const PDF_GLYPH = {space: ' ', exclam: '!', quotedbl: '"', numbersign: '#', dollar: '$', percent: '%', ampersand: '&', quotesingle: '\u0027', parenleft: '(', parenright: ')', asterisk: '*', plus: '+', comma: ',', hyphen: '-', minus: '-', period: '.', slash: '/', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', colon: ':', semicolon: ';', less: '<', equal: '=', greater: '>', question: '?', at: '@', bracketleft: '[', backslash: '\u005c', bracketright: ']', asciicircum: '^', underscore: '_', grave: '`', braceleft: '{', bar: '|', braceright: '}', asciitilde: '~', quoteleft: '\u2018', quoteright: '\u2019', quotedblleft: '\u201c', quotedblright: '\u201d', quotesinglbase: '\u201a', quotedblbase: '\u201e', endash: '\u2013', emdash: '\u2014', ellipsis: '\u2026', bullet: '\u2022', fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', exclamdown: '\u00a1', questiondown: '\u00bf', guillemotleft: '\u00ab', guillemotright: '\u00bb', guilsinglleft: '\u2039', guilsinglright: '\u203a', degree: '\u00b0', copyright: '\u00a9', registered: '\u00ae', trademark: '\u2122', section: '\u00a7', paragraph: '\u00b6', germandbls: '\u00df', ae: '\u00e6', AE: '\u00c6', oe: '\u0153', OE: '\u0152', oslash: '\u00f8', Oslash: '\u00d8', cent: '\u00a2', sterling: '\u00a3', yen: '\u00a5', Euro: '\u20ac', nbspace: ' ', nonbreakingspace: ' ', periodcentered: '\u00b7', dagger: '\u2020', daggerdbl: '\u2021', multiply: '\u00d7', divide: '\u00f7', onehalf: '\u00bd', onequarter: '\u00bc', threequarters: '\u00be', florin: '\u0192', dotlessi: '\u0131', eth: '\u00f0', Eth: '\u00d0', thorn: '\u00fe', Thorn: '\u00de', plusminus: '\u00b1', mu: '\u00b5', fraction: '/', sfthyphen: '', softhyphen: '', lslash: '\u0142', Lslash: '\u0141', acute: '\u00b4', dieresis: '\u00a8', cedilla: '\u00b8', circumflex: '\u02c6', tilde: '\u02dc', macron: '\u00af', logicalnot: '\u00ac', brokenbar: '\u00a6', currency: '\u00a4', ordfeminine: '\u00aa', ordmasculine: '\u00ba', onesuperior: '\u00b9', twosuperior: '\u00b2', threesuperior: '\u00b3', perthousand: '\u2030'};
/* ---------- Open a PDF: find its objects, unpack the page streams, and read the text along with where it sits on the page ---------- */
class PName { constructor(v) { this.v = v; } }
class PRef { constructor(n) { this.n = n; } }
class PStr { constructor(b) { this.b = b; } }          // a PDF string, one byte per character
class POp { constructor(v) { this.v = v; } }
const pdfDict = v => !!v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof PName) && !(v instanceof PRef) && !(v instanceof PStr) && !(v instanceof POp);
const pdfName = v => (v instanceof PName ? v.v : '');
const PDF_WS = '\x00\t\n\f\r ', PDF_END = PDF_WS + '()<>[]{}/%';
const PDF_REF = /[\x00\t\n\f\r ]+(\d+)[\x00\t\n\f\r ]+R(?![^\x00\t\n\f\r ()<>\[\]{}\/%])/y;
function latin1(u) { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return s; }

/* Reads PDF syntax from a string that holds one byte per character. */
function pdfReader(s, p) {
  const n = s.length;
  const skip = () => { for (;;) { const c = s[p]; if (c === '%') { while (p < n && s[p] !== '\n' && s[p] !== '\r') p++; } else if (p < n && PDF_WS.indexOf(c) >= 0) p++; else break; } };
  const word = () => { const a = p; while (p < n && PDF_END.indexOf(s[p]) < 0) p++; return s.slice(a, p); };
  function value() {
    skip();
    if (p >= n) return undefined;
    const c = s[p];
    if (c === '<' && s[p + 1] === '<') {
      p += 2; const d = Object.create(null);
      for (;;) {
        skip();
        if (p >= n) break;
        if (s[p] === '>' && s[p + 1] === '>') { p += 2; break; }
        const k = value();
        if (!(k instanceof PName)) { if (k === undefined && p < n) p++; continue; }
        skip();
        if (s[p] === '>' && s[p + 1] === '>') { p += 2; break; }
        d[k.v] = value();
      }
      return d;
    }
    if (c === '[') {
      p++; const a = [];
      for (;;) { skip(); if (p >= n) break; if (s[p] === ']') { p++; break; } const v = value(); if (v === undefined) { p++; continue; } a.push(v); }
      return a;
    }
    if (c === '/') { p++; return new PName(word().replace(/#([0-9a-fA-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16)))); }
    if (c === '(') {
      p++; let out = '', depth = 1;
      while (p < n) {
        const ch = s[p++];
        if (ch === '\\') {
          const e = s[p++];
          if (e === 'n') out += '\n'; else if (e === 'r') out += '\r'; else if (e === 't') out += '\t'; else if (e === 'b') out += '\b'; else if (e === 'f') out += '\f';
          else if (e >= '0' && e <= '7') { let o = e; while (o.length < 3 && s[p] >= '0' && s[p] <= '7') o += s[p++]; out += String.fromCharCode(parseInt(o, 8) & 255); }
          else if (e === '\r') { if (s[p] === '\n') p++; }
          else if (e !== '\n' && e !== undefined) out += e;
        } else if (ch === '(') { depth++; out += ch; }
        else if (ch === ')') { if (--depth === 0) break; out += ch; }
        else out += ch;
      }
      return new PStr(out);
    }
    if (c === '<') {
      p++; let h = '';
      while (p < n && s[p] !== '>') { const k = s[p++]; if ((k >= '0' && k <= '9') || (k >= 'a' && k <= 'f') || (k >= 'A' && k <= 'F')) h += k; }
      p++; if (h.length % 2) h += '0';
      let out = ''; for (let i = 0; i < h.length; i += 2) out += String.fromCharCode(parseInt(h.substr(i, 2), 16));
      return new PStr(out);
    }
    const w = word();
    if (!w) return undefined;                          // a stray bracket: the caller steps over it
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w)) {
      if (/^\d+$/.test(w)) { PDF_REF.lastIndex = p; if (PDF_REF.test(s)) { p = PDF_REF.lastIndex; return new PRef(+w); } }
      return parseFloat(w);
    }
    if (w === 'true') return true; if (w === 'false') return false; if (w === 'null') return null;
    return new POp(w);
  }
  return {value, pos: () => p, seek: q => { p = q; }};
}

async function inflateZ(u8) {
  const rd = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), parts = []; let n = 0;
  try { for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; } }
  catch (e) { if (!n) throw e; }                       // a stream with a damaged tail still gives up what came before it
  const out = new Uint8Array(n); let o = 0;
  for (const c of parts) { out.set(c, o); o += c.length; }
  return out;
}
function ascii85(d) {
  const out = []; let acc = 0, k = 0;
  const flush = keep => { const b = [Math.floor(acc / 16777216) % 256, Math.floor(acc / 65536) % 256, Math.floor(acc / 256) % 256, acc % 256]; for (let i = 0; i < keep; i++) out.push(b[i]); acc = 0; k = 0; };
  for (let i = 0; i < d.length; i++) {
    const c = d[i];
    if (c === 126) break;
    if (c <= 32) continue;
    if (c === 122 && !k) { out.push(0, 0, 0, 0); continue; }
    acc = acc * 85 + (c - 33);
    if (++k === 5) flush(4);
  }
  if (k > 1) { const keep = k - 1; for (let j = k; j < 5; j++) acc = acc * 85 + 84; flush(keep); }
  return Uint8Array.from(out);
}
function asciiHex(d) {
  const out = []; let h = '';
  for (let i = 0; i < d.length && d[i] !== 62; i++) { const c = String.fromCharCode(d[i]); if (/[0-9a-fA-F]/.test(c)) { h += c; if (h.length === 2) { out.push(parseInt(h, 16)); h = ''; } } }
  if (h) out.push(parseInt(h + '0', 16));
  return Uint8Array.from(out);
}
async function pdfStream(pdf, o) {
  let d = pdf.u.subarray(o.st[0], o.st[1]);
  const fl = pdf.R(o.v.Filter), list = fl === undefined || fl === null ? [] : Array.isArray(fl) ? fl.map(pdf.R) : [fl];
  for (const f of list) {
    const nm = pdfName(f);
    if (nm === 'FlateDecode' || nm === 'Fl') d = await inflateZ(d);
    else if (nm === 'ASCII85Decode' || nm === 'A85') d = ascii85(d);
    else if (nm === 'ASCIIHexDecode' || nm === 'AHx') d = asciiHex(d);
    else throw new Error('filter ' + nm);
  }
  return d;
}

/* Every "n g obj" in the file, last one winning, plus the objects packed inside object streams. */
async function pdfOpen(u) {
  const S = latin1(u);
  if (S.lastIndexOf('%PDF-', 1024) < 0) throw userErr('That file is not a PDF CueMark can read.');
  const objs = new Map(), packs = [], re = /(\d+)[\x00\t\n\f\r ]+(\d+)[\x00\t\n\f\r ]+obj(?![A-Za-z])/g, head = /[\x00\t\n\f\r ]*stream(\r\n|\n|\r)/y;
  const pdf = {u, objs, fonts: new Map()};
  pdf.R = v => { for (let i = 0; i < 20 && v instanceof PRef; i++) { const o = objs.get(v.n); v = o ? o.v : undefined; } return v; };
  let m, ord = 0;
  while ((m = re.exec(S))) {
    const rd = pdfReader(S, re.lastIndex), v = rd.value(), o = {v, st: null, ord: ord++};
    let p = rd.pos();
    head.lastIndex = p;
    if (pdfDict(v) && head.test(S)) {
      const a = head.lastIndex, len = typeof v.Length === 'number' ? v.Length : -1; let b;
      if (len >= 0 && /^[\r\n]{0,2}endstream/.test(S.substr(a + len, 12))) b = a + len;
      else { b = S.indexOf('endstream', a); if (b < 0) b = S.length; if (S[b - 1] === '\n') b--; if (S[b - 1] === '\r') b--; }
      o.st = [a, b]; p = b;
      if (pdfName(v.Type) === 'ObjStm') packs.push(o);
    }
    objs.set(+m[1], o);
    re.lastIndex = Math.max(p, re.lastIndex);
  }
  for (const o of packs) {
    let t; try { t = latin1(await pdfStream(pdf, o)); } catch (e) { continue; }
    const first = pdf.R(o.v.First) | 0, count = pdf.R(o.v.N) | 0, hd = pdfReader(t, 0), pairs = [];
    for (let i = 0; i < count; i++) { const a = hd.value(), b = hd.value(); if (typeof a !== 'number' || typeof b !== 'number') break; pairs.push([a, b]); }
    for (const [id, off] of pairs) { const ex = objs.get(id); if (!ex || ex.ord <= o.ord) objs.set(id, {v: pdfReader(t, first + off).value(), st: null, ord: o.ord}); }
  }
  let locked = /trailer[\s\S]{0,400}?\/Encrypt\b/.test(S);
  objs.forEach(o => { if (pdfDict(o.v) && pdfName(o.v.Type) === 'XRef' && o.v.Encrypt !== undefined) locked = true; });
  if (locked) throw userErr('That PDF is locked with a password or print restrictions, so its text cannot be read here. Export an unlocked copy, or open the Word or text version.');
  /* the pages, in reading order, each with the resources and page box it inherits */
  const pages = [], seen = new Set(), R = pdf.R;
  const leaf = (nd, inh) => { const box = R(nd.CropBox) || R(inh.MediaBox); pages.push({res: R(inh.Resources), box: Array.isArray(box) && box.length === 4 ? box.map(R) : [0, 0, 612, 792], contents: nd.Contents}); };
  const walk = (ref, inh, depth) => {
    const nd = R(ref);
    if (!pdfDict(nd) || depth > 60) return;
    if (ref instanceof PRef) { if (seen.has(ref.n)) return; seen.add(ref.n); }
    const cur = {Resources: nd.Resources !== undefined ? nd.Resources : inh.Resources, MediaBox: nd.MediaBox !== undefined ? nd.MediaBox : inh.MediaBox};
    const kids = R(nd.Kids);
    if (Array.isArray(kids)) kids.forEach(k => walk(k, cur, depth + 1)); else leaf(nd, cur);
  };
  let root = null;
  objs.forEach(o => { if (pdfDict(o.v) && pdfName(o.v.Type) === 'Catalog' && (!root || o.ord > root.ord)) root = o; });
  if (root) walk(root.v.Pages, {}, 0);
  if (!pages.length) Array.from(objs.values()).sort((a, b) => a.ord - b.ord).forEach(o => { if (pdfDict(o.v) && pdfName(o.v.Type) === 'Page') leaf(o.v, {Resources: o.v.Resources, MediaBox: o.v.MediaBox}); });
  pdf.pages = pages;
  return pdf;
}

/* ---- fonts: what each character code means, and how wide it is ---- */
function pdfGlyph(name) {
  name = name.replace(/\..*$/, '');
  if (name.length === 1) return name;
  if (PDF_GLYPH[name] !== undefined) return PDF_GLYPH[name];
  let m = name.match(/^uni([0-9A-Fa-f]{4})/) || name.match(/^u([0-9A-Fa-f]{4,6})$/);
  if (m) return String.fromCodePoint(parseInt(m[1], 16));
  m = name.match(/^([A-Za-z])(acute|grave|circumflex|dieresis|tilde|caron|cedilla|ring|macron)$/);
  if (m) return (m[1] + {acute: '\u0301', grave: '\u0300', circumflex: '\u0302', dieresis: '\u0308', tilde: '\u0303', caron: '\u030c', cedilla: '\u0327', ring: '\u030a', macron: '\u0304'}[m[2]]).normalize('NFC');
  return '\ufffd';
}
function pdfCMap(t) {
  const map = new Map(), hex = h => parseInt(h.replace(/\s/g, ''), 16);
  const uni = h => { h = h.replace(/\s/g, ''); if (h.length < 4) return h ? String.fromCharCode(parseInt(h, 16)) : ''; let s = ''; for (let i = 0; i + 4 <= h.length; i += 4) s += String.fromCharCode(parseInt(h.substr(i, 4), 16)); return s; };
  t.replace(/beginbfchar([\s\S]*?)endbfchar/g, (all, body) => { body.replace(/<([0-9a-fA-F\s]+)>\s*<([0-9a-fA-F\s]*)>/g, (x, a, b) => { map.set(hex(a), uni(b)); return ''; }); return ''; });
  t.replace(/beginbfrange([\s\S]*?)endbfrange/g, (all, body) => {
    const re = /<([0-9a-fA-F\s]+)>\s*<([0-9a-fA-F\s]+)>\s*(?:<([0-9a-fA-F\s]*)>|\[([^\]]*)\])/g; let k;
    while ((k = re.exec(body))) {
      const lo = hex(k[1]), hi = Math.min(hex(k[2]), lo + 65535);
      if (k[3] !== undefined) { const b = uni(k[3]); if (b) for (let c = lo; c <= hi; c++) map.set(c, b.slice(0, -1) + String.fromCharCode(b.charCodeAt(b.length - 1) + (c - lo))); }
      else (k[4].match(/<[0-9a-fA-F\s]*>/g) || []).forEach((h, i) => map.set(lo + i, uni(h.slice(1, -1))));
    }
    return '';
  });
  return map;
}
const CP1252_BACK = {}; for (const k in CP1252) CP1252_BACK[CP1252[k]] = String.fromCharCode(+k);
async function pdfFont(pdf, ref) {
  const key = ref instanceof PRef ? ref.n : null;
  if (key !== null && pdf.fonts.has(key)) return pdf.fonts.get(key);
  const R = pdf.R, fd = R(ref) || {}, sub = pdfName(R(fd.Subtype)), base = pdfName(R(fd.BaseFont)).replace(/^[A-Z]{6}\+/, '');
  const f = {two: sub === 'Type0', map: null, enc: null, widths: null, dw: 500, ws: 1, ucs: false, mono: /courier|mono|typewriter|prestige|consolas|menlo/i.test(base), style: (/bold|black|heavy/i.test(base) ? 1 : 0) | (/ital|obli/i.test(base) ? 2 : 0)};
  const tu = fd.ToUnicode instanceof PRef ? pdf.objs.get(fd.ToUnicode.n) : null;
  if (tu && tu.st) try { const cm = pdfCMap(latin1(await pdfStream(pdf, tu))); if (cm.size) f.map = cm; } catch (e) { /* read it by its encoding instead */ }
  if (f.two) {
    const dfs = R(fd.DescendantFonts), df = R(Array.isArray(dfs) ? dfs[0] : dfs) || {}, W = R(df.W), dw = R(df.DW);
    f.dw = typeof dw === 'number' ? dw : 1000; f.widths = new Map();
    if (Array.isArray(W)) for (let i = 0; i + 1 < W.length;) {
      const c = R(W[i]), nx = R(W[i + 1]);
      if (Array.isArray(nx)) { nx.forEach((w, k) => f.widths.set(c + k, R(w))); i += 2; }
      else { const w = R(W[i + 2]); for (let k = c; k <= nx && k < c + 65536; k++) f.widths.set(k, w); i += 3; }
    }
    f.ucs = /UCS2|UTF16/i.test(pdfName(R(fd.Encoding)));
  } else {
    const e = R(fd.Encoding), enc = new Array(256);
    const baseEnc = pdfName(e) || (pdfDict(e) ? pdfName(R(e.BaseEncoding)) : '') || (sub === 'TrueType' ? 'WinAnsiEncoding' : 'StandardEncoding');
    for (let c = 0; c < 256; c++) {
      let ch = String.fromCharCode(c);
      if (baseEnc === 'MacRomanEncoding') { if (c >= 128) ch = PDF_MAC[c - 128]; }
      else if (baseEnc === 'StandardEncoding') { if (PDF_STD[c] !== undefined) ch = PDF_STD[c]; else if (c >= 128) ch = CP1252_BACK[c] || ch; }
      else if (c >= 128 && c < 160) ch = CP1252_BACK[c] || '\ufffd';
      enc[c] = ch;
    }
    const diff = pdfDict(e) ? R(e.Differences) : null;
    if (Array.isArray(diff)) { let c = 0; for (const it of diff) { const v = R(it); if (typeof v === 'number') c = v; else if (v instanceof PName) { if (c < 256) enc[c] = pdfGlyph(v.v); c++; } } }
    f.enc = enc;
    const fc = R(fd.FirstChar) | 0, ws = R(fd.Widths);
    if (Array.isArray(ws)) { f.widths = new Map(); ws.forEach((w, i) => f.widths.set(fc + i, R(w))); }
    f.dw = f.mono ? 600 : 500;
    if (sub === 'Type3') { const fm = R(fd.FontMatrix); if (Array.isArray(fm) && typeof R(fm[0]) === 'number') f.ws = R(fm[0]) * 1000; }
  }
  if (key !== null) pdf.fonts.set(key, f);
  return f;
}

/* ---- the text on one page: runs of characters with their place, size and style, plus thin rules that may be underlines ---- */
const PDF_I = [1, 0, 0, 1, 0, 0];
const pdfMul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
async function pdfPage(pdf, page) {
  const R = pdf.R, runs = [], rules = [];
  const play = async (bytes, res, ctm0, depth) => {
    const s = latin1(bytes), rd = pdfReader(s, 0), stack = [], fonts = {}, fdict = R(pdfDict(res) ? res.Font : null), xdict = R(pdfDict(res) ? res.XObject : null);
    if (pdfDict(fdict)) for (const k in fdict) fonts[k] = await pdfFont(pdf, fdict[k]);
    let g = {ctm: ctm0, font: null, size: 0, tc: 0, tw: 0, th: 1, tl: 0, rise: 0}, tm = PDF_I, tlm = PDF_I, args = [], pt = null;
    const num = v => (typeof v === 'number' ? v : 0);
    const at = (x, y) => [x * g.ctm[0] + y * g.ctm[2] + g.ctm[4], x * g.ctm[1] + y * g.ctm[3] + g.ctm[5]];
    const show = b => {
      const f = g.font; if (!f || !b) return;
      let text = '', w = 0;
      for (let i = 0; i < b.length; i += f.two ? 2 : 1) {
        const code = f.two ? (b.charCodeAt(i) << 8) | (b.charCodeAt(i + 1) || 0) : b.charCodeAt(i);
        let ch = f.map ? f.map.get(code) : undefined;
        if (ch === undefined) ch = f.two ? (f.ucs ? String.fromCharCode(code) : '\ufffd') : f.enc[code];
        text += ch === undefined ? '\ufffd' : ch;
        const gw = f.widths ? f.widths.get(code) : undefined;
        w += (typeof gw === 'number' ? gw : f.dw) * f.ws / 1000 * g.size + g.tc + (code === 32 && !f.two ? g.tw : 0);
      }
      w *= g.th;
      const m = pdfMul(tm, g.ctm), sx = Math.hypot(m[0], m[1]), sy = Math.hypot(m[2], m[3]);
      if (text.trim() && Math.abs(m[1]) <= Math.abs(m[0]) * 0.3 && m[0] > 0) {
        const n = text.length, cw = (w * sx) / n, lead = n - text.trimStart().length, tail = n - text.trimEnd().length;
        runs.push({x: m[4] + g.rise * m[2] + lead * cw, y: m[5] + g.rise * m[3], w: Math.max(0, (n - lead - tail) * cw), size: Math.abs(g.size) * sy, t: text.trim(), s: f.style, mono: f.mono});
      }
      tm = pdfMul([1, 0, 0, 1, w, 0], tm);
    };
    const line = () => { tlm = pdfMul([1, 0, 0, 1, 0, -g.tl], tlm); tm = tlm; };
    for (;;) {
      const v = rd.value();
      if (v === undefined) { if (rd.pos() >= s.length) break; rd.seek(rd.pos() + 1); continue; }
      if (!(v instanceof POp)) { args.push(v); if (args.length > 40) args.shift(); continue; }
      const a = args, op = v.v; args = [];
      if (op === 'q') stack.push(Object.assign({}, g));
      else if (op === 'Q') { if (stack.length) g = stack.pop(); }
      else if (op === 'cm') { if (a.length >= 6) g.ctm = pdfMul(a.slice(-6).map(num), g.ctm); }
      else if (op === 'BT') tm = tlm = PDF_I;
      else if (op === 'Tf') { g.font = fonts[pdfName(a[0])] || null; g.size = num(a[1]); }
      else if (op === 'Tc') g.tc = num(a[0]);
      else if (op === 'Tw') g.tw = num(a[0]);
      else if (op === 'Tz') g.th = num(a[0]) / 100 || 1;
      else if (op === 'TL') g.tl = num(a[0]);
      else if (op === 'Ts') g.rise = num(a[0]);
      else if (op === 'Td' || op === 'TD') { if (op === 'TD') g.tl = -num(a[1]); tlm = pdfMul([1, 0, 0, 1, num(a[0]), num(a[1])], tlm); tm = tlm; }
      else if (op === 'Tm') { if (a.length >= 6) tm = tlm = a.slice(-6).map(num); }
      else if (op === 'T*') line();
      else if (op === 'Tj') { if (a[0] instanceof PStr) show(a[0].b); }
      else if (op === "'") { line(); if (a[0] instanceof PStr) show(a[0].b); }
      else if (op === '"') { g.tw = num(a[0]); g.tc = num(a[1]); line(); if (a[2] instanceof PStr) show(a[2].b); }
      else if (op === 'TJ') { if (Array.isArray(a[0])) for (const el of a[0]) { if (el instanceof PStr) show(el.b); else if (typeof el === 'number') tm = pdfMul([1, 0, 0, 1, -el / 1000 * g.size * g.th, 0], tm); } }
      else if (op === 'm') pt = at(num(a[0]), num(a[1]));
      else if (op === 'l') { const q = at(num(a[0]), num(a[1])); if (pt && Math.abs(q[1] - pt[1]) < 0.6 && Math.abs(q[0] - pt[0]) > 3) rules.push({x0: Math.min(pt[0], q[0]), x1: Math.max(pt[0], q[0]), y: pt[1]}); pt = q; }
      else if (op === 're') { const p0 = at(num(a[0]), num(a[1])), p1 = at(num(a[0]) + num(a[2]), num(a[1]) + num(a[3])); if (Math.abs(p1[1] - p0[1]) < 1.6 && Math.abs(p1[0] - p0[0]) > 3) rules.push({x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]), y: (p0[1] + p1[1]) / 2}); }
      else if (op === 'BI') { const k = s.indexOf('ID', rd.pos()), e = /[\x00\t\n\f\r ]EI(?=[\x00\t\n\f\r \/]|$)/g; e.lastIndex = k < 0 ? rd.pos() : k; const hit = e.exec(s); rd.seek(hit ? e.lastIndex : s.length); }
      else if (op === 'Do' && depth < 8 && pdfDict(xdict)) {
        const xr = xdict[pdfName(a[0])], xo = xr instanceof PRef ? pdf.objs.get(xr.n) : null;
        if (xo && xo.st && pdfName(R(xo.v.Subtype)) === 'Form') {
          const mx = R(xo.v.Matrix), sub = R(xo.v.Resources);
          try { await play(await pdfStream(pdf, xo), pdfDict(sub) ? sub : res, pdfMul(Array.isArray(mx) && mx.length === 6 ? mx.map(x => num(R(x))) : PDF_I, g.ctm), depth + 1); } catch (e) { /* skip a form that cannot be unpacked */ }
        }
      }
    }
  };
  const list = R(page.contents), parts = [];
  for (const c of Array.isArray(list) ? list : [page.contents]) { const o = c instanceof PRef ? pdf.objs.get(c.n) : null; if (o && o.st) { parts.push(await pdfStream(pdf, o)); parts.push(Uint8Array.of(10)); } }
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0;
  for (const p of parts) { all.set(p, o); o += p.length; }
  await play(all, page.res, PDF_I, 0);
  const x0 = page.box[0], y0 = page.box[1];
  for (const r of runs) { r.x -= x0; r.y -= y0; }
  for (const r of rules) { r.x0 -= x0; r.x1 -= x0; r.y -= y0; }
  return {w: page.box[2] - page.box[0], h: page.box[3] - page.box[1], runs, rules};
}

/* ---- from placed text to paragraphs: lines, then page furniture out, then wrapped lines joined ---- */
function pdfLinesOf(pg) {
  const tidy = {'\ufb00': 'ff', '\ufb01': 'fi', '\ufb02': 'fl', '\ufb03': 'ffi', '\ufb04': 'ffl', '\u00a0': ' ', '\u00ad': ''};
  for (const r of pg.runs) { if (pg.rules.some(u => u.y < r.y - r.size * 0.02 && u.y > r.y - r.size * 0.3 && u.x0 <= r.x + r.w * 0.15 && u.x1 >= r.x + r.w * 0.85)) r.s |= 4; }
  const rs = pg.runs.slice().sort((a, b) => (b.y - a.y) || (a.x - b.x)), lines = [];
  for (const r of rs) { const L = lines[lines.length - 1]; if (L && Math.abs(L.y - r.y) <= Math.max(2, r.size * 0.3)) L.runs.push(r); else lines.push({y: r.y, runs: [r]}); }
  for (const L of lines) {
    L.runs.sort((a, b) => a.x - b.x);
    const mixed = new Set(L.runs.map(r => r.s)).size > 1; L.em = mixed ? 0 : L.runs[0].s;
    let text = '', end = 0, prev = null, len = 0, wsum = 0; L.hang = 0; L.wide = false;
    for (const r of L.runs) {
      const cw = r.w / r.t.length || r.size * 0.5;
      if (prev && r.t === prev.t && Math.abs(r.x - prev.x) < cw * 0.3) continue;      // the same words struck twice for a bolder look
      if (prev && /^\*+$/.test(r.t) && r.x > pg.w * 0.885) continue;                  // a revision mark out in the right margin
      let t = r.t.replace(/[\ufb00-\ufb04\u00a0\u00ad]/g, c => tidy[c]);
      if (mixed && r.s) { const mk = (r.s & 1 ? '**' : '') + (r.s & 2 ? '*' : ''); t = (r.s & 4 ? '_' : '') + mk + t + mk + (r.s & 4 ? '_' : ''); }
      if (prev) {
        const gap = r.x - end;
        if (gap > cw * 2.5) { if (!L.hang && !L.wide && /:$/.test(text)) L.hang = r.x; else L.wide = true; }   // a label with its text hanging to the right of it; any other wide gap means columns, not a sentence
        if (gap > r.size * 0.15) text += ' ';
      }
      text += t; end = r.x + r.w; prev = r; len += r.t.length; wsum += r.w;
    }
    L.x0 = L.runs[0].x; L.x1 = end; L.size = L.runs[0].size; L.cw = wsum / Math.max(1, len) || L.size * 0.5;
    L.text = text.replace(/\s+/g, ' ').replace(/\*\*\s+\*\*|(?<!\*)\*\s+\*(?!\*)|_\s+_/g, ' ').trim();
  }
  return lines.filter(L => L.text);
}
function pdfRecs(pages) {
  const all = pages.map(pdfLinesOf), gaps = [];
  all.forEach(ls => ls.forEach((L, i) => { if (i) { const d = ls[i - 1].y - L.y; if (d > L.size * 0.7 && d < L.size * 3) gaps.push(d); } }));
  gaps.sort((a, b) => a - b);
  const lead = gaps.length ? gaps[gaps.length >> 1] : 12;
  /* page furniture: page numbers, running heads and feet, (MORE) and (CONTINUED) */
  const zone = (L, pg) => L.y > pg.h - 66 || L.y < 54, norm = t => t.replace(/\d+/g, '#').toLowerCase(), seenAt = new Map();
  all.forEach((ls, pi) => ls.forEach(L => { if (zone(L, pages[pi])) { const k = norm(L.text); seenAt.set(k, (seenAt.get(k) || 0) + 1); } }));
  const often = Math.max(3, pages.length * 0.5), pageNo = /^(page\s+)?[(\-\s]*\d{1,4}[a-z]?[)\-\s]*\.?$|^[ivxlc]+-\d+-\d+$/i;
  const edge = [];                                     // the right-hand edge that lines starting at each left position reach
  const reach = x => { let e = edge.find(c => Math.abs(c.x - x) <= 3); if (!e) edge.push(e = {x, max: 0}); return e; };
  all.forEach((ls, pi) => { for (const L of ls) {
    L.junk = (zone(L, pages[pi]) && (pageNo.test(L.text) || seenAt.get(norm(L.text)) >= often)) || /^\(?(more|continued)\)?:?$|^continued:?\s*\(\d+\)$|^[_=\-.*\s]{3,}$/i.test(L.text);
    L.more = /^\(more\)$/i.test(L.text);
    if (!L.junk && !L.wide) { const e = reach(L.x0); e.max = Math.max(e.max, L.x1); }
  } });
  const body = [].concat(...all).filter(L => !L.junk), right = body.reduce((m, L) => Math.max(m, L.x1), 0);
  const tally = new Map(); body.forEach(L => { const k = Math.round(L.x0); tally.set(k, (tally.get(k) || 0) + 1); });
  const baseX = Array.from(tally.keys()).sort((a, b) => a - b).find(k => tally.get(k) >= Math.max(2, body.length * 0.05)) || 0;
  let far = 0, near = 0;
  all.forEach(ls => { const k = ls.filter(L => !L.junk); k.forEach((L, i) => { if (i) { if (k[i - 1].y - L.y > lead * 1.45) far++; else near++; } }); });
  const tight = far < (far + near) * 0.15;             // hardly a blank line anywhere: paragraphs cannot be told apart by spacing
  const weight = [0, 0, 0, 0, 0, 0, 0, 0]; body.forEach(L => L.runs.forEach(r => { weight[r.s & 7] += r.t.length; }));
  const usual = weight.indexOf(Math.max(...weight));   // the style most of the text is set in; only departures from it count as emphasis
  const recs = []; let prev = null, more = false, px = 0, lastTitle = false;
  all.forEach((ls, pi) => {
    const pg = pages[pi], kept = ls.filter(L => !L.junk), titleLike = pi === 0 && kept.length <= 16 && !kept.some(L => SCENE_RE.test(L.text) || /^fade in:?$/i.test(L.text));
    let first = true, join = false;
    if (pi && lastTitle) prev = null;                  // nothing on a title page runs on into the script
    lastTitle = titleLike;
    if (kept.length && /^(cast of characters|dramatis personae|characters|cast)$/i.test(kept[0].text)) return;   // a cast list page is not part of the script
    for (const L of ls) {
      if (L.junk) { if (L.more) more = true; continue; }
      if (first && more && /\(cont(['\u2019]?d|\.|inued)\)$/i.test(L.text) && allCaps(L.text)) { join = true; more = false; continue; }   // the speaker repeated at the top of a page: the speech just carries on
      const word = (L.text.match(/^\S+/) || [''])[0].length, rec = recs[recs.length - 1];
      const sameX = !!prev && (Math.abs(L.x0 - px) <= 3 || (prev.hang && Math.abs(L.x0 - prev.hang) <= 3) || (/^\([^)]*$/.test(rec ? rec.x : '') && Math.abs(L.x0 - px) <= L.cw + 2));
      const lim = prev ? Math.max(reach(prev.x0).max, reach(L.x0).max) : 0;
      const full = !!prev && !prev.wide && lim >= pg.w * (prev.x0 - baseX > 36 ? 0.6 : 0.75) && prev.x1 + (word + 1) * L.cw > lim + 0.6;   // the first word here would not have fit on the line above, in a column wide enough to be wrapping at all
      const down = prev && !first ? prev.y - L.y : 0, gap = !prev || (first ? !(sameX && full && !/[.!?:"\u201d)]$/.test(prev.text)) : down > lead * 1.45);
      const fresh = SCENE_RE.test(L.text) || (rec && SCENE_RE.test(rec.x) && allCaps(rec.x) && !allCaps(L.text)) ||             // a heading does not swallow the line under it
        (tight && (/^[\p{Lu}][\p{Lu}\d .'#&-]{1,28}(\s*\([^)]*\))?:\s/u.test(L.text) || (rec && allCaps(L.text) && L.text.length < 40 && !allCaps(rec.x))));   // typed without blank lines: a speaker starts a new paragraph
      if (rec && (join || (!gap && sameX && full && !fresh))) { rec.x += ' ' + L.text; rec.em &= L.em & ~usual; }
      else {
        const mid = (L.x0 + L.x1) / 2;
        recs.push({x: L.text, ind: L.x0 / 72, al: L.x1 >= right - 4 && L.x0 - baseX >= 144 ? 'r' : titleLike && L.x0 - baseX > 20 && (Math.abs(mid - pg.w / 2) <= 10 || Math.abs(mid - (baseX + right) / 2) <= 10) ? 'c' : '', st: '', gap: gap && !join, em: L.em & ~usual});
      }
      px = L.hang && !(rec && recs[recs.length - 1] === rec) ? L.hang : L.x0;
      prev = L; first = false; join = false; more = false;
    }
  });
  return recs;
}
async function pdfImport(u) {
  if (typeof DecompressionStream === 'undefined') throw userErr('This browser cannot unpack PDF files. Try a current Chrome, Edge, Safari or Firefox.');
  const pdf = await pdfOpen(u), pages = [];
  for (const p of pdf.pages.slice(0, 1200)) { try { pages.push(await pdfPage(pdf, p)); } catch (e) { pages.push({w: 612, h: 792, runs: [], rules: []}); } }
  const chars = pages.reduce((n, p) => n + p.runs.reduce((k, r) => k + r.t.length, 0), 0), bad = pages.reduce((n, p) => n + p.runs.reduce((k, r) => k + (r.t.match(/\ufffd/g) || []).length, 0), 0);
  if (chars < 20) throw userErr(pdf.pages.length ? 'That PDF holds pictures of its pages rather than text, so there is nothing to read. A PDF exported from a writing app will open.' : 'No pages were found in that PDF.');
  if (bad > chars * 0.3) throw userErr('The text in that PDF is stored in a way CueMark cannot read. Open the Word or text version of the script instead.');
  return {recs: pdfRecs(pages), title: {}};
}
