import { useEffect, useRef, useState } from 'preact/hooks';
import { CATEGORIAS, PRODUCTOS, TODOS, categorias, herramientas, porId, productoDe, type Categoria, type Producto, type Tipo } from '../herramientas/catalogo';
import { enlace } from '../nucleo/ruta';
import { usos } from '../nucleo/bandeja';
import { Buscador, LineaHerramienta } from '../ui/Cabecera';
import { BotonArchivo } from '../ui/Soltar';
import { Propuesta, useEntrada } from '../ui/Entrada';
import { Ayuda } from '../ui/Ayuda';
import { Icono } from '../ui/Icono';
import { Etiqueta } from '../ui/Logo';
import { Escena } from '../escenas/Escena';
import '../estilos/portada.css';

const TEXTOS: Record<Producto, { h1: string; p: string; sug: string[]; suelta: string; que: string; tipos: Tipo[]; mapa: string; casa: [string, string]; paso: [string, string]; red: string }> = {
  docs: { h1: 'Suelta un PDF. Plego te dice qué puede hacer con él.', p: 'para unir, convertir, editar o firmar. Gratis, sin registro y sin que tus archivos salgan de tu dispositivo.', sug: ['que pese menos', 'pasar a Word', 'firmar un contrato'], suelta: 'Suelta un archivo', que: 'PDF, fotos, Word, Excel, PowerPoint o HTML', tipos: ['pdf', 'imagen', 'word', 'powerpoint', 'excel', 'html'], mapa: 'Todo lo que cabe en una hoja', casa: ['Lo que doblas aquí, aquí se queda', 'Plego no es una web a la que subes archivos: es un taller que se descarga en tu navegador y trabaja con ellos en tu propio equipo.'], paso: ['El PDF se abre en tu dispositivo', 'Se lee desde el disco a la memoria. No hay subida, así que tampoco hay espera ni tamaño máximo.'], red: 'Guardar una web, conectar el móvil o pedir una firma necesitan red. Te lo avisamos antes, siempre.' },
  img: { h1: 'Suelta una foto. Plego ve lo que necesita.', p: 'para aligerar, recortar, convertir o retocar. Gratis, sin registro y sin que tus fotos salgan de tu dispositivo.', sug: ['que pese menos', 'quitar el fondo', 'pasar HEIC a JPG'], suelta: 'Suelta una foto', que: 'JPG, PNG, WebP, GIF, SVG, HEIC, TIFF, PSD o RAW', tipos: ['imagen', 'html'], mapa: 'Todo lo que cabe en una foto', casa: ['Tus fotos no salen de casa', 'Plego no es una web a la que subes fotos: es un taller que se descarga en tu navegador. Hasta la inteligencia artificial que quita fondos y encuentra caras trabaja en tu equipo.'], paso: ['La foto se abre en tu dispositivo', 'Se lee desde el disco a la memoria. No hay subida, así que puedes soltar cientos de golpe.'], red: 'La primera vez, algunas herramientas descargan su motor. Lo que llega es el motor; tus fotos no van a ningún lado.' },
  audio: { h1: 'Suelta un audio. Plego lo convierte en papel.', p: 'para cortar, unir, convertir, limpiar o pasar a texto. Gratis, sin registro y sin que tus grabaciones salgan de tu dispositivo.', sug: ['pasar a MP3', 'cortar una canción', 'quitar el ruido'], suelta: 'Suelta un audio o un vídeo', que: 'MP3, WAV, M4A, OGG, FLAC, WMA, MP4, MOV y más', tipos: ['audio', 'video'], mapa: 'Todo lo que cabe en un sonido', casa: ['Tu voz no sale de casa', 'Plego no es una web a la que subes grabaciones: es un taller que se descarga en tu navegador. Hasta el motor que pasa la voz a texto escucha en tu propio equipo.'], paso: ['El audio se abre en tu dispositivo', 'Se lee a trozos desde el disco. Una grabación de dos horas empieza a sonar al momento.'], red: 'Pasar la voz a texto descarga su motor la primera vez. Lo que llega es el motor; tu voz no va a ningún lado.' },
  video: { h1: 'Suelta un vídeo. Plego lo vuelve película de papel.', p: 'para cortar, unir, comprimir, subtitular o pasar a GIF. Gratis, sin registro y sin que tus vídeos salgan de tu dispositivo.', sug: ['que pese menos', 'poner subtítulos', 'hacerlo vertical'], suelta: 'Suelta un vídeo', que: 'MP4, MOV, WebM, MKV o TS', tipos: ['video'], mapa: 'Todo lo que cabe en una película', casa: ['Tus vídeos no salen de casa', 'Plego no es una web a la que subes vídeos: es un taller que se descarga en tu navegador y usa el codificador de tu propio equipo. Por eso no hay cola ni tamaño máximo.'], paso: ['El vídeo se abre en tu dispositivo', 'Se lee a trozos desde el disco. Uno de varios gigas empieza a verse al momento.'], red: 'Escribir los subtítulos descarga su motor la primera vez. Lo que llega es el motor; tus vídeos no van a ningún lado.' },
  crear: { h1: 'Escribe lo tuyo. Plego lo deja bien puesto.', p: 'con más de ochenta plantillas que se recolocan mientras escribes. Gratis, sin registro y sin que nada salga de tu dispositivo.', sug: ['buscar trabajo', 'cobrar a un cliente', 'invitar a una boda'], suelta: '', que: '', tipos: [], mapa: 'Todo lo que cabe en un papel en blanco', casa: ['Tus diseños viven contigo', 'Plego Crear se descarga en tu navegador y guarda tus diseños en este dispositivo. No hay cuenta que abrir ni nube donde se pierdan.'], paso: ['Se guarda mientras escribes', 'Cierra cuando quieras: al volver, el diseño sigue donde lo dejaste.'], red: 'Las letras de cada plantilla se bajan la primera vez que las usas. Tu nombre, tus fotos y tus precios no van a ningún lado.' },
};
/** Cómo se presenta cada producto desde los demás. */
const VECINO: Record<Producto, { q: string; t: string; e: string; c: string }> = { docs: { q: '¿Es un documento?', t: 'Une, convierte, firma, traduce o escanea tus PDF.', e: 'unir', c: 'coral' }, img: { q: '¿Es una foto?', t: 'Comprime, recorta, amplía, quita fondos o tapa caras.', e: 'i-editor', c: 'cielo' }, audio: { q: '¿Es un sonido?', t: 'Corta, une, convierte, graba o pasa la voz a texto.', e: 'a-cortar', c: 'lila' }, video: { q: '¿Es un vídeo?', t: 'Corta, une, comprime, subtitula o pásalo a GIF.', e: 'v-cortar', c: 'coral' }, crear: { q: '¿Aún no existe?', t: 'Hazlo desde una plantilla: hoja de vida, factura, cartel…', e: 'c-cartel', c: 'ambar' } };
const MAZO = [['cartel', 'verano'], ['cv', 'columna'], ['invitacion', 'arco'], ['publicacion', 'ola'], ['tarjeta', 'pliegue']];

