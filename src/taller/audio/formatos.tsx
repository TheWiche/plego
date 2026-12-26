// Convertir, comprimir y sacar el sonido de un vídeo.
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Props, Taller } from '../tipos';
import type { Doc } from '../../nucleo/documento';
import { signal } from '@preact/signals';
import { peso, plural, uid } from '../../nucleo/util';
import { infoYa, minutos, origen, trabajo, infoDe } from '../../sonido/sonido';
import type { Formato, Guardar, Info, Plan } from '../../sonido/tipos';
import { Icono } from '../../ui/Icono';
import { Cartas, Contador, Grupo, Nota, Pliegue, Tiras, avisar } from '../../ui/piezas';
import { useSuena } from '../../ui/Tira';
import { MesaPista, NOMBRE_A, aAudio, enteroDe, lote, pesara, pistas, propio, quePierde, seCopia, useCual } from './comun';
const DE: Record<string, string> = { aac: 'AAC', mp3: 'MP3', opus: 'OPUS', vorbis: 'OGG', flac: 'FLAC', pcm: 'WAV', amr: 'AMR', wma: 'WMA', aiff: 'AIFF', caf: 'CAF', ac3: 'AC3', eac3: 'AC3' }, nom = (i: Info) => DE[i.codec] ?? i.codec.toUpperCase();
const Cambio = ({ a, b, extra }: { a: string; b: string; extra?: string }) => <span class="cambio-f"><i>{a}</i><Icono n="der" t={15} /><i class="a">{b}</i>{extra && <span>{extra}</span>}</span>;

// ───────── Convertir
interface OC { f: Formato; kbps: number; bits: 16 | 24; ch: 0 | 1 | 2 }
const guardaC = (i: Info, op: OC): Guardar => ({ f: op.f, kbps: op.kbps || Math.min(320, Math.max(i.ch === 1 || op.ch === 1 ? 96 : 192, quePierde(propio(i)) ? Math.ceil(i.kbps * 1.15) : 256)), bits: op.bits, tags: i.tags }), planC = (d: Doc, op: OC): Plan => ({ ...enteroDe(d), ...(op.ch ? { ch: op.ch } : {}) });
const MesaC = (p: Props<OC>) => { const { docs, op } = p, [d, pon] = useCual(docs), i = infoYa(d)!, plan = useMemo(() => planC(d, op), [d, op.ch]); return <MesaPista p={p} d={d} pon={pon} plan={plan} rotulo={<Cambio a={nom(i)} b={NOMBRE_A[op.f]} extra={`≈ ${peso(pesara(guardaC(i, op), i.dur, i, op.ch || Math.min(2, i.ch)))}`} />} pie={(x) => { const j = infoYa(x)!; return <Cambio a={nom(j)} b={NOMBRE_A[op.f]} />; }} />; };
const PanelC = ({ op, pon }: Props<OC>) => <><Grupo><Cartas rotulo="A qué formato" valor={op.f as 'mp3'} pon={(f) => pon({ f })} ops={[{ v: 'mp3', t: 'MP3', d: 'Se abre en todas partes.' }, { v: 'wav', t: 'WAV', d: 'Sin pérdida, para editar. Pesa mucho.' }, { v: 'm4a', t: 'M4A', d: 'Mejor que MP3 al mismo peso.' }, { v: 'ogg', t: 'OGG', d: 'Libre, para juegos y webs.' }, { v: 'flac', t: 'FLAC', d: 'Sin pérdida y a la mitad de peso.' }] as { v: 'mp3'; t: string; d: string }[]} /></Grupo>
  {quePierde(op.f) && <Grupo rotulo="Calidad"><Tiras rotulo="Calidad" valor={op.kbps} pon={(kbps) => pon({ kbps })} ops={[[0, 'Auto'], [128, 'Media'], [192, 'Alta'], [320, 'Máxima']]} /></Grupo>}{op.f === 'wav' && <Grupo rotulo="Detalle"><Tiras rotulo="Detalle" valor={op.bits} pon={(bits) => pon({ bits })} ops={[[16, '16 bits'], [24, '24 bits']]} /></Grupo>}
  <Pliegue t="Más ajustes"><Grupo rotulo="Canales"><Tiras rotulo="Canales" valor={op.ch} pon={(ch) => pon({ ch })} ops={[[0, 'Los suyos'], [1, 'Mono'], [2, 'Estéreo']]} /></Grupo></Pliegue></>;
