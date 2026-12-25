import { useEffect, useRef, useState } from 'preact/hooks';
import { CATEGORIAS, HERRAMIENTAS, ORDEN_CATEGORIAS, porId, type Categoria } from '../herramientas/catalogo';
import { enlace } from '../nucleo/ruta';
import { llevar, usos } from '../nucleo/bandeja';
import { mira, type Ficha } from '../nucleo/consejo';
import { abrir } from '../nucleo/documento';
import { Aviso, Cancelado } from '../nucleo/util';
import { Buscador, LineaHerramienta } from '../ui/Cabecera';
import { BotonArchivo, useVentana } from '../ui/Soltar';
import { Miniatura } from '../ui/Miniatura';
import { avisar } from '../ui/piezas';
import { Icono } from '../ui/Icono';
import { Escena } from '../escenas/Escena';
import '../estilos/portada.css';

function HojaInicial() {
  const [f, pon] = useState<Ficha | null>(null), [ocupada, ponO] = useState(false);
  const entra = async (fs: File[]) => { ponO(true); try { if (fs.length > 1) { const ds = await Promise.all(fs.map((x) => abrir(x))); const imgs = ds.every((d) => d.tipo === 'imagen'), ofi = (['word', 'powerpoint', 'excel'] as const).find((t) => ds.every((d) => d.tipo === t)); if (ofi) return llevar(`${ofi}-a-pdf`, ds); if (ds.every((d) => d.tipo === 'pdf' || d.tipo === 'imagen')) return llevar(imgs ? 'jpg-a-pdf' : 'unir', ds); avisar('Son de tipos distintos: se usa el primero.'); } pon(await mira(fs[0])); } catch (e) { if (!(e instanceof Cancelado)) avisar(e instanceof Aviso ? e.message : 'No se ha podido abrir el archivo.', { mal: true }); } finally { ponO(false); } };
  useEffect(() => { // Archivos que llegan desde «Compartir» del teléfono o «Abrir con» del ordenador
    if (location.search.includes('recibido')) (async () => { const c = await caches.open('plego-recibido'), fs: File[] = []; for (const k of await c.keys()) { const r = await c.match(k); if (r) fs.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-nombre') ?? 'documento.pdf'), { type: r.headers.get('content-type') ?? '' })); await c.delete(k); } history.replaceState(null, '', location.pathname); if (fs.length) entra(fs); })().catch(() => {});
    (window as any).launchQueue?.setConsumer(async (p: { files?: { getFile(): Promise<File> }[] }) => { if (p.files?.length) entra(await Promise.all(p.files.map((f) => f.getFile()))); }); }, []);
  const encima = useVentana(entra); const tipos = ['pdf', 'imagen', 'word', 'powerpoint', 'excel', 'html'] as const;
  return <div class={`heroe-hoja sombra ${encima ? 'encima' : ''} ${f ? 'llena' : ''}`}><div class="hoja">{!f ? <div class="heroe-vacia"><svg class="heroe-doblez" viewBox="0 0 200 200" aria-hidden="true"><path d="M100 0v200M0 100h200M0 0l200 200M200 0 0 200" /></svg>
    <h2>{ocupada ? 'Mirándolo por dentro…' : encima ? 'Suéltalo aquí' : 'Suelta un archivo'}</h2><p>PDF, fotos, Word, Excel, PowerPoint o HTML</p><BotonArchivo acepta={[...tipos]} varios alElegir={entra} clase="boton pri grande"><Icono n={ocupada ? 'girad' : 'carpeta'} clase={ocupada ? 'girando' : ''} />Elegir archivo</BotonArchivo></div>
    : <div class="heroe-ficha"><div class="heroe-doc"><div class="heroe-mini"><Miniatura doc={f.doc} n={1} ancho={200} /></div><div class="crece"><b class="heroe-nombre">{f.doc.nombre}</b><p>{f.datos.join(' · ')}</p></div><button class="redondo" aria-label="Quitar archivo" onClick={() => pon(null)}><Icono n="x" /></button></div><h2>Le vendría bien</h2><ul>{f.consejos.map((c) => { const h = porId.get(c.id)!; return <li key={c.id}><button class={`linea anima c-${CATEGORIAS[h.cat].color}`} onClick={() => llevar(c.id, [f.doc])}><span class="linea-escena"><Escena id={h.id} alto={42} /></span><span class="crece"><b>{h.nombre}</b><small>{c.por}</small></span><Icono n="sigue" t={20} /></button></li>; })}</ul></div>}</div></div>;
}

function Panel({ c, abierto, alAbrir }: { c: Categoria; abierto: boolean; alAbrir: () => void }) {
  const d = CATEGORIAS[c], hs = HERRAMIENTAS.filter((h) => h.cat === c);
  return <section class={`panel c-${d.color} n${hs.length} ${abierto ? 'abierto' : ''}`} id={c}><h3><button aria-expanded={abierto} aria-controls={'p-' + c} onClick={alAbrir}><span>{d.nombre}</span><small>{d.frase}</small><Icono n="abajo" t={24} g={2.6} /></button></h3><div class="panel-cuerpo" id={'p-' + c}><ul>{hs.map((h) => <li key={h.id}><a class="pieza anima" href={enlace('/' + h.slug)}><Escena id={h.id} alto={84} izq /><b>{h.nombre}</b><small>{h.corto}</small></a></li>)}</ul></div></section>;
}
/** En táctil, la escena que está en el centro de la pantalla se anima sola. */
function useMirada(raiz: { current: HTMLElement | null }) {
  useEffect(() => { if (!matchMedia('(hover: none)').matches || !raiz.current) return; const o = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('mira', e.isIntersecting)), { rootMargin: '-38% 0px -38% 0px' }); raiz.current.querySelectorAll('.pieza').forEach((e) => o.observe(e)); return () => o.disconnect(); }, []);
}
export function Portada() {
  const [abierto, pon] = useState<Categoria | null>('organizar'), mapa = useRef<HTMLDivElement>(null); useMirada(mapa);
  const mias = Object.entries(usos.value).filter(([k, n]) => n > 1 && porId.has(k)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => porId.get(k)!);
  return <main id="principal" class="portada">
    <section class="heroe tapete"><div class="ancho heroe-dentro"><div class="heroe-texto"><h1>Suelta un PDF. Plego te dice qué puede hacer con él.</h1><p>33 herramientas para unir, convertir, editar o firmar. Gratis, sin registro y sin que tus archivos salgan de tu dispositivo.</p><Buscador sugeridas={['que pese menos', 'pasar a Word', 'firmar un contrato']} max={4} marcador="¿Qué necesitas hacer?" /></div><HojaInicial /></div></section>
    <section class="mapa ancho" aria-labelledby="t-mapa"><div class="mapa-cab"><h2 id="t-mapa">Todo lo que cabe en una hoja</h2><p>Cada color es una tarea. Señala una herramienta y verás lo que hace.</p></div>
      {mias.length > 1 && <div class="mias"><h3>Las que más usas</h3><div>{mias.map((h) => <LineaHerramienta key={h.id} h={h} />)}</div></div>}
      <div class="mapa-hoja" ref={mapa}>{ORDEN_CATEGORIAS.map((c) => <Panel key={c} c={c} abierto={abierto === c} alAbrir={() => pon(abierto === c ? null : c)} />)}
        <section class="panel panel-flujos"><a class="anima" href={enlace('/flujos')}><Escena id="flujos" alto={84} /><span><b>Flujos</b><small>Encadena varias herramientas y repite el trabajo de cada semana con un solo gesto.</small></span><Icono n="sigue" t={26} g={2.4} /></a></section></div></section>
    <section class="casa ancho"><div class="casa-texto"><h2>Lo que doblas aquí, aquí se queda</h2><p>Plego no es una web a la que subes archivos: es un taller que se descarga en tu navegador y trabaja con ellos en tu propio equipo.</p><a class="boton" href={enlace('/privacidad')}>Ver qué pasa con tus archivos</a></div>
      <ol class="casa-pasos"><li><Icono n="ordenador" t={26} /><div><b>El PDF se abre en tu dispositivo</b><p>Se lee desde el disco a la memoria. No hay subida, así que tampoco hay espera ni tamaño máximo.</p></div></li><li><Icono n="rayo" t={26} /><div><b>El trabajo lo hace tu equipo</b><p>Los mismos motores que usan los programas de escritorio, compilados para el navegador.</p></div></li><li><Icono n="mundo" t={26} /><div><b>Internet, solo si lo pides</b><p>Guardar una web, conectar el móvil o pedir una firma necesitan red. Te lo avisamos antes, siempre.</p></div></li></ol></section>
  </main>;
}
