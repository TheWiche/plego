// Tono de llamada: una ventana de papel sobre la canción, siempre de la duración justa.
import { useEffect, useMemo } from 'preact/hooks';
import type { Props, Taller } from '../tipos';
import { acota } from '../../nucleo/util';
import { infoYa, minutos, ondaDe, ondaLista, origen, trabajo } from '../../sonido/sonido';
import { PASOS, type Onda, type Plan } from '../../sonido/tipos';
import { Mandos, Tira, useCabeza, useOnda, useSuena } from '../../ui/Tira';
import { useVentanaTira } from '../../ui/Ventana';
import { Icono } from '../../ui/Icono';
import { Cartas, Desliza, Grupo, Interruptor } from '../../ui/piezas';
import { aAudio, altoTira } from './comun';
interface O { ini: number; largo: number; para: 'iphone' | 'android'; entra: boolean; sale: boolean; alza: boolean; tocado: boolean }
const TOPE = { iphone: 30, android: 40 };
/** El tramo con más fuerza, empezando donde el sonido sube. */
export function mejorMomento(o: Onda, l: number) { const n = Math.round(l * PASOS), N = o.n - n; if (N <= 0) return 0; const ac = new Float64Array(o.n + 1); for (let i = 0; i < o.n; i++) ac[i + 1] = ac[i] + o.rms[i]; const m = (a: number, b: number) => (ac[Math.min(o.n, b)] - ac[Math.max(0, a)]) / Math.max(1, Math.min(o.n, b) - Math.max(0, a)); let q = 0, p = -1; for (let i = 0; i < N; i += 10) { const v = m(i, i + n) + 0.6 * Math.max(0, m(i, i + 200) - m(i - 200, i)); if (v > p) { p = v; q = i; } } return q / PASOS; }
const planDe = (o: O, d: string): Plan => ({ partes: [{ d, a: o.ini, b: o.ini + o.largo }], entra: o.entra ? 1 : undefined, sale: o.sale ? 2 : undefined, ...(o.alza ? { gana: alza.db, limita: true } : {}) }); const alza = { db: 0 };
const Mesa = ({ docs, op, pon }: Props<O>) => {
  const d = docs[0], dur = infoYa(d)!.dur, o = useOnda(d); if (o.value?.lista) alza.db = acota(-12 - o.value.lufs, 0, 18); const plan = useMemo(() => planDe(op, d.id), [op, o.value?.lista]), s = useSuena(plan, docs, { bucle: true }), cab = useCabeza(s, d), tope = Math.min(TOPE[op.para], dur), { mueve, trozos, asas, capa } = useVentanaTira({ ini: op.ini, largo: op.largo, dur, max: tope, nombre: 'del tono', pon: (p) => pon({ ...p, tocado: true }) });
  useEffect(() => { if (o.value?.lista && !op.tocado) pon({ ini: mejorMomento(o.value, op.largo) }); }, [o.value?.lista]);
  return <div class="mesa-tira"><div class="mesa-tira-centro"><Tira onda={o} dur={dur} cabeza={cab} alIr={(t) => { if (t < op.ini || t > op.ini + op.largo) mueve(t - op.largo / 2); else s.ve(t - op.ini); }} amplia alto={altoTira()} nombre={`Sonido de ${d.nombre}`} {...{ trozos, asas, capa }} />
    <Mandos s={s} total={op.largo} fin={<span class="redondo" title="Suena en bucle"><Icono n="bucle" t={21} /></span>}><button class="boton mesa" disabled={!o.value?.lista} onClick={() => pon({ ini: mejorMomento(o.value!, op.largo), tocado: true })}><Icono n="chispa" t={20} />Mejor momento</button></Mandos></div></div>;
};
const Panel = ({ docs, op, pon }: Props<O>) => { const dur = infoYa(docs[0])!.dur, tope = Math.floor(Math.min(TOPE[op.para], dur)); return <><Grupo><Cartas rotulo="Para qué teléfono" valor={op.para} pon={(para) => pon({ para, largo: Math.min(op.largo, TOPE[para], dur) })} ops={[{ v: 'iphone', t: 'iPhone', d: 'M4R, hasta 30 segundos' }, { v: 'android', t: 'Android', d: 'MP3, hasta 40 segundos' }]} /></Grupo>
  {tope > 5 && <Grupo><Desliza t="Duración" v={Math.round(op.largo)} min={5} max={tope} pon={(largo) => pon({ largo, ini: Math.min(op.ini, dur - largo) })} dice={(v) => `${v} s`} /></Grupo>}
  <Grupo><Interruptor on={op.alza} pon={(alza) => pon({ alza })} t="Bien alto" d="Sube el volumen sin que distorsione." /><div style="height:12px" /><Interruptor on={op.entra} pon={(entra) => pon({ entra })} t="Empieza suave" /><div style="height:12px" /><Interruptor on={op.sale} pon={(sale) => pon({ sale })} t="Acaba suave" /></Grupo></>; };
const Como = ({ iphone }: { iphone: boolean }) => iphone ? <><b>Para ponerlo en el iPhone:</b> guárdalo en Archivos, ábrelo, toca Compartir y elige «Usar como tono». Si no te sale esa opción, ábrelo en GarageBand y expórtalo como tono.</> : <><b>Para ponerlo en Android:</b> entra en Ajustes, Sonido, Tono de llamada, y elige este archivo.</>;
export const tono: Taller<O> = {
  fija: true, ini: ([d]) => { const dur = infoYa(d)!.dur, ios = /iPhone|iPad|Mac OS/.test(navigator.userAgent), o = ondaDe(d).peek(); const largo = Math.min(ios ? 30 : 30, dur); return { ini: o?.lista ? mejorMomento(o, largo) : 0, largo, para: ios ? 'iphone' : 'android', entra: false, sale: true, alza: true, tocado: false }; }, Mesa, Panel,
  async hace([d], op, { avance, senal }) { avance(null, 'Escuchando la canción'); const o = await ondaLista(d); alza.db = acota(-12 - o.lufs, 0, 18); let q = op; if (!op.tocado) q = { ...op, ini: mejorMomento(o, op.largo) }; const f = op.para === 'iphone' ? 'm4r' : 'mp3', i = infoYa(d)!, b = await trabajo((x) => x !== null && avance(x, 'Creando el tono'), senal).guarda(planDe(q, d.id), [origen(d)], { f, kbps: 192, tags: i.tags }); return { archivos: [aAudio(d, b, 'tono', f)], titulo: 'Tu tono está listo', nota: <Como iphone={op.para === 'iphone'} /> }; },
};
