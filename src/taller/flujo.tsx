// Flujos: qué pasos pueden encadenarse, cómo se resumen y cómo se ejecutan uno tras otro.
import type { FunctionComponent } from 'preact';
import type { Contexto, Props, Salida, Taller } from './tipos';
import { reparte } from './tipos';
import { TALLERES } from '.';
import { porId, tipoDe, type Tipo } from '../herramientas/catalogo';
import { abrir, bytes, type Doc } from '../nucleo/documento';
import { motor } from '../motor/cliente';
import { Aviso, leerPaginas, plural, sinExt, uid } from '../nucleo/util';
import { Contador, Grupo, Interruptor, Texto, Tiras } from '../ui/piezas';
import { base, pdfDeBytes } from './comun';
import { endereza } from './organizar';
export interface Paso { id: string; h: string; op: any }
export interface Flujo { id: string; nombre: string; pasos: Paso[] }
interface Def { /** lo que deja al terminar ya no es un PDF con el que seguir */ fin?: boolean; dice: (op: any) => string; ini?: any; Panel?: FunctionComponent<Props>; hace?: Taller['hace']; falta?: (op: any) => string | false | null | undefined; /** no se guarda */ secreto?: string[] }
const porDoc = (f: (d: Doc, b: Uint8Array, avance: Contexto['avance']) => Promise<Uint8Array | null>): Taller['hace'] => async (docs, _, { avance }) => { const as = []; for (const [i, d] of docs.entries()) { const b = await bytes(d.datos), r = await f(d, b, reparte(avance, i, docs.length)); as.push(pdfDeBytes(`${base(d)}.pdf`, r ?? b)); } return { archivos: as }; };
const lista = (t: string, n: number) => (leerPaginas(t, 1e5) ?? []).filter((p) => p <= n), paginasMal = (t: string) => !!t.trim() && !leerPaginas(t, 1e5)?.length;
export const PASOS: Record<string, Def> = {
  unir: { ini: { indice: true, caras: false, alternas: false }, dice: (o) => (o.indice ? 'Con índice' : 'Sin índice'), Panel: ({ op, pon }) => <Grupo><div style="display:grid;gap:14px"><Interruptor on={op.indice} pon={(indice) => pon({ indice })} t="Crear un índice" d="Cada archivo queda como marcador." /><Interruptor on={op.caras} pon={(caras) => pon({ caras })} t="Empezar cada uno en hoja nueva" d="Para imprimir a doble cara." /></div></Grupo> },
  extraer: { ini: { t: '1' }, dice: (o) => (o.t.trim() ? `Páginas ${o.t}` : 'Sin elegir páginas'), falta: (o) => (!o.t.trim() || paginasMal(o.t)) && 'Escribe qué páginas quieres extraer.', Panel: ({ op, pon }) => <Grupo><Texto t="Páginas que se quedan" valor={op.t} pon={(t) => pon({ t })} mal={paginasMal(op.t) ? 'Escríbelas así: 1-3, 5' : undefined} ayuda="Por ejemplo: 1-3, 5" /></Grupo>, async hace(docs, op, c) { return porDoc(async (d, b, av) => { const ps = lista(op.t, d.paginas.value); if (!ps.length) throw new Aviso(`«${d.nombre}» no tiene las páginas ${op.t}.`); return (await motor(av).partir(b, [ps]))[0]; })(docs, op, c); } },
  eliminar: { ini: { t: '', blancas: true }, dice: (o) => [o.blancas && 'Páginas en blanco', o.t.trim() && `Páginas ${o.t}`].filter(Boolean).join(' y ') || 'Nada que quitar', falta: (o) => (!o.blancas && !o.t.trim() || paginasMal(o.t)) && 'Di qué páginas hay que quitar.', Panel: ({ op, pon }) => <><Grupo><Interruptor on={op.blancas} pon={(blancas) => pon({ blancas })} t="Quitar las que estén en blanco" /></Grupo><Grupo><Texto t="Quitar también las páginas" valor={op.t} pon={(t) => pon({ t })} mal={paginasMal(op.t) ? 'Escríbelas así: 1-3, 5' : undefined} ayuda="Opcional. Por ejemplo: 1, 4-6" /></Grupo></>,
    async hace(docs, op, c) { return porDoc(async (d, b, av) => { const n = d.paginas.value, todas = Array.from({ length: n }, (_, i) => i + 1), f = new Set(lista(op.t, n)); if (op.blancas) (await motor().contenido(b, todas)).forEach((q, i) => { if (q === null || q.w * q.h < 0.0004) f.add(i + 1); }); const ps = todas.filter((p) => !f.has(p)); return !f.size || !ps.length ? null : (await motor(av).partir(b, [ps]))[0]; })(docs, op, c); } },
  rotar: { ini: { g: 'solo' }, dice: (o) => (o.g === 'solo' ? 'Endereza cada página según su texto' : o.g === '180' ? 'Media vuelta' : o.g === '90' ? 'A la derecha' : 'A la izquierda'), Panel: ({ op, pon }) => <Grupo rotulo="Giro" ayuda={op.g === 'solo' ? 'Mira hacia dónde corre el texto. Las páginas sin texto se quedan igual.' : undefined}><Tiras rotulo="Giro" valor={op.g} pon={(g) => pon({ g })} ops={[['solo', 'Solo'], ['270', 'Izq.'], ['180', '180°'], ['90', 'Der.']]} /></Grupo>, async hace(docs, op, c) { return porDoc(async (d, b, av) => { const g = op.g === 'solo' ? (await endereza(d)).map((x) => x ?? 0) : Array(d.paginas.value).fill(+op.g); return g.some((x) => x % 360) ? motor(av).rotar(b, g) : null; })(docs, op, c); } },
  ocr: { dice: () => 'Texto buscable en las páginas escaneadas', async hace(docs, op, c) { try { return await (await TALLERES.ocr()).default.hace(docs, op, c); } catch (e) { if (e instanceof Aviso && /ya tienen? texto/.test(e.message)) return { archivos: docs.map((d) => ({ nombre: d.nombre, datos: d.datos })) }; throw e; } } },
  numerar: { dice: (o) => `Con el formato «${o.formato.replace('{n}', '1').replace('{total}', '12').replace('{romano}', 'i')}»` },
  'marca-de-agua': { dice: (o) => (o.tipo === 'imagen' ? 'Con una imagen' : `«${o.texto}»`) },
  comprimir: { dice: (o) => (o.modo === 'peso' ? `Hasta ${o.mb} MB` : ({ baja: 'Poca compresión', media: 'Compresión media', alta: 'Compresión alta' } as Record<string, string>)[o.modo] ?? 'Menos peso') },
  reparar: { dice: () => 'Reconstruye la estructura' },
  'pdf-a-pdfa': { dice: (o) => `PDF/A-${o.nivel}` },
  proteger: { fin: true, secreto: ['clave', 'propietario'], dice: (o) => (o.clave ? 'Contraseña lista' : 'La contraseña se pide cada vez') },
  dividir: { fin: true, ini: { modo: 'cada', cada: 1, mb: 5, cortes: [], rangos: null, caps: [] }, dice: (o) => (o.modo === 'peso' ? `Partes de ${o.mb} MB como mucho` : `Cada ${plural(o.cada, 'página')}`), Panel: ({ op, pon }) => <><Grupo rotulo="Dónde cortar"><Tiras rotulo="Dónde cortar" valor={op.modo} pon={(modo) => pon({ modo })} ops={[['cada', 'Por páginas'], ['peso', 'Por peso']]} /></Grupo><Grupo>{op.modo === 'cada' ? <Contador t="Páginas por archivo" v={op.cada} min={1} max={999} pon={(v) => pon({ cada: Math.round(v) })} /> : <Contador t="Peso máximo por archivo" v={op.mb} min={0.5} max={500} paso={0.5} sufijo="MB" pon={(mb) => pon({ mb })} />}</Grupo></>, async hace(docs, op, c) { if (docs[0].paginas.value < 2) return { archivos: docs.map((d) => ({ nombre: d.nombre, datos: d.datos })) }; return (await TALLERES.dividir()).default.hace(docs, op, c); } },
  'pdf-a-word': { fin: true, dice: () => 'Editable en Word' }, 'pdf-a-powerpoint': { fin: true, dice: () => 'Una diapositiva por página' }, 'pdf-a-excel': { fin: true, dice: () => 'Las tablas, en hojas de cálculo' }, 'pdf-a-jpg': { fin: true, dice: (o) => (o.modo === 'fotos' ? 'Las fotos del interior' : `${o.formato.toUpperCase()} a ${o.ppp} ppp`) },
  'pdf-a-markdown': { fin: true, ini: undefined, dice: () => 'Texto con su estructura', Panel: ({ op, pon }) => <Grupo><Interruptor on={op.marcas} pon={(marcas) => pon({ marcas })} t="Marcar dónde empieza cada página" /></Grupo> },
};
export const ENTRA: Tipo[] = ['pdf', 'word', 'excel', 'powerpoint', 'imagen'];
/** Los pasos que cierran la cadena van siempre al final, y solo cabe uno. */
export const ordena = (ps: Paso[]) => { const f = ps.filter((p) => PASOS[p.h].fin); return [...ps.filter((p) => !PASOS[p.h].fin), ...f.slice(-1)]; };
export async function pasoNuevo(h: string, muestra: Doc[], op?: any): Promise<Paso> { const d = PASOS[h], b = d.ini ? structuredClone(d.ini) : await (await TALLERES[h]()).default.ini(muestra); return { id: uid(), h, op: { ...b, ...op } }; }
export function faltaPaso(p: Paso, t: Taller | null, docs: Doc[]): string | null { const d = PASOS[p.h]; return (d.falta ? d.falta(p.op) : d.ini ? null : t?.falta?.(docs, p.op)) || null; }
export const limpio = (f: Flujo): Flujo => ({ ...f, pasos: f.pasos.map((p) => ({ ...p, op: Object.fromEntries(Object.entries(p.op).filter(([k]) => !PASOS[p.h].secreto?.includes(k))) })) });
/** Lo recién soltado, pasado a PDF: cada documento por su lado y las imágenes seguidas, juntas. */
async function aPdf(docs: Doc[], c: Contexto): Promise<Doc[]> {
  const g: Doc[][] = []; for (const d of docs) { const u = g.at(-1); if (d.tipo === 'imagen' && u?.[0].tipo === 'imagen') u.push(d); else g.push([d]); } const o: Doc[] = [];
  for (const [i, ds] of g.entries()) { const t = ds[0].tipo; if (t === 'pdf') { o.push(ds[0]); continue; } const tl = (await TALLERES[t === 'imagen' ? 'jpg-a-pdf' : `${t}-a-pdf`]()).default, f = tl.falta?.(ds, await tl.ini(ds)); if (f) throw new Aviso(f); const s = await tl.hace(ds, await tl.ini(ds), { ...c, avance: reparte(c.avance, i, g.length, 'Pasando a PDF') }); for (const a of s.archivos) o.push(await abrir(a.datos, `${sinExt(ds[0].nombre)}.pdf`)); } return o;
}
export async function ejecuta(f: Flujo, entrada: Doc[], c: Contexto, alPaso: (i: number) => void): Promise<Salida> {
  const conv = entrada.some((d) => d.tipo !== 'pdf'), N = f.pasos.length + (conv ? 1 : 0), av = (k: number): Contexto['avance'] => (x, t) => c.avance(x === null ? null : (k + x) / N, t); let docs = entrada, k = 0, s: Salida = { archivos: [] }; const antes = entrada.reduce((a, d) => a + d.peso, 0); alPaso(-1); if (conv) { docs = await aPdf(docs, { ...c, avance: av(0) }); k = 1; }
  for (const [i, p] of f.pasos.entries()) {
    if (c.senal.aborted) return s; alPaso(i); const h = porId.get(p.h)!, d = PASOS[p.h], tl = (await TALLERES[p.h]()).default, hace = d.hace ?? tl.hace, a = av(k + i); a(0, h.nombre); if (p.h === 'unir' && docs.length < 2) continue; const m = faltaPaso(p, tl, docs); if (m) throw new Aviso(`${h.nombre}: ${m}`);
    const uno = !h.varios, lotes = uno ? docs.map((x) => [x]) : [docs], as: Salida['archivos'] = []; for (const [j, l] of lotes.entries()) { try { s = await hace.call(tl, l, p.op, { ...c, avance: (x, t) => reparte(a, j, lotes.length)(x, t ?? h.nombre) }); } catch (e) { throw e instanceof Aviso ? new Aviso(`${h.nombre}: ${e.message}`) : e; } as.push(...s.archivos.map((x, q) => (l.length === s.archivos.length && !d.fin ? { ...x, nombre: `${sinExt(l[q].nombre)}.pdf` } : x))); } s = { archivos: as }; if (i < f.pasos.length - 1) docs = await Promise.all(as.map((x) => abrir(x.datos, x.nombre, { conBloqueo: false })));
  }
  if (!s.archivos.length) s = { archivos: docs.map((d) => ({ nombre: d.nombre, datos: d.datos })) }; const usados = new Map<string, number>(), nombres = new Set(entrada.map((d) => d.nombre)); const as = s.archivos.map((a) => { let n = nombres.has(a.nombre) ? a.nombre.replace(/(\.\w+)$/, '-listo$1') : a.nombre; const v = usados.get(n) ?? 0; usados.set(n, v + 1); if (v) n = n.replace(/(\.\w+)$/, ` (${v + 1})$1`); return { ...a, nombre: n }; }), todoPdf = as.every((a) => tipoDe(a.nombre) === 'pdf'); return { archivos: as, titulo: as.length > 1 ? plural(as.length, 'archivo listo', 'archivos listos') : 'Flujo terminado', nota: `«${f.nombre}»: ${plural(f.pasos.length, 'paso')} seguidos.`, zip: `${f.nombre.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}.zip`, ...(todoPdf && f.pasos.some((p) => p.h === 'comprimir') ? { antes } : {}) };
}
/** Punto de partida para no empezar con la hoja en blanco. */
export const MODELOS: { nombre: string; dice: string; pasos: [string, any?][] }[] = [
  { nombre: 'Enviar por correo', dice: 'Junta todo en un PDF y le quita peso', pasos: [['unir'], ['comprimir']] },
  { nombre: 'Escaneo limpio', dice: 'Endereza, quita hojas en blanco y reconoce el texto', pasos: [['eliminar'], ['ocr'], ['rotar'], ['comprimir']] },
  { nombre: 'Copia para revisar', dice: 'Numera las páginas y pone «BORRADOR» de fondo', pasos: [['numerar', { formato: '{n} / {total}' }], ['marca-de-agua', { texto: 'BORRADOR' }]] },
  { nombre: 'Expediente protegido', dice: 'Une, numera y cierra con contraseña', pasos: [['unir'], ['numerar'], ['proteger']] },
  { nombre: 'Guardar para siempre', dice: 'Texto buscable y formato de archivo PDF/A', pasos: [['ocr'], ['pdf-a-pdfa']] },
];
