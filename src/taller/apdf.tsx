// Pasar a PDF: imágenes, Word, PowerPoint, Excel y páginas web.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { reparte, type Contexto, type Props, type Salida, type Taller } from './tipos';
import { abrir, bytes, pedirClave, type Doc } from '../nucleo/documento';
import { aMapa, deMapa, normaliza } from '../nucleo/fotos';
import { motor } from '../motor/cliente';
import { hayOffice, officeListo } from '../motor/office/office';
import { porId, extension } from '../herramientas/catalogo';
import { guardado } from '../nucleo/bandeja';
import { Aviso, Cancelado, esMovil, plural, uid } from '../nucleo/util';
import { ejemplo } from '../nucleo/ejemplo';
import { direccion, pide, recurso, servidor } from '../nucleo/servidor';
import type { Archivo } from '../nucleo/entrega';
import { BotonArchivo, Soltar, criba, useVentana } from '../ui/Soltar';
import { Cartas, Grupo, Interruptor, Lista, Nota, Pliegue, Tiras, avisar } from '../ui/piezas';
import { recoloca, useArrastre } from '../ui/arrastre';
import { Pestanas } from '../ui/MesaVisor';
import { Visor } from '../ui/Visor';
import { Icono } from '../ui/Icono';
import { base, pdfDeBytes } from './comun';
import '../estilos/apdf.css';

const MM = 72 / 25.4;
export const PAPELES: Record<string, { ancho: number; alto: number }> = { a4: { ancho: 595.28, alto: 841.89 }, carta: { ancho: 612, alto: 792 }, legal: { ancho: 612, alto: 1008 }, a3: { ancho: 841.89, alto: 1190.55 }, a5: { ancho: 419.53, alto: 595.28 } };
export const NOMBRE_PAPEL: [string, string][] = [['a4', 'A4'], ['carta', 'Carta'], ['legal', 'Legal'], ['a3', 'A3'], ['a5', 'A5']];
const titulo = (d: Doc) => base(d).replace(/[_-]+/g, ' ').trim();
const varios = (d: Doc[]) => (d.length > 1 ? `Convertir ${d.length} archivos` : 'Convertir a PDF');

