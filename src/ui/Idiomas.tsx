// Cambiar de idioma: cada uno es una web aparte, así que se va a la misma página de la otra.
import { useState } from 'preact/hooks';
import { OTROS } from 'virtual:idiomas';
import { LENG, RAIZ } from '../nucleo/idioma';
import { ruta } from '../nucleo/ruta';
const YO: Record<string, string> = { es: 'Español', en: 'English', pt: 'Português' }, OFRECE: Record<string, [string, string, string]> = { es: ['Plego también está en español', 'Ver en español', 'Seguir aquí'], en: ['Plego is also available in English', 'View in English', 'Stay here'], pt: ['O Plego também está em português', 'Ver em português', 'Ficar aqui'] };
const va = (o: (typeof OTROS)[number]) => { const r = ruta.value.slice(1); return RAIZ + o.base + (o.rutas[r] ?? r); }, CLAVE = 'plego-idioma', apunta = (l: string) => { try { localStorage.setItem(CLAVE, l); } catch { /* sin almacenamiento */ } };
const Enlaces = ({ corto }: { corto?: boolean }) => <>{OTROS.map((o) => <a key={o.len} href={va(o)} hreflang={o.len} lang={o.len} title={o.nombre} onClick={() => apunta(o.len)}>{corto ? o.len.toUpperCase() : o.nombre}</a>)}</>;
export const Idiomas = () => <nav class="idiomas" aria-label="Idioma"><b aria-current="true">{YO[LENG]}</b><Enlaces /></nav>;
export const IdiomaCorto = () => <nav class="idioma-corto solo-ancho" aria-label="Idioma"><Enlaces corto /></nav>;
/** Si el navegador está en otro idioma se propone una vez, sin mover a nadie de sitio. */
export function Ofrece() {
  const [o, pon] = useState(() => { try { if (localStorage.getItem(CLAVE) || /bot|crawl|spider|lighthouse/i.test(navigator.userAgent)) return null; } catch { return null; } const ls = navigator.languages?.length ? navigator.languages : [navigator.language], suyo = ls[0]?.slice(0, 2).toLowerCase(), cerca = suyo === LENG || (LENG === 'es' && ['ca', 'gl', 'eu'].includes(suyo)); return cerca ? null : OTROS.find((x) => x.len === suyo) ?? (LENG === 'en' ? null : OTROS.find((x) => x.len === 'en')) ?? null; });
  if (!o) return null; const [t, si, no] = OFRECE[o.len];
  return <aside class="ofrece" lang={o.len}><p>{t}</p><a class="boton pri chico" href={va(o)} hreflang={o.len} onClick={() => apunta(o.len)}>{si}</a><button type="button" class="boton plano chico" onClick={() => { apunta(LENG); pon(null); }}>{no}</button></aside>;
}
