// Quitar silencios: las pausas se pliegan a la vista y se oye ya sin ellas.
import { useMemo } from 'preact/hooks';
import type { Props, Taller } from '../tipos';
import type { Doc } from '../../nucleo/documento';
import { durado, infoYa, minutos, ondaDe, ondaLista } from '../../sonido/sonido';
import { PASOS, dura, type Onda, type Plan } from '../../sonido/tipos';
import type { Trozo } from '../../ui/Tira';
import { Desliza, Grupo, Nota, Pliegue } from '../../ui/piezas';
import { plural } from '../../nucleo/util';
import { INI_F, MesaPista, PanelFormato, guardar, lote, pistas, useCual, type OF } from './comun';
interface O extends OF { sens: number; min: number; aire: number; salva: Record<string, number[]> }
/** Dónde está el listón: entre el fondo y la voz de esa grabación. */
const listones = new WeakMap<Onda, [number, number]>(); const niveles = (o: Onda) => { let r = listones.get(o); if (!r) { const x: number[] = [], p = Math.max(1, Math.floor(o.n / 6000)); for (let i = 0; i < o.n; i += p) x.push(o.rms[i]); x.sort((a, b) => a - b); r = [Math.max(0.0006, x[Math.floor(x.length * 0.08)] ?? 0), Math.max(0.002, x[Math.floor(x.length * 0.88)] ?? 0)]; listones.set(o, r); } return r; };
export function silencios(o: Onda, dur: number, op: Pick<O, 'sens' | 'min' | 'aire'>): [number, number][] {
  const [f, v] = niveles(o), a = Math.log(f), b = Math.log(v), u = Math.exp(a + (b - a) * (0.12 + (op.sens / 100) * 0.7)), r: [number, number][] = [], hueco = Math.round(0.05 * PASOS); let ini = 0, suena = 0;
  const cierra = (z: number) => { if (z - ini >= op.min * PASOS) { const a0 = ini === 0 ? 0 : ini / PASOS + op.aire, z0 = z >= o.n - 1 ? dur : z / PASOS - op.aire; if (z0 - a0 > 0.08) r.push([a0, Math.min(dur, z0)]); } };
  for (let i = 0; i < o.n; i++) { if (o.rms[i] > u) { if (!suena) suena = i + 1; if (i + 1 - suena >= hueco) { if (ini >= 0) { cierra(suena - 1); ini = -1; } } } else { if (suena && ini >= 0) { /* chasquido suelto: sigue siendo silencio */ } if (ini < 0) ini = i; suena = 0; } } if (ini >= 0) cierra(o.n); return r;
}
const trozos = (d: Doc, o: Onda | null, op: O): Trozo[] => { const dur = infoYa(d)!.dur; if (!o?.lista) return [{ a: 0, b: dur, k: '0' }]; const xs: Trozo[] = [], sal = op.salva[d.id] ?? []; let t = 0; for (const [a, b] of silencios(o, dur, op)) { if (a > t + 0.001) xs.push({ a: t, b: a, k: 's' + a.toFixed(2) }); xs.push({ a, b, fuera: !sal.some((x) => x >= a && x < b), k: 'c' + a.toFixed(2) }); t = b; } if (t < dur - 0.001) xs.push({ a: t, b: dur, k: 'z' }); return xs; };
const planDe = (d: Doc, ts: Trozo[]): Plan => { const p: Plan = { partes: [] }; for (const t of ts) if (!t.fuera) { const u = p.partes.at(-1); if (u && Math.abs(u.b - t.a) < 1e-4) u.b = t.b; else p.partes.push({ d: d.id, a: t.a, b: t.b }); } return p; };
const Mesa = (p: Props<O>) => {
  const { docs, op, pon } = p, [d, ve] = useCual(docs), o = ondaDe(d).value, ts = useMemo(() => trozos(d, o, op), [d, o?.lista, op.sens, op.min, op.aire, op.salva, durado.value]), plan = useMemo(() => planDe(d, ts), [ts]);
  return <MesaPista p={p} d={d} pon={ve} plan={plan} tira={{ trozos: ts, plega: (i) => { const t = ts[i]; if (!t.k!.startsWith('c')) return; const xs = op.salva[d.id] ?? [], m = (t.a + t.b) / 2; pon({ salva: { ...op.salva, [d.id]: t.fuera ? [...xs, m] : xs.filter((x) => x < t.a || x >= t.b) } }); } }} pie={(x) => { const q = ondaDe(x).value; return q?.lista ? `${minutos(infoYa(x)!.dur)} → ${minutos(dura(planDe(x, trozos(x, q, op))))}` : 'Escuchando…'; }} />;
};
const Panel = ({ docs, op, pon }: Props<O>) => {
  const rs = docs.map((d) => { const o = ondaDe(d).value; return o?.lista ? { ts: trozos(d, o, op), dur: infoYa(d)!.dur } : null; }), ya = rs.every(Boolean), antes = docs.reduce((a, d) => a + infoYa(d)!.dur, 0), tras = rs.reduce((a, r, i) => a + (r ? dura(planDe(docs[i], r.ts)) : 0), 0), n = rs.reduce((a, r) => a + (r?.ts.filter((t) => t.fuera).length ?? 0), 0);
  return <><div class="grupo ahorro"><div class="ahorro-n"><b>{ya ? minutos(Math.round(tras)) : '…'}</b><span>{ya ? n ? `de ${minutos(Math.round(antes))} · ${plural(n, 'pausa')} menos` : 'No hay pausas que quitar' : 'Buscando las pausas'}</span></div><div class="ahorro-b"><i style={{ width: ya ? `${Math.max(1, (tras / antes) * 100)}%` : '100%' }} /></div></div>
    <Grupo><Desliza t="Listón del silencio" v={op.sens} min={0} max={100} pon={(sens) => pon({ sens })} dice={(v) => (v < 25 ? 'Solo lo muy callado' : v < 60 ? 'Normal' : v < 85 ? 'También susurros' : 'Muy exigente')} /></Grupo>
    <Grupo><Desliza t="Pausas de más de" v={op.min} min={0.2} max={3} paso={0.1} pon={(min) => pon({ min: Math.round(min * 10) / 10 })} dice={(v) => `${String(Math.round(v * 10) / 10).replace('.', ',')} s`} /></Grupo>
    <Grupo><Desliza t="Aire entre frases" v={op.aire} min={0} max={0.6} paso={0.05} pon={(aire) => pon({ aire })} dice={(v) => `${Math.round(v * 2000) / 1000}`.replace('.', ',') + ' s'} /></Grupo>
    {ya && !n && <Nota>Si oyes pausas, sube el listón.</Nota>}<Pliegue t="Formato"><PanelFormato {...{ op, pon, docs }} /></Pliegue></>;
};
export const silenciosT: Taller<O> = {
  fija: true, ini: () => ({ sens: 38, min: 0.6, aire: 0.15, salva: {}, ...INI_F }), Mesa, Panel, etiqueta: (d) => (d.length > 1 ? `Quitar silencios de ${d.length}` : 'Quitar silencios'),
  async hace(docs, op, c) { let antes = 0, tras = 0; const as = await lote(docs, c, async (d, t) => { const p = planDe(d, trozos(d, await ondaLista(d), op)); antes += infoYa(d)!.dur; tras += dura(p); return guardar(d, p, op, 'sin-silencios', t); }, 'Plegando las pausas'); return { archivos: as, titulo: as.length > 1 ? `${pistas(as.length)} sin esperas` : 'Sin esperas', nota: antes - tras > 0.5 ? `De ${minutos(Math.round(antes))} a ${minutos(tras)}: ganas ${minutos(antes - tras)}.` : 'Casi no había pausas.', zip: 'sin-silencios.zip' }; },
};