// ───────── Imágenes
interface OFoto { papel: string; orientacion: 'auto' | 'vertical' | 'horizontal'; margen: number; separar: boolean }
const vistas = new WeakMap<Blob, Promise<{ u: string; w: number; h: number }>>();
/** Miniatura ya derecha y las proporciones de la foto. */
const vistaDe = (d: Doc) => { let p = vistas.get(d.datos); if (!p) { p = (async () => { const m = await aMapa(d.datos, d.nombre, 620), b = await deMapa(m, /png|svg|webp/.test(extension(d.nombre)) ? 'image/png' : 'image/jpeg', 0.85), r = { u: URL.createObjectURL(b), w: m.width, h: m.height }; m.close(); return r; })(); vistas.set(d.datos, p); p.catch(() => vistas.delete(d.datos)); } return p; };
export function useFoto(d: Doc) { const [f, pon] = useState<{ u: string; w: number; h: number } | null | 'mal'>(null); useEffect(() => { let v = true; vistaDe(d).then((x) => v && pon(x)).catch(() => v && pon('mal')); return () => { v = false; }; }, [d.datos]); return f; }
/** La página tal como saldrá: papel, margen y foto en su sitio. */
function Pagina({ d, op }: { d: Doc; op: OFoto }) {
  const f = useFoto(d), g = (((d.giro.value % 360) + 360) % 360) / 90, w0 = f && f !== 'mal' ? f.w : 3, h0 = f && f !== 'mal' ? f.h : 4, w = g % 2 ? h0 : w0, h = g % 2 ? w0 : h0, p = PAPELES[op.papel], hor = op.orientacion === 'horizontal' || (op.orientacion === 'auto' && w > h), k0 = 595 / Math.max(w, h), W = p ? (hor ? p.alto : p.ancho) : w * k0 + 2 * op.margen, H = p ? (hor ? p.ancho : p.alto) : h * k0 + 2 * op.margen;
  const k = Math.min((W - 2 * op.margen) / w, (H - 2 * op.margen) / h), iw = w * k, ih = h * k, alta = W / H < 1 / 1.28; return <div class="foto-hoja"><div style={{ aspectRatio: `${W}/${H}`, [alta ? 'height' : 'width']: '100%' }}>{f === 'mal' ? <span class="foto-mal"><Icono n="ojo" t={26} />No se puede leer</span> : f && <img src={f.u} alt="" draggable={false} style={{ width: `${((g % 2 ? ih : iw) / W) * 100}%`, height: `${((g % 2 ? iw : ih) / H) * 100}%`, transform: `translate(-50%,-50%) rotate(${g * 90}deg)` }} />}</div></div>;
}
export const fotos: Taller<OFoto> = {
  flujo: true, ini: () => ({ papel: 'a4', orientacion: 'auto', margen: 0, separar: false }), etiqueta: (d, op) => (op.separar && d.length > 1 ? `Crear ${d.length} PDF` : 'Crear PDF'),
  Mesa: ({ h, docs, op, cambia, anade }) => {
    const { caja, tecla } = useArrastre<HTMLDivElement>({ ids: docs.map((d) => d.id), activo: true, mueve: (ids, a) => cambia(recoloca(docs, ids, a)) }), orden = useRef(1);
    return <>{docs.length > 1 && <div class="utiles"><span class="cuenta">{plural(docs.length, 'imagen', 'imágenes')}</span><button class="boton mesa chico" onClick={() => { const s = orden.current; orden.current = -s; cambia([...docs].sort((a, b) => s * a.nombre.localeCompare(b.nombre, 'es', { numeric: true }))); }}><Icono n="az" t={19} />Por nombre</button><button class="boton mesa chico" onClick={() => cambia([...docs].reverse())}>Invertir</button><button class="boton mesa chico" onClick={() => docs.forEach((d) => (d.giro.value += 90))}><Icono n="girad" t={19} />Girar todas</button></div>}
      <div class="pila fotos" ref={caja}>{docs.map((d, i) => <article key={d.id} data-id={d.id} class="ficha movible" tabIndex={0} aria-label={`${d.nombre}, posición ${i + 1} de ${docs.length}. Alt y flechas para mover`} onKeyDown={(e) => tecla(e, d.id)}><div class="ficha-hoja"><Pagina d={d} op={op} />{docs.length > 1 && <span class="ficha-n">{i + 1}</span>}<div class="ficha-ac"><button class="redondo chico" aria-label={`Girar ${d.nombre}`} onClick={() => (d.giro.value += 90)}><Icono n="girad" t={19} /></button><button class="redondo chico" aria-label={`Quitar ${d.nombre}`} onClick={() => cambia(docs.filter((x) => x !== d))}><Icono n="x" t={19} /></button></div></div><b title={d.nombre}>{d.nombre}</b></article>)}
        <BotonArchivo acepta={h.acepta} varios alElegir={(fs) => { const x = criba(fs, h.acepta, true); if (x.length) anade(x); }} clase="ficha-mas"><Icono n="mas" t={30} /><span>Añadir más</span></BotonArchivo></div></>;
  },
  Panel: ({ docs, op, pon }) => <><Grupo rotulo="Página"><Lista valor={op.papel} ops={[...NOMBRE_PAPEL, ['foto', 'Tamaño de la imagen']]} pon={(papel) => pon({ papel })} /></Grupo>{op.papel !== 'foto' && <Grupo rotulo="Orientación"><Tiras rotulo="Orientación" valor={op.orientacion} pon={(orientacion) => pon({ orientacion })} ops={[['auto', 'Automática'], ['vertical', 'Vertical'], ['horizontal', 'Apaisada']]} /></Grupo>}
    <Grupo rotulo="Margen"><Tiras rotulo="Margen" valor={op.margen} pon={(margen) => pon({ margen })} ops={[[0, 'Sin margen'], [Math.round(8 * MM), 'Fino'], [Math.round(20 * MM), 'Ancho']]} /></Grupo>{docs.length > 1 && <Grupo><Cartas rotulo="Qué te llevas" valor={op.separar ? 's' : 'u'} pon={(v) => pon({ separar: v === 's' })} ops={[{ v: 'u', t: 'Un solo PDF', d: `Con ${docs.length} páginas, en este orden.` }, { v: 's', t: 'Un PDF por imagen', d: 'Cada uno con el nombre de su foto.' }]} /></Grupo>}</>,
  async hace(docs, op, { avance, senal }) {
    const ls: { bytes: Uint8Array; giro: number; d: Doc }[] = []; for (const [i, d] of docs.entries()) { if (senal.aborted) throw new Cancelado(); avance((i / docs.length) * 0.6, `Leyendo ${d.nombre}`); for (const b of await normaliza(d.datos, d.nombre)) ls.push({ bytes: b, giro: ((d.giro.value % 360) + 360) % 360, d }); }
    const out = await motor((f, t) => avance(0.6 + f * 0.4, t)).imagenes(ls.map(({ bytes: b, giro }) => ({ bytes: b, giro })), { papel: PAPELES[op.papel] ?? null, orientacion: op.orientacion, margen: op.margen, separar: op.separar });
    const veces = new Map<Doc, number>(), as: Archivo[] = op.separar ? out.map((b, i) => { const d = ls[i].d, n = (veces.get(d) ?? 0) + 1, t = ls.filter((x) => x.d === d).length; veces.set(d, n); return pdfDeBytes(`${base(d)}${t > 1 ? '-' + n : ''}.pdf`, b); }) : [pdfDeBytes(`${docs.length === 1 ? base(docs[0]) : 'imagenes'}.pdf`, out[0])];
    return { archivos: as, zip: 'imagenes-pdf.zip', titulo: op.separar && as.length > 1 ? `${as.length} PDF listos` : 'Tu PDF está listo' };
  },
};

