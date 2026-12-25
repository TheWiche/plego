// Ampliar: la red neuronal rehace el detalle; si la foto es enorme o hay prisa, un estirado limpio.
import type { Props, Taller } from '../tipos';
import type { Doc } from '../../nucleo/documento';
import { Cancelado, esMovil } from '../../nucleo/util';
import { aArchivo, guardaPixeles, info, pixeles, saldra, type Lista } from '../../imagen/foto';
import { ia } from '../../imagen/ia';
import { hilo } from '../../imagen/taller';
import { guardado } from '../../nucleo/bandeja';
import { Rollo, useInfos, type Dato } from '../../ui/Fotos';
import { Cartas, Grupo, Lista as Elegir, Nota, Pliegue, Tiras } from '../../ui/piezas';
import { imagenes } from './comun';
interface O { x: 2 | 4; modo: 'detalle' | 'rapido'; f: 'igual' | 'jpg' | 'png' | 'webp' }
const MP = 1e6, tope = (x: number) => (esMovil() ? (x === 4 ? 1.3 : 4) : x === 4 ? 6 : 14) * MP, grande = (i: Dato | undefined, x: number) => !!i && i.w * i.h > tope(x);
/** Segundos por megapíxel de entrada, medidos en este equipo. */
const ritmo = () => guardado.lee('ritmo-ampliar', esMovil() ? 90 : 50), dura = (s: number) => (s < 8 ? 'unos segundos' : s < 50 ? `unos ${Math.round(s / 10) * 10} segundos` : s < 100 ? 'un minuto y pico' : `unos ${Math.round(s / 60)} minutos`);
const Panel = ({ docs, op, pon }: Props<O>) => {
  const is = useInfos(docs), hay = docs.map((d) => is.get(d.id)), seg = hay.reduce((a, i) => a + (i && !grande(i, op.x) ? ((i.w * i.h) / MP) * ritmo() + 1 : 1), 0), g = hay.filter((i) => grande(i, op.x)).length;
  return <><Grupo rotulo="Cuánto crece"><Tiras rotulo="Cuánto crece" valor={op.x} pon={(x) => pon({ x })} ops={[[2, 'El doble'], [4, 'El cuádruple']]} /></Grupo>
    <Grupo rotulo="Cómo"><Cartas rotulo="Cómo" valor={op.modo} pon={(modo) => pon({ modo })} ops={[{ v: 'detalle', t: 'Rehaciendo el detalle', d: `Bordes y texturas nítidos. En este equipo, ${dura(seg)}.` }, { v: 'rapido', t: 'Estirado limpio', d: 'Al momento, suave y sin inventar nada.' }]} /></Grupo>
    {op.modo === 'detalle' && g > 0 && <Grupo><Nota icono="ojo">{docs.length === 1 ? 'Ya es muy grande' : `${g} ya ${g === 1 ? 'es muy grande' : 'son muy grandes'}`} para rehacer el detalle aquí: {docs.length === 1 || g === 1 ? 'saldrá' : 'saldrán'} con el estirado limpio.</Nota></Grupo>}
    <Pliegue t="Más ajustes"><Elegir t="Guardar como" valor={op.f} pon={(f) => pon({ f })} ops={[['igual', 'El mismo formato'], ['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']]} /></Pliegue></>;
};
export const ampliar: Taller<O> = {
  ini: () => ({ x: 2, modo: 'detalle', f: 'igual' }), Panel, etiqueta: (d) => (d.length > 1 ? `Ampliar ${d.length}` : 'Ampliar'),
  Mesa: ({ h, docs, op, cambia, anade }) => <div class="pasa-v"><Rollo {...{ h, docs, cambia, anade }} pie={(_, i) => (i ? <>{i.w} × {i.h} → <b>{i.w * op.x} × {i.h * op.x}</b></> : '…')} /></div>,
  async hace(docs, op, { avance, senal }) {
    const ls: Lista[] = []; let est = 0; for (const [k, d] of docs.entries()) {
      if (senal.aborted) throw new Cancelado(); const i = await info(d), pre = docs.length > 1 ? `${k + 1} de ${docs.length} · ` : '', av = (f: number | null, t?: string) => avance(f === null ? null : (k + f) / docs.length, pre + (t ?? '')); av(null, 'Abriendo la foto'); if (i.w * op.x > 16000 || i.h * op.x > 16000 || i.w * i.h * op.x * op.x > 1.6e8) throw new Error('memory'); const c = await pixeles(d); let r;
      if (op.modo === 'rapido' || grande(i, op.x)) { av(null, 'Estirando la foto'); est += +(op.modo !== 'rapido'); r = await hilo(undefined, senal).crece(c, c.w * op.x, c.h * op.x); } else { let t0 = 0; r = await ia((f, t) => { if (f !== null && !t0 && /detalle/.test(t ?? '')) t0 = performance.now(); av(f, t); }, senal).amplia(c, op.x); if (t0 && i.w * i.h > 1e5) guardado.pon('ritmo-ampliar', Math.round(((performance.now() - t0) / 1000 / ((i.w * i.h) / MP)) * 10) / 10); }
      av(null, 'Guardando'); const f = saldra(i, { f: op.f, q: 0 }), g = (f === 'svg' || f === 'gif' ? 'png' : f) as 'jpg'; ls.push(await guardaPixeles(r, g, g === ('png' as string) ? 100 : 91, senal));
    }
    const as = ls.map((l, i) => aArchivo(docs[i], l, `x${op.x}`)); return { archivos: as, zip: 'imagenes-ampliadas.zip', titulo: as.length > 1 ? `${imagenes(as.length)} más grandes` : `Ahora mide ${ls[0].w} × ${ls[0].h}`, nota: est ? 'Por su tamaño se ha usado el estirado limpio.' : undefined, compara: as.length === 1 ? [docs[0].datos, as[0].datos] : undefined };
  },
};
export type { Doc };
