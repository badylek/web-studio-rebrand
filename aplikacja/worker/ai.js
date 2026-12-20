// Wszystko, co dotyczy AI: OpenRouter (teksty, opis zdjęć) i Workers AI (transkrypcja głosówek)
import { base64, parsuj, zapiszKoszt } from './narzedzia.js';

const SZABLONY = {
  foto: 'zdjęcie na całą grafikę + pasek z nagłówkiem (realizacje, kulisy, zespół, produkt)',
  porada: 'sam tekst na kolorze marki, bez zdjęcia (porada, ciekawostka, FAQ, liczba)',
  opinia: 'cytat z opinii klienta + podpis (opinie, referencje)',
  'przed-po': 'dwa zdjęcia obok siebie: przed i po (remonty, naprawy, metamorfozy)',
};

// Jedno wywołanie modelu, zwraca sparsowany JSON z odpowiedzi.
// OpenRouter (OPENROUTER_API_KEY) albo bezpośrednio Gemini z Google AI Studio (GEMINI_API_KEY).
export async function openrouter(env, { model, system, wiadomosci, firmaId, rodzaj }) {
  const gemini = !env.OPENROUTER_API_KEY && env.GEMINI_API_KEY;
  if (!env.OPENROUTER_API_KEY && !gemini) throw new Error('Brak klucza OPENROUTER_API_KEY albo GEMINI_API_KEY');
  if (gemini) model = model.replace(/^google\//, '');
  const tresc = {
    model,
    messages: [{ role: 'system', content: system }, ...wiadomosci],
    response_format: { type: 'json_object' },
    temperature: 0.8,
  };
  if (!gemini) {
    tresc.usage = { include: true };
    // tylko dostawcy, którzy nie zbierają danych do trenowania (RODO)
    tresc.provider = { data_collection: 'deny' };
  }
  const odp = await fetch(
    gemini ? 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions' : 'https://openrouter.ai/api/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${gemini ? env.GEMINI_API_KEY : env.OPENROUTER_API_KEY}`,
        'content-type': 'application/json',
        'HTTP-Referer': env.APP_URL,
        'X-Title': 'web-studio.pl social',
      },
      body: JSON.stringify(tresc),
    }
  );
  if (!odp.ok) throw new Error(`${gemini ? 'Gemini' : 'OpenRouter'} ${odp.status}: ${(await odp.text()).slice(0, 300)}`);
  const dane = await odp.json();
  await zapiszKoszt(env, firmaId, rodzaj, model, dane.usage?.cost);
  const odpowiedz = dane.choices?.[0]?.message?.content || '{}';
  const wynik = parsuj(odpowiedz.replace(/^```(?:json)?\s*|\s*```$/g, ''), null);
  if (!wynik) throw new Error('Model zwrócił niepoprawny JSON');
  return wynik;
}

function opisMarki(firma) {
  const m = firma.marka;
  return [
    `Firma: ${firma.nazwa}${firma.branza ? ` (branża: ${firma.branza})` : ''}.`,
    m.opis && `O firmie: ${m.opis}`,
    m.grupa && `Do kogo mówimy: ${m.grupa}`,
    m.ton && `Ton komunikacji: ${m.ton}`,
    m.cta && `Typowe wezwanie do działania: ${m.cta}`,
    m.zakazy && `Czego NIE pisać: ${m.zakazy}`,
    m.emoji === 'tak' ? 'Emoji: można, z umiarem (max 2).' : 'Emoji: bez emoji.',
  ]
    .filter(Boolean)
    .join('\n');
}

const ZASADY = `Zasady pisania:
- Po polsku, naturalnie, jak właściciel lokalnej firmy, a nie agencja. Bez korpo-żargonu i pustych haseł („kompleksowo”, „najwyższa jakość”, „profesjonalnie”).
- Opieraj się WYŁĄCZNIE na faktach z materiałów firmy. Nie wymyślaj liczb, nazwisk, cen ani klientów.
- Konkret: co, gdzie, dla kogo, jaki efekt. Krótkie akapity.
- Inspiracje z innych profili traktuj jako podpowiedź formatu, nigdy nie kopiuj ich treści.`;