// ───────── Oficina
const LIGERO = /^(docx|docm|dotx|pptx|pptm|ppsx|potx|xlsx|xlsm|xltx|csv|tsv|txt)$/, SIMPLE = /^(txt|csv|tsv)$/, COMO: Record<string, string> = { docm: 'docx', dotx: 'docx', pptm: 'pptx', ppsx: 'pptx', potx: 'pptx', pps: 'ppt', xlsm: 'xlsx', xltx: 'xlsx' };
interface OOfi { modo: 'preciso' | 'rapido'; orient: 'auto' | 'vertical' | 'horizontal'; ajuste: 'ancho' | 'pagina' | 'libro'; papel: 'libro' | 'a4' | 'carta' | 'a3'; rejas: boolean; hojas: 'todas' | 'activa'; ocultas: boolean; porHoja: number }
const iniOfi = (): OOfi => ({ modo: hayOffice() ? guardado.lee<OOfi['modo']>('ofimatica', esMovil() || (navigator as any).connection?.saveData ? 'rapido' : 'preciso') : 'rapido', orient: 'auto', ajuste: 'ancho', papel: 'libro', rejas: false, hojas: 'todas', ocultas: false, porHoja: 1 });
const hechos = new WeakMap<Blob, Map<string, Promise<Blob>>>();
/** Conversión con los lectores propios: inmediata y sin descargas. Sirve de vista previa y de resultado. */
function ligero(d: Doc, op: OOfi, avance: Contexto['avance'] = () => {}, senal?: AbortSignal): Promise<Blob> {
  const e = extension(d.nombre), k = d.tipo === 'excel' ? [op.orient, op.ajuste, op.papel, op.rejas, op.hojas].join() : d.tipo === 'powerpoint' ? String(op.ocultas) : '', c = hechos.get(d.datos) ?? hechos.set(d.datos, new Map()).get(d.datos)!; let p = c.get(k);
  if (!p) { p = (async () => { const b = await abierto(d), t = titulo(d), r = e === 'txt' ? await (await import('../motor/imprenta/texto')).txtAPdf(b, { titulo: t }, avance, senal) : d.tipo === 'word' ? await (await import('../motor/imprenta/docx')).docxAPdf(b, { titulo: t }, avance, senal) : d.tipo === 'powerpoint' ? await (await import('../motor/imprenta/pptx')).pptxAPdf(b, { titulo: t, ocultas: op.ocultas }, avance, senal) : await (await import('../motor/imprenta/xlsx')).xlsxAPdf(b, { ext: e, titulo: t, orient: op.orient, ajuste: op.ajuste, papel: op.papel, rejas: op.rejas || undefined, hojas: op.hojas }, avance, senal); return new Blob([r as BlobPart], { type: 'application/pdf' }); })(); if (c.size > 5) c.delete(c.keys().next().value!); c.set(k, p); p.catch(() => c.delete(k)); } return p;
}
const claros = new WeakMap<Blob, Uint8Array>(), pidiendo = new WeakMap<Blob, Promise<Uint8Array>>();
/** Los bytes del documento, ya sin contraseña si la tenía. */
async function abierto(d: Doc, senal?: AbortSignal): Promise<Uint8Array> {
  const y = claros.get(d.datos); if (y) return y; const b = await bytes(d.datos); if (b[0] !== 0xd0 || b[1] !== 0xcf) return b; const { cifrado, descifra } = await import('../motor/office/descifra'); if (!cifrado(b)) return b;
  let p = pidiendo.get(d.datos); if (!p) { p = (async () => { for (let n = 0; ; n++) { const c = await pedirClave.fn(d.nombre, n > 0); if (c === null) throw new Aviso(`«${d.nombre}» necesita su contraseña para abrirse.`); const r = await descifra(b, c, senal); if (r) { claros.set(d.datos, r); return r; } } })().finally(() => pidiendo.delete(d.datos)); pidiendo.set(d.datos, p); } return p;
}
async function preciso(d: Doc, op: OOfi, avance: Contexto['avance'], senal: AbortSignal): Promise<Uint8Array> {
  const { convierte } = await import('../motor/office/office'); let b: Uint8Array = await abierto(d, senal), e = extension(d.nombre), clave: string | undefined; e = COMO[e] ?? e; const nuevo = !officeListo(), desde = nuevo ? 0.7 : 0;
  const pasa = async (x: Uint8Array, ext: string, salida: string, filtros = '', a = 0, z = 1) => { for (let n = 0; ; n++) try { return await convierte(x, ext, { salida, filtros, clave, senal, avance: ({ fase, hecho }) => (fase === 'baja' ? avance(hecho * 0.62, 'Descargando el motor preciso, solo esta vez') : fase === 'arranca' ? avance(0.65, 'Poniéndolo en marcha') : avance(desde + (1 - desde) * (a + (z - a) * hecho), `Componiendo ${d.nombre}`)) }); } catch (q) { if (!(q instanceof Aviso) || q.message !== 'clave') throw q; const c = await pedirClave.fn(d.nombre, n > 0); if (c === null) throw new Aviso(`«${d.nombre}» necesita su contraseña para abrirse.`); clave = c; } };
  if (d.tipo === 'excel' && (op.orient !== 'auto' || op.ajuste !== 'libro' || op.papel !== 'libro' || op.rejas || op.hojas !== 'todas')) { if (e !== 'xlsx' || b[0] === 0xd0) { b = await pasa(b, e, 'xlsx', '', 0, 0.45); e = 'xlsx'; clave = undefined; } b = (await import('../motor/imprenta/libro')).preparaLibro(b, op); return pasa(b, e, 'pdf', '', 0.45, 1); }
  return pasa(b, e, 'pdf', d.tipo === 'powerpoint' && op.ocultas ? '{"ExportHiddenSlides":{"type":"boolean","value":"true"}}' : '');
}
/** Un documento de Word como PDF, por el camino más corto que lo sepa leer. */
export async function wordAPdf(d: Doc, avance: Contexto['avance'], senal: AbortSignal): Promise<Blob> { const op = iniOfi(); if (LIGERO.test(extension(d.nombre))) try { return await ligero(d, op, avance, senal); } catch (e) { if (senal.aborted || !hayOffice()) throw e; } return new Blob([(await preciso(d, op, avance, senal)) as BlobPart], { type: 'application/pdf' }); }
/** Vuelve a generar un PDF de muestra cada vez que cambia `k`, sin parpadeos. */
export function useVivo(k: string, haz: () => Promise<Blob>, ms = 220) {
  const [d, pon] = useState<Doc | null>(null), [mal, ponMal] = useState(''), [va, ponVa] = useState(true), n = useRef(0), f = useRef(haz); f.current = haz;
  useEffect(() => { let vivo = true; ponVa(true); const t = setTimeout(async () => { try { const b = await f.current(); if (!vivo) return; const x = await abrir(b, 'vista.pdf'); if (vivo) { pon(x); ponMal(''); } } catch (e) { if (vivo) { pon(null); ponMal(e instanceof Aviso ? e.message : 'No se puede enseñar una vista previa.'); if (!(e instanceof Aviso) && !(e instanceof Cancelado)) console.error(e); } } finally { if (vivo) ponVa(false); } }, n.current++ ? ms : 0); return () => { vivo = false; clearTimeout(t); }; }, [k]);
  return { d, mal, va };
}
function VistaOfi({ d, op }: { d: Doc; op: OOfi }) {
  const e = extension(d.nombre), puede = LIGERO.test(e) && d.peso < (esMovil() ? 12e6 : 40e6), k = d.id + (d.tipo === 'excel' ? [op.orient, op.ajuste, op.papel, op.rejas, op.hojas].join() : op.ocultas), { d: v, mal, va } = useVivo(puede ? k : 'no' + d.id, async () => { if (!puede) throw new Aviso(LIGERO.test(e) ? 'El archivo es grande: se convierte sin vista previa.' : `Los .${e} se convierten sin vista previa.`); return ligero(d, op); });
  if (!v) return <div class="sin-vista">{va ? <><Icono n="girad" t={34} clase="girando" /><p>Abriendo {d.nombre}</p></> : <><div class="mini" style="aspect-ratio:1/1.28;width:150px"><div class={`mini-tipo t-${d.tipo}`}><Icono n="fichero" t={34} g={1.8} /><b>{e.toUpperCase()}</b></div></div><p>{mal}</p></>}</div>;
  return <div class={`vista-previa ${va ? 'rehaciendo' : ''}`}><Visor doc={v} columnas={d.tipo === 'powerpoint' && !esMovil() ? 2 : 1} maximo={d.tipo === 'powerpoint' ? 900 : 760} />{op.modo === 'preciso' && !SIMPLE.test(e) && <p class="cinta">Vista previa rápida: el resultado será aún más fiel</p>}</div>;
}
function MesaOfi({ h, docs, op, cambia, anade }: Props<OOfi>) { const [id, pon] = useState(docs[0].id), d = docs.find((x) => x.id === id) ?? docs[0]; return <div class="mesa-visor"><Pestanas {...{ h, docs, cambia, anade, pon }} ver={d} /><VistaOfi key={d.id} d={d} op={op} /></div>; }
function Modo({ docs, op, pon }: Pick<Props<OOfi>, 'docs' | 'op' | 'pon'>) {
  const es = docs.map((d) => extension(d.nombre)); if (es.every((e) => SIMPLE.test(e))) return null; const viejos = [...new Set(es.filter((e) => !LIGERO.test(e)))]; if (!hayOffice()) return viejos.length ? <Grupo><Nota clase="mal" icono="ojo">Los .{viejos.join(' y .')} necesitan el modo preciso, y este dispositivo no tiene memoria para él. Ábrelos en un ordenador o guárdalos en un formato actual.</Nota></Grupo> : null;
  return <Grupo rotulo="Cómo convertirlo"><Cartas rotulo="Cómo convertirlo" valor={viejos.length === new Set(es).size ? 'preciso' : op.modo} pon={(modo) => { guardado.pon('ofimatica', modo); pon({ modo }); }} ops={[{ v: 'preciso', t: 'Con precisión', d: officeListo() || guardado.lee('ofimatica-lista', false) ? 'Motor de ofimática completo, ya guardado en tu equipo.' : 'Motor de ofimática completo. La primera vez descarga unos 80 MB; luego funciona sin conexión.' }, { v: 'rapido', t: 'Rápido', d: viejos.length ? `No sirve para los .${viejos.join(' y .')}, que irán con precisión.` : 'Al momento y sin descargas: lo que ves es lo que sale. Ideal con datos móviles.', no: viejos.length === new Set(es).size }]} /></Grupo>;
}
async function convierteOfi(docs: Doc[], op: OOfi, { avance, senal }: Contexto): Promise<Salida> {
  const as: Archivo[] = [], caidos: string[] = []; for (const [i, d] of docs.entries()) {
    const av = reparte(avance, i, docs.length), e = extension(d.nombre), grande = hayOffice() && !SIMPLE.test(e) && (op.modo === 'preciso' || !LIGERO.test(e)); let b: Uint8Array; if (senal.aborted) throw new Cancelado();
    if (!grande) b = await bytes(await ligero(d, op, av, senal)); else try { b = await preciso(d, op, av, senal); guardado.pon('ofimatica-lista', true); } catch (x) { if (senal.aborted || x instanceof Cancelado) throw new Cancelado(); if (x instanceof Aviso) throw x; console.warn(x); if (!LIGERO.test(e)) throw new Aviso(`«${d.nombre}» no se ha podido abrir. Comprueba que se abre bien en tu programa de siempre.`); b = await bytes(await ligero(d, op, av, senal)); caidos.push(d.nombre); }
    if (op.porHoja > 1 && d.tipo === 'powerpoint') b = await motor().porHoja(b, op.porHoja, PAPELES.a4, 12 * MM); as.push(pdfDeBytes(`${base(d)}.pdf`, b));
  } return { archivos: as, zip: 'documentos-pdf.zip', titulo: as.length > 1 ? `${as.length} PDF listos` : 'Tu PDF está listo', nota: caidos.length ? `El modo preciso no ha podido con ${caidos.join(', ')}, así que se ha usado el rápido. Échale un vistazo.` : undefined };
}
const faltaOfi = (docs: Doc[]) => { const v = !hayOffice() && docs.find((d) => !LIGERO.test(extension(d.nombre))); return v && `«${v.nombre}» usa un formato antiguo que este dispositivo no puede abrir. Hazlo en un ordenador o guárdalo como .${{ word: 'docx', powerpoint: 'pptx', excel: 'xlsx' }[v.tipo as 'word']}.`; };
const comunOfi = { flujo: true, fija: true, ini: iniOfi, falta: faltaOfi, etiqueta: varios, Mesa: MesaOfi, hace: convierteOfi };
export const word: Taller<OOfi> = { ...comunOfi, Panel: (p) => { const simple = p.docs.every((d) => SIMPLE.test(extension(d.nombre))); return <><Modo {...p} />{(simple || (!hayOffice() && !faltaOfi(p.docs))) && <Grupo><Nota icono="huella">Todo listo: lo que ves en la mesa es lo que saldrá en el PDF.</Nota></Grupo>}</>; } };
export const powerpoint: Taller<OOfi> = { ...comunOfi, Panel: (p) => <><Modo {...p} /><Grupo rotulo="Diapositivas por hoja" ayuda={p.op.porHoja > 1 ? 'En A4, listas para imprimir y repartir.' : 'Cada diapositiva ocupa su página, sin bordes.'}><Tiras rotulo="Diapositivas por hoja" valor={p.op.porHoja} pon={(porHoja) => p.pon({ porHoja })} ops={[[1, '1'], [2, '2'], [4, '4'], [6, '6']]} /></Grupo><Grupo><Interruptor on={p.op.ocultas} pon={(ocultas) => p.pon({ ocultas })} t="Incluir las ocultas" d="Añade las diapositivas que no salen al presentar." /></Grupo></> };
export const excel: Taller<OOfi> = {
  ...comunOfi, Panel: (p) => { const { op, pon, docs } = p, solo = docs.every((d) => /^(csv|tsv)$/.test(extension(d.nombre))); return <><Grupo rotulo="Orientación"><Tiras rotulo="Orientación" valor={op.orient} pon={(orient) => pon({ orient })} ops={[['auto', 'Automática'], ['vertical', 'Vertical'], ['horizontal', 'Apaisada']]} /></Grupo>
    <Grupo rotulo="Encaje"><Cartas rotulo="Encaje" valor={op.ajuste} pon={(ajuste) => pon({ ajuste })} ops={[{ v: 'ancho', t: 'Ajustar al ancho', d: 'Todas las columnas juntas, sin que una se quede sola.' }, { v: 'pagina', t: 'Cada hoja en una página', d: 'Reduce lo necesario para que quepa entera.' }, ...(solo ? [] : [{ v: 'libro' as const, t: 'Como en el libro', d: 'Con los ajustes de impresión que ya tenía.' }])]} /></Grupo><Modo {...p} />
    <Pliegue t="Más ajustes"><div style="display:grid;gap:18px"><Lista t="Papel" valor={op.papel} ops={[['libro', 'El del libro'], ['a4', 'A4'], ['carta', 'Carta'], ['a3', 'A3']]} pon={(papel) => pon({ papel })} /><Interruptor on={op.rejas} pon={(rejas) => pon({ rejas })} t="Líneas de cuadrícula" d="Como se ven en la pantalla de Excel." />{!solo && <Interruptor on={op.hojas === 'activa'} pon={(v) => pon({ hojas: v ? 'activa' : 'todas' })} t="Solo la hoja abierta" d="La que estaba a la vista al guardar el libro." />}</div></Pliegue></>; },
};

