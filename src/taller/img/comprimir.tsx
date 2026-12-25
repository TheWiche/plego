// Comprimir: cada foto se aprieta mientras se ajusta, y la cortina enseña qué se pierde (casi nada) y qué se gana.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Props, Taller } from '../tipos';
import { bytes, type Doc } from '../../nucleo/documento';
import { MIME } from '../../nucleo/entrega';
import { acota, esMovil, peso } from '../../nucleo/util';
import { info, procesa, saldra, type Guardar, type Info, type Lista as Hecha } from '../../imagen/foto';
import { MAX, hilo } from '../../imagen/taller';
import { Carrete, Cortina, useCual, useInfos } from '../../ui/Fotos';
import { Cartas, Contador, Desliza, Grupo, Interruptor, Lista, Nota, Pliegue, Tiras } from '../../ui/piezas';
import { NOMBRE_F, imagenes, todas } from './comun';
type Modo = 'poca' | 'media' | 'mucha' | 'mano' | 'tope';
interface O { modo: Modo; q: number; tope: number; f: 'igual' | 'jpg' | 'webp' | 'avif'; exif: boolean }
const Q = { poca: 86, media: 74, mucha: 50 };
/** Los mismos ajustes, en el idioma de cada formato. */
function guarda(i: Info, op: O): Guardar {
  const f = saldra(i, { f: op.f, q: 0 }), b = op.modo === 'tope' ? 90 : op.modo === 'mano' ? op.q : Q[op.modo], q = f === 'png' ? (b >= 84 ? 100 : b >= 60 ? 75 : b >= 40 ? 50 : 30) : f === 'avif' ? Math.round(b * 0.82 - 2) : f === 'webp' ? Math.min(98, b + 2) : f === 'svg' ? (b >= 84 ? 85 : b >= 45 ? 60 : 40) : b;
  return { f: op.f, q, tope: op.modo === 'tope' ? op.tope * 1000 : undefined, exif: op.exif, gif: { colores: b >= 84 ? 256 : b >= 60 ? 160 : b >= 40 ? 96 : 48, perdida: Math.round(acota((92 - b) * 0.9, 4, 80)) } };
}
const clave = (o: O) => JSON.stringify([o.modo, o.modo === 'mano' ? o.q : 0, o.modo === 'tope' ? o.tope : 0, o.f, o.exif]);
const hechas = new WeakMap<Blob, Map<string, Promise<Hecha>>>();
async function animaHasta(d: Doc, i: Info, f: 'gif' | 'webp', tope: number, senal?: AbortSignal, av?: (f: number) => void): Promise<Hecha> { const b = await bytes(d.datos); let r = null; const ps = [[1, 256, 14], [1, 128, 35], [1, 64, 60], [0.75, 96, 40], [0.55, 80, 50], [0.4, 64, 55], [0.28, 48, 60], [0.18, 32, 60]]; for (const [k, [e, colores, perdida]] of ps.entries()) { r = await hilo((x) => av?.((k + x) / ps.length), senal).anima(b, e < 1 ? { medida: [Math.max(1, Math.round(i.w * e)), Math.max(1, Math.round(i.h * e))] } : {}, { colores, perdida, vueltas: i.anima!.vueltas, difumina: 0.7, q: f === 'webp' ? [80, 60, 42, 50, 42, 38, 34, 30][k] : undefined }); if (r.b.length <= tope) break; } return { blob: new Blob([r!.b as BlobPart], { type: MIME[f] }), ext: f, w: r!.w, h: r!.h }; }
export function aprieta(d: Doc, op: O, senal?: AbortSignal, av?: (f: number) => void): Promise<Hecha> {
  let m = hechas.get(d.datos); if (!m) hechas.set(d.datos, (m = new Map())); const k = clave(op); let p = m.get(k); if (p) return p;
  p = (async () => { const i = await info(d), g = guarda(i, op), f = saldra(i, g); if (op.modo === 'tope' && i.f === f && d.peso <= g.tope! && !op.exif) return { blob: d.datos, ext: f, w: i.w, h: i.h, igual: true }; const r = i.anima && (f === 'gif' || f === 'webp') && g.tope ? await animaHasta(d, i, f, g.tope, senal, av) : await procesa(d, {}, g, senal, av); return r.blob.size >= d.peso && f === i.f ? { ...r, blob: d.datos, w: i.w, h: i.h, igual: true } : r; })();
  m.set(k, p); if (m.size > 4) m.delete(m.keys().next().value!); p.catch(() => m!.delete(k)); return p;
}
/** Va apretando en segundo plano, empezando por la que se mira. */
function useApretadas(docs: Doc[], op: O, ver: Doc) {
  const [m, pon] = useState(new Map<string, Hecha>()), k = clave(op), tope = esMovil() ? 12 : 60;
  useEffect(() => { let vivo = true; const c = new AbortController(), t = setTimeout(async () => { const xs = [ver, ...docs.filter((d) => d !== ver)].slice(0, tope); let i = 0; const uno = async () => { while (vivo && i < xs.length) { const d = xs[i++]; try { const r = await aprieta(d, op, c.signal); if (vivo) pon((x) => new Map(x).set(d.id + k, r)); } catch { /* al final se avisa */ } } }; await Promise.all(Array.from({ length: MAX() }, uno)); }, 220); return () => { vivo = false; clearTimeout(t); c.abort(); }; }, [k, docs, ver]);
  return (d: Doc) => m.get(d.id + k);
}
const vivas = { fn: null as null | ((d: Doc) => Hecha | undefined), avisa: () => {} };
const Mesa = ({ h, docs, op, cambia, anade }: Props<O>) => {
  const [d, pon] = useCual(docs), de = useApretadas(docs, op, d), ult = useRef(new Map<string, Hecha>()), r = de(d); if (r) ult.current.set(d.id, r); vivas.fn = de; const v = r ?? ult.current.get(d.id); useEffect(() => { vivas.avisa(); });
  return <div class="mesa-foto"><Cortina key={d.id} doc={d} despues={v && !v.igual ? v.blob : v ? d.datos : null} espera={!r} rotulos={[peso(d.peso), v ? <>{peso(v.blob.size)}{!v.igual && v.blob.size < d.peso && ` · ${Math.round((1 - v.blob.size / d.peso) * 100)} % menos`}</> : 'Apretando…']} /><Carrete {...{ h, docs, cambia, anade, pon }} ver={d} pie={(x) => { const q = de(x); return q ? (q.igual ? 'Ya va justa' : `−${Math.max(0, Math.round((1 - q.blob.size / x.peso) * 100))} %`) : '…'; }} /></div>;
};
const Panel = ({ docs, op, pon }: Props<O>) => {
  const [, m] = useState(0), ult = useRef(''); vivas.avisa = () => { const s = docs.map((d) => vivas.fn?.(d)?.blob.size ?? 0).join(); if (s !== ult.current) { ult.current = s; m((x) => x + 1); } }; const rs = docs.map((d) => vivas.fn?.(d)), ya = rs.filter(Boolean).length, antes = docs.reduce((a, d, i) => a + (rs[i] ? d.peso : 0), 0), ahora = rs.reduce((a, r) => a + (r?.blob.size ?? 0), 0), is = useInfos(docs), png = docs.some((d) => is.get(d.id)?.f === 'png'), corta = rs.some((r, i) => r && !r.igual && is.get(docs[i].id) && r.w < is.get(docs[i].id)!.w);
  return <><div class="grupo ahorro"><div class="ahorro-n"><b>{ya ? peso(ahora) : '…'}</b><span>{ya ? `de ${peso(antes)}${ya < docs.length ? ` · ${ya} de ${docs.length}` : ''}` : 'Apretando'}</span></div><div class="ahorro-b"><i style={{ width: ya ? `${Math.max(2, (ahora / antes) * 100)}%` : '100%' }} /></div></div>
    <Grupo><Cartas rotulo="Cuánto apretar" valor={op.modo} pon={(modo) => pon({ modo, ...(modo === 'mano' && op.modo in Q ? { q: Q[op.modo as 'media'] } : {}) })} ops={[{ v: 'poca', t: 'Calidad máxima', d: 'No se nota ni ampliando.' }, { v: 'media', t: 'Equilibrada', d: 'Lo mejor para enviar y publicar.' }, { v: 'mucha', t: 'Lo más ligera', d: 'Para webs y conexiones lentas.' }, { v: 'tope', t: 'Hasta un peso', d: 'Para formularios con límite.' }, { v: 'mano', t: 'A mi gusto' }]} /></Grupo>
    {op.modo === 'mano' && <Grupo><Desliza t="Calidad" v={op.q} min={20} max={95} pon={(q) => pon({ q })} dice={(v) => `${v} %`} /></Grupo>}
    {op.modo === 'tope' && <Grupo rotulo="Peso máximo por imagen"><Tiras rotulo="Peso máximo" valor={op.tope} pon={(tope) => pon({ tope })} ops={[[100, '100 kB'], [200, '200 kB'], [500, '500 kB'], [1000, '1 MB']]} /><div style="margin-top:12px"><Contador t="Otro (en kB)" v={op.tope} min={5} max={50000} paso={50} pon={(tope) => pon({ tope: Math.round(tope) })} /></div>{corta && <Nota>Para llegar a ese peso, alguna ha tenido que hacerse más pequeña.</Nota>}</Grupo>}
    <Pliegue t="Más ajustes"><div style="display:grid;gap:18px"><Lista t="Guardar como" valor={op.f} pon={(f) => pon({ f })} ops={[['igual', 'El mismo formato'], ['webp', 'WebP, más ligero'], ['avif', 'AVIF, el más ligero'], ['jpg', 'JPG']]} />{png && op.f === 'igual' && op.modo !== 'poca' && <p class="ayuda">Los PNG se guardan con una paleta de colores hecha a medida. Con «Calidad máxima» quedan idénticos.</p>}<Interruptor on={op.exif} pon={(exif) => pon({ exif })} t="Conservar los datos de la foto" d="Fecha, cámara y lugar. Si no, se borran." /></div></Pliegue></>;
};
export const comprimir: Taller<O> = {
  fija: true, ini: () => ({ modo: 'media', q: 74, tope: 200, f: 'igual', exif: false }), Mesa, Panel, etiqueta: (d) => (d.length > 1 ? `Comprimir ${d.length} imágenes` : 'Comprimir'),
  async hace(docs, op, c) { const { as, ls } = await todas(docs, c, (d, av) => aprieta(d, op, c.senal, av)), antes = docs.reduce((a, d) => a + d.peso, 0), ig = ls.filter((l) => l.igual).length, w = op.modo === 'tope' ? ls.filter((l) => l.blob.size > op.tope * 1000).length : 0; return { archivos: as, antes, zip: 'imagenes-comprimidas.zip', titulo: as.length > 1 ? `${imagenes(as.length)} más ligeras` : ig ? 'No puede pesar menos' : 'Tu imagen, más ligera', nota: w ? `${w === 1 ? 'Una no ha bajado' : `${w} no han bajado`} de ${peso(op.tope * 1000)}.` : ig ? (as.length > 1 ? `${ig === 1 ? 'Una ya iba justa' : `${ig} ya iban justas`} y se ${ig === 1 ? 'queda' : 'quedan'} como ${ig === 1 ? 'estaba' : 'estaban'}.` : 'Ya estaba bien apretada, así que se queda como estaba.') : op.f !== 'igual' ? `Guardada${as.length > 1 ? 's' : ''} en ${NOMBRE_F[op.f]}.` : undefined }; },
};
