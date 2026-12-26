// Sacar cosas del PDF: Word, PowerPoint, Excel, imágenes y Markdown.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { reparte, type Salida, type Taller } from './tipos';
import { bytes, type Doc } from '../nucleo/documento';
import { motor } from '../motor/cliente';
import type { PaginaPintada } from '../motor/motor.worker';
import type { Maqueta } from '../motor/maqueta/analizar';
import { archivo, comprimirZip, descargar, type Archivo } from '../nucleo/entrega';
import { llevar } from '../nucleo/bandeja';
import { porId } from '../herramientas/catalogo';
import { Aviso, limpiaNombre, plural } from '../nucleo/util';
import { Cartas, Desliza, Grupo, Interruptor, Tiras } from '../ui/piezas';
import { Icono } from '../ui/Icono';
import { Markdown } from '../ui/Markdown';
import { Pila } from '../ui/Pila';
import { Rejilla, hojitas } from '../ui/Rejilla';
import { Seguir } from '../ui/Resultado';
import { base } from './comun';
import { copiaTexto } from './paso';
import { AvisoMudas, GrupoOcr, GrupoPaginas, analiza, iniLeer, type OLeer } from './lectura';
import { LOCAL } from '../nucleo/idioma';

const titulo = (d: Doc) => base(d).replace(/[_-]+/g, ' ').trim();
const nMudas = (ms: { mudas: number[] }[], op: OLeer) => (op.ocr ? 0 : ms.reduce((a, m) => a + m.mudas.length, 0));
const etiqueta = (a: string) => (d: Doc[]) => (d.length > 1 ? `${a} ${d.length} archivos` : a);

// ───────── Word
interface OWord extends OLeer { modo: 'fluido' | 'calco' }
export const aWord: Taller<OWord> = {
  flujo: true, ini: () => ({ ...iniLeer(), modo: 'fluido' }), etiqueta: (d) => (d.length > 1 ? `Convertir ${d.length} archivos` : 'Convertir a Word'),
  Panel: ({ docs, op, pon }) => <><Grupo rotulo="Qué vas a hacer con él"><Cartas rotulo="Qué vas a hacer con él" valor={op.modo} pon={(modo) => pon({ modo })} ops={[{ v: 'fluido', t: 'Seguir escribiendo', d: 'Fluido: los párrafos se reacomodan solos al editar.' }, { v: 'calco', t: 'Retocar algún dato', d: 'Calco: cada línea se queda en su posición exacta.' }]} /></Grupo><GrupoOcr {...{ docs, op, pon }} /><GrupoPaginas {...{ docs, op, pon }} /></>,
  async hace(docs, op, { avance, senal }) {
    const { aDocx } = await import('../motor/maqueta/aDocx'), as: Archivo[] = [], ms = []; for (const [i, d] of docs.entries()) { const av = reparte(avance, i, docs.length), r = await analiza(d, op, (f, t) => av((f ?? 0) * 0.8, t), senal); ms.push(r); as.push({ nombre: `${base(d)}.docx`, datos: await aDocx(r.M, { calco: op.modo === 'calco', titulo: titulo(d), avance: (f) => av(0.8 + f * 0.2, 'Escribiendo el documento') }) }); }
    const n = nMudas(ms, op); return { archivos: as, zip: 'documentos-word.zip', titulo: 'Listo para editar', nota: n ? <AvisoMudas n={n} /> : ms.some((m) => m.mudas.length) ? 'El texto viene de un escaneo: dale un repaso, sobre todo a cifras y nombres.' : undefined };
  },
};

// ───────── PowerPoint
interface OPpt extends OLeer { modo: 'formas' | 'foto' }
export const aPowerpoint: Taller<OPpt> = {
  flujo: true, ini: () => ({ ...iniLeer(), modo: 'formas' }), etiqueta: (d) => (d.length > 1 ? `Convertir ${d.length} archivos` : 'Convertir a PowerPoint'),
  Panel: ({ docs, op, pon }) => <><Grupo rotulo="Dibujos y formas"><Cartas rotulo="Dibujos y formas" valor={op.modo} pon={(modo) => pon({ modo })} ops={[{ v: 'formas', t: 'Todo editable', d: 'Textos, tablas, fotos y formas sueltos sobre la diapositiva.' }, { v: 'foto', t: 'Solo los textos', d: 'El diseño queda de fondo como imagen: idéntico al original.' }]} /></Grupo><GrupoOcr {...{ docs, op, pon }} /><GrupoPaginas {...{ docs, op, pon }} /></>,
  async hace(docs, op, { avance, senal }) {
    const { aPptx } = await import('../motor/maqueta/aPptx'), as: Archivo[] = [], ms = []; let n = 0; for (const [i, d] of docs.entries()) { const av = reparte(avance, i, docs.length), r = await analiza(d, op, (f, t) => av((f ?? 0) * 0.7, t), senal); ms.push(r); n += r.M.paginas.length; as.push({ nombre: `${base(d)}.pptx`, datos: await aPptx(r.M, { titulo: titulo(d), foto: op.modo === 'foto', avance: (f) => av(0.7 + f * 0.3, 'Montando las diapositivas') }) }); }
    const m = nMudas(ms, op); return { archivos: as, zip: 'presentaciones.zip', titulo: plural(n, 'diapositiva lista', 'diapositivas listas'), nota: m ? <AvisoMudas n={m} /> : undefined };
  },
};

