import sys; sys.path.insert(0,'/tmp/logo')
from textpath import text_path
N='#151a52'; R='#d02424'
def svg(w,h,body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>\n'
def save(n,s): open(f'work/{n}.svg','w').write(s)
def P(d,c): return f'<path d="{d}" fill="{c}"/>'
# ---------- A: wordmark with red hyphen
def wordA(x,y,size,col=N,red=R):
    d1,w1=text_path('web',800,size,x,y,track=-size*0.02)
    bx=x+w1+size*0.06; bw=size*0.36; bh=size*0.13; by=y-size*0.33
    d2,w2=text_path('studio',800,size,bx+bw+size*0.06,y,track=-size*0.02)
    end=bx+bw+size*0.06+w2
    return P(d1,col)+f'<rect x="{bx:.1f}" y="{by:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="{bh/2:.1f}" fill="{red}"/>'+P(d2,col), end
def symA(col=N,red=R,fg='#fff'):
    d,w=text_path('w',800,170,0,0)
    x=(256-w)/2
    d,w=text_path('w',800,170,x,160)
    return f'<rect x="8" y="8" width="240" height="240" rx="56" fill="{col}"/>'+P(d,fg)+f'<rect x="{x+8:.0f}" y="182" width="{w-16:.0f}" height="24" rx="12" fill="{red}"/>'
save('a-symbol',svg(256,256,symA()))
b,end=wordA(10,170,130); save('a-lockup',svg(int(end+10),256,b))
# ---------- B: ws. monoline monogram
def symB(col=N,red=R):
    sw=26
    w=f'M34 92 V148 A26 26 0 0 0 86 148 V118 M86 148 A26 26 0 0 0 138 148 V92'
    s=f'M214 104 A24 21 0 1 0 186 128 L 182 128 A24 22 0 1 1 156 160'
    s='M216 100 C210 91 200 87 190 87 C176 87 167 95 167 106 C167 133 219 122 219 151 C219 166 206 175 191 175 C178 175 168 170 163 160'
    return (f'<g fill="none" stroke="{col}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"><path d="{w}"/><path d="{s}"/></g>'
            f'<circle cx="226" cy="190" r="0" fill="{red}"/>')
def symB2(col=N,red=R):
    return f'<g transform="translate(-14 0)"><g transform="translate(0 0)">{symB(col,red)}</g></g><circle cx="232" cy="164" r="13" fill="{red}"/>'
save('b-symbol',svg(256,256,symB2()))
# ---------- C: W with rising last stroke
def symC(col=N,red=R):
    sw=32
    return (f'<g fill="none" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">'
            f'<path d="M36 78 L80 196 L128 104 L176 196" stroke="{col}"/>'
            f'<path d="M176 196 L222 52" stroke="{red}"/></g>')
save('c-symbol',svg(256,256,symC()))
# lockups B, C: symbol + 'web-studio.pl' text
def lock(symfn,name):
    d1,w1=text_path('web-studio',800,92,300,165,track=-2)
    d2,w2=text_path('.pl',800,92,300+w1-6,165,track=-2)
    body=f'<g>{symfn()}</g>'+P(d1,N)+P(d2,R)
    save(name,svg(int(300+w1+w2+12),256,body))
lock(symB2,'b-lockup'); lock(symC,'c-lockup')
