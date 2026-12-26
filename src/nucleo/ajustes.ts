// Lo que se cambia desde /admin sin tocar el código: donación, aviso y herramientas en pausa.
import { signal } from '@preact/signals';
import { LENG } from './idioma';
import { API } from './servidor';
type Textos = Record<string, string>;
export interface Publicos { dona: { medios: { n: string; u: string }[]; cada: 'siempre' | 'dia' | 'semana'; texto: Textos } | null; aviso: { texto: Textos; u: string } | null; pausadas: string[] }
export const ajustes = signal<Publicos>({ dona: null, aviso: null, pausadas: [] });
/** En el idioma de la web; si falta, en el que haya. */
export const enEste = (t: Textos) => t[LENG] || t.es || t.en || '';
export const traeAjustes = () => fetch(API + 'ajustes').then(async (r) => { if (r.ok && /json/.test(r.headers.get('content-type') ?? '')) ajustes.value = await r.json(); }).catch(() => {});
