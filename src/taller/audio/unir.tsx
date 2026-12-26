// Unir: tiras de papel una debajo de otra; el orden se cambia arrastrando y se oye entero antes de guardar.
import { useMemo } from 'preact/hooks';
import type { Props, Taller } from '../tipos';
import type { Doc } from '../../nucleo/documento';
import { durado, infoYa, minutos, ondaLista, origenes, trabajo } from '../../sonido/sonido';
import { dura, type Plan } from '../../sonido/tipos';
import { Mandos, Tira, irA, useCabeza, useOnda, useSuena, type Suena } from '../../ui/Tira';
import { recoloca, useArrastre } from '../../ui/arrastre';
import { BotonArchivo } from '../../ui/Soltar';
import { Icono } from '../../ui/Icono';
import { Desliza, Grupo, Interruptor, Tiras } from '../../ui/piezas';
import { acota } from '../../nucleo/util';
import { INI_F, PanelFormato, aAudio, guardaDe, propio, type OF } from './comun';
interface O extends OF { entre: 'nada' | 'pausa' | 'mezcla'; seg: number; iguala: boolean; lufs: Record<string, number>; entra: boolean }
const planDe = (docs: Doc[], o: O): Plan => { void durado.value; const m = docs.map((d) => o.lufs[d.id]).filter((x) => x > -60), meta = Math.min(-14, m.length ? Math.max(...m) : -16); return { partes: docs.map((d, i) => { const l = o.lufs[d.id]; return { d: d.id, a: 0, b: infoYa(d)!.dur, ...(i && o.entre === 'pausa' ? { hueco: o.seg } : {}), ...(i && o.entre === 'mezcla' ? { cruce: o.seg } : {}), ...(o.iguala && l > -60 ? { gana: acota(meta - l, -24, 24) } : {}) }; }), ...(o.iguala ? { gana: 0, limita: true } : {}) }; };
const mideTodos = (docs: Doc[], pon: (f: (o: O) => Partial<O>) => void) => { for (const d of docs) void ondaLista(d).then((x) => pon((o) => ({ lufs: { ...o.lufs, [d.id]: x.lufs } }))); };
function Fila({ d, i, n, s, quita, gana, tecla }: { d: Doc; i: number; n: number; s: Suena; quita: () => void; gana: number; tecla: (e: any) => void }) {
  const o = useOnda(d), c = useCabeza(s, d), dur = infoYa(d)!.dur; return <article data-id={d.id} class="fila-tira movible" tabIndex={0} aria-label={`${d.nombre}, posición ${i + 1} de ${n}. Alt y flechas para mover`} onKeyDown={tecla}><header><span class="fila-n">{i + 1}</span><b class="crece">{d.nombre}</b><small>{minutos(dur)}</small><button class="redondo chico" aria-label={`Quitar ${d.nombre}`} onClick={quita}><Icono n="x" t={18} /></button></header><Tira onda={o} dur={dur} cabeza={c} alto={64} gana={10 ** (gana / 20)} nombre={`Sonido de ${d.nombre}`} /><button class="fila-toca" tabIndex={-1} aria-label={`Escuchar desde ${d.nombre}`} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); irA(s, d, ((e.clientX - r.left) / r.width) * dur); }} /></article>;
}
const Mesa = ({ h, docs, op, pon, cambia, anade }: Props<O>) => {
  const plan = useMemo(() => planDe(docs, op), [docs, op.entre, op.seg, op.iguala, op.lufs, durado.value]), s = useSuena(plan, docs), { caja, tecla } = useArrastre<HTMLDivElement>({ ids: docs.map((d) => d.id), activo: true, mueve: (ids, a) => cambia(recoloca(docs, ids, a)) }); useMemo(() => { const f = docs.filter((d) => !(d.id in op.lufs)); if (f.length) mideTodos(f, (g) => { vivo.o = { ...vivo.o!, ...g(vivo.o!) }; pon({ lufs: vivo.o!.lufs }); }); }, [docs]); vivo.o = { ...op, lufs: { ...vivo.o?.lufs, ...op.lufs } };
  return <div class="mesa-tira"><div class={`filas ${op.entre}`} ref={caja}>{docs.map((d, i) => <Fila key={d.id} {...{ d, i, s }} n={docs.length} gana={plan.partes[i]?.gana ?? 0} tecla={(e) => tecla(e, d.id)} quita={() => cambia(docs.filter((x) => x !== d))} />)}<BotonArchivo acepta={h.acepta} varios alElegir={anade} clase="lote-mas"><Icono n="mas" t={20} />Añadir audios</BotonArchivo></div><div class="mandos-pie"><Mandos s={s} total={dura(plan)} /></div></div>;
};
const vivo = { o: null as O | null };
const Panel = ({ docs, op, pon }: Props<O>) => <>
  <Grupo rotulo="Entre uno y otro"><Tiras rotulo="Entre uno y otro" valor={op.entre} pon={(entre) => pon({ entre, seg: entre === 'mezcla' ? 3 : 1 })} ops={[['nada', 'Seguido'], ['pausa', 'Pausa'], ['mezcla', 'Mezcla']]} />{op.entre !== 'nada' && <div style="margin-top:16px"><Desliza t={op.entre === 'pausa' ? 'Silencio' : 'Se funden durante'} v={op.seg} min={0.5} max={op.entre === 'pausa' ? 5 : 12} paso={0.5} pon={(seg) => pon({ seg })} dice={(v) => `${String(v).replace('.', ',')} s`} /></div>}</Grupo>
  <Grupo><Interruptor on={op.iguala} pon={(iguala) => pon({ iguala })} t="Mismo volumen" d="Que ninguno suene más flojo que otro." /></Grupo><PanelFormato {...{ op, pon, docs }} /></>;
export const unir: Taller<O> = {
  fija: true, minimo: 2, ini: (docs) => { vivo.o = null; return { entre: 'nada', seg: 1, iguala: true, lufs: {}, entra: false, ...INI_F, f: docs.every((d) => propio(infoYa(d)!) === propio(infoYa(docs[0])!)) ? 'igual' : 'mp3' }; }, Mesa, Panel,
  falta: (docs) => docs.length < 2 && 'Añade al menos otro audio para unirlos.', etiqueta: (docs) => (docs.length > 1 ? `Unir ${docs.length} audios` : 'Unir'),
  async hace(docs, o, { avance, senal }) { let op = o; if (o.iguala) { avance(null, 'Midiendo el volumen'); const lufs = { ...o.lufs }; for (const d of docs) if (!(d.id in lufs)) lufs[d.id] = (await ondaLista(d)).lufs; op = { ...o, lufs }; } const plan = planDe(docs, op), is = docs.map((d) => infoYa(d)!), g = guardaDe({ ...is[0], ch: Math.max(...is.map((i) => i.ch)), kbps: Math.max(...is.map((i) => (i.codec === 'pcm' ? 0 : i.kbps))) }, o); const b = await trabajo((x) => x !== null && avance(x, 'Pegando las tiras'), senal).guarda(plan, origenes(docs), { ...g, tags: undefined }); return { archivos: [aAudio(docs[0], b, 'unidos', g.f)], titulo: `${docs.length} audios en uno`, nota: `Dura ${minutos(dura(plan))}.` }; },
};
