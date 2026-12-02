#!/usr/bin/env python3
"""Bake the Pages template that CueMark writes .pages files from.

Input:  tools/pagesSample.pages, a blank document saved from Pages (the owner's sample).
Output: src/fp_pages_tpl.js, one base64 constant holding a zip of:
          m.json                  what the app needs to know: object ids, the redefined styles per format
          Document.raw            Index/Document.iwa unpacked (the app swaps the body text in, then packs it again)
          DocumentStylesheet.raw  Index/DocumentStylesheet.iwa unpacked (the app swaps ten paragraph styles in)
          everything else         copied from the sample (previews replaced by plain white ones)

Nothing is added to the document's object graph. Ten of the sample's own named paragraph styles are renamed and
given screenplay or stage-play settings (Courier 12, exact 12 pt lines, the script columns), which is the same
state a person reaches in Pages by editing and renaming styles.

Needs: pip install keynote-parser python-snappy pillow.   Run: python3 tools/bake_pages_template.py
"""
import base64, io, json, os, struct, zipfile
import snappy
from PIL import Image
from keynote_parser.versions.v14_5.generated import TSWPArchives_pb2 as T

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, 'pagesSample.pages'), os.path.join(HERE, '..', 'src', 'fp_pages_tpl.js')

# ---- the archive format: chunks of [0x00, 3-byte length] + snappy; inside, [varint length][ArchiveInfo][payloads] ----
def varint(b, p):
    n = s = 0
    while True:
        c = b[p]; p += 1; n |= (c & 127) << s; s += 7
        if c < 128: return n, p
def enc(n):
    out = bytearray()
    while True:
        c = n & 127; n >>= 7
        out.append(c | 128 if n else c)
        if not n: return bytes(out)
def fields(b):
    out = []; p = 0
    while p < len(b):
        s = p; key, p = varint(b, p); num, wt = key >> 3, key & 7
        if wt == 0: v, p = varint(b, p)
        elif wt == 1: v = b[p:p + 8]; p += 8
        elif wt == 2: n, p = varint(b, p); v = b[p:p + n]; p += n
        elif wt == 5: v = b[p:p + 4]; p += 4
        else: raise ValueError('wire type %d' % wt)
        out.append((num, wt, v, b[s:p]))
    return out
def unsnap(data):
    out = bytearray(); p = 0
    while p < len(data):
        assert data[p] == 0
        n = data[p + 1] | data[p + 2] << 8 | data[p + 3] << 16; p += 4
        out += snappy.uncompress(bytes(data[p:p + n])); p += n
    return bytes(out)
def resnap(raw):
    out = bytearray()
    for i in range(0, len(raw), 65536):
        c = snappy.compress(raw[i:i + 65536]); out += b'\x00' + struct.pack('<I', len(c))[:3] + c
    return bytes(out)
def archives(raw):
    out = []; p = 0
    while p < len(raw):
        n, p = varint(raw, p); info = raw[p:p + n]; p += n; ident = None; msgs = []
        for num, wt, v, _ in fields(info):
            if num == 1: ident = v
            elif num == 2:
                length = next((f[2] for f in fields(v) if f[0] == 3), 0)
                msgs.append({'mi': v, 'payload': raw[p:p + length], 'type': next(f[2] for f in fields(v) if f[0] == 1)}); p += length
        out.append({'id': ident, 'info': info, 'msgs': msgs})
    return out
def refs_of(mi):
    b = next((f[2] for f in fields(mi) if f[0] == 5), b''); out = []; p = 0
    while p < len(b): v, p = varint(b, p); out.append(v)
    return out

z = zipfile.ZipFile(SRC)
order = [i.filename for i in z.infolist()]
assert all(i.compress_type == 0 for i in z.infolist()), 'the sample is expected to hold its parts uncompressed'
doc_raw, ss_raw = unsnap(z.read('Index/Document.iwa')), unsnap(z.read('Index/DocumentStylesheet.iwa'))
doc, ss = archives(doc_raw), {a['id']: a for a in archives(ss_raw)}

