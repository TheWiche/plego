// Soltar un archivo en una portada: se mira por dentro y se propone qué hacer con él.
import { useEffect, useState } from 'preact/hooks';
import { CATEGORIAS, PRODUCTOS, porId, productoDe, tipoDe, type Producto } from '../herramientas/catalogo';
import { llevar } from '../nucleo/bandeja';
import { mira, miraFotos, type Ficha } from '../nucleo/consejo';
import { abrir } from '../nucleo/documento';
import { Aviso, Cancelado } from '../nucleo/util';
import { Escena } from '../escenas/Escena';
import { Icono } from './Icono';
import { Miniatura } from './Miniatura';
import { useVentana } from './Soltar';
import { avisar } from './piezas';

/** Sin producto (página central), lo eligen los archivos. */
export function useEntrada(fijo: Producto | null) {
  const [f, pon] = useState<Ficha | null>(null), [ocupada, ponO] = useState(false);
  const entra = async (fs: File[]) => { ponO(true); try { const ts = fs.map((x) => tipoDe(x.name, x.type)), suena = ts.every((t) => t === 'audio' || t === 'video'), ven = fijo !== 'audio' && ts.every((t) => t === 'video'), p = fijo ?? (ts.every((t) => t === 'imagen') ? 'img' : 'docs'); if (ven && fs.length > 1) return llevar('v-unir', await Promise.all(fs.map((x) => abrir(x, undefined, { video: true })))); if (suena && fs.length > 1) return llevar(ts.includes('video') ? 'a-video' : 'a-unir', await Promise.all((ts.includes('video') ? fs.filter((_, i) => ts[i] === 'video') : fs).map((x) => abrir(x)))); if (p === 'img' && fs.length > 1) { const ds = await Promise.all(fs.map((x) => abrir(x))); if (ds.every((d) => d.tipo === 'imagen')) return pon(await miraFotos(ds)); } if (fs.length > 1) { const ds = await Promise.all(fs.map((x) => abrir(x))); const imgs = ds.every((d) => d.tipo === 'imagen'), ofi = (['word', 'powerpoint', 'excel'] as const).find((t) => ds.every((d) => d.tipo === t)); if (ofi) return llevar(`${ofi}-a-pdf`, ds); if (ds.every((d) => d.tipo === 'pdf' || d.tipo === 'imagen')) return llevar(imgs ? 'jpg-a-pdf' : 'unir', ds); avisar('Son de tipos distintos: se usa el primero.'); } pon(await mira(fs[0], fijo ?? (ts[0] === 'imagen' ? 'img' : ts[0] === 'video' ? 'video' : 'docs'))); } catch (e) { if (!(e instanceof Cancelado)) avisar(e instanceof Aviso ? e.message : 'No se ha podido abrir el archivo.', { mal: true }); } finally { ponO(false); } };
  useEffect(() => { // Archivos que llegan desde «Compartir» del teléfono o «Abrir con» del ordenador
    if (location.search.includes('recibido')) (async () => { const c = await caches.open('plego-recibido'), fs: File[] = []; for (const k of await c.keys()) { const r = await c.match(k); if (r) fs.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-nombre') ?? 'documento.pdf'), { type: r.headers.get('content-type') ?? '' })); await c.delete(k); } history.replaceState(null, '', location.pathname); if (fs.length) entra(fs); })().catch(() => {});
    (window as any).launchQueue?.setConsumer(async (p: { files?: { getFile(): Promise<File> }[] }) => { if (p.files?.length) entra(await Promise.all(p.files.map((f) => f.getFile()))); }); }, []);
  return { f, pon, ocupada, entra, encima: useVentana(entra) };
}
export function Propuesta({ f, p, alQuitar }: { f: Ficha; p: Producto | null; alQuitar: () => void }) {
  return <div class="heroe-ficha"><div class="heroe-doc"><div class="heroe-mini"><Miniatura doc={f.doc} n={1} ancho={200} /></div><div class="crece"><b class="heroe-nombre">{f.docs ? `${f.docs.length} imágenes` : f.doc.nombre}</b><p>{f.datos.join(' · ')}</p></div><button class="redondo" aria-label="Quitar archivo" onClick={alQuitar}><Icono n="x" /></button></div><h2>{f.docs ? 'Para todas a la vez' : 'Le vendría bien'}</h2><ul>{f.consejos.map((c) => { const h = porId.get(c.id)!; return <li key={c.id}><button class={`linea anima c-${CATEGORIAS[h.cat].color}`} onClick={() => llevar(c.id, f.docs ?? [f.doc])}><span class="linea-escena"><Escena id={h.id} alto={42} /></span><span class="crece"><b>{h.nombre}{productoDe(h) !== p && <i class="linea-p">{PRODUCTOS[productoDe(h)].nombre}</i>}</b><small>{c.por}</small></span><Icono n="sigue" t={20} /></button></li>; })}</ul></div>;
}
