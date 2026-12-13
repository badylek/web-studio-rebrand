// Formularze kontaktowe: wybór tematu (przyciski-chipy) i wysyłka bez przeładowania strony.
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
      show('Dziękuję, wiadomość dotarła.', true);
    } catch {
      show('Nie udało się wysłać. Zadzwoń: 603 579 545 albo napisz: mb@web-studio.pl.', false);
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}
