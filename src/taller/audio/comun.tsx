// Lo que comparten las herramientas de audio: a qué formato se guarda, la mesa con su tira y el trabajo en lote.
import { enNombre } from '../../nucleo/idioma';
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Doc } from '../../nucleo/documento';
import type { Archivo } from '../../nucleo/entrega';
import { Cancelado, enCola, esMovil, peso, plural, sinExt } from '../../nucleo/util';
import { durado, infoYa, minutos, origen, origenes, trabajo } from '../../sonido/sonido';
import { dura, type Formato, type Guardar, type Info, type Onda, type Plan } from '../../sonido/tipos';
import type { Contexto, Props } from '../tipos';
import { BotonArchivo } from '../../ui/Soltar';
import { Icono } from '../../ui/Icono';
import { Grupo, Lista, Tiras } from '../../ui/piezas';
import { signal, type ReadonlySignal } from '@preact/signals';
import { BotonSuena, Mandos, Tira, irA, useCabeza, useOnda, useSuena, type PTiraExtra } from '../../ui/Tira';

export interface OF { f: 'igual' | 'copia' | Formato; kbps: number }
export const NOMBRE_A: Record<string, string> = { mp3: 'MP3', m4a: 'M4A', ogg: 'OGG', wav: 'WAV', flac: 'FLAC', m4r: 'M4R' };
export const pistas = (n: number) => plural(n, 'audio');
export const enteroDe = (d: Doc): Plan => { void durado.value; return { partes: [{ d: d.id, a: 0, b: infoYa(d)!.dur }] }; };
/** El formato en que ya venía, si Plego sabe escribirlo. */
export const propio = (i: Info): Formato => (({ mp3: 'mp3', aac: 'm4a', opus: 'ogg', vorbis: 'ogg', flac: 'flac', pcm: 'wav', aiff: 'wav', caf: 'wav' } as Record<string, Formato>)[i.codec] ?? 'mp3');
export const seCopia = (i: Info) => /^(mp3|aac|opus|vorbis|flac)$/.test(i.codec);
export const quePierde = (f: Formato) => f !== 'wav' && f !== 'flac';
export const guardaDe = (i: Info, o: OF): Guardar => { const f = o.f === 'igual' || o.f === 'copia' ? propio(i) : o.f, k = i.codec === 'pcm' || i.codec === 'flac' ? 256 : Math.min(320, Math.max(i.ch === 1 ? 64 : 128, Math.ceil(i.kbps * 1.1))); return { f, kbps: o.kbps || k, tags: i.tags }; };
/** Peso aproximado de lo que saldrá. */
export const pesara = (g: Guardar, s: number, i: Info, ch = Math.min(2, i.ch)) => (g.f === 'wav' ? s * Math.min(48000, i.sr) * ch * ((g.bits ?? 16) / 8) : g.f === 'flac' ? s * i.sr * ch * 1.1 : (s * (g.kbps ?? 128) * 1000) / 8);
export function PanelFormato({ op, pon, docs, copia }: { op: OF; pon: (p: Partial<OF>) => void; docs: Doc[]; copia?: boolean }) {
  const is = docs.map((d) => infoYa(d)!), mismo = is.every((i) => propio(i) === propio(is[0])) ? ` (${NOMBRE_A[propio(is[0])]})` : '', f = op.f === 'igual' ? propio(is[0]) : op.f; useEffect(() => { if (op.f === 'copia' && !copia) pon({ f: 'igual' }); }, [copia]);
  return <><Grupo><Lista t="Guardar como" valor={op.f} pon={(f) => pon({ f })} ops={[['igual', `El mismo formato${mismo}`], ...(copia ? [['copia', 'Sin recomprimir'] as const] : []), ['mp3', 'MP3, se abre en todas partes'], ['m4a', 'M4A, más ligero'], ['ogg', 'OGG'], ['wav', 'WAV, sin pérdida'], ['flac', 'FLAC, sin pérdida']]} /></Grupo>{op.f !== 'copia' && quePierde(f as Formato) && <Grupo rotulo="Calidad"><Tiras rotulo="Calidad" valor={op.kbps} pon={(kbps) => pon({ kbps })} ops={[[0, 'Auto'], [128, 'Media'], [192, 'Alta'], [320, 'Máxima']]} /></Grupo>}</>;
}
export const INI_F: OF = { f: 'igual', kbps: 0 };
export const aAudio = (d: Doc | string, b: Blob, sufijo: string, ext: string): Archivo => ({ nombre: `${sinExt(typeof d === 'string' ? d : d.nombre)}${sufijo ? '-' + enNombre(sufijo) : ''}.${ext}`, datos: b });
/** Todos los audios por el mismo camino, dos a la vez si el dispositivo da para ello. */
export async function lote(docs: Doc[], { avance, senal }: Contexto, f: (d: Doc, t: ReturnType<typeof trabajo>, i: number) => Promise<Archivo>, texto = 'Trabajando el sonido'): Promise<Archivo[]> {
  const pr = new Array(docs.length).fill(0), pon = () => avance(pr.reduce((a, b) => a + b, 0) / docs.length, docs.length > 1 ? `${pr.filter((x) => x >= 1).length} de ${docs.length}` : texto); pon();
  return enCola(docs, esMovil() ? 1 : Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) >> 1)), async (d, i) => { if (senal.aborted) throw new Cancelado(); const a = await f(d, trabajo((x) => { if (x !== null) { pr[i] = Math.min(0.99, x); pon(); } }, senal), i); pr[i] = 1; pon(); return a; });
}
export const guardar = (d: Doc, p: Plan, o: OF, sufijo: string, t: ReturnType<typeof trabajo>) => { const g = guardaDe(infoYa(d)!, o); return t.guarda(p, [origen(d)], g).then((b) => aAudio(d, b, sufijo, g.f)); };

