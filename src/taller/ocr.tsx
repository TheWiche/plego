// OCR: lee el texto de los escaneos y enseña, palabra a palabra, lo que ha entendido.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { reparte, type Props, type Taller } from './tipos';
import { abrir, bytes, type Doc } from '../nucleo/documento';
import { idiomaPropio, ocrPdf, sinTexto, type Leida } from '../nucleo/ocr';
import { motor } from '../motor/cliente';
import { archivo, descargar } from '../nucleo/entrega';
import { Aviso, plural, sinExt } from '../nucleo/util';
import { Grupo, Interruptor, Nota } from '../ui/piezas';
import { Icono } from '../ui/Icono';
import { Pestanas } from '../ui/MesaVisor';
import { Visor, type Mando } from '../ui/Visor';
import { base, comoPdf, pdfDeBytes } from './comun';
import { copiaTexto } from './paso';
import { Idiomas, useMudas } from './lectura';
import '../estilos/lectura.css';

const pdfs = new WeakMap<Blob, Promise<Doc>>();
/** El documento tal como se verá: las fotos sueltas pasan a ser páginas. */
export const enPdf = (d: Doc): Promise<Doc> => { if (d.tipo === 'pdf') return Promise.resolve(d); let p = pdfs.get(d.datos); if (!p) { p = comoPdf(d).then((b) => abrir(new Blob([b as BlobPart], { type: 'application/pdf' }), `${sinExt(d.nombre)}.pdf`)); pdfs.set(d.datos, p); p.catch(() => pdfs.delete(d.datos)); } return p; };
export function useEnPdf(d: Doc | undefined): Doc | null { const [r, pon] = useState<Doc | null>(d?.tipo === 'pdf' ? d : null); useEffect(() => { if (!d) return; let vivo = true; if (d.tipo === 'pdf') pon(d); else enPdf(d).then((x) => vivo && pon(x)).catch(() => {}); return () => { vivo = false; }; }, [d?.datos]); return d?.tipo === 'pdf' ? d : r; }

interface OOcr { idiomas: string[]; enderezar: boolean; releer: boolean }
const llana = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const claridad = (s: number) => (s >= 86 ? { t: 'Lectura muy clara', c: 'bien' } : s >= 74 ? { t: 'Lectura buena', c: 'bien' } : s >= 60 ? { t: 'Lectura regular: repásala', c: 'ojo' } : { t: 'Cuesta leerla: prueba con un escaneo mejor', c: 'mal' });

function Mesa({ h, docs, op, cambia, anade }: Props<OOcr>) {
  const [id, pon] = useState(docs[0]?.id), d = docs.find((x) => x.id === id) ?? docs[0], v = useEnPdf(d), [ms, ponMs] = useState<Set<number> | null>(null);
  useEffect(() => { let vivo = true; ponMs(null); if (v) bytes(v.datos).then(sinTexto).then((x) => vivo && ponMs(new Set(x))).catch(() => {}); return () => { vivo = false; }; }, [v?.datos]);
  return <div class="mesa-visor"><Pestanas {...{ h, docs, cambia, anade }} ver={d} pon={pon} />{v ? <Visor key={v.id} doc={v} bajo={({ n }) => ms && <p class={`hoja-pie ${ms.has(n) || op.releer ? 'si' : ''}`}><Icono n={ms.has(n) || op.releer ? 'ojo' : 'bien'} t={18} />{ms.has(n) ? 'Es una foto: se leerá' : op.releer ? 'Se volverá a leer' : 'Ya tiene texto'}</p>} /> : <div class="sin-vista"><Icono n="girad" t={30} clase="girando" /></div>}</div>;
}
function Panel({ docs, op, pon }: Props<OOcr>) {
  const m = useMudas(docs), fotos = docs.filter((d) => d.tipo !== 'pdf').length, n = m.total + fotos;
  return <><Grupo><Idiomas valor={op.idiomas} pon={(idiomas) => pon({ idiomas })} /></Grupo><Grupo><Interruptor on={op.enderezar} pon={(enderezar) => pon({ enderezar })} t="Enderezar" d="Corrige las hojas torcidas o giradas antes de leerlas." /><Interruptor on={op.releer} pon={(releer) => pon({ releer })} t="Leer también lo que ya tiene texto" d="Para un PDF con el texto mal reconocido. Esas páginas pasan a ser imagen." /></Grupo>{m.listo && !n && !op.releer && <Nota icono="bien">Aquí ya se puede buscar y copiar todo el texto. No hace falta OCR.</Nota>}</>;
}

