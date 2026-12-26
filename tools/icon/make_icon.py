#!/usr/bin/env python3
"""Membuat SVG ikon ANKI ATTACK (kartu kanji 攻 yang ditebas) → tools/icon/*.svg.
Kanji diambil dari Noto Sans CJK JP Black lalu diubah jadi path (tidak butuh font saat render).
Render PNG: node tools/icon/render_icon.js"""
import math, os
from fontTools.ttLib import TTCollection
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen

FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
INK, PAPER, CYAN, CYAND = '#121416', '#dcdedc', '#14a8d8', '#095f7d'
ANGLE = -30  # arah tebasan (derajat, SVG: negatif = naik ke kanan)

# ── kanji 攻 → path, tinggi 330, dipusatkan ──
col = TTCollection(FONT)
font = next(f for f in col.fonts if 'JP' in f['name'].getDebugName(1))
gs = font.getGlyphSet(); gname = font.getBestCmap()[0x653B]
bp = BoundsPen(gs); gs[gname].draw(bp); x0, y0, x1, y1 = bp.bounds
H = 330.0; s = H / (y1 - y0)
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
pen = SVGPathPen(gs, ntos=lambda v: f'{v:.1f}')
gs[gname].draw(TransformPen(pen, (s, 0, 0, -s, -cx * s, cy * s - 14)))
KANJI = pen.getCommands()

a = math.radians(ANGLE); d = (math.cos(a), math.sin(a)); n = (-d[1], d[0])
def lens(L, w, off=0.0):
    p0 = (-L * d[0] + off * n[0], -L * d[1] + off * n[1]); p1 = (L * d[0] + off * n[0], L * d[1] + off * n[1])
    c1 = (n[0] * w * 2 + off * n[0], n[1] * w * 2 + off * n[1]); c2 = (-n[0] * w * 2 + off * n[0], -n[1] * w * 2 + off * n[1])
    return f'M{p0[0]:.1f},{p0[1]:.1f} Q{c1[0]:.1f},{c1[1]:.1f} {p1[0]:.1f},{p1[1]:.1f} Q{c2[0]:.1f},{c2[1]:.1f} {p0[0]:.1f},{p0[1]:.1f}Z'

CARD = '-200,-250 200,-250 200,158 108,250 -200,250'
blocks = ''.join(f'<polygon points="{-166+i*42},196 {-166+i*42+34},196 {-166+i*42+27},214 {-166+i*42},214" fill="{CYAN if i<5 else INK}" opacity="{1 if i<5 else .28}"/>' for i in range(8))
ART = f'''<g id="art">
  <polygon points="{CARD}" fill="{PAPER}"/>
  <rect x="-200" y="-250" width="400" height="16" fill="{INK}"/>
  <rect x="-176" y="-248" width="64" height="8" fill="{CYAN}"/>
  <path d="{KANJI}" fill="{INK}"/>
  {blocks}
</g>'''
SW = 12  # lebar celah tebasan
DEFS = f'''<defs>
  <clipPath id="cu"><rect x="-900" y="-900" width="1800" height="900" transform="rotate({ANGLE})"/></clipPath>
  <clipPath id="cl"><rect x="-900" y="0" width="1800" height="900" transform="rotate({ANGLE})"/></clipPath>
  {ART}
</defs>'''
def composition(scale):
    ox, oy = n[0] * SW, n[1] * SW
    return f'''<g transform="translate(512 512) scale({scale})">
  <polygon points="{CARD}" fill="{CYAND}" transform="translate(18 18)"/>
  <g transform="translate({-ox:.1f} {-oy:.1f})"><g clip-path="url(#cu)"><use href="#art"/></g></g>
  <g transform="translate({ox:.1f} {oy:.1f})"><g clip-path="url(#cl)"><use href="#art"/></g></g>
  <path d="{lens(310, 15)}" fill="{CYAN}"/>
  <path d="{lens(250, 6, -2)}" fill="#ffffff" opacity=".95"/>
</g>'''
HATCH = '<defs><pattern id="h" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(135)"><rect width="3" height="22" fill="#ffffff" opacity=".045"/></pattern></defs>'
BG = f'<rect width="1024" height="1024" fill="{INK}"/><rect width="1024" height="1024" fill="url(#h)"/>'
def svg(body, bg=True):
    return f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1024 1024" width="1024" height="1024">{HATCH}{DEFS}{BG if bg else ""}{body}</svg>'

out = os.path.dirname(os.path.abspath(__file__))
open(f'{out}/icon-only.svg', 'w', encoding='utf-8').write(svg(composition(1.28)))
open(f'{out}/icon-foreground.svg', 'w', encoding='utf-8').write(svg(composition(0.98), bg=False))
open(f'{out}/icon-background.svg', 'w', encoding='utf-8').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">{HATCH}{BG}</svg>')
print('SVG ditulis ke', out)
