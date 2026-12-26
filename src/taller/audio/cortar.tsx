// Cortar: tijeras donde suena, y lo que sobra se pliega.
import { useEffect, useMemo } from 'preact/hooks';
import type { Props, Taller } from '../tipos';
import type { Archivo } from '../../nucleo/entrega';
import { acota, uid } from '../../nucleo/util';
import { durado, infoYa, minutos, origen, trabajo } from '../../sonido/sonido';
import { dura, type Parte, type Plan } from '../../sonido/tipos';
import { Mandos, Tira, irA, useCabeza, useOnda, useSuena, type Trozo } from '../../ui/Tira';
import { Icono } from '../../ui/Icono';
import { avisar, Desliza, Grupo, Nota, Tiras, Texto } from '../../ui/piezas';
import { INI_F, PanelFormato, aAudio, altoTira, guardaDe, propio, seCopia, type OF } from './comun';
interface E { ini: number; fin: number | null; cortes: { id: string; t: number }[]; fuera: string[] }
interface O extends OF, E { modo: 'junto' | 'sueltos'; entra: number; sale: number; atras: E[] }
const foto = (o: O): E => ({ ini: o.ini, fin: o.fin, cortes: o.cortes, fuera: o.fuera });
const lee = (s: string) => { const p = s.trim().replace(',', '.').split(':').map(Number); return p.length && p.every((x) => Number.isFinite(x) && x >= 0) ? p.reduce((a, x) => a * 60 + x, 0) : null; };
/** Trozos de papel, de principio a fin; los bordes recortados salen plegados. */
function trozos(o: E, dur: number): (Trozo & { k: string; borde?: boolean })[] { const fin = Math.min(o.fin ?? dur, dur), cs = o.cortes.filter((c) => c.t > o.ini + 0.02 && c.t < fin - 0.02).sort((a, b) => a.t - b.t), xs: (Trozo & { k: string; borde?: boolean })[] = []; if (o.ini > 0.005) xs.push({ a: 0, b: o.ini, fuera: true, k: 'ini', borde: true }); let a = o.ini, k = '0'; for (const c of [...cs, { id: '', t: fin }]) { xs.push({ a, b: c.t, fuera: o.fuera.includes(k), k }); a = c.t; k = c.id; } if (fin < dur - 0.005) xs.push({ a: fin, b: dur, fuera: true, k: 'fin', borde: true }); return xs; }
const quedan = (o: E, dur: number) => trozos(o, dur).filter((t) => !t.fuera);
const planDe = (o: O, d: string, dur: number): Plan => { const ps: Parte[] = []; for (const t of quedan(o, dur)) { const u = ps.at(-1); if (u && Math.abs(u.b - t.a) < 1e-6) u.b = t.b; else ps.push({ d, a: t.a, b: t.b }); } return { partes: ps, entra: o.entra || undefined, sale: o.sale || undefined }; };
const Mesa = ({ docs, op, pon }: Props<O>) => {
  const d = docs[0]; void durado.value; const dur = infoYa(d)!.dur, plan = useMemo(() => planDe(op, d.id, dur), [op.ini, op.fin, op.cortes, op.fuera, op.entra, op.sale, dur]), s = useSuena(plan, docs), onda = useOnda(d), cab = useCabeza(s, d), ts = useMemo(() => trozos(op, dur), [op.ini, op.fin, op.cortes, op.fuera, dur]), fin = Math.min(op.fin ?? dur, dur);
  const con = (p: Partial<E>) => pon({ ...p, atras: [...op.atras.slice(-60), foto(op)] }), corta = () => { const t = cab.peek(); if (t < op.ini + 0.05 || t > fin - 0.05 || op.cortes.some((c) => Math.abs(c.t - t) < 0.05)) return avisar('Mueve la línea hasta donde quieras cortar.'); const id = uid(), en = ts.find((x) => t > x.a && t < x.b); con({ cortes: [...op.cortes, { id, t }], ...(en?.fuera && !en.borde ? { fuera: [...op.fuera, id] } : {}) }); };
  const plega = (i: number) => { const t = ts[i]; if (t.borde) return con(t.k === 'ini' ? { ini: 0 } : { fin: null }); if (!t.fuera && quedan(op, dur).length === 1) return avisar('Es el único trozo que queda.'); con({ fuera: t.fuera ? op.fuera.filter((k) => k !== t.k) : [...op.fuera, t.k] }); }, deshaz = () => { const u = op.atras.at(-1); if (u) pon({ ...u, atras: op.atras.slice(0, -1) }); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.target as Element).closest?.('input,textarea,select')) return; if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); deshaz(); } else if (/^[cs]$/i.test(e.key) && !e.ctrlKey && !e.metaKey) corta(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  const vecinos = (t: number) => { const xs = [op.ini, fin, ...op.cortes.map((c) => c.t)].filter((x) => Math.abs(x - t) > 1e-9).sort((a, b) => a - b); return { min: (xs.filter((x) => x < t).at(-1) ?? 0) + 0.05, max: (xs.find((x) => x > t) ?? dur) - 0.05 }; }, prev = useMemo(() => ({ e: null as E | null }), []), al = (p: Partial<E>) => { prev.e ??= foto(op); pon(p); }, suelta = () => { if (prev.e) { const e = prev.e; prev.e = null; pon({ atras: [...op.atras.slice(-60), e] }); } };
  return <div class="mesa-tira"><div class="mesa-tira-centro"><Tira onda={onda} dur={dur} trozos={ts} cabeza={cab} alIr={(t) => irA(s, d, t)} amplia alto={altoTira()} nombre={`Sonido de ${d.nombre}`} plega={plega}
    asas={[{ id: 'ini', t: op.ini, min: 0, max: vecinos(op.ini).max, pon: (ini) => al({ ini }), fin: suelta, nombre: 'Principio', lado: 'ini' }, ...op.cortes.filter((c) => c.t > op.ini && c.t < fin).map((c) => ({ id: c.id, t: c.t, ...vecinos(c.t), pon: (t: number) => al({ cortes: op.cortes.map((x) => (x.id === c.id ? { ...x, t } : x)) }), fin: suelta, nombre: 'Corte', lado: 'corte' as const })), { id: 'fin', t: fin, min: vecinos(fin).min, max: dur, pon: (f) => al({ fin: f >= dur - 0.001 ? null : f }), fin: suelta, nombre: 'Final', lado: 'fin' }]} />
    <Mandos s={s} total={dura(plan)} fin={<button class="redondo" aria-label="Deshacer" disabled={!op.atras.length} onClick={deshaz}><Icono n="deshacer" t={22} /></button>}><button class="boton coral" onClick={corta}><Icono n="tijeras" t={21} />Cortar aquí</button></Mandos></div></div>;
};
const Panel = ({ docs, op, pon }: Props<O>) => {
  const dur = infoYa(docs[0])!.dur, q = quedan(op, dur), plan = planDe(op, docs[0].id, dur), fin = Math.min(op.fin ?? dur, dur), hora = (t: number, max: number, f: (v: number) => void) => ({ valor: minutos(t, true), pon: () => {}, inputMode: 'text' as const, onChange: (e: any) => { const v = lee(e.currentTarget.value); if (v !== null) f(acota(v, 0, max)); else e.currentTarget.value = minutos(t, true); } });
  return <><div class="grupo ahorro"><div class="ahorro-n"><b>{minutos(dura(plan), true)}</b><span>de {minutos(dur, true)}{q.length > 1 ? ` · ${q.length} trozos` : ''}</span></div><div class="ahorro-b"><i style={{ width: `${Math.max(1, (dura(plan) / dur) * 100)}%` }} /></div></div>
    <Grupo><div class="dos"><Texto t="Empieza en" {...hora(op.ini, fin - 0.1, (ini) => pon({ ini, atras: [...op.atras, foto(op)] }))} /><Texto t="Acaba en" {...hora(fin, dur, (f) => pon({ fin: Math.max(op.ini + 0.1, f), atras: [...op.atras, foto(op)] }))} /></div></Grupo>
    {q.length > 1 && <Grupo rotulo="Los trozos que quedan"><Tiras rotulo="Los trozos que quedan" valor={op.modo} pon={(modo) => pon({ modo })} ops={[['junto', 'En un audio'], ['sueltos', 'Uno por uno']]} /></Grupo>}
    <Grupo><Desliza t="Entrada suave" v={op.entra} min={0} max={5} paso={0.5} pon={(entra) => pon({ entra })} dice={(v) => (v ? `${String(v).replace('.', ',')} s` : 'No')} /><div style="height:14px" /><Desliza t="Final suave" v={op.sale} min={0} max={5} paso={0.5} pon={(sale) => pon({ sale })} dice={(v) => (v ? `${String(v).replace('.', ',')} s` : 'No')} /></Grupo>
    <PanelFormato {...{ op, pon, docs }} copia={seCopia(infoYa(docs[0])!) && !op.entra && !op.sale && (plan.partes.length === 1 || op.modo === 'sueltos')} />{op.f === 'copia' && <Nota>Conserva el sonido original. El corte puede moverse unas centésimas de segundo.</Nota>}</>;
};
export const cortar: Taller<O> = {
  fija: true, ini: () => ({ ini: 0, fin: null, cortes: [], fuera: [], modo: 'junto', entra: 0, sale: 0, atras: [], ...INI_F }), Mesa, Panel,
  falta: (docs, o) => { const p = planDe(o, '', infoYa(docs[0])!.dur); return dura(p) < 0.05 && 'No queda ningún trozo que guardar.'; }, etiqueta: (docs, o) => { const n = quedan(o, infoYa(docs[0])!.dur).length; return n > 1 && o.modo === 'sueltos' ? `Guardar ${n} trozos` : 'Guardar el corte'; },
  async hace([d], o, { avance, senal }) {
    const i = infoYa(d)!, plan = planDe(o, d.id, i.dur), g = guardaDe(i, o), planes = o.modo === 'sueltos' && quedan(o, i.dur).length > 1 ? quedan(o, i.dur).map((t): Plan => ({ partes: [{ d: d.id, a: t.a, b: t.b }], entra: plan.entra, sale: plan.sale })) : [plan], as: Archivo[] = [];
    for (const [n, p] of planes.entries()) { const t = trabajo((x) => x !== null && avance((n + x) / planes.length, planes.length > 1 ? `${n + 1} de ${planes.length}` : 'Cortando'), senal), suf = planes.length > 1 ? String(n + 1).padStart(2, '0') : 'cortado'; const c = o.f === 'copia' && p.partes.length === 1 && !p.entra && !p.sale ? await t.copia(origen(d), p.partes[0].a, p.partes[0].b, i.tags) : null; as.push(c ? aAudio(d, c.blob, suf, c.ext) : aAudio(d, await t.guarda(p, [origen(d)], o.f === 'copia' ? { ...g, f: propio(i) } : g), suf, g.f)); }
    return { archivos: as, titulo: as.length > 1 ? `${as.length} trozos listos` : 'Tu audio, cortado', nota: as.length > 1 ? undefined : `Dura ${minutos(dura(plan))}.`, zip: 'trozos.zip' };
  },
};
