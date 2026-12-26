// Preguntas frecuentes y guías: se piden aparte para no cargar a la herramienta.
import { useEffect, useState } from 'preact/hooks';
import type { Ayudas, Guia } from '../ayuda/tipos';
import { productoDe, type Herramienta, type Producto } from '../herramientas/catalogo';
import { enlace } from '../nucleo/ruta';
import { Icono } from './Icono';
import '../estilos/ayuda.css';
const DE: Record<Producto | 'general', () => Promise<{ default: Ayudas }>> = { docs: () => import('#ayuda/docs'), img: () => import('#ayuda/img'), audio: () => import('#ayuda/audio'), video: () => import('#ayuda/video'), crear: () => import('#ayuda/crear'), general: () => import('#ayuda/general') };
export const guias = (): Promise<Guia[]> => import('#ayuda/guias').then((m) => m.default);
export const Preguntas = ({ q, t = 'Preguntas frecuentes' }: { q: [string, string][]; t?: string }) => <section class="ancho preguntas" aria-labelledby="t-preguntas"><h2 id="t-preguntas">{t}</h2><div>{q.map(([p, r]) => <details key={p}><summary><h3>{p}</h3><Icono n="abajo" t={22} g={2.6} /></summary><p>{r}</p></details>)}</div></section>;
export const TarjetasGuia = ({ gs }: { gs: Guia[] }) => <ul class="guias-l">{gs.map((g) => <li key={g.id}><a class="anima" href={enlace('/guias/' + g.slug)}><b>{g.t}</b><small>{g.d}</small></a></li>)}</ul>;
/** Las preguntas de una herramienta (y sus guías) o las de un producto entero. */
export function Ayuda({ h, p }: { h?: Herramienta; p?: Producto | 'general' }) {
  const [q, pon] = useState<[string, string][] | null>(null), [gs, ponG] = useState<Guia[]>([]);
  useEffect(() => { let vivo = true; DE[h ? productoDe(h) : 'general']().then((m) => vivo && pon(m.default[h?.id ?? p!]?.q ?? [])).catch(() => {}); if (h) guias().then((x) => vivo && ponG(x.filter((g) => g.h === h.id || g.ver.includes(h.id)).sort((a, b) => +(b.h === h.id) - +(a.h === h.id)).slice(0, 4))).catch(() => {}); return () => { vivo = false; }; }, []);
  return <>{!!q?.length && <Preguntas q={q} />}{gs.length > 0 && <section class="ancho guias-s"><h2>Guías paso a paso</h2><TarjetasGuia gs={gs} /></section>}</>;
}
