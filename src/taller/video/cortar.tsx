// Cortar vídeo: la película es una tira de papel; se corta donde esté la línea y lo que sobra se pliega.
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Props, Taller } from '../tipos';
import type { Doc } from '../../nucleo/documento';
import type { Archivo } from '../../nucleo/entrega';
import { minutos } from '../../sonido/sonido';
import { Mandos, useCabeza, useSuena } from '../../ui/Tira';
import { relojDe, Pantalla } from '../../ui/Pantalla';
import { Grupo, Interruptor, Tiras } from '../../ui/piezas';
import { INI_C, PanelCorte, partesDe, quedan, useCorte, type OCorte } from '../audio/corte';
import { cartel, claveV, infoV, tieneSonido, trabajoV } from '../../video/video';
import { duraV, type PlanV } from '../../video/tipos';
import { INI_V, PanelV, Peli, aVideo, despierta, guardaDeV, haz, propioL, type OV } from './comun';
export interface OCortar extends OV, OCorte { como: 'exacto' | 'copia'; entra: boolean; sale: boolean }
type O = OCortar;
const deParte = (o: O, d: Doc, partes: PlanV['partes']): PlanV => ({ partes, lienzo: propioL(infoV(d)), ...(o.entra ? { entra: 0.7 } : {}), ...(o.sale ? { sale: 0.9 } : {}), sonido: tieneSonido(d) ? { partes, ...(o.entra ? { entra: 0.7 } : {}), ...(o.sale ? { sale: 0.9 } : {}) } : null });
const seCopia = (d: Doc) => /^(avc|hevc|vp9|vp8|av1)$/.test(infoV(d).codec), extCopia = (d: Doc) => { const f = infoV(d).f; return f === 'ts' ? 'mp4' : f; };
const Mesa = ({ docs, op, pon }: Props<O>) => {
  const d = docs[0], { dur } = infoV(d), plan = useMemo(() => deParte(op, d, partesDe(op, d.id, dur)), [d.id, op.ini, op.fin, op.cortes, op.fuera, op.entra, op.sale]), s = useSuena(useMemo(() => relojDe(plan), [plan]), docs), cab = useCabeza(s, d), { trozos, plega, asas, boton, vuelve } = useCorte(op, pon, dur, cab);
  return <div class="mesa-video"><Pantalla {...{ s, plan, docs }} /><div class="mv-pie"><Peli d={d} s={s} tira={{ trozos, plega, asas }} /><Mandos s={s} total={duraV(plan)} fin={vuelve}>{boton}</Mandos></div></div>;
};
const Panel = ({ docs: [d], op, pon }: Props<O>) => {
  const { dur } = infoV(d), ps = partesDe(op, d.id, dur), copia = seCopia(d) && (ps.length === 1 || op.modo === 'sueltos'), [real, ponR] = useState<number | null>(null), a = ps[0]?.a ?? 0; useEffect(() => { if (op.como === 'copia' && !copia) pon({ como: 'exacto' }); }, [copia]); useEffect(() => { if (op.como !== 'copia') return; let v = true; ponR(null); const t = setTimeout(() => claveV(d, a).then((x) => v && ponR(x), () => {}), 200); return () => { v = false; clearTimeout(t); }; }, [a, op.como]);
  return <><PanelCorte {...{ op, pon, dur }} junto="En un vídeo" />
    {seCopia(d) && <Grupo rotulo="Cómo se corta"><Tiras rotulo="Cómo se corta" valor={op.como} pon={(como) => pon({ como })} ops={[['exacto', 'Exacto'], ['copia', 'Al instante', !copia]]} /><p class="ayuda" style="margin-top:10px">{op.como === 'exacto' ? 'Corta en el punto justo. Tarda un poco porque vuelve a guardar la imagen.' : real !== null && a - real > 0.08 ? `No toca la imagen, así que solo puede empezar en un fotograma completo: en ${minutos(real, true)}.` : 'No toca la imagen ni pierde calidad, y termina en segundos.'}</p></Grupo>}
    {op.como === 'exacto' && <><Grupo><Interruptor on={op.entra} pon={(entra) => pon({ entra })} t="Abre desde negro" /><div style="height:14px" /><Interruptor on={op.sale} pon={(sale) => pon({ sale })} t="Se apaga al final" d="La imagen y el sonido, a la vez." /></Grupo><PanelV {...{ op, pon }} /></>}</>;
};
export const cortar: Taller<O> = {
  fija: true, ini: () => ({ ...INI_C, ...INI_V, como: 'exacto', entra: false, sale: false }), Mesa, Panel,
  falta: ([d], o) => { const q = quedan(o, infoV(d).dur); return (!q.length || q.reduce((a, t) => a + t.b - t.a, 0) < 0.05) && 'No queda ningún trozo que guardar.'; }, etiqueta: ([d], o) => { const n = quedan(o, infoV(d).dur).length; return n > 1 && o.modo === 'sueltos' ? `Guardar ${n} trozos` : 'Guardar el corte'; },
  async hace([d], o, { avance, senal }) {
    const i = infoV(d), q = quedan(o, i.dur), sueltos = o.modo === 'sueltos' && q.length > 1, lotes = sueltos ? q.map((t) => [{ d: d.id, a: t.a, b: t.b }]) : [partesDe(o, d.id, i.dur)], as: Archivo[] = [], luz = await despierta(); let dur = 0; try {
      for (const [n, ps] of lotes.entries()) { const av = (x: number | null) => x !== null && avance((n + x) / lotes.length, sueltos ? `${n + 1} de ${lotes.length}` : 'Cortando la película'), suf = sueltos ? String(n + 1).padStart(2, '0') : 'cortado'; av(0); dur += ps.reduce((a, x) => a + x.b - x.a, 0); if (o.como === 'copia' && ps.length === 1) { const f = extCopia(d), b = await trabajoV(av, senal).copia(cartel(d), { a: ps[0].a, b: ps[0].b, f }); if (b) { as.push(aVideo(d, b, suf, f)); continue; } } const p = deParte(o, d, ps); as.push(aVideo(d, (await haz(p, [d], guardaDeV(i, o, p.lienzo), [], av, senal)).b, suf, o.f)); }
    } finally { luz(); } return { archivos: as, titulo: as.length > 1 ? `${as.length} trozos listos` : 'Tu vídeo, cortado', nota: as.length > 1 ? undefined : `Dura ${minutos(dur)}.`, zip: 'trozos.zip' };
  },
};