function opisMaterialow(materialy) {
  if (!materialy.length) return 'Brak materiałów od firmy.';
  return materialy
    .map((m) => {
      const t = m.typ === 'zdjecie' ? `zdjęcie: ${m.opis_ai}${m.tekst ? ` | podpis: ${m.tekst}` : ''}` : `${m.typ}: ${m.tekst}`;
      return `[${m.id}] (${m.utworzono.slice(0, 10)}) ${t}`;
    })
    .join('\n');
}

// Po wgraniu zdjęcia: krótki opis + punkt, na którym kadrować
export async function opiszZdjecie(env, firma, bajty, mime) {
  const wynik = await openrouter(env, {
    model: env.MODEL_WIZJA,
    firmaId: firma.id,
    rodzaj: 'zdjecie',
    system:
      'Opisujesz zdjęcia firmowe do bazy wiedzy. Odpowiadasz JSON: {"opis": "1–2 zdania po polsku, co widać, konkretnie", "fokus_x": 0-1, "fokus_y": 0-1, "jakosc": "dobra|srednia|slaba"}. fokus to środek najważniejszego obiektu (twarz, produkt, efekt pracy), liczony od lewego górnego rogu.',
    wiadomosci: [
      {
        role: 'user',
        content: [
          { type: 'text', text: `Firma: ${firma.nazwa}, branża: ${firma.branza || 'nieznana'}. Opisz zdjęcie.` },
          { type: 'image_url', image_url: { url: `data:${mime};base64,${base64(bajty)}` } },
        ],
      },
    ],
  });
  const ogranicz = (x) => Math.min(1, Math.max(0, Number(x) || 0.5));
  return { opis: String(wynik.opis || ''), fokus_x: ogranicz(wynik.fokus_x), fokus_y: ogranicz(wynik.fokus_y) };
}

// Głosówka → tekst (Whisper w Cloudflare, dane nie wychodzą poza Cloudflare)
export async function transkrybuj(env, firmaId, bajty) {
  const wynik = await env.AI.run('@cf/openai/whisper-large-v3-turbo', {
    audio: base64(bajty),
    language: 'pl',
  });
  await zapiszKoszt(env, firmaId, 'glosowka', 'whisper-large-v3-turbo', 0);
  return (wynik.text || '').trim();
}

// Pomysły na posty: filary + materiały + inspiracje z branży + data
export async function generujPomysly(env, { firma, materialy, inspiracje, ostatniePosty, ile = 3, zrodlo = 'ai' }) {
  const dzis = new Date().toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const filary = firma.filary.length
    ? firma.filary.map((f) => `- ${f.nazwa} (${f.udzial || '?'}%): ${f.opis || ''}`).join('\n')
    : '- brak ustalonych filarów, dobierz sensowne dla branży';
  const posty = ostatniePosty.length
    ? ostatniePosty.map((p) => `- ${p.utworzono.slice(0, 10)} [${p.filar}] ${p.naglowek}`).join('\n')
    : 'brak';
  const insp = inspiracje.length
    ? inspiracje.map((i) => `- ${i.zrodlo}, ${i.reakcje} reakcji, ${i.komentarze} kom.: ${String(i.tekst).slice(0, 280)}`).join('\n')
    : 'brak danych';

  const wynik = await openrouter(env, {
    model: env.MODEL_TEKST,
    firmaId: firma.id,
    rodzaj: 'pomysly',
    system: `Jesteś strategiem social media małej firmy.\n${opisMarki(firma)}\n\n${ZASADY}`,
    wiadomosci: [
      {
        role: 'user',
        content: `Dziś jest ${dzis}. Zaproponuj ${ile} pomysły na posty na Facebook i Instagram.

Filary treści (proporcje):
${filary}

Ostatnie posty firmy (żeby nie powtarzać i wyrównać proporcje filarów):
${posty}

Materiały od firmy (id w nawiasach kwadratowych):
${opisMaterialow(materialy)}

Co ostatnio dobrze działało u innych profili w branży (tylko jako inspiracja formatu):
${insp}

Dostępne szablony grafik: ${Object.entries(SZABLONY).map(([k, v]) => `${k} = ${v}`).join('; ')}.

Zasady wyboru: preferuj pomysły oparte na świeżych materiałach firmy; uwzględnij sezon, święta i okazje wokół dzisiejszej daty, jeśli pasują do branży; szablon "foto" i "przed-po" tylko gdy są pasujące zdjęcia.

Zwróć JSON: {"pomysly": [{"tytul": "krótko, max 70 znaków", "opis": "2 zdania: o czym post i dlaczego teraz", "filar": "nazwa filaru", "szablon": "foto|porada|opinia|przed-po", "material_ids": ["id użytych materiałów"]}]}`,
      },
    ],
  });
  return (wynik.pomysly || []).slice(0, ile).map((p) => ({
    tytul: String(p.tytul || '').slice(0, 120),
    opis: String(p.opis || ''),
    filar: String(p.filar || ''),
    szablon: SZABLONY[p.szablon] ? p.szablon : 'porada',
    material_ids: Array.isArray(p.material_ids) ? p.material_ids.map(String) : [],
    zrodlo,
  }));
}