function HojaInicial({ p }: { p: Producto }) {
  const { f, pon, ocupada, entra, encima } = useEntrada(p), X = TEXTOS[p];
  return <div class={`heroe-hoja sombra ${encima ? 'encima' : ''} ${f ? 'llena' : ''}`}><div class="hoja">{!f ? <div class="heroe-vacia"><svg class="heroe-doblez" viewBox="0 0 200 200" aria-hidden="true"><path d="M100 0v200M0 100h200M0 0l200 200M200 0 0 200" /></svg>
    <h2>{ocupada ? 'Mirándolo por dentro…' : encima ? 'Suéltalo aquí' : X.suelta}</h2><p>{X.que}</p><BotonArchivo acepta={X.tipos} varios alElegir={entra} clase="boton pri grande"><Icono n={ocupada ? 'girad' : 'carpeta'} clase={ocupada ? 'girando' : ''} />{p === 'img' ? 'Elegir fotos' : 'Elegir archivo'}</BotonArchivo>{p === 'audio' && <a class="boton" href={enlace('/audio/grabar-audio')}><Icono n="micro" t={21} />Grabar ahora</a>}{p === 'video' && <a class="boton" href={enlace('/video/grabar-pantalla')}><Icono n="camara" t={21} />Grabar ahora</a>}</div>
    : <Propuesta f={f} p={p} alQuitar={() => pon(null)} />}</div></div>;
}

