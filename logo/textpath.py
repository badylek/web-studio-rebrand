import sys, functools
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
SRC='/tmp/fonts/f.bin'
@functools.lru_cache(None)
def font(w):
    f=TTFont(SRC); return instantiateVariableFont(f,{'wght':w})
def text_path(txt,w,size,x=0,y=0,track=0):
    f=font(w); upm=f['head'].unitsPerEm; s=size/upm
    cmap=f.getBestCmap(); gs=f.getGlyphSet(); hm=f['hmtx']
    ds=[]; cx=x
    for ch in txt:
        g=cmap[ord(ch)]
        pen=SVGPathPen(gs)
        tp=TransformPen(pen,(s,0,0,-s,cx,y))
        gs[g].draw(tp); ds.append(pen.getCommands())
        cx+=hm[g][0]*s+track
    return ' '.join(ds), cx-x-track