// Gotowy post: tekst do wklejenia + teksty na grafikę + wybór szablonu i zdjęć
export async function generujPost(env, { firma, temat, materialy, wariantPoprzedni }) {
  const wynik = await openrouter(env, {
    model: env.MODEL_TEKST,
    firmaId: firma.id,
    rodzaj: 'post',
    system: `Piszesz posty na Facebook i Instagram dla małej firmy.\n${opisMarki(firma)}\n\n${ZASADY}`,
    wiadomosci: [
      {
        role: 'user',
        content: `Temat posta: ${temat.tytul}
${temat.opis ? `Szczegóły: ${temat.opis}` : ''}
${temat.filar ? `Filar: ${temat.filar}` : ''}
${temat.szablon ? `Sugerowany szablon: ${temat.szablon}` : ''}

Materiały firmy do wykorzystania:
${opisMaterialow(materialy)}
${wariantPoprzedni ? `\nPoprzednia wersja (napisz wyraźnie inną): ${wariantPoprzedni}` : ''}

Dostępne szablony: ${Object.entries(SZABLONY).map(([k, v]) => `${k} = ${v}`).join('; ')}.
Szablon "foto" wymaga 1 zdjęcia, "przed-po" 2 zdjęć (najpierw przed), "porada" i "opinia" bez zdjęć.

Zwróć JSON: {
 "szablon": "foto|porada|opinia|przed-po",
 "naglowek": "tekst na grafikę, max 60 znaków, mocny i konkretny (przy opinii: krótki cytat)",
 "podtytul": "druga linia na grafikę, max 90 znaków (przy opinii: podpis autora), może być pusta",
 "tekst": "treść posta do wklejenia, 400–900 znaków, akapity, na końcu wezwanie do działania",
 "hashtagi": ["3–6 hashtagów, lokalne i branżowe, bez #"],
 "material_ids": ["id zdjęć użytych na grafice, w kolejności"],
 "filar": "nazwa filaru"
}`,
      },
    ],
  });
  const szablon = SZABLONY[wynik.szablon] ? wynik.szablon : 'porada';
  const zdjecia = new Set(materialy.filter((m) => m.typ === 'zdjecie').map((m) => m.id));
  return {
    szablon,
    naglowek: String(wynik.naglowek || temat.tytul).slice(0, 90),
    podtytul: String(wynik.podtytul || '').slice(0, 140),
    tekst: String(wynik.tekst || ''),
    hashtagi: (Array.isArray(wynik.hashtagi) ? wynik.hashtagi : [])
      .map((h) => '#' + String(h).replace(/^#/, '').replace(/\s+/g, ''))
      .join(' '),
    material_ids: (Array.isArray(wynik.material_ids) ? wynik.material_ids : []).map(String).filter((id) => zdjecia.has(id)),
    filar: String(wynik.filar || temat.filar || ''),
  };
}
