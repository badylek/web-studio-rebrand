// Formularze kontaktowe: wybór tematu (przyciski-chipy) i wysyłka bez przeładowania strony.
// Po wysłaniu pola znikają, a na ich miejscu pojawia się wyraźne potwierdzenie.
function done(form: HTMLFormElement) {
  const box = document.createElement('div');
  box.className = 'w-form-ok';
  box.setAttribute('role', 'status');
  box.tabIndex = -1;
  box.innerHTML =
    '<span class="w-form-ok-ic" aria-hidden="true"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg></span>' +
    '<strong>Dziękuję, wiadomość dotarła</strong>' +
    '<span>Jeśli sprawa jest pilna, zadzwoń: <a href="tel:+48603579545">603 579 545</a></span>' +
    '<button type="button">Wyślij kolejną wiadomość</button>';
  form.classList.add('w-form-sent');
  form.appendChild(box);
  box.querySelector('button')!.addEventListener('click', () => {
    box.remove();
    form.classList.remove('w-form-sent');
  });
  box.focus({ preventScroll: true });
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-kontakt]')) {
  const temat = form.querySelector<HTMLInputElement>('input[name="temat"]');
  const chips = [...form.querySelectorAll<HTMLButtonElement>('.w-chip')];
  const setTemat = () => {
    if (temat) temat.value = chips.find((c) => c.getAttribute('aria-pressed') === 'true')?.textContent?.trim() ?? '';
  };
  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      setTemat();
    }),
  );
  setTemat();

  // Znacznik czasu dodawany przez JS: boty wysyłające formularz bez przeglądarki go nie mają,
  // a serwer odrzuca też wysyłki szybsze niż 3 sekundy od wejścia na stronę.
  const zt = document.createElement('input');
  zt.type = 'hidden';
  zt.name = 'zt';
  zt.value = Date.now().toString(36);
  form.appendChild(zt);

  const msg = form.querySelector<HTMLElement>('.w-form-msg');
  const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const show = (text: string, ok: boolean) => {
    if (!msg) return;
    msg.hidden = false;
    msg.textContent = text;
    msg.style.color = ok ? '#151a52' : '#d02424';
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn) btn.disabled = true;
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setTemat();
      zt.value = Date.now().toString(36);
      if (msg) msg.hidden = true;
      done(form);
      (window as any).dataLayer?.push({ event: 'formularz_wyslany', miejsce: location.pathname });
    } catch {
      show('Nie udało się wysłać. Zadzwoń: 603 579 545 albo napisz: mb@web-studio.pl.', false);
      msg?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

// Pomiar kliknięć w telefon, e-mail i profile (Facebook, wizytówka Google) na całej stronie.
// Przycisk w rogu (KontaktSzybki) wysyła własne zdarzenie kontakt_klik, więc tu go pomijamy.
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest?.('a');
  if (!a || a.closest('[data-ks]')) return;
  const href = a.getAttribute('href') || '';
  const dl = (window as any).dataLayer;
  if (!dl) return;
  if (href.startsWith('tel:')) dl.push({ event: 'telefon_klik', miejsce: location.pathname });
  else if (href.startsWith('mailto:')) dl.push({ event: 'email_klik', miejsce: location.pathname });
  else if (/facebook\.com|share\.google|maps\.app\.goo\.gl/.test(href)) dl.push({ event: 'profil_klik', profil: href.includes('facebook') ? 'facebook' : 'google', miejsce: location.pathname });
});
