import sys, math; sys.path.insert(0,'/tmp/logo')
from textpath import text_path
from build import wordA, svg, P, N, R
def save(n,s): open(f'work/{n}.svg','w').write(s)
A=(36,70);B=(80,196);C=(128,104);D=(176,196);E=(224,46)
def pts(*p): return ' '.join(f'{x},{y}' for x,y in p)
def unit(a,b):
    dx,dy=b[0]-a[0],b[1]-a[1]; l=math.hypot(dx,dy); return dx/l,dy/l
# C1: rounded, red separated by gap
def c1(col=N,red=R,sw=32):
    u=unit(D,E); g=sw*1.75
    s=(D[0]+u[0]*g,D[1]+u[1]*g)
    return (f'<g fill="none" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round">'
      f'<polyline points="{pts(A,B,C,D)}" stroke="{col}"/></g>'
      f'<line x1="{s[0]:.1f}" y1="{s[1]:.1f}" x2="{E[0]}" y2="{E[1]}" stroke="{red}" stroke-width="{sw}" stroke-linecap="round"/>')
# C2: sharp, split exactly on the bisector at the bottom vertex
def c2(col=N,red=R,sw=34,tile=None,top=74,rtop=36,bot=206):
    u1=unit(D,C);u2=unit(D,E); bx,by=u1[0]+u2[0],u1[1]+u2[1]
    far=400; p1=(D[0]-bx*far,D[1]-by*far); p2=(D[0]+bx*far,D[1]+by*far)
    # half-plane to the right of bisector
    clip=pts(p1,p2,(p2[0]+far,p2[1]),(p1[0]+far,p1[1]))
    cid=f'cl{abs(hash((col,red,sw)))%9999}'
    ua=unit(B,A); ue=unit(D,E); A2=(A[0]+ua[0]*40,A[1]+ua[1]*40); E2=(E[0]+ue[0]*40,E[1]+ue[1]*40)
    box=(f'<clipPath id="{cid}b"><rect x="-50" y="{top}" width="400" height="{bot-top}"/></clipPath>'
         f'<clipPath id="{cid}c"><rect x="-50" y="{rtop}" width="400" height="{bot-rtop}"/></clipPath>')
    line=f'<polyline points="{pts(A2,B,C,D,E2)}" fill="none" stroke-width="{sw}" stroke-linejoin="miter" stroke-miterlimit="10" stroke-linecap="butt"'
    return (f'<defs><clipPath id="{cid}"><polygon points="{clip}"/></clipPath>{box}</defs>'
      f'<g clip-path="url(#{cid}b)">{line} stroke="{col}"/></g><g clip-path="url(#{cid}c)"><g clip-path="url(#{cid})">{line} stroke="{red}"/></g></g>')
def c2fit(col=N,red=R):  # sharp version scaled to fit (miters stick out)
    return f'<g transform="translate(128 128) scale(0.98) translate(-130 -132)">{c2(col,red)}</g>'
def c3(col=N,red=R):
    return (f'<rect x="8" y="8" width="240" height="240" rx="56" fill="{col}"/>'
      f'<g transform="translate(128 128) scale(0.66) translate(-130 -132)">{c2("#fff",red,36)}</g>')
save('c1-symbol',svg(256,256,c1()))
save('c2-symbol',svg(256,256,c2fit()))
save('c3-symbol',svg(256,256,c3()))
# lockups: symbol + A-style wordmark (red hyphen)
def lock(sym,name,x0=290):
    b,end=wordA(x0,168,112)
    save(name,svg(int(end+12),256,f'<g>{sym()}</g>'+b))
lock(c1,'c1-lockup'); lock(c2fit,'c2-lockup'); lock(c3,'c3-lockup',284)
