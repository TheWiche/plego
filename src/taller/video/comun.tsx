// Lo que comparten las herramientas de vídeo: la mesa con su pantalla y su tira de película, el formato de salida y el trabajo en lote.
import { enNombre } from '../../nucleo/idioma';
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Doc } from '../../nucleo/documento';
import type { Archivo } from '../../nucleo/entrega';
import { Cancelado, esMovil, peso, plural, sinExt } from '../../nucleo/util';
import { minutos } from '../../sonido/sonido';
import type { Plan } from '../../sonido/tipos';
import { afina, guardaV, infoV, puede, rolloDe, tieneSonido } from '../../video/video';
import { duraV, kbpsComo, par, type Capa, type GuardaV, type InfoV, type Lienzo, type PlanV } from '../../video/tipos';
import type { Contexto, Props } from '../tipos';
import { Mandos, Tira, irA, useCabeza, useOnda, useSuena, type PTiraExtra, type Suena } from '../../ui/Tira';
import { Pantalla, relojDe, type PPantalla } from '../../ui/Pantalla';
import { BotonArchivo } from '../../ui/Soltar';
import { Icono } from '../../ui/Icono';
import { Grupo, Pliegue, Tiras } from '../../ui/piezas';
import '../../estilos/imagen.css';

export const videos = (n: number) => plural(n, 'vídeo');
export const propioL = (i: InfoV): Lienzo => ({ w: par(i.w), h: par(i.h) });
/** El vídeo entero, tal cual. */
export const enteroV = (d: Doc, L?: Partial<Lienzo>): PlanV => { const i = infoV(d), partes = [{ d: d.id, a: 0, b: i.dur }]; return { partes, lienzo: { ...propioL(i), ...L }, sonido: tieneSonido(d) ? { partes } : null }; };
export const aVideo = (d: Doc | string, b: Blob, sufijo: string, ext: string): Archivo => ({ nombre: `${sinExt(typeof d === 'string' ? d : d.nombre)}${sufijo ? '-' + enNombre(sufijo) : ''}.${ext}`, datos: b });

// ───────── Formato de salida
export interface OV { f: 'mp4' | 'webm' | 'mov'; cal: number }
export const INI_V: OV = { f: 'mp4', cal: 1 };
export const guardaDeV = (i: InfoV, o: OV, L: Lienzo, fps = i.fps): GuardaV => ({ f: o.f, kbps: Math.round(kbpsComo(i, L.w, L.h, fps) * o.cal), akbps: Math.max(128, Math.min(192, Math.round((i.sonido?.kbps ?? 128) * 1.1))) });
export const useWebm = () => { const [w, pon] = useState(true); useEffect(() => { void puede().then((p) => pon(p.webm)); }, []); return w; };
export function PanelV({ op, pon, children, sinCalidad }: { op: OV; pon: (p: Partial<OV>) => void; children?: ComponentChildren; sinCalidad?: boolean }) { const webm = useWebm(); return <Pliegue t="Formato y calidad"><div style="display:grid;gap:18px"><Grupo rotulo="Guardar como"><Tiras rotulo="Guardar como" valor={op.f} pon={(f) => pon({ f })} ops={[['mp4', 'MP4'], ['mov', 'MOV'], ['webm', 'WebM', !webm]]} /></Grupo>{!sinCalidad && <Grupo rotulo="Calidad"><Tiras rotulo="Calidad" valor={op.cal} pon={(cal) => pon({ cal })} ops={[[0.55, 'Ligera'], [1, 'Como el original'], [1.7, 'Máxima']]} /></Grupo>}{children}</div></Pliegue>; }