# ---- find the objects by what they are, so a different blank sample still works ----
bodies = [a for a in doc if a['msgs'][0]['type'] == 2001 and not any(f[0] == 1 and f[2] != 0 for f in fields(a['msgs'][0]['payload']))]
assert len(bodies) == 1, 'expected one body text'
body = bodies[0]
by_name = {}
for a in ss.values():
    if a['msgs'][0]['type'] in (2021, 2022):
        m = (T.ParagraphStyleArchive if a['msgs'][0]['type'] == 2022 else T.CharacterStyleArchive).FromString(a['msgs'][0]['payload'])
        if m.super.name: by_name[(a['msgs'][0]['type'], m.super.name)] = a['id']
P = lambda name: by_name[(2022, name)]
C = lambda name: by_name[(2021, name)]
body_style = refs_of(body['msgs'][0]['mi'])[0]
assert body_style == P('Body'), 'the body text is expected to start in the Body style'

# ---- the styles: columns are tenths of an inch from the left edge of the page; the page margin sits at column 10 ----
pt = lambda col: round((col - 10) * 7.2, 2)
SLOTS = ['Body', 'Heading', 'Heading 2', 'Heading 3', 'Heading Red', 'Caption', 'Label', 'Title', 'Subtitle', 'Label Dark']
FILM = {   # element -> (slot, name, settings)
    'action':     ('Body',        'Action',        dict(left=pt(15), before=12)),
    'scene':      ('Heading',     'Scene Heading', dict(left=pt(15), before=24, keep=True, next='action')),
    'character':  ('Heading 2',   'Character',     dict(left=pt(37), before=12, keep=True, next='dialogue')),
    'paren':      ('Heading 3',   'Parenthetical', dict(left=pt(31), right=round((75 - 31 - 24) * 7.2, 2), keep=True, next='dialogue')),
    'dialogue':   ('Heading Red', 'Dialogue',      dict(left=pt(25), right=round((75 - 25 - 35) * 7.2, 2), next='action')),
    'transition': ('Caption',     'Transition',    dict(left=pt(15), before=12, align='right', next='scene')),
    'sub':        ('Label',       'Subheading',    dict(left=pt(15), before=12, keep=True, next='action')),
    'title':      ('Title',       'Title',         dict(left=pt(15), align='center', bold=True, next='titlepage')),
    'titlepage':  ('Subtitle',    'Title Page',    dict(left=pt(15), align='center')),
    'front':      ('Label Dark',  'Front Matter',  dict(left=pt(15))),
}
STAGE = {
    'dialogue':   ('Body',        'Stage Dialogue',      dict(left=0)),
    'act':        ('Heading',     'Stage Act',           dict(left=pt(40), before=12, keep=True, underline=True, next='scene')),
    'scene':      ('Heading 2',   'Stage Scene',         dict(left=pt(40), before=12, keep=True, underline=True, next='setting')),
    'setting':    ('Heading 3',   'Stage Setting',       dict(first=0, left=pt(40), before=12, tab=pt(40), next='dialogue')),
    'character':  ('Heading Red', 'Stage Character',     dict(left=pt(40), before=12, keep=True, next='dialogue')),
    'paren':      ('Caption',     'Stage Parenthetical', dict(left=pt(35), keep=True, next='dialogue')),
    'direction':  ('Label',       'Stage Direction',     dict(left=pt(35), before=12, next='dialogue')),
    'title':      ('Title',       'Title',               dict(left=pt(40), underline=True, next='titlepage')),
    'titlepage':  ('Subtitle',    'Title Page',          dict(left=pt(40))),
    'front':      ('Label Dark',  'Front Matter',        dict(left=0)),
}
base = T.ParagraphStyleArchive.FromString(ss[P('Body')]['msgs'][0]['payload'])
list_style = base.para_properties.list_style.identifier
def restyle(spec):
    out = []
    for key, (slot, name, o) in spec.items():
        a = ss[P(slot)]; m = T.ParagraphStyleArchive.FromString(a['msgs'][0]['payload'])
        assert m.SerializeToString() == a['msgs'][0]['payload'], 'this style does not survive a read and write unchanged'
        m.super.name = name
        m.char_properties.CopyFrom(base.char_properties); m.para_properties.CopyFrom(base.para_properties)
        c, p = m.char_properties, m.para_properties
        c.font_name = 'Courier-Bold' if o.get('bold') else 'Courier'; c.font_size = 12.0; c.bold = bool(o.get('bold')); c.italic = False
        c.underline = T.CharacterStylePropertiesArchive.kSingleUnderline if o.get('underline') else T.CharacterStylePropertiesArchive.kNoUnderline
        p.alignment = {'right': 1, 'center': 2}.get(o.get('align'), base.para_properties.alignment)
        p.left_indent = o.get('left', 0.0); p.first_line_indent = o.get('first', o.get('left', 0.0)); p.right_indent = o.get('right', 0.0)
        p.space_before = o.get('before', 0.0); p.space_after = 0.0
        p.keep_with_next = bool(o.get('keep')); p.keep_lines_together = False; p.hyphenate = False; p.page_break_before = False
        p.line_spacing.mode = T.LineSpacingArchive.kExactLineSpacing; p.line_spacing.amount = 12.0
        p.ClearField('tabs'); p.tabs.SetInParent()
        if 'tab' in o: t = p.tabs.tabs.add(); t.position = o['tab']; t.alignment = T.TabArchive.kTabAlignmentLeft
        p.ClearField('following_style'); p.ClearField('following_style_null')
        refs = [list_style]
        if o.get('next'): p.following_style.identifier = P(spec[o['next']][0]); refs = [p.following_style.identifier, list_style]   # the order Pages itself lists them in
        else: p.following_style_null = True
        out.append({'key': key, 'id': a['id'], 'name': name, 'refs': refs, 'b': base64.b64encode(m.SerializeToString()).decode()})
    return out
