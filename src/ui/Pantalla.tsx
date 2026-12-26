// La pantalla: enseña el vídeo tal como va a quedar, con el reloj del sonido, y deja trabajar encima.
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { effect } from '@preact/signals';
import type { Doc } from '../nucleo/documento';
import type { Plan } from '../sonido/tipos';
import { Cinta, abreVideo, compone } from '../video/cinta';
import type { PlanV } from '../video/tipos';
import { enMil, type Vista } from './Visor';
import type { Suena } from './Tira';
import { Icono } from './Icono';
import '../estilos/video.css';
type Lz = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** El sonido que marca el tiempo: aunque se quite, el reloj tiene que correr. */
export const relojDe = (p: PlanV): Plan => p.sonido ?? { partes: p.partes.map((x) => ({ ...x, entra: 0, sale: 0 })), vel: p.vel, cinta: true, gana: -120, limita: false };
export interface PPantalla { s: Suena; plan: PlanV; docs: Doc[]; /** se trabaja encima, en milésimas del lado mayor */ capa?: (v: Vista) => ComponentChildren; /** se pinta en el propio cuadro */ sobre?: (g: Lz, W: number, H: number, t: number) => void; claves?: unknown[]; children?: ComponentChildren; clase?: string }
export function Pantalla({ s, plan, docs, capa, sobre, claves = [], children, clase = '' }: PPantalla) {
  const caja = useRef<HTMLDivElement>(null), lz = useRef<HTMLCanvasElement>(null), [m, ponM] = useState<[number, number]>([0, 0]), [lista, ponL] = useState(false), cs = useRef(new Map<string, Promise<Cinta>>()), r = useRef({ plan, docs, sobre }); r.current = { plan, docs, sobre };
  useLayoutEffect(() => { const e = caja.current!, f = () => ponM([e.clientWidth, e.clientHeight]); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect(); }, []);
  const { w, h } = plan.lienzo, k = Math.min(m[0] / w, m[1] / h) || 0, W = Math.floor(w * k), H = Math.floor(h * k), e = enMil(w, h), v: Vista = { n: 1, ancho: e.w, alto: e.h, esc: W / e.w };
  const est = useRef({ va: false, quiere: false, vivo: true }), cinta = (id: string) => { const q = cs.current; let c = q.get(id); if (!c) { const d = r.current.docs.find((x) => x.id === id); if (!d) return undefined; c = abreVideo(d.datos).then((x) => new Cinta(x)); q.set(id, c); c.catch(() => q.delete(id)); if (q.size > 3) { const [n, p] = q.entries().next().value!; q.delete(n); void p.then(suelta, () => {}); } } return c; };
  const pide = useMemo(() => () => { const z = est.current; z.quiere = true; if (z.va) return; z.va = true; (async () => { while (z.quiere && z.vivo) { z.quiere = false; const c = lz.current; if (!c || !c.width) break; const { plan, sobre } = r.current; try { if (await compone(c.getContext('2d', { alpha: false })!, c.width, c.height, plan, s.t.peek(), cinta, sobre, () => z.vivo && !!lz.current)) ponL(true); } catch (x) { if (z.vivo) console.warn(x); } } })().finally(() => { z.va = false; if (z.quiere && z.vivo) pide(); }); }, []);
  useLayoutEffect(() => { const c = lz.current; if (!c || !W) return; const d = Math.min(2, devicePixelRatio || 1, 1920 / Math.max(W, H)), a = Math.max(2, Math.round(W * d)), b = Math.max(2, Math.round(H * d)); if (c.width !== a || c.height !== b) { const g = c.getContext('2d', { alpha: false })!, t = c.width > 2 ? Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }) : null; t?.getContext('2d')!.drawImage(c, 0, 0); c.width = a; c.height = b; if (t) g.drawImage(t, 0, 0, a, b); } pide(); }, [W, H]);
  useEffect(() => pide(), [JSON.stringify([plan.partes, plan.lienzo, plan.entra, plan.sale, plan.vel]), ...claves]);
  useEffect(() => effect(() => { void s.t.value; void s.suena.value; pide(); }), [s.t]);
  useEffect(() => { est.current.vivo = true; const q = cs.current; return () => { est.current.vivo = false; for (const p of q.values()) void p.then(suelta, () => {}); q.clear(); }; }, []);
  return <div class={`pantalla ${clase}`} ref={caja}>{W > 0 && <div class={`pantalla-c ${lista ? 'lista' : ''}`} style={{ width: `${W}px`, height: `${H}px` }}><canvas ref={lz} aria-label="Vista previa" role="img" onClick={capa ? undefined : s.alterna} />{capa && lista && <div class="visor-capa">{capa(v)}</div>}{!capa && lista && <Toque s={s} />}{!lista && <span class="pantalla-espera"><Icono n="girad" t={30} clase="girando" /></span>}</div>}{children}</div>;
}
const suelta = (c: Cinta) => { c.cierra(); c.v.inp.dispose(); };
/** Botón grande sobre la imagen parada: desaparece al sonar. */
const Toque = ({ s }: { s: Suena }) => (s.suena.value ? null : <span class="pantalla-toque" aria-hidden="true"><Icono n="reproducir" t={34} /></span>);
