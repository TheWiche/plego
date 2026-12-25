import { useEffect, useRef, useState } from 'preact/hooks';
import { CATEGORIAS, PRODUCTOS, categorias, herramientas, porId, productoDe, type Categoria, type Producto, type Tipo } from '../herramientas/catalogo';
import { enlace } from '../nucleo/ruta';
import { llevar, usos } from '../nucleo/bandeja';
import { mira, miraFotos, type Ficha } from '../nucleo/consejo';
import { abrir } from '../nucleo/documento';
import { Aviso, Cancelado } from '../nucleo/util';
import { Buscador, LineaHerramienta } from '../ui/Cabecera';
import { BotonArchivo, useVentana } from '../ui/Soltar';
import { Miniatura } from '../ui/Miniatura';
import { avisar } from '../ui/piezas';
import { Icono } from '../ui/Icono';
import { Etiqueta } from '../ui/Logo';
import { Escena } from '../escenas/Escena';
import '../estilos/portada.css';

const TEXTOS: Record<Producto, { h1: string; p: string; sug: string[]; suelta: string; que: string; tipos: Tipo[]; mapa: string; casa: [string, string]; paso: [string, string]; red: string }> = {
  docs: { h1: 'Suelta un PDF. Plego te dice qué puede hacer con él.', p: 'para unir, convertir, editar o firmar. Gratis, sin registro y sin que tus archivos salgan de tu dispositivo.', sug: ['que pese menos', 'pasar a Word', 'firmar un contrato'], suelta: 'Suelta un archivo', que: 'PDF, fotos, Word, Excel, PowerPoint o HTML', tipos: ['pdf', 'imagen', 'word', 'powerpoint', 'excel', 'html'], mapa: 'Todo lo que cabe en una hoja', casa: ['Lo que doblas aquí, aquí se queda', 'Plego no es una web a la que subes archivos: es un taller que se descarga en tu navegador y trabaja con ellos en tu propio equipo.'], paso: ['El PDF se abre en tu dispositivo', 'Se lee desde el disco a la memoria. No hay subida, así que tampoco hay espera ni tamaño máximo.'], red: 'Guardar una web, conectar el móvil o pedir una firma necesitan red. Te lo avisamos antes, siempre.' },
  img: { h1: 'Suelta una foto. Plego ve lo que necesita.', p: 'para aligerar, recortar, convertir o retocar. Gratis, sin registro y sin que tus fotos salgan de tu dispositivo.', sug: ['que pese menos', 'quitar el fondo', 'pasar HEIC a JPG'], suelta: 'Suelta una foto', que: 'JPG, PNG, WebP, GIF, SVG, HEIC, TIFF, PSD o RAW', tipos: ['imagen', 'html'], mapa: 'Todo lo que cabe en una foto', casa: ['Tus fotos no salen de casa', 'Plego no es una web a la que subes fotos: es un taller que se descarga en tu navegador. Hasta la inteligencia artificial que quita fondos y encuentra caras trabaja en tu equipo.'], paso: ['La foto se abre en tu dispositivo', 'Se lee desde el disco a la memoria. No hay subida, así que puedes soltar cientos de golpe.'], red: 'La primera vez, algunas herramientas descargan su motor. Lo que llega es el motor; tus fotos no van a ningún lado.' },
};
function HojaInicial({ p }: { p: Producto }) {
  const [f, pon] = useState<Ficha | null>(null), [ocupada, ponO] = useState(false);
  const X = TEXTOS[p], entra = async (fs: File[]) => { ponO(true); try { if (p === 'img' && fs.length > 1) { const ds = await Promise.all(fs.map((x) => abrir(x))); if (ds.every((d) => d.tipo === 'imagen')) return pon(await miraFotos(ds)); } if (fs.length > 1) { const ds = await Promise.all(fs.map((x) => abrir(x))); const imgs = ds.every((d) => d.tipo === 'imagen'), ofi = (['word', 'powerpoint', 'excel'] as const).find((t) => ds.every((d) => d.tipo === t)); if (ofi) return llevar(`${ofi}-a-pdf`, ds); if (ds.every((d) => d.tipo === 'pdf' || d.tipo === 'imagen')) return llevar(imgs ? 'jpg-a-pdf' : 'unir', ds); avisar('Son de tipos distintos: se usa el primero.'); } pon(await mira(fs[0], p)); } catch (e) { if (!(e instanceof Cancelado)) avisar(e instanceof Aviso ? e.message : 'No se ha podido abrir el archivo.', { mal: true }); } finally { ponO(false); } };
  useEffect(() => { // Archivos que llegan desde «Compartir» del teléfono o «Abrir con» del ordenador
    if (location.search.includes('recibido')) (async () => { const c = await caches.open('plego-recibido'), fs: File[] = []; for (const k of await c.keys()) { const r = await c.match(k); if (r) fs.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-nombre') ?? 'documento.pdf'), { type: r.headers.get('content-type') ?? '' })); await c.delete(k); } history.replaceState(null, '', location.pathname); if (fs.length) entra(fs); })().catch(() => {});
    (window as any).launchQueue?.setConsumer(async (p: { files?: { getFile(): Promise<File> }[] }) => { if (p.files?.length) entra(await Promise.all(p.files.map((f) => f.getFile()))); }); }, []);
  const encima = useVentana(entra);
  return <div class={`heroe-hoja sombra ${encima ? 'encima' : ''} ${f ? 'llena' : ''}`}><div class="hoja">{!f ? <div class="heroe-vacia"><svg class="heroe-doblez" viewBox="0 0 200 200" aria-hidden="true"><path d="M100 0v200M0 100h200M0 0l200 200M200 0 0 200" /></svg>
    <h2>{ocupada ? 'Mirándolo por dentro…' : encima ? 'Suéltalo aquí' : X.suelta}</h2><p>{X.que}</p><BotonArchivo acepta={X.tipos} varios alElegir={entra} clase="boton pri grande"><Icono n={ocupada ? 'girad' : 'carpeta'} clase={ocupada ? 'girando' : ''} />{p === 'img' ? 'Elegir fotos' : 'Elegir archivo'}</BotonArchivo></div>
    : <div class="heroe-ficha"><div class="heroe-doc"><div class="heroe-mini"><Miniatura doc={f.doc} n={1} ancho={200} /></div><div class="crece"><b class="heroe-nombre">{f.docs ? `${f.docs.length} imágenes` : f.doc.nombre}</b><p>{f.datos.join(' · ')}</p></div><button class="redondo" aria-label="Quitar archivo" onClick={() => pon(null)}><Icono n="x" /></button></div><h2>{f.docs ? 'Para todas a la vez' : 'Le vendría bien'}</h2><ul>{f.consejos.map((c) => { const h = porId.get(c.id)!; return <li key={c.id}><button class={`linea anima c-${CATEGORIAS[h.cat].color}`} onClick={() => llevar(c.id, f.docs ?? [f.doc])}><span class="linea-escena"><Escena id={h.id} alto={42} /></span><span class="crece"><b>{h.nombre}{productoDe(h) !== p && <i class="linea-p">{PRODUCTOS[productoDe(h)].nombre}</i>}</b><small>{c.por}</small></span><Icono n="sigue" t={20} /></button></li>; })}</ul></div>}</div></div>;
}

function Panel({ p, c, abierto, alAbrir }: { p: Producto; c: Categoria; abierto: boolean; alAbrir: () => void }) {
  const d = CATEGORIAS[c], hs = herramientas(p).filter((h) => h.cat === c);
  return <section class={`panel c-${d.color} n${hs.length} ${abierto ? 'abierto' : ''}`} id={c}><h3><button aria-expanded={abierto} aria-controls={'p-' + c} onClick={alAbrir}><span>{d.nombre}</span><small>{d.frase}</small><Icono n="abajo" t={24} g={2.6} /></button></h3><div class="panel-cuerpo" id={'p-' + c}><ul>{hs.map((h) => <li key={h.id}><a class="pieza anima" href={enlace('/' + h.slug)}><Escena id={h.id} alto={84} izq /><b>{h.nombre}</b><small>{h.corto}</small></a></li>)}</ul></div></section>;
}
/** En táctil, la escena que está en el centro de la pantalla se anima sola. */
function useMirada(raiz: { current: HTMLElement | null }) {
  useEffect(() => { if (!matchMedia('(hover: none)').matches || !raiz.current) return; const o = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('mira', e.isIntersecting)), { rootMargin: '-38% 0px -38% 0px' }); raiz.current.querySelectorAll('.pieza').forEach((e) => o.observe(e)); return () => o.disconnect(); }, []);
}
export function Portada({ p }: { p: Producto }) {
  const X = TEXTOS[p], cs = categorias(p), [abierto, pon] = useState<Categoria | null>(cs[0]), mapa = useRef<HTMLDivElement>(null); useMirada(mapa);
  const mias = Object.entries(usos.value).filter(([k, n]) => n > 1 && porId.has(k) && productoDe(porId.get(k)!) === p).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => porId.get(k)!);
  return <main id="principal" class="portada">
    <section class="heroe tapete"><div class="ancho heroe-dentro"><div class="heroe-texto"><h1>{X.h1}</h1><p>{herramientas(p).length} herramientas {X.p}</p><Buscador sugeridas={X.sug} max={4} marcador="¿Qué necesitas hacer?" /></div><HojaInicial p={p} /></div></section>
    <section class="mapa ancho" aria-labelledby="t-mapa"><div class="mapa-cab"><h2 id="t-mapa">{X.mapa}</h2><p>Cada color es una tarea. Señala una herramienta y verás lo que hace.</p></div>
      {mias.length > 1 && <div class="mias"><h3>Las que más usas</h3><div>{mias.map((h) => <LineaHerramienta key={h.id} h={h} />)}</div></div>}
      <div class="mapa-hoja" ref={mapa}>{cs.map((c) => <Panel key={c} p={p} c={c} abierto={abierto === c} alAbrir={() => pon(abierto === c ? null : c)} />)}
        {p === 'img' ? <section class="panel panel-flujos ancha"><a class="anima" href={enlace('/')}><Escena id="unir" alto={84} /><span><b>También tienes <Etiqueta p="docs" alto={30} /><i class="ver">Plego Docs</i></b><small>El mismo taller para tus PDF: unir, convertir, firmar, traducir y 29 herramientas más.</small></span><Icono n="sigue" t={26} g={2.4} /></a></section> : <section class="panel panel-flujos"><a class="anima" href={enlace('/flujos')}><Escena id="flujos" alto={84} /><span><b>Flujos</b><small>Encadena varias herramientas y repite el trabajo de cada semana con un solo gesto.</small></span><Icono n="sigue" t={26} g={2.4} /></a></section>}</div>
      {p === 'docs' && <a class="puente anima c-cielo" href={enlace('/img')}><Escena id="i-editor" alto={84} /><span class="crece"><b>¿Es una foto? <Etiqueta p="img" alto={30} /><i class="ver">Plego Img</i></b><small>Comprime, recorta, amplía, quita fondos o tapa caras. {herramientas('img').length} herramientas con el mismo taller.</small></span><Icono n="sigue" t={26} g={2.4} /></a>}</section>
    <section class="casa ancho"><div class="casa-texto"><h2>{X.casa[0]}</h2><p>{X.casa[1]}</p><a class="boton" href={enlace('/privacidad')}>Ver qué pasa con tus archivos</a></div>
      <ol class="casa-pasos"><li><Icono n="ordenador" t={26} /><div><b>{X.paso[0]}</b><p>{X.paso[1]}</p></div></li><li><Icono n="rayo" t={26} /><div><b>El trabajo lo hace tu equipo</b><p>Los mismos motores que usan los programas de escritorio, compilados para el navegador.</p></div></li><li><Icono n="mundo" t={26} /><div><b>Internet, solo si lo pides</b><p>{X.red}</p></div></li></ol></section>
  </main>;
}
