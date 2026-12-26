// Tijeras sobre una tira de papel, sea de sonido o de película: cortes, trozos plegados, asas y deshacer.
import { useEffect, useMemo } from 'preact/hooks';
import type { ReadonlySignal } from '@preact/signals';
import { acota, uid } from '../../nucleo/util';
import { minutos } from '../../sonido/sonido';
import { dura, type Parte, type Plan } from '../../sonido/tipos';
import type { Asa, Trozo } from '../../ui/Tira';
import { avisar, Grupo, Texto, Tiras } from '../../ui/piezas';
import { Icono } from '../../ui/Icono';
export interface Corte { ini: number; fin: number | null; cortes: { id: string; t: number }[]; fuera: string[] }
export interface OCorte extends Corte { modo: 'junto' | 'sueltos'; atras: Corte[] }
export const INI_C: OCorte = { ini: 0, fin: null, cortes: [], fuera: [], modo: 'junto', atras: [] };
const foto = (o: Corte): Corte => ({ ini: o.ini, fin: o.fin, cortes: o.cortes, fuera: o.fuera });
export const lee = (s: string) => { const p = s.trim().replace(',', '.').split(':').map(Number); return p.length && p.every((x) => Number.isFinite(x) && x >= 0) ? p.reduce((a, x) => a * 60 + x, 0) : null; };
/** Trozos de papel, de principio a fin; los bordes recortados salen plegados. */
export function trozos(o: Corte, dur: number): (Trozo & { k: string; borde?: boolean })[] { const fin = Math.min(o.fin ?? dur, dur), cs = o.cortes.filter((c) => c.t > o.ini + 0.02 && c.t < fin - 0.02).sort((a, b) => a.t - b.t), xs: (Trozo & { k: string; borde?: boolean })[] = []; if (o.ini > 0.005) xs.push({ a: 0, b: o.ini, fuera: true, k: 'ini', borde: true }); let a = o.ini, k = '0'; for (const c of [...cs, { id: '', t: fin }]) { xs.push({ a, b: c.t, fuera: o.fuera.includes(k), k }); a = c.t; k = c.id; } if (fin < dur - 0.005) xs.push({ a: fin, b: dur, fuera: true, k: 'fin', borde: true }); return xs; }
export const quedan = (o: Corte, dur: number) => trozos(o, dur).filter((t) => !t.fuera);
export const partesDe = (o: Corte, d: string, dur: number): Parte[] => { const ps: Parte[] = []; for (const t of quedan(o, dur)) { const u = ps.at(-1); if (u && Math.abs(u.b - t.a) < 1e-6) u.b = t.b; else ps.push({ d, a: t.a, b: t.b }); } return ps; };
export function useCorte(op: OCorte, pon: (p: Partial<OCorte>) => void, dur: number, cab: ReadonlySignal<number>) {
  const ts = useMemo(() => trozos(op, dur), [op.ini, op.fin, op.cortes, op.fuera, dur]), fin = Math.min(op.fin ?? dur, dur);
  const con = (p: Partial<Corte>) => pon({ ...p, atras: [...op.atras.slice(-60), foto(op)] }), corta = () => { const t = cab.peek(); if (t < op.ini + 0.05 || t > fin - 0.05 || op.cortes.some((c) => Math.abs(c.t - t) < 0.05)) return avisar('Mueve la línea hasta donde quieras cortar.'); const id = uid(), en = ts.find((x) => t > x.a && t < x.b); con({ cortes: [...op.cortes, { id, t }], ...(en?.fuera && !en.borde ? { fuera: [...op.fuera, id] } : {}) }); };
  const plega = (i: number) => { const t = ts[i]; if (t.borde) return con(t.k === 'ini' ? { ini: 0 } : { fin: null }); if (!t.fuera && quedan(op, dur).length === 1) return avisar('Es el único trozo que queda.'); con({ fuera: t.fuera ? op.fuera.filter((k) => k !== t.k) : [...op.fuera, t.k] }); }, deshaz = () => { const u = op.atras.at(-1); if (u) pon({ ...u, atras: op.atras.slice(0, -1) }); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.target as Element).closest?.('input,textarea,select')) return; if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); deshaz(); } else if (/^[cs]$/i.test(e.key) && !e.ctrlKey && !e.metaKey) corta(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  const vecinos = (t: number) => { const xs = [op.ini, fin, ...op.cortes.map((c) => c.t)].filter((x) => Math.abs(x - t) > 1e-9).sort((a, b) => a - b); return { min: (xs.filter((x) => x < t).at(-1) ?? 0) + 0.05, max: (xs.find((x) => x > t) ?? dur) - 0.05 }; }, prev = useMemo(() => ({ e: null as Corte | null }), []), al = (p: Partial<Corte>) => { prev.e ??= foto(op); pon(p); }, suelta = () => { if (prev.e) { const e = prev.e; prev.e = null; pon({ atras: [...op.atras.slice(-60), e] }); } };
  const asas: Asa[] = [{ id: 'ini', t: op.ini, min: 0, max: vecinos(op.ini).max, pon: (ini) => al({ ini }), fin: suelta, nombre: 'Principio', lado: 'ini' }, ...op.cortes.filter((c) => c.t > op.ini && c.t < fin).map((c) => ({ id: c.id, t: c.t, ...vecinos(c.t), pon: (t: number) => al({ cortes: op.cortes.map((x) => (x.id === c.id ? { ...x, t } : x)) }), fin: suelta, nombre: 'Corte', lado: 'corte' as const })), { id: 'fin', t: fin, min: vecinos(fin).min, max: dur, pon: (f) => al({ fin: f >= dur - 0.001 ? null : f }), fin: suelta, nombre: 'Final', lado: 'fin' }];
  return { trozos: ts, plega, asas, boton: <button class="boton coral" onClick={corta}><Icono n="tijeras" t={21} />Cortar aquí</button>, vuelve: <button class="redondo" aria-label="Deshacer" disabled={!op.atras.length} onClick={deshaz}><Icono n="deshacer" t={22} /></button> };
}
/** Cuánto queda, de dónde a dónde y qué se hace con los trozos. */
export function PanelCorte({ op, pon, dur, junto = 'En un audio' }: { op: OCorte; pon: (p: Partial<OCorte>) => void; dur: number; junto?: string }) {
  const q = quedan(op, dur), l = dura({ partes: partesDe(op, '', dur) } as Plan), fin = Math.min(op.fin ?? dur, dur), hora = (t: number, max: number, f: (v: number) => void) => ({ valor: minutos(t, true), pon: () => {}, inputMode: 'text' as const, onChange: (e: any) => { const v = lee(e.currentTarget.value); if (v !== null) f(acota(v, 0, max)); else e.currentTarget.value = minutos(t, true); } });
  return <><div class="grupo ahorro"><div class="ahorro-n"><b>{minutos(l, true)}</b><span>de {minutos(dur, true)}{q.length > 1 ? ` · ${q.length} trozos` : ''}</span></div><div class="ahorro-b"><i style={{ width: `${Math.max(1, (l / dur) * 100)}%` }} /></div></div>
    <Grupo><div class="dos"><Texto t="Empieza en" {...hora(op.ini, fin - 0.1, (ini) => pon({ ini, atras: [...op.atras, foto(op)] }))} /><Texto t="Acaba en" {...hora(fin, dur, (f) => pon({ fin: Math.max(op.ini + 0.1, f), atras: [...op.atras, foto(op)] }))} /></div></Grupo>
    {q.length > 1 && <Grupo rotulo="Los trozos que quedan"><Tiras rotulo="Los trozos que quedan" valor={op.modo} pon={(modo) => pon({ modo })} ops={[['junto', junto], ['sueltos', 'Uno por uno']]} /></Grupo>}</>;
}