/** Lo leído, encima del papel: se puede buscar, tocar una palabra y copiar. */
function Leido({ xs }: { xs: { nombre: string; doc: Doc; leidas: Leida[] }[] }) {
  const [k, ponK] = useState(0), x = xs[k], [pag, ponPag] = useState(x.leidas[0]?.pag ?? 1), [q, ponQ] = useState(''), [toca, ponToca] = useState<string | null>(null), mando = useRef<Mando | null>(null), l = x.leidas.find((r) => r.pag === pag), todo = useMemo(() => x.leidas.map((r) => r.texto).filter(Boolean).join('\n\n'), [x]);
  const b = llana(q.trim()), hallazgos = useMemo(() => { const m = new Map<number, Set<number>>(); let n = 0; if (b.length > 1) for (const r of x.leidas) { const s = new Set<number>(); const ps = r.palabras.map((p) => llana(p.texto)), t = ps.join(' '); let i = -1; const ini: number[] = []; let a = 0; for (const p of ps) { ini.push(a); a += p.length + 1; } while ((i = t.indexOf(b, i + 1)) >= 0) { n++; ini.forEach((c, j) => { if (c < i + b.length && c + ps[j].length > i) s.add(j); }); } if (s.size) m.set(r.pag, s); } return { m, n }; }, [b, x]);
  useEffect(() => { const p = [...hallazgos.m.keys()][0]; if (p) { const r = x.leidas.find((y) => y.pag === p)!, w = r.palabras[[...hallazgos.m.get(p)!][0]], alto = mando.current?.medida(p)?.h ?? 842; mando.current?.ir(p, w.y / alto); } }, [hallazgos]);
  const c = l && claridad(l.seguridad);
  return <section class="leido"><div class="leido-cab"><h3>Lo que ha leído</h3><label class="leido-busca"><Icono n="buscar" t={19} /><input type="search" placeholder="Prueba a buscar algo" aria-label="Buscar en el texto leído" value={q} onInput={(e) => ponQ(e.currentTarget.value)} />{b.length > 1 && <small class="cifra" aria-live="polite">{hallazgos.n ? plural(hallazgos.n, 'vez', 'veces') : 'nada'}</small>}</label></div>
    {xs.length > 1 && <div class="leido-docs">{xs.map((y, i) => <button key={i} class="chip" aria-pressed={i === k} onClick={() => { ponK(i); ponPag(y.leidas[0]?.pag ?? 1); ponToca(null); }}>{y.nombre}</button>)}</div>}
    <div class="leido-dos"><div class="leido-visor"><Visor key={x.doc.id} doc={x.doc} mando={mando} alPagina={ponPag} maximo={620} alPulsarFondo={() => ponToca(null)} capa={(v) => { const r = x.leidas.find((y) => y.pag === v.n), s = hallazgos.m.get(v.n); return r ? r.palabras.map((p, i) => { const kk = `${v.n}.${i}`; return <i key={i} class={`pal ${s?.has(i) ? 'hallada' : ''} ${toca === kk ? 'si' : ''}`} style={{ left: p.x * v.esc + 'px', top: p.y * v.esc + 'px', width: p.w * v.esc + 'px', height: p.h * v.esc + 'px' }} data-t={p.texto} onClick={() => ponToca(toca === kk ? null : kk)} />; }) : null; }} /></div>
      <div class="leido-texto">{l ? <><p class={`leido-nota ${c!.c}`}><Icono n={c!.c === 'bien' ? 'bien' : 'ojo'} t={18} />{x.doc.paginas.value > 1 ? `Página ${pag}. ` : ''}{c!.t}</p><pre tabIndex={0}>{l.texto || 'No hay letras en esta página.'}</pre></> : <p class="leido-nota"><Icono n="bien" t={18} />La página {pag} ya tenía texto y no se ha tocado.</p>}</div></div>
    <div class="fila junta"><button class="boton chico" disabled={!todo} onClick={() => copiaTexto(todo, 'Texto copiado.')}><Icono n="copiar" t={19} />Copiar todo el texto</button><button class="boton chico" disabled={!todo} onClick={() => descargar(archivo(`${x.nombre}.txt`, new TextEncoder().encode('\ufeff' + todo)))}><Icono n="bajar" t={19} />Guardarlo en TXT</button></div></section>;
}

