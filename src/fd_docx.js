/* ---------- Word: the script as a .docx file, with a named style for each element ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u) { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function deflateRaw(u) {
  if (typeof CompressionStream === 'undefined') return null;
  try { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { return null; }
}
/* A zip package from [name, text or bytes] pairs. plain: every part stored as it is and headers as Pages writes them, for a .pages file. */
async function zipOf(files, plain) {
  const te = new TextEncoder(), parts = [], dir = [], flag = plain ? 0 : 0x0800, by = plain ? 62 : 20; let off = 0;
  for (const [name, text] of files) {
    const nb = te.encode(name), raw = typeof text === 'string' ? te.encode(text) : text, packed = plain ? null : await deflateRaw(raw), data = packed && packed.length < raw.length ? packed : raw, method = data === raw ? 0 : 8, crc = crc32(raw);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, flag, true); h.setUint16(8, method, true); h.setUint16(12, 0x21, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, raw.length, true); h.setUint16(26, nb.length, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, by, true); c.setUint16(6, 20, true); c.setUint16(8, flag, true); c.setUint16(10, method, true); c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, raw.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
    parts.push(new Uint8Array(h.buffer), nb, data); dir.push(new Uint8Array(c.buffer), nb);
    off += 30 + nb.length + data.length;
  }
  const dlen = dir.reduce((n, p) => n + p.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, dlen, true); e.setUint32(16, off, true);
  const all = parts.concat(dir, [new Uint8Array(e.buffer)]), out = new Uint8Array(off + dlen + 22); let o = 0;
  for (const p of all) { out.set(p, o); o += p.length; }
  return out;
}

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const DOCX_NAMES = {
  film: {scene: 'Scene Heading', action: 'Action', character: 'Character', paren: 'Parenthetical', dialogue: 'Dialogue', transition: 'Transition', sub: 'Subheading', shot: 'Shot'},
  stage: {act: 'Stage Act', scene: 'Stage Scene', setting: 'Stage Setting', atrise: 'Stage At Rise', character: 'Stage Character', paren: 'Stage Parenthetical', dialogue: 'Stage Dialogue', direction: 'Stage Direction'}
};
const docxId = name => name.replace(/\s+/g, '');
async function makeDocx(withTitle, withCast) {
  const film = P.format === 'film', Fm = F[P.format], names = DOCX_NAMES[P.format], base = film ? 15 : 10, T = P.title;
  const tw = n => Math.round(n * 144);                 // tenths of an inch to twentieths of a point
  const xt = s => esc(String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ''));
  const run = (t, st) => (t ? `<w:r>${st ? '<w:rPr>' + (st & 1 ? '<w:b/>' : '') + (st & 2 ? '<w:i/>' : '') + (st & 4 ? '<w:u w:val="single"/>' : '') + '</w:rPr>' : ''}<w:t xml:space="preserve">${xt(t)}</w:t></w:r>` : '');
  const TAB = '<w:r><w:tab/></w:r>';
  const ppr = o => (o.style ? `<w:pStyle w:val="${o.style}"/>` : '') + (o.keep ? '<w:keepNext/>' : '') + (o.brk ? '<w:pageBreakBefore/>' : '') + (o.tabs || '') +
    (o.before !== undefined ? `<w:spacing w:before="${o.before}"/>` : '') + (o.ind || '') + (o.jc ? `<w:jc w:val="${o.jc}"/>` : '') + (o.sect || '');
  const ind = (left, right, hang) => `<w:ind w:left="${left}" w:right="${right || 0}"${hang ? ` w:hanging="${hang}"` : ''}/>`;
  const tabAt = (pos, kind) => `<w:tabs><w:tab w:val="${kind || 'left'}" w:pos="${pos}"/></w:tabs>`;
  const page = `<w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="${tw(base)}" w:header="720" w:footer="720" w:gutter="0"/>`;
  const ps = [];                                       // every paragraph: [its settings, its runs]
  const add = (style, inner, o) => { ps.push([Object.assign({style: docxId(style)}, o), inner]); return ps[ps.length - 1][0]; };

  /* front matter: title page and cast list, placed on the same lines as the PDF */
  if (withTitle) {
    let r = TOPROW;
    const at = (row, style, text, st, o) => { add(style, run(text, st), Object.assign({before: Math.max(0, row - r) * 240}, o)); r = Math.max(r, row) + 1; };
    const title = (clean(T.title).trim() || 'Untitled').toUpperCase(), by = plainLines(T.author, film ? 50 : 35), credit = clean(T.credit).trim();
    const contact = String(T.contact || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 8), draft = clean(T.draft).trim();
    if (film) {
      let row = 21;
      plainLines(title, 50).forEach(l => at(row++, 'Title', l));
      row += 3; if (by.length && credit) { at(row, 'Credit', credit); row += 2; }
      by.forEach(l => at(row++, 'Author', l));
      if (clean(T.based).trim()) { row += 3; plainLines(T.based, 50).forEach(l => at(row++, 'Source', l)); }
      contact.forEach((l, i) => { const last = i === contact.length - 1 && draft; add('Contact', run(l.slice(0, 40)) + (last ? TAB + run(draft) : ''), {before: Math.max(0, 60 - contact.length + i - r) * 240, tabs: last ? tabAt(tw(60), 'right') : ''}); r = Math.max(r, 60 - contact.length + i) + 1; });
      if (draft && !contact.length) at(59, 'Draft Date', draft);
    } else {
      let row = 21; at(row, 'Title', title.slice(0, 35)); row += 3;
      plainLines(T.desc, 35).forEach(l => at(row++, 'Description', l)); if (clean(T.desc).trim()) row++;
      if (by.length) { at(row, 'Credit', credit || 'by'); row += 2; }
      by.forEach(l => at(row++, 'Author', l));
      const w = contact.reduce((m, l) => Math.max(m, l.length), 0);
      contact.forEach((l, i) => at(60 - contact.length + i, 'Contact', l.slice(0, 35), 0, {ind: ind(tw(Math.max(40, 75 - w) - base))}));
    }
  }
  if (withCast && P.cast.some(c => clean(c.name).trim())) {
    const first = ps.length;
    add('Cast Heading', run('Cast of Characters'), {});
    for (const c of P.cast) { const name = clean(c.name).trim(); if (name) add('Cast List', run(name + ':') + TAB + run(clean(c.desc).trim()), {}); }
    if (!film) [['Scene', P.castMeta.scene], ['Time', P.castMeta.time]].forEach(([h, v]) => { v = clean(v).trim(); if (v) { add('Cast Heading', run(h), {before: 480}); add('Cast Note', run(v), {}); } });
    if (first) ps[first][0].brk = true;
  }
  const front = ps.length;
  if (front) ps[front - 1][0].sect = `<w:sectPr>${page}</w:sectPr>`;

  /* the script: one paragraph per element, flowing; Word or Pages breaks the pages */
  let was = '';
  for (const b of H.stack[H.i].b) {
    const d = Fm.types[b.t]; let x = clean(b.x).trim();
    if (!d || d.skip || !x) continue;
    if (d.wrap) x = x.replace(/^\(\s*/, '').replace(/\s*\)$/, '');
    if (d.caps) x = x.toUpperCase();
    const e = emph(x); let c = e.c, f = e.f;
    if (d.wrap) { c = '(' + c + ')'; if (f) { const g = new Uint8Array(c.length); g.set(f, 1); f = g; } }
    const o = add(names[b.t], (d.lab ? run(d.lab) + TAB : '') + segsOf(c, f, 0, c.length, 0).map(sg => run(sg.t, sg.s)).join(''), {});
    if (ps.length === front + 1) o.before = 0;
    else if (!film && (b.t === 'act' || b.t === 'scene') && !(b.t === 'scene' && was === 'act')) { o.brk = true; o.before = 0; }   // on stage, each act and scene starts a page
    if (d.right && /^FADE IN:?$/.test(c)) o.jc = 'left';
    was = b.t;
  }
  if (ps.length === front) add(names[Fm.base] || 'Normal', '', {});
  const body = ps.map(([o, inner]) => `<w:p><w:pPr>${ppr(o)}</w:pPr>${inner}</w:p>`).join('');
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const doc = `${XML}<w:document ${NS}><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="rId2"/>${page}<w:pgNumType w:start="1"/><w:titlePg/></w:sectPr></w:body></w:document>`;

  /* styles: the same columns as the page layout */
  const style = (name, pPr, rPr, next) => `<w:style w:type="paragraph" w:styleId="${docxId(name)}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/>${next ? `<w:next w:val="${docxId(next)}"/>` : ''}<w:qFormat/>${pPr ? '<w:pPr>' + pPr + '</w:pPr>' : ''}${rPr ? '<w:rPr>' + rPr + '</w:rPr>' : ''}</w:style>`;
  let styles = '';
  for (const t of Fm.order) {
    const d = Fm.types[t]; if (d.skip) continue;
    const left = tw(d.col - base), right = Math.max(0, tw(75 - d.col - d.w)), lcol = d.lcol || (d.col === 40 ? 10 : d.col);
    styles += style(names[t], ppr({keep: d.ix === 'scene' || d.ix === 'group' || t === 'character' || t === 'paren' || d.keep, tabs: d.lab ? tabAt(left) : '', before: d.before * 240, ind: d.right ? '' : ind(left, right, d.lab ? tw(d.col - lcol) : 0), jc: d.right ? 'right' : ''}), d.u ? '<w:u w:val="single"/>' : '', names[d.enter]);
  }
  const mid = film ? {jc: 'center'} : {ind: ind(tw(40 - base))}, castLeft = tw(40 - base);
  styles += style('Title', ppr(mid), film ? '<w:b/>' : '<w:u w:val="single"/>') + style('Credit', ppr(mid)) + style('Author', ppr(mid)) + style('Source', ppr(mid)) + style('Description', ppr(mid)) + style('Contact', '') + style('Draft Date', ppr({jc: 'right'})) +
    style('Cast Heading', ppr({ind: film ? '' : ind(tw(15 - base)), jc: 'center'}), '<w:u w:val="single"/>') + style('Cast List', ppr({tabs: tabAt(castLeft), before: 240, ind: ind(castLeft, 0, tw(25))})) + style('Cast Note', ppr({before: 240, ind: ind(tw(15 - base))}));
  const font = '<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:eastAsia="Courier New" w:cs="Courier New"/>';
  const stylesXml = `${XML}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr>${font}<w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="exact"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${styles}</w:styles>`;
  const header = `${XML}<w:hdr ${NS}><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>2</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r><w:r><w:t>.</w:t></w:r></w:p></w:hdr>`;
  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PKG = 'http://schemas.openxmlformats.org/package/2006';
  return zipOf([
    ['[Content_Types].xml', `${XML}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${DOCX_MIME}.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ['_rels/.rels', `${XML}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="${PKG}/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ['word/document.xml', doc],
    ['word/_rels/document.xml.rels', `${XML}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${REL}/header" Target="header1.xml"/></Relationships>`],
    ['word/styles.xml', stylesXml],
    ['word/header1.xml', header],
    ['docProps/core.xml', `${XML}<cp:coreProperties xmlns:cp="${PKG}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xt(clean(T.title).trim() || 'Untitled')}</dc:title><dc:creator>${xt(clean(T.author).trim())}</dc:creator></cp:coreProperties>`]
  ]);
}