// ───────── Excel
interface OXls extends OLeer { modo: 'tablas' | 'todo'; junta: boolean }
export const aExcel: Taller<OXls> = {
  flujo: true, ini: () => ({ ...iniLeer(), modo: 'tablas', junta: true }), etiqueta: (d) => (d.length > 1 ? `Convertir ${d.length} archivos` : 'Convertir a Excel'),
  Panel: ({ docs, op, pon }) => <><Grupo rotulo="Qué te llevas"><Cartas rotulo="Qué te llevas" valor={op.modo} pon={(modo) => pon({ modo })} ops={[{ v: 'tablas', t: 'Solo las tablas', d: 'Cada tabla en su hoja, sin el texto de alrededor.' }, { v: 'todo', t: 'Todo el contenido', d: 'Una hoja por página, con el texto en su sitio.' }]} /></Grupo>{op.modo === 'tablas' && <Grupo><Interruptor on={op.junta} pon={(junta) => pon({ junta })} t="Unir tablas partidas" d="Si una tabla sigue en la página siguiente, sale entera en la misma hoja." /></Grupo>}<GrupoOcr {...{ docs, op, pon }} /><GrupoPaginas {...{ docs, op, pon }} /></>,
  async hace(docs, op, { avance, senal }) {
    const [{ aXlsx, tablasDe }, { bloquesDe }] = await Promise.all([import('../motor/maqueta/aXlsx'), import('../motor/maqueta/analizar')]), as: Archivo[] = [], ms = []; let n = 0; const sin: string[] = [];
    for (const [i, d] of docs.entries()) { const av = reparte(avance, i, docs.length), r = await analiza(d, op, (f, t) => av((f ?? 0) * 0.9, t), senal), k = r.M.paginas.reduce((a, p) => a + tablasDe(bloquesDe(p)).length, 0); ms.push(r); n += k; if (!k) sin.push(d.nombre); av(0.92, 'Rellenando las celdas'); as.push({ nombre: `${base(d)}.xlsx`, datos: await aXlsx(r.M, { modo: op.modo, junta: op.junta, titulo: titulo(d) }) }); }
    const m = nMudas(ms, op); return { archivos: as, zip: 'hojas-de-calculo.zip', titulo: op.modo === 'tablas' && n ? plural(n, 'tabla encontrada', 'tablas encontradas') : 'Tu hoja de cálculo está lista', nota: m ? <AvisoMudas n={m} /> : op.modo === 'tablas' && sin.length ? `No hay tablas en ${docs.length === 1 ? 'este PDF' : sin.join(', ')}, así que cada página va entera en su propia hoja.` : undefined };
  },
};