// ───────── Web
interface OWeb { ancho: number; papel: string; hor: boolean; margen: number; limpia: boolean; numeros: boolean }
/** De dónde salió cada página abierta por su dirección. */
const origen = new WeakMap<Blob, string>();
export async function traeWeb(u: string, senal?: AbortSignal): Promise<Doc> { const s = await servidor(); if (!s?.web) throw new Aviso('Esta copia de Plego funciona sin servidor y no puede abrir direcciones. Guarda la página desde tu navegador (Ctrl + S) y suelta aquí el archivo.'); const r = await pide<{ html: string; url: string; titulo: string }>('web?u=' + encodeURIComponent(u), { signal: senal }), datos = new Blob([r.html], { type: 'text/html' }); origen.set(datos, r.url); const n = (r.titulo || new URL(r.url).hostname).replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 90); return { id: uid(), nombre: `${n}.html`, tipo: 'html', datos, peso: datos.size, paginas: signal(0), giro: signal(0) }; }
function InicioWeb({ alSoltar, ocupado, ponDocs }: { alSoltar: (f: File[]) => void; ocupado: boolean; ponDocs: (d: Doc[]) => void }) {
  const [t, pon] = useState(''), [va, ponVa] = useState(false), [mal, ponMal] = useState(''), corta = useRef<AbortController | null>(null); useVentana((f) => { const x = criba(f, ['html'], false); if (x.length) alSoltar(x); }, !ocupado); useEffect(() => () => corta.current?.abort(), []);
  const abre = async (e: Event) => { e.preventDefault(); if (va) { corta.current?.abort(); return; } const u = direccion(t); if (!u) return ponMal('Escribe una dirección completa, por ejemplo es.wikipedia.org/wiki/Papel'); ponMal(''); ponVa(true); corta.current = new AbortController(); try { ponDocs([await traeWeb(u, corta.current.signal)]); } catch (x) { if ((x as Error).name !== 'AbortError') ponMal(x instanceof Aviso ? x.message : 'No se ha podido abrir esa página.'); } finally { ponVa(false); } };
  return <div class="soltar sombra"><div class="hoja"><div class="soltar-cuerpo web-inicio"><form onSubmit={abre} noValidate><h2><label for="dir">Pega la dirección de la página</label></h2><div class="web-dir"><Icono n="mundo" t={22} /><input id="dir" type="url" inputMode="url" autoComplete="url" autoCapitalize="off" spellcheck={false} placeholder="es.wikipedia.org/wiki/Papel" value={t} aria-invalid={mal ? 'true' : undefined} aria-describedby={mal ? 'dir-m' : undefined} onInput={(e) => { pon(e.currentTarget.value); ponMal(''); }} /></div>{mal && <p class="error-campo" id="dir-m" role="alert">{mal}</p>}<button class="boton pri grande">{va ? <><Icono n="girad" clase="girando" />Abriendo la página. Cancelar</> : <>Abrir página<Icono n="sigue" /></>}</button></form>
    <p class="o"><span>o</span></p><BotonArchivo acepta={['html']} alElegir={alSoltar} clase="boton"><Icono n="fichero" t={20} />{ocupado ? 'Abriendo…' : 'Elegir un archivo HTML'}</BotonArchivo><button type="button" class="boton plano chico" onClick={async () => alSoltar(await ejemplo(porId.get('html-a-pdf')!))}><Icono n="chispa" t={18} />Probar con un ejemplo</button><p class="ayuda">Para páginas con contraseña, guárdalas en tu navegador como «un solo archivo» (.mhtml) y suéltalas aquí.</p></div></div></div>;
}
const pdfWeb = async (d: Doc, op: OWeb, avance?: Contexto['avance'], senal?: AbortSignal): Promise<Blob> => {
  const [{ webAPdf }, { leeHtml }] = await Promise.all([import('../motor/imprenta/web'), import('../motor/imprenta/mhtml')]), url = origen.get(d.datos), { html, url: u2, cambia, suelta } = await leeHtml(d.datos), P = PAPELES[op.papel];
  try { const b = await webAPdf(html, { ancho: op.ancho, papel: P ? (op.hor ? { ancho: P.alto, alto: P.ancho } : P) : null, margen: op.margen, limpia: op.limpia, url: url ?? u2, cambia: url ? recurso : cambia, titulo: titulo(d), pie: op.numeros ? (i, n) => `${i + 1} / ${n}` : undefined }, avance, senal); return new Blob([b as BlobPart], { type: 'application/pdf' }); } finally { suelta(); }
};
const pdfsWeb = new WeakMap<Blob, Map<string, Promise<Blob>>>(), clavesWeb = (op: OWeb) => JSON.stringify(op);
const webDe = (d: Doc, op: OWeb, avance?: Contexto['avance'], senal?: AbortSignal) => { const c = pdfsWeb.get(d.datos) ?? pdfsWeb.set(d.datos, new Map()).get(d.datos)!, k = clavesWeb(op); let p = c.get(k); if (!p) { p = pdfWeb(d, op, avance, senal); if (c.size > 4) c.delete(c.keys().next().value!); c.set(k, p); p.catch(() => c.delete(k)); } return p; };
const ANCHOS: [number, string][] = [[390, 'Móvil'], [820, 'Tableta'], [1280, 'Ordenador']];
export const web: Taller<OWeb> = {
  fija: true, Inicio: InicioWeb, ini: (d) => ({ ancho: 1280, papel: 'a4', hor: false, margen: Math.round(10 * MM), limpia: !!origen.get(d[0]?.datos), numeros: false }),
  Mesa: ({ docs: [d], op }) => { const { d: v, mal, va } = useVivo(d.id + clavesWeb(op), () => webDe(d, op), 260); return <div class="mesa-visor">{origen.get(d.datos) && <div class="web-barra"><Icono n="mundo" t={18} /><span>{origen.get(d.datos)}</span></div>}{v ? <div class={`vista-previa ${va ? 'rehaciendo' : ''}`}><Visor doc={v} maximo={op.papel === 'larga' ? 900 : 760} /></div> : <div class="sin-vista">{va ? <><Icono n="girad" t={34} clase="girando" /><p>Componiendo la página</p></> : <p>{mal}</p>}</div>}</div>; },
  Panel: ({ op, pon }) => <><Grupo rotulo="Ancho de pantalla" ayuda="La página se compone como si la abrieras ahí. «Móvil» da textos más grandes."><Tiras rotulo="Ancho de pantalla" valor={op.ancho} pon={(ancho) => pon({ ancho })} ops={ANCHOS} /></Grupo><Grupo rotulo="Papel"><Lista valor={op.papel} ops={[...NOMBRE_PAPEL, ['larga', 'Una sola página larga']]} pon={(papel) => pon({ papel })} />{op.papel !== 'larga' && <div style="margin-top:12px"><Tiras rotulo="Orientación" valor={op.hor ? 'h' : 'v'} pon={(v) => pon({ hor: v === 'h' })} ops={[['v', 'Vertical'], ['h', 'Apaisada']]} /></div>}</Grupo>
    <Grupo rotulo="Margen"><Tiras rotulo="Margen" valor={op.margen} pon={(margen) => pon({ margen })} ops={[[0, 'Sin margen'], [Math.round(10 * MM), 'Normal'], [Math.round(20 * MM), 'Ancho']]} /></Grupo><Grupo><Interruptor on={op.limpia} pon={(limpia) => pon({ limpia })} t="Quitar lo que estorba" d="Avisos de cookies, ventanas y barras que se quedan pegadas." /></Grupo>{op.papel !== 'larga' && <Grupo><Interruptor on={op.numeros} pon={(numeros) => pon({ numeros })} t="Numerar las páginas" /></Grupo>}</>,
  async hace([d], op, { avance, senal }) { const b = await webDe(d, op, avance, senal); return { archivos: [{ nombre: `${base(d)}.pdf`, datos: b }], titulo: 'La página ya es un PDF', nota: origen.get(d.datos) ? `Guardada desde ${new URL(origen.get(d.datos)!).hostname}.` : undefined }; },
};
void avisar; void useMemo; void Soltar;
