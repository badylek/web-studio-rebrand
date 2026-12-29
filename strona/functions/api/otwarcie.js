// Powiadomienie mailem, gdy klient otworzy projekt podglądowy z /projekty/.
// Strona projektu wywołuje POST /api/otwarcie?p=<nazwa> po kilku sekundach (żeby skanery linków w poczcie nie liczyły się jako otwarcie).
// Używa tych samych zmiennych co formularz: RESEND_API_KEY, KONTAKT_TO, KONTAKT_FROM. Nie używa cookies i niczego nie zapisuje na serwerze.
// Dla projektów z listy Z_IP mail zawiera też adres IP i dostawcę internetu (dane osobowe: usuwaj te maile, gdy projekt się skończy).

const PROJEKTY = {
  'brzecki': 'gabinet-brzecki.pl (lek. Krzysztof Brzęcki)',
  'brzecki-1': 'gabinet-brzecki.pl (lek. Krzysztof Brzęcki), projekt 1',
  'brzecki-2': 'gabinet-brzecki.pl (lek. Krzysztof Brzęcki), projekt 2',
  'bakalarz': 'specjalistaneurolog.pl (dr n. med. Marcin Bakalarz)',
};

const Z_IP = ['bakalarz'];

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  const p = url.searchParams.get('p') || '';
  const nazwa = PROJEKTY[p];
  if (!nazwa || !env.RESEND_API_KEY || !env.KONTAKT_TO || !env.KONTAKT_FROM) return new Response(null, { status: 204 });

  const ua = request.headers.get('user-agent') || '';
  if (/bot|crawl|spider|preview|scan/i.test(ua)) return new Response(null, { status: 204 });

  const kiedy = new Date().toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' });
  const miasto = request.cf?.city || '';
  const urz = /Mobi|Android|iPhone/i.test(ua) ? 'telefon' : 'komputer';

  const ip = Z_IP.includes(p) ? `\nIP: ${request.headers.get('cf-connecting-ip') || '-'}\nDostawca internetu: ${request.cf?.asOrganization || '-'}` : '';

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.KONTAKT_FROM,
      to: [env.KONTAKT_TO],
      subject: `Otwarto projekt: ${nazwa}`,
      text: `Ktoś otworzył projekt ${nazwa}.\nKiedy: ${kiedy}\nUrządzenie: ${urz}${miasto ? `\nOkolica: ${miasto}` : ''}${ip}`,
    }),
  }).catch(() => {});
  return new Response(null, { status: 204 });
}