// ───────── Imagen
interface OImg { modo: 'paginas' | 'fotos'; formato: 'jpg' | 'png' | 'webp'; ppp: number; calidad: number; transparente: boolean; gris: boolean; fuera: string[] }
const fotos = new WeakMap<Blob, Promise<PaginaPintada[]>>(), fotosDe = (d: Doc) => { let p = fotos.get(d.datos); if (!p) { p = bytes(d.datos).then((b) => motor().fotosInternas(b, base(d))); fotos.set(d.datos, p); p.catch(() => fotos.delete(d.datos)); } return p; };
function Fotos({ docs, op, pon }: { docs: Doc[]; op: OImg; pon: (p: Partial<OImg>) => void }) {
  const [fs, ponF] = useState<{ id: string; f: PaginaPintada; u: string }[] | null>(null);
  useEffect(() => { let vivo = true; const us: string[] = []; ponF(null); Promise.all(docs.map((d) => fotosDe(d).catch(() => []))).then((r) => { if (!vivo) return; ponF(r.flatMap((x, i) => x.map((f, k) => { const u = URL.createObjectURL(f.datos); us.push(u); return { id: `f${docs[i].id}-${k}`, f, u }; }))); }); return () => { vivo = false; us.forEach((u) => URL.revokeObjectURL(u)); }; }, [docs]);
  if (!fs) return <div class="vacio"><Icono n="girad" t={34} clase="girando" /><p>Buscando las fotos que lleva dentro</p></div>; if (!fs.length) return <div class="vacio"><Icono n="imagen" t={40} g={1.7} /><p>Este PDF no tiene fotos dentro.</p><button class="boton mesa" onClick={() => pon({ modo: 'paginas' })}>Exportar las páginas</button></div>;
  return <><div class="utiles"><span class="cuenta">{plural(fs.filter((f) => !op.fuera.includes(f.id)).length, 'foto elegida', 'fotos elegidas')} de {fs.length}</span></div><div class="galeria">{fs.map(({ id, f, u }) => { const si = !op.fuera.includes(id); return <label key={id} class={si ? 'si' : ''}><input type="checkbox" class="ver" checked={si} onChange={() => pon({ fuera: si ? [...op.fuera, id] : op.fuera.filter((x) => x !== id) })} aria-label={f.nombre} /><span><img src={u} alt="" loading="lazy" /><i class="hojita-m"><Icono n="bien" t={17} g={3} /></i></span><small>{f.ancho} × {f.alto} · {f.nombre.split('.').pop()!.toUpperCase()}</small></label>; })}</div></>;
}
export const aImagen: Taller<OImg> = {
  flujo: true, ini: () => ({ modo: 'paginas', formato: 'jpg', ppp: 150, calidad: 0.9, transparente: false, gris: false, fuera: [] }),
  falta: (docs, op) => op.modo === 'paginas' && docs.reduce((a, d) => a + d.paginas.value, 0) <= op.fuera.filter((x) => x[0] !== 'f').length && 'Elige al menos una página.',
  etiqueta: (docs, op) => { if (op.modo === 'fotos') return 'Sacar las fotos'; const n = docs.reduce((a, d) => a + d.paginas.value, 0) - op.fuera.filter((x) => x[0] !== 'f').length; return n > 0 ? `Exportar ${plural(n, 'imagen', 'imágenes')}` : 'Exportar imágenes'; },
  Mesa: (p) => { const { docs, op, pon, cambia, h, anade } = p, hs = useMemo(() => hojitas(docs), [docs]), sel = useMemo(() => new Set(hs.filter((x) => !op.fuera.includes(x.id)).map((x) => x.id)), [hs, op.fuera]);
    if (op.modo === 'fotos') return <Fotos {...{ docs, op, pon }} />; if (hs.length > 400) return <Pila {...{ h, docs, cambia, anade }} />;
    return <><div class="utiles"><span class="cuenta">{sel.size === hs.length ? 'Todas las páginas' : `${sel.size} de ${hs.length} páginas`}</span><button class="boton mesa chico" onClick={() => pon({ fuera: sel.size === hs.length ? hs.map((x) => x.id) : [] })}>{sel.size === hs.length ? 'Ninguna' : 'Todas'}</button></div>{docs.map((d) => <section key={d.id} class="grupo-doc">{docs.length > 1 && <h2><span>{d.nombre}</span><button class="redondo chico" aria-label={`Quitar ${d.nombre}`} onClick={() => cambia(docs.filter((x) => x !== d))}><Icono n="x" t={19} /></button></h2>}<Rejilla hs={hs.filter((x) => x.doc === d)} elegidas={sel} elige={(s) => pon({ fuera: hs.filter((x) => (x.doc === d ? !s.has(x.id) : op.fuera.includes(x.id))).map((x) => x.id) })} rotulo={(x) => x.pag} decir={(x) => `Página ${x.pag}`} /></section>)}</>; },
  Panel: ({ docs, op, pon }) => { const [m, ponM] = useState<{ ancho: number; alto: number } | null>(null); useEffect(() => { let v = true; bytes(docs[0].datos).then((b) => motor().medidas(b)).then((x) => v && ponM(x[0])).catch(() => {}); return () => { v = false; }; }, [docs[0]]); const px = (n: number) => Math.round((n * op.ppp) / 72).toLocaleString(LOCAL);
    return <><Grupo rotulo="Qué exportar"><Cartas rotulo="Qué exportar" valor={op.modo} pon={(modo) => pon({ modo })} ops={[{ v: 'paginas', t: 'Las páginas', d: 'Una imagen de cada página.' }, { v: 'fotos', t: 'Fotos del interior', d: 'Las imágenes que lleva dentro, con su calidad original.' }]} /></Grupo>
      {op.modo === 'paginas' && <><Grupo rotulo="Formato"><Tiras rotulo="Formato" valor={op.formato} pon={(formato) => pon({ formato })} ops={[['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']]} /></Grupo><Grupo rotulo="Resolución" ayuda={m ? `Cada página medirá ${px(m.ancho)} × ${px(m.alto)} píxeles.` : undefined}><Tiras rotulo="Resolución" valor={op.ppp} pon={(ppp) => pon({ ppp })} ops={[[96, 'Ligera'], [150, 'Pantalla'], [300, 'Imprenta'], [600, 'Máxima']]} /></Grupo>
        {op.formato !== 'png' && <Grupo><Desliza t="Calidad" v={Math.round(op.calidad * 100)} min={40} max={100} paso={5} pon={(v) => pon({ calidad: v / 100 })} dice={(v) => `${v} %`} /></Grupo>}{op.formato !== 'jpg' && <Grupo><Interruptor on={op.transparente} pon={(transparente) => pon({ transparente })} t="Fondo transparente" d="Quita el blanco del papel. Ideal para logotipos." /></Grupo>}<Grupo><Interruptor on={op.gris} pon={(gris) => pon({ gris })} t="En grises" /></Grupo></>}</>; },
  async hace(docs, op, { avance }) {
    const as: Archivo[] = []; if (op.modo === 'fotos') { for (const [i, d] of docs.entries()) { reparte(avance, i, docs.length)(0.3, 'Sacando las fotos'); as.push(...(await fotosDe(d)).filter((_, k) => !op.fuera.includes(`f${d.id}-${k}`)).map(({ nombre, datos }) => ({ nombre, datos }))); } if (!as.length) throw new Aviso(docs.length === 1 ? 'Este PDF no tiene fotos dentro, o no has elegido ninguna.' : 'Ninguno de estos PDF tiene fotos dentro.'); return { archivos: as, titulo: plural(as.length, 'foto recuperada', 'fotos recuperadas'), zip: `${base(docs[0])}-fotos.zip` }; }
    for (const [i, d] of docs.entries()) { const ps = Array.from({ length: d.paginas.value }, (_, k) => k + 1).filter((p) => !op.fuera.includes(`${d.id}-${p}`)); if (ps.length) as.push(...(await motor(reparte(avance, i, docs.length)).pintar(await bytes(d.datos), base(d), { ...op, paginas: ps })).map(({ nombre, datos }) => ({ nombre: d.paginas.value === 1 ? nombre.replace(/-1(\.\w+)$/, '$1') : nombre, datos }))); }
    return { archivos: as, titulo: plural(as.length, 'imagen lista', 'imágenes listas'), zip: `${base(docs[0])}-${op.formato}.zip` };
  },
};