export const convertir: Taller<OC> = { fija: true, ini: (docs) => ({ f: docs.every((d) => infoYa(d)!.codec === 'mp3') ? 'wav' : 'mp3', kbps: 0, bits: 16, ch: 0 }), Mesa: MesaC, Panel: PanelC, etiqueta: (d, o) => `Convertir${d.length > 1 ? ` ${d.length}` : ''} a ${NOMBRE_A[o.f]}`,
  async hace(docs, op, c) { const as = await lote(docs, c, async (d, t) => { const g = guardaC(infoYa(d)!, op); return aAudio(d, await t.guarda(planC(d, op), [origen(d)], g), '', g.f); }, `Pasando a ${NOMBRE_A[op.f]}`); return { archivos: as, titulo: as.length > 1 ? `${pistas(as.length)} en ${NOMBRE_A[op.f]}` : `Tu audio, en ${NOMBRE_A[op.f]}`, zip: `audios-${op.f}.zip` }; } };

// ───────── Comprimir
interface OP { modo: 'buena' | 'media' | 'voz' | 'tope'; tope: number; f: 'mp3' | 'm4a' }
interface Aprieta { g: Guardar; ch: 1 | 2; sr?: number; igual?: boolean; corto?: boolean }
function aprieta(i: Info, pesa: number, op: OP): Aprieta {
  const ch = Math.min(2, i.ch) as 1 | 2, m4 = op.f === 'm4a'; let k: number, c: 1 | 2 = ch, sr: number | undefined;
  if (op.modo === 'tope') { k = Math.floor((op.tope * 8 * 0.965) / i.dur) - 1; if (pesa <= op.tope * 1000) return { g: { f: op.f, kbps: i.kbps }, ch, igual: true }; if (k < (m4 ? 64 : 80)) c = 1; const min = m4 ? 16 : 24, corto = k < min; k = Math.min(k, 320); if (!m4) { const KB = [24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]; k = KB.filter((x) => x <= k).at(-1) ?? 24; } k = Math.max(min, k); sr = k / c < 32 ? 22050 : k / c < 48 ? 32000 : undefined; return { g: { f: op.f, kbps: k, tags: { titulo: i.tags.titulo, autor: i.tags.autor, album: i.tags.album } }, ch: c, sr, corto }; }
  if (op.modo === 'voz') { k = m4 ? 32 : 40; c = 1; sr = m4 ? 24000 : 22050; } else k = (op.modo === 'buena' ? (m4 ? 128 : 160) : m4 ? 80 : 96) / (ch === 1 ? 1.6 : 1); k = Math.round(k); const f = propio(i), igual = quePierde(f) && !i.video && i.kbps <= k * 1.08; return { g: { f: op.f, kbps: k, tags: op.modo === 'voz' ? { titulo: i.tags.titulo, autor: i.tags.autor } : i.tags }, ch: c, sr, igual };
}
const planP = (d: Doc, a: Aprieta): Plan => ({ ...enteroDe(d), ch: a.ch, ...(a.sr ? { sr: a.sr } : {}) }), saldraP = (d: Doc, op: OP) => { const i = infoYa(d)!, a = aprieta(i, d.peso, op); return a.igual ? d.peso : pesara({ ...a.g }, i.dur, i, a.ch); };
const MesaP = (p: Props<OP>) => {
  const { docs, op } = p, [d, pon] = useCual(docs), i = infoYa(d)!, plan = useMemo(() => enteroDe(d), [d, i.dur]), a = aprieta(i, d.peso, op), clave = JSON.stringify([d.id, a.g.f, a.g.kbps, a.ch, a.sr]);
  return <MesaPista p={p} d={d} pon={pon} plan={plan} rotulo={<><b>{peso(saldraP(d, op))}</b> en vez de {peso(d.peso)}</>} pie={(x) => `${peso(x.peso)} → ${peso(saldraP(x, op))}`} mandos={<Muestra key={clave} d={d} a={a} />} />;
};
/** Doce segundos ya comprimidos, para juzgar con el oído. */
function Muestra({ d, a }: { d: Doc; a: Aprieta }) {
  const [m, pon] = useState<Doc | null>(null), [va, ponVa] = useState(false), dur = infoYa(d)!.dur, plan = useMemo(() => (m ? { partes: [{ d: m.id, a: 0, b: infoYa(m)!.dur }] } : null), [m]), s = useSuena(plan, m ? [m] : []); useEffect(() => { if (m && !s.suena.value) s.alterna(); }, [m]);
  const oye = async () => { if (m) return s.alterna(); ponVa(true); try { const de = Math.max(0, Math.min(dur - 12, dur * 0.3)), b = await trabajo().guarda({ ...planP(d, a), partes: [{ d: d.id, a: de, b: Math.min(dur, de + 12) }] }, [origen(d)], a.g), x: Doc = { id: uid(), nombre: 'muestra', tipo: 'audio', datos: b, peso: b.size, paginas: signal(0), giro: signal(0) }; await infoDe(x); pon(x); } catch { avisar('No se ha podido preparar la muestra.', { mal: true }); } finally { ponVa(false); } };
  return <button class="boton mesa" disabled={va || a.igual} onClick={oye}><Icono n={va ? 'girad' : s.suena.value ? 'pausa' : 'altavoz'} t={20} clase={va ? 'girando' : ''} />Oír cómo queda</button>;
}
const PanelP = ({ docs, op, pon }: Props<OP>) => { const antes = docs.reduce((a, d) => a + d.peso, 0), ahora = docs.reduce((a, d) => a + saldraP(d, op), 0), as = docs.map((d) => aprieta(infoYa(d)!, d.peso, op)); return <><div class="grupo ahorro"><div class="ahorro-n"><b>{peso(ahora)}</b><span>de {peso(antes)}</span></div><div class="ahorro-b"><i style={{ width: `${Math.max(2, (ahora / antes) * 100)}%` }} /></div></div>
  <Grupo><Cartas rotulo="Cuánto apretar" valor={op.modo} pon={(modo) => pon({ modo })} ops={[{ v: 'buena', t: 'Música', d: 'Suena casi como el original.' }, { v: 'media', t: 'Equilibrada', d: 'Para enviar canciones y notas.' }, { v: 'voz', t: 'Solo voz', d: 'Clases y reuniones. Lo más ligero.' }, { v: 'tope', t: 'Hasta un peso', d: 'Para el correo o un formulario.' }]} /></Grupo>
  {op.modo === 'tope' && <Grupo rotulo="Peso máximo por audio"><Tiras rotulo="Peso máximo" valor={op.tope} pon={(tope) => pon({ tope })} ops={[[1000, '1 MB'], [5000, '5 MB'], [10000, '10 MB'], [25000, '25 MB']]} /><div style="margin-top:12px"><Contador t="Otro (en MB)" v={op.tope / 1000} min={0.1} max={2000} paso={1} pon={(v) => pon({ tope: Math.round(v * 1000) })} /></div>{as.some((a) => a.corto) && <Nota clase="mal">Es demasiado largo para ese peso. Córtalo o quítale los silencios.</Nota>}</Grupo>}
  {as.some((a) => a.igual) && op.modo !== 'tope' && <Nota>{as.every((a) => a.igual) ? 'Ya pesa muy poco: a este nivel saldría igual.' : 'Los que ya pesan poco salen como están.'}</Nota>}
  <Grupo rotulo="Formato"><Tiras rotulo="Formato" valor={op.f} pon={(f) => pon({ f })} ops={[['mp3', 'MP3'], ['m4a', 'M4A, más ligero']]} /></Grupo></>; };