/** En Crear no hay archivo que soltar: se elige un papel del mazo. */
function Mazo() {
  const [i, ponI] = useState(0), quieto = useRef(false), n = MAZO.length; useEffect(() => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t = setInterval(() => { if (!quieto.current && document.visibilityState === 'visible') ponI((x) => (x + 1) % n); }, 3200); return () => clearInterval(t); }, []);
  return <div class="mazo" onPointerEnter={() => (quieto.current = true)} onPointerLeave={() => (quieto.current = false)} onFocusIn={() => (quieto.current = true)} onFocusOut={() => (quieto.current = false)}><div class="mazo-c">{MAZO.map(([t, id], j) => { const h = porId.get('c-' + t)!, k = (j - i + n) % n; return <a key={t} class={`mazo-p k${k}`} tabIndex={k ? -1 : 0} aria-hidden={k ? 'true' : undefined} href={enlace(`/${h.slug}#p=${id}`)} onClick={(e) => { if (k) { e.preventDefault(); ponI(j); } }}><img src={enlace(`/plantillas/${t}-${id}.webp`)} alt={k ? '' : `Empezar: ${h.nombre}`} /></a>; })}</div>
    <div class="mazo-pie"><a class="boton coral" href={enlace('/crear/en-blanco')}><Icono n="mas" t={21} />Lienzo en blanco</a><p>{porId.get('c-' + MAZO[i][0])!.nombre}: toca el papel y empieza</p></div></div>;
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
    <section class="heroe tapete"><div class="ancho heroe-dentro"><div class="heroe-texto"><h1>{X.h1}</h1><p>{herramientas(p).length} herramientas {X.p}</p><Buscador sugeridas={X.sug} max={4} marcador="¿Qué necesitas hacer?" /></div>{p === 'crear' ? <Mazo /> : <HojaInicial p={p} />}</div></section>
    <section class="mapa ancho" aria-labelledby="t-mapa"><div class="mapa-cab"><h2 id="t-mapa">{X.mapa}</h2><p>Cada color es una tarea. Señala una herramienta y verás lo que hace.</p></div>
      {mias.length > 1 && <div class="mias"><h3>Las que más usas</h3><div>{mias.map((h) => <LineaHerramienta key={h.id} h={h} />)}</div></div>}
      <div class="mapa-hoja" ref={mapa}>{cs.map((c) => <Panel key={c} p={p} c={c} abierto={abierto === c} alAbrir={() => pon(abierto === c ? null : c)} />)}
        {p === 'docs' && <section class="panel panel-flujos"><a class="anima" href={enlace('/docs/flujos')}><Escena id="flujos" alto={84} /><span><b>Flujos</b><small>Encadena varias herramientas y repite el trabajo de cada semana con un solo gesto.</small></span><Icono n="sigue" t={26} g={2.4} /></a></section>}</div>
      <div class="puentes">{TODOS.filter((x) => x !== p).map((x) => <a key={x} class={`puente anima c-${VECINO[x].c}`} href={enlace(PRODUCTOS[x].ruta)}><Escena id={VECINO[x].e} alto={84} /><span class="crece"><b>{VECINO[x].q} <Etiqueta p={x} alto={28} /><i class="ver">{PRODUCTOS[x].nombre}</i></b><small>{VECINO[x].t} {herramientas(x).length} herramientas con el mismo taller.</small></span></a>)}</div></section>
    <section class="casa ancho"><div class="casa-texto"><h2>{X.casa[0]}</h2><p>{X.casa[1]}</p><a class="boton" href={enlace('/privacidad')}>Ver qué pasa con tus archivos</a></div>
      <ol class="casa-pasos"><li><Icono n="ordenador" t={26} /><div><b>{X.paso[0]}</b><p>{X.paso[1]}</p></div></li><li><Icono n="rayo" t={26} /><div><b>El trabajo lo hace tu equipo</b><p>Los mismos motores que usan los programas de escritorio, compilados para el navegador.</p></div></li><li><Icono n="mundo" t={26} /><div><b>Internet, solo si lo pides</b><p>{X.red}</p></div></li></ol></section>
    <Ayuda p={p} />
  </main>;
}