styles = {'film': restyle(FILM), 'stage': restyle(STAGE)}

# ---- the saved cursor sat after the sample's one word; move it to the start so it is valid for any text ----
vs_raw = unsnap(z.read('Index/ViewState.iwa')); n = len(body['msgs'][0]['payload'])
text_len = len(next(f[2] for f in fields(body['msgs'][0]['payload']) if f[0] == 3).decode('utf-8'))
old = bytes([0x08, 0x00, 0x12, 0x04, 0x08, text_len, 0x10, 0x00])
assert vs_raw.count(old) == 1 and text_len < 128, 'the cursor record was not where expected'
i = vs_raw.index(old); sel = bytearray(vs_raw[i:i + 24])
for k in range(len(sel) - 1):
    if sel[k] in (0x08, 0x50) and sel[k + 1] == text_len and (k == 4 or sel[k] == 0x50 or sel[k - 1] == 0x04): sel[k + 1] = 0
vs_new = vs_raw[:i] + bytes(sel) + vs_raw[i + 24:]
assert len(vs_new) == len(vs_raw) and [a['id'] for a in archives(vs_new)] == [a['id'] for a in archives(vs_raw)]

def white(name):
    w, h = Image.open(io.BytesIO(z.read(name))).size; out = io.BytesIO(); Image.new('RGB', (w, h), 'white').save(out, 'JPEG', quality=40); return out.getvalue()

manifest = {
    'order': order, 'body': body['id'], 'bodyStyle': body_style, 'styles': styles,
    'char': {'b': C('Emphasis'), 'i': C('Italic'), 'u': C('Underline')},
}
buf = io.BytesIO()
with zipfile.ZipFile(buf, 'w') as out:
    def put(name, data):                               # a fixed date, so the same sample always bakes to the same bytes
        info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0)); info.compress_type = zipfile.ZIP_DEFLATED
        out.writestr(info, data, compresslevel=9)
    put('m.json', json.dumps(manifest, separators=(',', ':')))
    put('Document.raw', doc_raw); put('DocumentStylesheet.raw', ss_raw)
    for name in order:
        if name in ('Index/Document.iwa', 'Index/DocumentStylesheet.iwa'): continue
        put(name, resnap(vs_new) if name == 'Index/ViewState.iwa' else white(name) if name.startswith('preview') else z.read(name))
b64 = base64.b64encode(buf.getvalue()).decode()
with open(OUT, 'w') as f:
    f.write("/* The Pages template: a blank document saved from Pages, unpacked. Built by tools/bake_pages_template.py; do not edit by hand. */\n")
    f.write("const PAGES_TPL = '" + b64 + "';\n")
print('template zip %d bytes, base64 %d; Document.raw %d, DocumentStylesheet.raw %d; styles per format %d; cursor record: %s -> %s' % (len(buf.getvalue()), len(b64), len(doc_raw), len(ss_raw), len(styles['film']), vs_raw[i:i + 24].hex(), bytes(sel).hex()))