const comprimir: Taller<OP> = { fija: true, ini: () => ({ modo: 'media', tope: 10000, f: 'mp3' }), Mesa: MesaP, Panel: PanelP, etiqueta: (d) => (d.length > 1 ? `Comprimir ${pistas(d.length)}` : 'Comprimir'),
  async hace(docs, op, c) { const antes = docs.reduce((a, d) => a + d.peso, 0); let ig = 0, largos = 0; const as = await lote(docs, c, async (d, t) => { const a = aprieta(infoYa(d)!, d.peso, op); if (a.igual) { ig++; return { nombre: d.nombre, datos: d.datos }; } const b = await t.guarda(planP(d, a), [origen(d)], a.g); if (b.size >= d.peso) { ig++; return { nombre: d.nombre, datos: d.datos }; } if (op.modo === 'tope' && b.size > op.tope * 1000) largos++; return aAudio(d, b, 'comprimido', a.g.f); }, 'Apretando'); return { archivos: as, antes, titulo: ig === docs.length ? 'No puede pesar menos' : as.length > 1 ? `${pistas(as.length)} más ligeros` : 'Tu audio, más ligero', nota: largos ? `${largos === 1 ? 'Uno no ha bajado' : `${largos} no han bajado`} de ${peso(op.tope * 1000)}.` : ig ? 'Lo que ya iba justo sale como estaba.' : undefined, zip: 'audios-comprimidos.zip' }; } };
