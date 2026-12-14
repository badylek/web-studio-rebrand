// Kolekcja wpisów „Poradnik” (blog z przypadków z praktyki).
// Nowy wpis = nowy plik .md w src/content/poradnik/. Wzór: blog/SZABLON-WPISU.md w katalogu głównym repo.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const poradnik = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/poradnik' }),
  schema: z.object({
    tytul: z.string(),                 // H1, słowami klienta
    tytulSeo: z.string().max(65),      // <title>, bez „| web-studio.pl” (dopisuje się sam)
    opis: z.string().max(160),         // meta description i zajawka na liście
    data: z.coerce.date(),
    aktualizacja: z.coerce.date().optional(),
    kategoria: z.enum(['Bezpieczeństwo', 'Awarie WordPressa', 'Przeprowadzki', 'Poczta', 'Koszty', 'Google', 'Sklepy i rezerwacje', 'WCAG']),
    usluga: z.object({ href: z.string(), nazwa: z.string() }), // podstrona, do której prowadzi wpis
    skrot: z.array(z.string()).min(2).max(4),                // „W skrócie” na górze wpisu
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    szkic: z.boolean().default(false), // true = nie publikuj
  }),
});

export const collections = { poradnik };