/** Medidas y dibujo de un plan ya transformado. Se guardan para no repetirlas. */
const hechas = new Map<string, ReadonlySignal<{ lufs: number; techo: number; onda: Onda } | null>>(), cs = new Map<string, Promise<{ lufs: number; techo: number; onda: Onda }>>();
export function mide(d: Doc, p: Plan) { const k = JSON.stringify(p); let q = cs.get(k); if (!q) { const s = signal<any>(null); hechas.set(k, s); q = trabajo().mide(p, origenes([d])).then((r) => (s.value = { lufs: r.lufs, techo: r.techo, onda: { pasos: r.pico.length, n: r.pico.length, pico: r.pico, rms: r.pico.map((x) => x * 0.45), lista: true, lufs: r.lufs, techo: r.techo } })); cs.set(k, q); q.catch(() => { cs.delete(k); hechas.delete(k); }); if (cs.size > 60) { const v = cs.keys().next().value!; cs.delete(v); hechas.delete(v); } } return { promesa: q, ya: hechas.get(k)! }; }
export function useMide(d: Doc, p: Plan | null) { const [, m] = useState(0), k = p ? JSON.stringify(p) : ''; useEffect(() => { if (!p) return; const t = setTimeout(() => { mide(d, p).promesa.then(() => m((x) => x + 1), () => {}); }, hechas.has(k) ? 0 : 260); return () => clearTimeout(t); }, [k, d.id]); return p ? hechas.get(k)?.value ?? null : null; }

