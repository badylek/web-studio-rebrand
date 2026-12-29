{
  // Tętnica: światło naczynia ma połowę szerokości r(x), krwinki trzymają się w środku
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-t]').forEach(svg => {
    const sick = svg.dataset.t === '1';
    const r = x => 78 - (sick ? 50 * Math.exp(-(((x - 330) / 95) ** 2)) : 0);
    const xs = [...Array(65).keys()].map(i => i * 10);
    const edge = k => xs.map(x => `${x} ${(110 + k * r(x)).toFixed(1)}`);
    const plaque = k => sick ? `<path d="M${[...edge(k), `640 ${110 + k * 78}`, `0 ${110 + k * 78}`].join('L')}Z" fill="#ffe3a8"/>` : '';
    const n = sick ? 17 : 26;
    svg.innerHTML = `<rect y="14" width="640" height="192" fill="#8fc4ea"/><rect y="32" width="640" height="156" fill="#7d2f3c"/>${plaque(-1)}${plaque(1)}`
      + '<ellipse rx="17" ry="11" fill="#ff8d7c" stroke="#ffc0b3" stroke-width="3"/>'.repeat(n);
    const cells = [...svg.querySelectorAll('ellipse')].map((el, i) => ({ el, x: i * 700 / n - 30, lane: [-.72, .1, .7, -.3, .42][i % 5], v: .9 + i % 3 * .12 }));
    const draw = c => { const k = r(c.x); c.el.setAttribute('transform', `translate(${c.x.toFixed(1)} ${(110 + c.lane * (k - 13)).toFixed(1)}) rotate(${(c.x + c.lane * 90) % 360 * .15 | 0})`); };
    cells.forEach(draw);
    if (calm) return;
    let on = false;
    const step = () => { if (!on) return; cells.forEach(c => { c.x += c.v * 74 / (r(c.x) + 20) ; if (c.x > 670) c.x = -30; draw(c); }); requestAnimationFrame(step); };
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; step(); } else if (!e.isIntersecting) on = false; }).observe(svg);
  });

  // Droga lekarza: tętnica wznosi się przez trzy lata, krwinki płyną wzdłuż linii
  {
    const svg = document.getElementById('droga'), d = 'M-60 380C40 330 60 318 124 318S420 262 564 240S880 180 1005 132S1290 60 1440 -20';
    svg.innerHTML = `<g fill="none"><path d="${d}" stroke="#8fc4ea" stroke-width="66"/><path d="${d}" stroke="#7d2f3c" stroke-width="46"/></g>`
      + '<ellipse rx="10" ry="6.5" fill="#ff8d7c" stroke="#ffc0b3" stroke-width="2"/>'.repeat(54);
    const line = svg.querySelector('path'), len = line.getTotalLength();
    const pts = [...Array(301).keys()].map(i => line.getPointAtLength(len * i / 300));
    const cells = [...svg.querySelectorAll('ellipse')].map((el, i) => ({ el, t: i / 54, lane: [-12, 3, 12, -5, 8][i % 5], v: .9 + i % 3 * .12 }));
    const draw = c => {
      const k = Math.min(c.t * 300, 299.99), i = k | 0, a = pts[i], b = pts[i + 1], f = k - i, g = Math.atan2(b.y - a.y, b.x - a.x);
      c.el.setAttribute('transform', `translate(${(a.x + (b.x - a.x) * f - Math.sin(g) * c.lane).toFixed(1)} ${(a.y + (b.y - a.y) * f + Math.cos(g) * c.lane).toFixed(1)}) rotate(${(g * 57.3 + c.lane).toFixed(1)})`);
    };
    cells.forEach(draw);
    let on = false;
    const step = () => { if (!on) return; cells.forEach(c => { c.t = (c.t + c.v * .0007) % 1; draw(c); }); requestAnimationFrame(step); };
    if (!calm) new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; step(); } else if (!e.isIntersecting) on = false; }).observe(svg);
  }

  // Animowane ikony: wklejamy rysunek zamiast <use>, żeby CSS mógł ruszać pojedynczymi kreskami
  document.querySelectorAll('.puls,.sway,.flo').forEach(svg => {
    const sym = document.querySelector(svg.firstElementChild.getAttribute('href'));
    svg.setAttribute('viewBox', sym.getAttribute('viewBox'));
    svg.innerHTML = sym.innerHTML;
    svg.querySelectorAll('.k').forEach((k, i) => k.style.animationDelay = `${-i * .45}s`);
  });

  const boxes = [...document.querySelectorAll('#lista input')], ile = document.getElementById('ile');
  const count = () => { const k = boxes.filter(b => b.checked).length; ile.textContent = k === 5 ? 'Masz wszystko, do zobaczenia' : `Masz ${k} z 5`; };
  try { const m = JSON.parse(localStorage.getItem('lista') || '[]'); boxes.forEach((b, i) => b.checked = !!m[i]); } catch {}
  boxes.forEach(b => b.addEventListener('change', () => { count(); try { localStorage.setItem('lista', JSON.stringify(boxes.map(b => b.checked))); } catch {} }));
  document.getElementById('lista').addEventListener('submit', e => e.preventDefault());
  count();
}
