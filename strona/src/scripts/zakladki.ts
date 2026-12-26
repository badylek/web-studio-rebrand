// Zakładki na podstronach usług (.ap-tl): klik, strzałki, Home i End.
const tabs = [...document.querySelectorAll<HTMLButtonElement>('.ap-tl [role="tab"]')];
const wybierz = (i: number, fokus = false) => {
  tabs.forEach((t, j) => {
    t.setAttribute('aria-selected', String(i === j));
    t.tabIndex = i === j ? 0 : -1;
    const panel = document.getElementById(t.getAttribute('aria-controls')!);
    if (panel) panel.hidden = i !== j;
  });
  if (fokus) tabs[i].focus();
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => wybierz(i));
  t.addEventListener('keydown', (e) => {
    const n = tabs.length;
    const cel = ({ ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 } as Record<string, number>)[e.key];
    if (cel === undefined) return;
    e.preventDefault();
    wybierz((cel + n) % n, true);
  });
});

export {};