export const useCual = (docs: Doc[]) => { const [id, pon] = useState(docs[0]?.id), d = docs.find((x) => x.id === id) ?? docs[0]; return [d, (x: Doc) => pon(x.id)] as const; };
export interface PMesa { p: Pick<Props, 'h' | 'docs' | 'cambia' | 'anade'>; d: Doc; pon: (d: Doc) => void; plan: Plan; total?: number; tira?: PTiraExtra; pie?: (d: Doc) => ComponentChildren; /** compara con el original */ antes?: boolean; rotulo?: ComponentChildren; mandos?: ComponentChildren; fin?: ComponentChildren; onda?: ReadonlySignal<Onda | null>; children?: ComponentChildren }
/** Una tira grande para el audio que se mira y, si hay más, la lista de todos. */
export function MesaPista({ p, d, pon, plan, tira, pie, antes, rotulo, mandos, fin, onda, children }: PMesa) {
  void durado.value; const i = infoYa(d)!, orig = useMemo(() => enteroDe(d), [d.id, i.dur]), [ve, ponVe] = useState<'a' | 'd'>('d'), es = antes && ve === 'a', s = useSuena(es ? orig : plan, [d]), c = useCabeza(s, d), o0 = useOnda(d), alto = altoTira(); useEffect(() => { s.para(); s.ve(0); }, [d.id]);
  return <div class="mesa-tira"><div class="mesa-tira-centro">{(antes || rotulo) && <div class="mesa-tira-cab">{antes && <div class="antes" role="radiogroup" aria-label="Comparar">{([['a', 'Antes'], ['d', 'Después']] as const).map(([v, t]) => <button key={v} role="radio" aria-checked={ve === v} onClick={() => ponVe(v)}>{t}</button>)}</div>}{rotulo && <div class="mesa-tira-rotulo">{rotulo}</div>}</div>}
    <Tira onda={es ? o0 : onda ?? o0} dur={i.dur} cabeza={c} alIr={(t) => irA(s, d, t)} amplia alto={alto} nombre={`Sonido de ${d.nombre}`} {...tira} gana={es ? 1 : tira?.gana} trozos={es ? undefined : tira?.trozos} />
    <Mandos s={s} total={dura(es ? orig : plan)} fin={fin}>{mandos}</Mandos>{children}</div>
    {(p.docs.length > 1 || p.h.varios) && <Lote p={p} d={d} pon={pon} pie={pie} />}</div>;
}
export const altoTira = () => (innerHeight < 460 ? 84 : innerHeight < 620 ? 120 : innerWidth < 900 ? 168 : 220);
export function Lote({ p: { h, docs, cambia, anade }, d, pon, pie }: { p: PMesa['p']; d: Doc; pon: (d: Doc) => void; pie?: (d: Doc) => ComponentChildren }) {
  return <div class={`lote ${docs.length === 1 ? 'sola' : ''}`}>{docs.length > 1 && docs.map((x) => <div key={x.id} class={`lote-f ${x === d ? 'si' : ''}`}><button class="lote-b" aria-pressed={x === d} onClick={() => pon(x)}><Mini d={x} /><span class="crece"><b>{x.nombre}</b><small>{pie?.(x) ?? <>{minutos(infoYa(x)?.dur ?? 0)} · {peso(x.peso)}</>}</small></span></button><button class="redondo chico" aria-label={`Quitar ${x.nombre}`} onClick={() => cambia(docs.filter((y) => y !== x))}><Icono n="x" t={18} /></button></div>)}{h.varios && <BotonArchivo acepta={h.acepta} varios alElegir={anade} clase="lote-mas"><Icono n="mas" t={20} />Añadir más</BotonArchivo>}</div>;
}
/** Dibujo diminuto del sonido */
export function Mini({ d }: { d: Doc }) { const o = useOnda(d).value, n = 14, b = useMemo(() => { if (!o?.lista) return null; const r: number[] = []; for (let i = 0; i < n; i++) { let p = 0; const a = Math.floor((i / n) * o.n), z = Math.floor(((i + 1) / n) * o.n); for (let k = a; k < z; k++) p += o.rms[k]; r.push(p / Math.max(1, z - a)); } const m = Math.max(0.001, ...r); return r.map((x) => x / m); }, [o?.lista]); return <span class="onda-mini" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} style={{ height: `${b ? 12 + b[i] * 88 : 12}%` }} />)}</span>; }
export { BotonSuena };
