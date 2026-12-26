// Volumen, ruido, velocidad y tono: se oye el cambio mientras se mueve.
import { useMemo } from 'preact/hooks';
import { signal } from '@preact/signals';
import type { Props, Taller } from '../tipos';
import type { Doc } from '../../nucleo/documento';
import { acota } from '../../nucleo/util';
import { infoYa, minutos, ondaDe, ondaLista } from '../../sonido/sonido';
import { dura, lineal, type Onda, type Plan } from '../../sonido/tipos';
import { Icono } from '../../ui/Icono';
import { Cartas, Desliza, Grupo, Interruptor, Nota, Pliegue } from '../../ui/piezas';
import { INI_F, MesaPista, PanelFormato, enteroDe, guardar, lote, mide, pistas, useCual, useMide, type OF } from './comun';
import { LOCAL } from '../../nucleo/idioma';
const listo = (o: Onda | null | undefined) => (o?.lista ? o : null), signo = (v: number, u: string) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString(LOCAL, { maximumFractionDigits: 1 })} ${u}`;
/** Una onda suelta como señal, para dibujar resultados. */
const useSenal = (o: Onda | null | undefined) => { const s = useMemo(() => signal<Onda | null>(null), []); if (o && s.peek() !== o) queueMicrotask(() => { s.value = o; }); return o ? s : undefined; };

// ───────── Volumen
interface OV extends OF { modo: 'oido' | 'voces' | 'pico' | 'mano'; meta: number; db: number }
const nivelado = (d: Doc): Plan => ({ ...enteroDe(d), nivela: 0.8 });
const subida = (o: { lufs: number; techo: number }, op: OV) => (op.modo === 'mano' ? op.db : op.modo === 'pico' ? acota(-0.5 - o.techo, -20, 40) : acota(op.meta - o.lufs, -30, 36));
const planV = (d: Doc, o: { lufs: number; techo: number } | null, op: OV): Plan => ({ ...(op.modo === 'voces' ? nivelado(d) : enteroDe(d)), gana: o ? subida(o, op) : 0, limita: true });
const MesaV = (p: Props<OV>) => {
  const { docs, op } = p, [d, pon] = useCual(docs), o = listo(ondaDe(d).value), corto = infoYa(d)!.dur < 1800, m = useMide(d, op.modo === 'voces' ? nivelado(d) : null), base = op.modo === 'voces' ? m : o, g = base ? subida(base, op) : 0, plan = useMemo(() => planV(d, base, op), [d, base, op]), s = useSenal(op.modo === 'voces' && corto ? m?.onda : null); void corto;
  return <MesaPista p={p} d={d} pon={pon} plan={plan} antes onda={s} tira={{ gana: lineal(g) }} rotulo={base ? <><b>{signo(g, 'dB')}</b> {g > 0.5 ? 'más alto' : g < -0.5 ? 'más bajo' : 'casi igual'}</> : 'Midiendo…'} pie={(x) => { const q = listo(ondaDe(x).value); return q ? op.modo === 'voces' ? 'Voces igualadas' : signo(subida(q, op), 'dB') : 'Midiendo…'; }} />;
};
const PanelV = ({ docs, op, pon }: Props<OV>) => <><Grupo><Cartas rotulo="Cómo ajustarlo" valor={op.modo} pon={(modo) => pon({ modo })} ops={[{ v: 'oido', t: 'Que se oiga bien', d: docs.length > 1 ? 'Todos al mismo nivel, como en las plataformas.' : 'Al nivel de las plataformas de música.' }, { v: 'voces', t: 'Igualar voces', d: 'Sube a quien habla lejos y baja a quien grita.' }, { v: 'pico', t: 'Lo máximo sin tocar nada', d: 'Sube todo por igual hasta el límite.' }, { v: 'mano', t: 'A mi gusto' }]} /></Grupo>
  {op.modo === 'mano' ? <Grupo><Desliza t="Volumen" v={op.db} min={-20} max={30} pon={(db) => pon({ db })} dice={(v) => signo(v, 'dB')} /></Grupo> : op.modo !== 'pico' && <Grupo><Desliza t="Nivel" v={op.meta} min={-24} max={-8} pon={(meta) => pon({ meta })} dice={(v) => (v <= -20 ? 'Suave' : v <= -16 ? 'Pódcast' : v <= -13 ? 'Música' : 'Muy alto')} /></Grupo>}
  <Pliegue t="Formato"><PanelFormato {...{ op, pon, docs }} /></Pliegue></>;
export const volumenT: Taller<OV> = { fija: true, ini: () => ({ modo: 'oido', meta: -14, db: 6, ...INI_F }), Mesa: MesaV, Panel: PanelV,
  async hace(docs, op, c) { const as = await lote(docs, c, async (d, t) => guardar(d, planV(d, op.modo === 'voces' ? await mide(d, nivelado(d)).promesa : op.modo === 'mano' ? { lufs: 0, techo: 0 } : await ondaLista(d), op), op, 'volumen', t), 'Ajustando el volumen'); return { archivos: as, titulo: as.length > 1 ? `${pistas(as.length)} al mismo nivel` : 'Ahora se oye bien', zip: 'audios-volumen.zip' }; } };

// ───────── Ruido
interface OR extends OF { modo: 'voz' | 'fondo'; k: number; alza: boolean }
const planR = (d: Doc, op: OR, lufs?: number): Plan => ({ ...enteroDe(d), ruido: { modo: op.modo, k: op.k / 100 }, ...(op.modo === 'voz' ? { ch: 1 as const } : {}), ...(op.alza && lufs !== undefined ? { gana: acota(-16 - lufs, -20, 24), limita: true } : {}) });
const MesaR = (p: Props<OR>) => { const { docs, op } = p, [d, pon] = useCual(docs), corto = infoYa(d)!.dur < 480, base = useMemo(() => planR(d, op), [d, op.modo, op.k]), m = useMide(d, corto ? base : null), o = listo(ondaDe(d).value), lufs = m?.lufs ?? o?.lufs, plan = useMemo(() => planR(d, op, lufs), [d, op, lufs]), g = op.alza && lufs !== undefined ? lineal(acota(-16 - lufs, -20, 24)) : 1, s = useSenal(m?.onda); return <MesaPista p={p} d={d} pon={pon} plan={plan} antes onda={s} tira={{ gana: g }} rotulo={corto && !m ? <><Icono n="girad" t={17} clase="girando" /> Limpiando…</> : undefined} />; };
const PanelR = ({ docs, op, pon }: Props<OR>) => <><Grupo><Cartas rotulo="Qué limpiar" valor={op.modo} pon={(modo) => pon({ modo })} ops={[{ v: 'voz', t: 'Salvar la voz', d: 'Quita todo lo que no sea alguien hablando.' }, { v: 'fondo', t: 'Ruido constante', d: 'Soplidos, ventiladores y zumbidos. Sirve para música.' }]} /></Grupo><Grupo><Desliza t="Fuerza" v={op.k} min={10} max={100} paso={5} pon={(k) => pon({ k })} dice={(v) => `${v} %`} /></Grupo><Grupo><Interruptor on={op.alza} pon={(alza) => pon({ alza })} t="Y subir el volumen" d="Al nivel de un pódcast." /></Grupo>{op.modo === 'voz' && docs.some((d) => infoYa(d)!.dur > 1200) && <Nota>Es una grabación larga: limpiarla llevará unos minutos.</Nota>}<Pliegue t="Formato"><PanelFormato {...{ op, pon, docs }} /></Pliegue></>;
export const ruidoT: Taller<OR> = { fija: true, ini: () => ({ modo: 'voz', k: 90, alza: true, ...INI_F }), Mesa: MesaR, Panel: PanelR, etiqueta: (d) => (d.length > 1 ? `Limpiar ${pistas(d.length)}` : 'Quitar el ruido'),
  async hace(docs, op, c) { const as = await lote(docs, c, async (d, t) => { let l: number | undefined; if (op.alza) l = infoYa(d)!.dur < 480 ? (await mide(d, planR(d, op)).promesa).lufs : (await ondaLista(d)).lufs; return guardar(d, planR(d, op, l), op, 'limpio', t); }, 'Quitando el ruido'); return { archivos: as, titulo: as.length > 1 ? `${pistas(as.length)} sin ruido` : 'Tu audio, más limpio', zip: 'audios-limpios.zip' }; } };

// ───────── Velocidad y tono
interface OW extends OF { vel: number; tono: number; cinta: boolean }
const planW = (d: Doc, op: OW): Plan => ({ ...enteroDe(d), vel: op.vel, ...(op.cinta ? { cinta: true } : { tono: op.tono }) });
const veces = (v: number) => `${v.toLocaleString(LOCAL, { maximumFractionDigits: 2 })}×`;
const MesaW = (p: Props<OW>) => { const { docs, op } = p, [d, pon] = useCual(docs), plan = useMemo(() => planW(d, op), [d, op.vel, op.tono, op.cinta]), ts = op.cinta ? 12 * Math.log2(op.vel) : op.tono; return <MesaPista p={p} d={d} pon={pon} plan={plan} antes rotulo={<><b>{veces(op.vel)}</b>{Math.abs(ts) > 0.05 && <> · {signo(ts, Math.abs(ts) === 1 ? 'semitono' : 'semitonos')}</>}</>} pie={(x) => `${minutos(infoYa(x)!.dur)} → ${minutos(dura(planW(x, op)))}`} />; };
const PanelW = ({ docs, op, pon }: Props<OW>) => { const s = docs.reduce((a, d) => a + infoYa(d)!.dur, 0); return <><div class="grupo ahorro"><div class="ahorro-n"><b>{minutos(s / op.vel)}</b><span>en vez de {minutos(s)}</span></div></div>
  <Grupo><Desliza t="Velocidad" v={op.vel} min={0.5} max={3} paso={0.05} pon={(vel) => pon({ vel: Math.round(vel * 20) / 20 })} dice={veces} /><div class="fila junta fichas">{[0.75, 1, 1.25, 1.5, 2].map((v) => <button type="button" key={v} aria-pressed={op.vel === v} onClick={() => pon({ vel: v })}>{veces(v)}</button>)}</div></Grupo>
  {!op.cinta && <Grupo><Desliza t="Tono" v={op.tono} min={-12} max={12} pon={(tono) => pon({ tono })} dice={(v) => (v ? signo(v, Math.abs(v) === 1 ? 'semitono' : 'semitonos') : 'El suyo')} /></Grupo>}<Grupo><Interruptor on={op.cinta} pon={(cinta) => pon({ cinta })} t="Como una cinta" d="Más rápido suena más agudo; más lento, más grave." /></Grupo><Pliegue t="Formato"><PanelFormato {...{ op, pon, docs }} /></Pliegue></>; };
export const velocidadT: Taller<OW> = { fija: true, ini: () => ({ vel: 1.25, tono: 0, cinta: false, ...INI_F }), Mesa: MesaW, Panel: PanelW, falta: (_d, o) => o.vel === 1 && !o.tono && 'Mueve la velocidad o el tono para cambiar algo.',
  async hace(docs, op, c) { const as = await lote(docs, c, (d, t) => guardar(d, planW(d, op), op, op.vel !== 1 ? `${op.vel}x` : `tono${op.tono > 0 ? '+' : ''}${op.tono}`, t), 'Cambiando el paso'); return { archivos: as, titulo: as.length > 1 ? `${pistas(as.length)} a tu ritmo` : 'A tu ritmo', zip: 'audios.zip' }; } };