export const ocr: Taller<OOcr> = {
  flujo: true, fija: true, ini: () => ({ idiomas: [idiomaPropio()], enderezar: true, releer: false }), etiqueta: (d) => (d.length > 1 ? `Leer ${d.length} archivos` : 'Reconocer texto'), Mesa, Panel,
  async hace(docs, op, { avance, senal }) {
    const as = [], xs: { nombre: string; doc: Doc; leidas: Leida[] }[] = [], ya: string[] = []; let vacias = 0;
    for (const [i, d] of docs.entries()) {
      const av = reparte(avance, i, docs.length); let b = await comoPdf(d); const mudas = await sinTexto(b); let ps = mudas;
      if (op.releer) { const n = (await motor().medidas(b)).length; ps = Array.from({ length: n }, (_, k) => k + 1); const otras = ps.filter((p) => !mudas.includes(p)); if (otras.length) { av(0.01, 'Preparando las páginas'); b = await motor().rasterizar(b, otras, 260); } }
      if (!ps.length) { ya.push(d.nombre); if (docs.length > 1) as.push(pdfDeBytes(`${base(d)}.pdf`, b)); continue; }
      const r = await ocrPdf(b, { idiomas: op.idiomas, enderezar: op.enderezar, paginas: ps, avance: av, senal }), a = pdfDeBytes(`${base(d)}-con-texto.pdf`, r.bytes); as.push(a); vacias += r.leidas.filter((l) => !l.palabras.length).length; xs.push({ nombre: base(d), doc: await abrir(a.datos, a.nombre), leidas: r.leidas });
    }
    if (!xs.length) throw new Aviso(docs.length > 1 ? 'Estos PDF ya tienen texto en todas sus páginas. Si está mal reconocido, activa «Leer también lo que ya tiene texto».' : 'Este PDF ya tiene texto en todas sus páginas. Si está mal reconocido, activa «Leer también lo que ya tiene texto».');
    const n = xs.reduce((s, x) => s + x.leidas.length, 0), palabras = xs.reduce((s, x) => s + x.leidas.reduce((a, l) => a + l.palabras.length, 0), 0);
    return { archivos: as, zip: 'pdf-con-texto.zip', titulo: palabras ? 'Ya se puede buscar y copiar' : 'No he encontrado letras', nota: palabras ? `${plural(palabras, 'palabra leída', 'palabras leídas')} en ${plural(n, 'página')}${vacias ? `; ${vacias === 1 ? 'una no tenía' : `${vacias} no tenían`} texto` : ''}.${ya.length ? ` Ya tenía texto: ${ya.join(', ')}.` : ''}` : 'Puede que la imagen esté muy borrosa o que solo tenga dibujos.', informe: palabras ? <Leido xs={xs} /> : undefined };
  },
};