// ───────── Markdown
interface OMd extends OLeer { imagenes: boolean; marcas: boolean; repetidos: boolean }
const leidas = new WeakMap<Salida, { d: Doc; M: Maqueta }[]>();
export const aMd: Taller<OMd> = {
  flujo: true, ini: () => ({ ...iniLeer(), imagenes: true, marcas: false, repetidos: false }), etiqueta: etiqueta('Convertir'),
  Panel: ({ docs, op, pon }) => <><Grupo rotulo="Qué incluir"><div style="display:grid;gap:14px"><Interruptor on={op.imagenes} pon={(imagenes) => pon({ imagenes })} t="Imágenes" d="Van en una carpeta aparte, dentro de un ZIP." /><Interruptor on={op.marcas} pon={(marcas) => pon({ marcas })} t="Marcar dónde empieza cada página" /><Interruptor on={op.repetidos} pon={(repetidos) => pon({ repetidos })} t="Encabezados y pies" d="Normalmente estorban: se repiten en todas las páginas." /></div></Grupo><GrupoOcr {...{ docs, op, pon }} /><GrupoPaginas {...{ docs, op, pon }} /></>,
  async hace(docs, op, { avance, senal }) {
    const { aMarkdown } = await import('../motor/maqueta/aMarkdown'), as: Archivo[] = [], ls: { d: Doc; M: Maqueta }[] = []; for (const [i, d] of docs.entries()) { const r = await analiza(d, op, reparte(avance, i, docs.length), senal), x = await aMarkdown(r.M, { imagenes: false, paginas: op.marcas, repetidos: op.repetidos }); ls.push({ d, M: r.M }); as.push(archivo(`${base(d)}.md`, x.texto)); }
    const s: Salida = { archivos: as, zip: 'markdown.zip' }; leidas.set(s, ls); return s;
  },
  Final: ({ salida, op, pon, otra, ajusta, h, docs }) => {
    const ls = leidas.get(salida)!, [n, ponN] = useState(0), [v, ponV] = useState<'vista' | 'texto'>('vista'), [r, ponR] = useState<{ texto: string; imagenes: Archivo[] } | null>(null), [tx, ponTx] = useState<string | null>(null), { d, M } = ls[n];
    useEffect(() => { let vivo = true; ponTx(null); import('../motor/maqueta/aMarkdown').then((m) => m.aMarkdown(M, { imagenes: op.imagenes, paginas: op.marcas, repetidos: op.repetidos })).then((x) => vivo && ponR(x)); return () => { vivo = false; }; }, [M, op.imagenes, op.marcas, op.repetidos]);
    const us = useMemo(() => new Map((r?.imagenes ?? []).map((i) => [i.nombre, URL.createObjectURL(i.datos)])), [r]); useEffect(() => () => us.forEach((u) => URL.revokeObjectURL(u)), [us]); const texto = tx ?? r?.texto ?? '', palabras = useMemo(() => (texto.match(/[\p{L}\p{N}]+/gu) ?? []).length, [texto]), nom = limpiaNombre(base(d));
    const baja = async () => { const md = archivo(`${nom}.md`, texto); descargar(r?.imagenes.length ? await comprimirZip(`${nom}-markdown.zip`, [md, ...r.imagenes]) : md); };
    const todos = async () => { const { aMarkdown } = await import('../motor/maqueta/aMarkdown'), as: Archivo[] = []; for (const l of ls) { const x = await aMarkdown(l.M, { imagenes: op.imagenes, paginas: op.marcas, repetidos: op.repetidos }), b = limpiaNombre(base(l.d)); as.push(archivo(`${b}/${b}.md`, l === ls[n] ? texto : x.texto), ...x.imagenes.map((i) => ({ ...i, nombre: `${b}/${i.nombre}` }))); } descargar(await comprimirZip('markdown.zip', as)); };
    return <div class="resultado ancho-md">{ls.length > 1 && <div class="chips-mesa">{ls.map((l, i) => <button key={i} class={`boton mesa chico ${i === n ? 'si' : ''}`} aria-pressed={i === n} onClick={() => ponN(i)}>{l.d.nombre}</button>)}</div>}
      <div class="sombra"><div class="hoja md-hoja"><header><Tiras rotulo="Ver como" valor={v} pon={ponV} ops={[['vista', 'Vista'], ['texto', 'Markdown']]} /><span class="ayuda crece">{plural(palabras, 'palabra')}{r?.imagenes.length ? ` · ${plural(r.imagenes.length, 'imagen', 'imágenes')}` : ''}</span><button class="boton chico" onClick={() => copiaTexto(texto, 'Markdown copiado.')}><Icono n="copiar" t={18} />Copiar</button><button class="boton pri chico" onClick={baja}><Icono n="bajar" t={18} />Descargar</button></header>
        <div class="md-ops"><Interruptor on={op.imagenes} pon={(imagenes) => pon({ imagenes })} t="Imágenes" /><Interruptor on={op.marcas} pon={(marcas) => pon({ marcas })} t="Marcar páginas" /><Interruptor on={op.repetidos} pon={(repetidos) => pon({ repetidos })} t="Encabezados y pies" /></div>
        {v === 'vista' ? <div class="md-vista" tabIndex={0}>{texto.trim() ? <Markdown texto={texto} fotos={(x) => us.get(x)} /> : r && <p class="ayuda">No hay texto que sacar de este PDF.</p>}</div> : <textarea class="md-texto" spellcheck={false} aria-label="Markdown" value={texto} onInput={(e) => ponTx(e.currentTarget.value)} />}</div></div>
      {ls.length > 1 && <button class="boton coral grande" onClick={todos}><Icono n="bajar" />Descargar los {ls.length} en un ZIP</button>}
      <Seguir ts={h.luego.map((i) => porId.get(i)!).filter((t) => t.acepta.includes('pdf'))} titulo="Sigue con el PDF original" elige={(id) => llevar(id, porId.get(id)!.varios ? docs : [d])} otra={otra} ajusta={ajusta} /></div>;
  },
};
