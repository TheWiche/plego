// Cortar: tijeras donde suena, y lo que sobra se pliega.
import { decimal } from '../../nucleo/idioma';
import { useMemo } from 'preact/hooks';
import type { Props, Taller } from '../tipos';
import type { Archivo } from '../../nucleo/entrega';
import { durado, infoYa, minutos, origen, trabajo } from '../../sonido/sonido';
import { dura, type Plan } from '../../sonido/tipos';
import { Mandos, Tira, irA, useCabeza, useOnda, useSuena } from '../../ui/Tira';
import { Desliza, Grupo, Nota } from '../../ui/piezas';
import { INI_F, PanelFormato, aAudio, altoTira, guardaDe, propio, seCopia, type OF } from './comun';
import { INI_C, PanelCorte, partesDe, quedan, useCorte, type OCorte } from './corte';
interface O extends OF, OCorte { entra: number; sale: number }
const planDe = (o: O, d: string, dur: number): Plan => ({ partes: partesDe(o, d, dur), entra: o.entra || undefined, sale: o.sale || undefined });
const Mesa = ({ docs, op, pon }: Props<O>) => {
  const d = docs[0]; void durado.value; const dur = infoYa(d)!.dur, plan = useMemo(() => planDe(op, d.id, dur), [op.ini, op.fin, op.cortes, op.fuera, op.entra, op.sale, dur]), s = useSuena(plan, docs), onda = useOnda(d), cab = useCabeza(s, d), { trozos, plega, asas, boton, vuelve } = useCorte(op, pon, dur, cab);
  return <div class="mesa-tira"><div class="mesa-tira-centro"><Tira onda={onda} dur={dur} cabeza={cab} alIr={(t) => irA(s, d, t)} amplia alto={altoTira()} nombre={`Sonido de ${d.nombre}`} {...{ trozos, plega, asas }} /><Mandos s={s} total={dura(plan)} fin={vuelve}>{boton}</Mandos></div></div>;
};
const Panel = ({ docs, op, pon }: Props<O>) => {
  const dur = infoYa(docs[0])!.dur, plan = planDe(op, docs[0].id, dur);
  return <><PanelCorte {...{ op, pon, dur }} />
    <Grupo><Desliza t="Entrada suave" v={op.entra} min={0} max={5} paso={0.5} pon={(entra) => pon({ entra })} dice={(v) => (v ? `${decimal(String(v))} s` : 'No')} /><div style="height:14px" /><Desliza t="Final suave" v={op.sale} min={0} max={5} paso={0.5} pon={(sale) => pon({ sale })} dice={(v) => (v ? `${decimal(String(v))} s` : 'No')} /></Grupo>
    <PanelFormato {...{ op, pon, docs }} copia={seCopia(infoYa(docs[0])!) && !op.entra && !op.sale && (plan.partes.length === 1 || op.modo === 'sueltos')} />{op.f === 'copia' && <Nota>Conserva el sonido original. El corte puede moverse unas centésimas de segundo.</Nota>}</>;
};
export const cortar: Taller<O> = {
  fija: true, ini: () => ({ ...INI_C, entra: 0, sale: 0, ...INI_F }), Mesa, Panel,
  falta: (docs, o) => { const p = planDe(o, '', infoYa(docs[0])!.dur); return dura(p) < 0.05 && 'No queda ningún trozo que guardar.'; }, etiqueta: (docs, o) => { const n = quedan(o, infoYa(docs[0])!.dur).length; return n > 1 && o.modo === 'sueltos' ? `Guardar ${n} trozos` : 'Guardar el corte'; },
  async hace([d], o, { avance, senal }) {
    const i = infoYa(d)!, plan = planDe(o, d.id, i.dur), g = guardaDe(i, o), planes = o.modo === 'sueltos' && quedan(o, i.dur).length > 1 ? quedan(o, i.dur).map((t): Plan => ({ partes: [{ d: d.id, a: t.a, b: t.b }], entra: plan.entra, sale: plan.sale })) : [plan], as: Archivo[] = [];
    for (const [n, p] of planes.entries()) { const t = trabajo((x) => x !== null && avance((n + x) / planes.length, planes.length > 1 ? `${n + 1} de ${planes.length}` : 'Cortando'), senal), suf = planes.length > 1 ? String(n + 1).padStart(2, '0') : 'cortado'; const c = o.f === 'copia' && p.partes.length === 1 && !p.entra && !p.sale ? await t.copia(origen(d), p.partes[0].a, p.partes[0].b, i.tags) : null; as.push(c ? aAudio(d, c.blob, suf, c.ext) : aAudio(d, await t.guarda(p, [origen(d)], o.f === 'copia' ? { ...g, f: propio(i) } : g), suf, g.f)); }
    return { archivos: as, titulo: as.length > 1 ? `${as.length} trozos listos` : 'Tu audio, cortado', nota: as.length > 1 ? undefined : `Dura ${minutos(dura(plan))}.`, zip: 'trozos.zip' };
  },
};