export { comprimir };

// ───────── Vídeo a MP3
interface OX { f: 'mp3' | 'copia' | 'm4a' | 'wav'; kbps: number }
const guardaX = (i: Info, op: OX): Guardar => ({ f: op.f === 'copia' ? propio(i) : op.f, kbps: op.kbps, tags: i.tags });
const MesaX = (p: Props<OX>) => { const { docs, op } = p, [d, pon] = useCual(docs), i = infoYa(d)!, plan = useMemo(() => enteroDe(d), [d, i.dur]), b = op.f === 'copia' ? (seCopia(i) ? NOMBRE_A[propio(i)] : 'M4A') : NOMBRE_A[op.f]; return <MesaPista p={p} d={d} pon={pon} plan={plan} rotulo={<Cambio a={i.video ? 'VÍDEO' : nom(i)} b={b} extra={`≈ ${peso(op.f === 'copia' ? (i.dur * i.kbps * 1000) / 8 : pesara(guardaX(i, op), i.dur, i))}`} />} pie={(x) => `${minutos(infoYa(x)!.dur)} · ${peso(x.peso)}`} />; };
const PanelX = ({ op, pon }: Props<OX>) => <><Grupo><Cartas rotulo="Cómo lo quieres" valor={op.f} pon={(f) => pon({ f })} ops={[{ v: 'mp3', t: 'MP3', d: 'Se abre en todas partes.' }, { v: 'copia', t: 'Tal cual', d: 'El sonido original, sin tocarlo. Tarda segundos.' }, { v: 'm4a', t: 'M4A', d: 'Más ligero.' }, { v: 'wav', t: 'WAV', d: 'Para editarlo después.' }]} /></Grupo>{(op.f === 'mp3' || op.f === 'm4a') && <Grupo rotulo="Calidad"><Tiras rotulo="Calidad" valor={op.kbps} pon={(kbps) => pon({ kbps })} ops={[[128, 'Media'], [192, 'Alta'], [320, 'Máxima']]} /></Grupo>}</>;
export const video: Taller<OX> = { fija: true, ini: () => ({ f: 'mp3', kbps: 192 }), Mesa: MesaX, Panel: PanelX, etiqueta: (d) => (d.length > 1 ? `Sacar el sonido de ${d.length}` : 'Sacar el sonido'),
  async hace(docs, op, c) { const as = await lote(docs, c, async (d, t) => { const i = infoYa(d)!; if (op.f === 'copia') { const r = seCopia(i) ? await t.copia(origen(d), 0, i.dur + 1, i.tags) : null; if (r) return aAudio(d, r.blob, '', r.ext); return aAudio(d, await trabajo(undefined, c.senal).guarda(enteroDe(d), [origen(d)], { f: 'm4a', kbps: 192, tags: i.tags }), '', 'm4a'); } return aAudio(d, await t.guarda(enteroDe(d), [origen(d)], guardaX(i, op)), '', op.f); }, 'Sacando el sonido'); return { archivos: as, titulo: as.length > 1 ? `El sonido de ${plural(docs.length, 'vídeo')}` : 'Solo el sonido', zip: 'sonidos.zip' }; } };