// ───────── Mesa
export const altoPeli = (mudo = false) => (innerHeight < 460 ? 56 : innerHeight < 700 ? 74 : innerWidth < 900 ? 92 : 108) - (mudo ? 12 : 0);
export const usePeli = (d: Doc) => { const r = useMemo(() => rolloDe(d), [d.id]); return { cuadros: r, mudo: !tieneSonido(d), alVer: (a: number, b: number, n: number) => afina(d, a, b, n) }; };
export function Peli({ d, s, tira, amplia = true, alto }: { d: Doc; s: Suena; tira?: PTiraExtra; amplia?: boolean; alto?: number }) { const c = useCabeza(s, d), o = useOnda(d), p = usePeli(d); return <Tira onda={o} dur={infoV(d).dur} cabeza={c} alIr={(t) => irA(s, d, t)} amplia={amplia} alto={alto ?? altoPeli(p.mudo)} nombre={`Película de ${d.nombre}`} {...p} {...tira} />; }
interface PMesaV extends Pick<PPantalla, 'capa' | 'sobre' | 'claves'> { p: Pick<Props, 'h' | 'docs' | 'cambia' | 'anade'>; d: Doc; pon?: (d: Doc) => void; plan: PlanV; /** fuentes que suenan, si no es solo el vídeo */ docs?: Doc[]; tira?: PTiraExtra | null; cab?: ComponentChildren; mandos?: ComponentChildren; fin?: ComponentChildren; pie?: (d: Doc) => ComponentChildren; bucle?: boolean; children?: (s: Suena) => ComponentChildren; alSonar?: (s: Suena) => void }
/** Pantalla arriba, película debajo y, si hay varios, la fila de todos. */
export function MesaVideo({ p, d, pon, plan, docs = [d], tira, cab, mandos, fin, pie, bucle, capa, sobre, claves, children, alSonar }: PMesaV) {
  const reloj = useMemo(() => relojDe(plan), [plan]), s = useSuena(reloj, docs, { bucle }), antes = useRef(d.id); alSonar?.(s); useEffect(() => { if (antes.current !== d.id) { antes.current = d.id; s.para(); s.ve(0); } }, [d.id]);
  return <div class="mesa-video">{cab && <div class="mv-cab">{cab}</div>}<Pantalla key={d.id} {...{ s, plan, docs, capa, sobre, claves }} /><div class="mv-pie">{tira !== null && <Peli d={d} s={s} tira={tira} />}<Mandos s={s} total={duraV(plan)} fin={fin}>{mandos}</Mandos>{children?.(s)}</div>{pon && (p.docs.length > 1 || p.h.varios) && <LoteV p={p} d={d} pon={pon} pie={pie} />}</div>;
}
export function MiniV({ d, t }: { d: Doc; t?: number }) { const r = rolloDe(d).value, c = useRef<HTMLCanvasElement>(null), x = t === undefined ? r.xs[Math.floor(r.xs.length * 0.3)] : r.xs.reduce<typeof r.xs[number] | undefined>((a, q) => (!a || Math.abs(q.t - t) < Math.abs(a.t - t) ? q : a), undefined); useEffect(() => { const l = c.current; if (!l || !x) return; l.width = x.b.width; l.height = x.b.height; l.getContext('2d')!.drawImage(x.b, 0, 0); }, [x?.b]); return <span class="lote-v" aria-hidden="true"><canvas ref={c} /></span>; }
export function LoteV({ p: { h, docs, cambia, anade }, d, pon, pie }: { p: PMesaV['p']; d: Doc; pon: (d: Doc) => void; pie?: (d: Doc) => ComponentChildren }) {
  return <div class={`lote ${docs.length === 1 ? 'sola' : ''}`}>{docs.length > 1 && docs.map((x) => <div key={x.id} class={`lote-f ${x === d ? 'si' : ''}`}><button class="lote-b" aria-pressed={x === d} onClick={() => pon(x)}><MiniV d={x} /><span class="crece"><b>{x.nombre}</b><small>{pie?.(x) ?? <>{minutos(infoV(x).dur)} · {peso(x.peso)}</>}</small></span></button><button class="redondo chico" aria-label={`Quitar ${x.nombre}`} onClick={() => cambia(docs.filter((y) => y !== x))}><Icono n="x" t={18} /></button></div>)}{h.varios && <BotonArchivo acepta={h.acepta} varios alElegir={anade} clase="lote-mas"><Icono n="mas" t={20} />Añadir más</BotonArchivo>}</div>;
}
export const useCualV = (docs: Doc[]) => { const [id, pon] = useState(docs[0]?.id), d = docs.find((x) => x.id === id) ?? docs[0]; return [d, (x: Doc) => pon(x.id)] as const; };

// ───────── Trabajo
/** De uno en uno: el codificador del aparato no va más deprisa con dos a la vez. */
export async function loteV(docs: Doc[], { avance, senal }: Contexto, f: (d: Doc, av: (x: number | null) => void, i: number) => Promise<Archivo>, texto = 'Montando el vídeo'): Promise<Archivo[]> {
  const as: Archivo[] = [], luz = await despierta(), t = docs.reduce((a, d) => a + infoV(d).dur, 0); let k = 0; try { for (const [i, d] of docs.entries()) { if (senal.aborted) throw new Cancelado(); const q = infoV(d).dur / t, di = (x: number) => avance(Math.min(0.99, k + x * q), docs.length > 1 ? `${texto} · ${i + 1} de ${docs.length}` : texto); di(0); as.push(await f(d, (x) => x !== null && di(x), i)); k += q; } } finally { luz(); } return as;
}
/** Que el móvil no apague la pantalla a mitad: el navegador se pararía. */
export async function despierta() { const l = await (navigator as any).wakeLock?.request('screen').catch(() => null); return () => { void l?.release?.().catch(() => {}); }; }
export const haz = async (plan: PlanV, ds: Doc[], g: GuardaV, capas: Capa[], av: (x: number | null) => void, senal: AbortSignal) => (await guardaV(plan, ds, g, capas, av, senal));
export const nota = (r: { w: number; h: number }, dur: number) => `${r.w} × ${r.h} píxeles. Dura ${minutos(dur)}.`;
export const conVel = (s: Plan | null, vel: number): Plan | null => (s ? { ...s, vel } : null);
export { esMovil };
