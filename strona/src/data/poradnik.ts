import { getCollection } from 'astro:content';

export const wpisy = async () =>
  (await getCollection('poradnik', ({ data }) => !data.szkic)).sort((a, b) => b.data.data.getTime() - a.data.data.getTime());

export const dataPl = (d: Date) => d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
