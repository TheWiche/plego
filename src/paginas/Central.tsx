// Página central: un folleto con un ala por producto, y una frase que lleva a la herramienta.
import { useEffect, useState } from 'preact/hooks';
import { CATEGORIAS, PRODUCTOS, TODOS, herramientas, porId, productoDe, tipoDe, type Producto } from '../herramientas/catalogo';
import { usos } from '../nucleo/bandeja';
import { enlace } from '../nucleo/ruta';
import { LineaHerramienta } from '../ui/Cabecera';
import { Propuesta, useEntrada } from '../ui/Entrada';
import { Etiqueta } from '../ui/Logo';
import { BotonArchivo } from '../ui/Soltar';
import { Ayuda } from '../ui/Ayuda';
import { Icono } from '../ui/Icono';
import { Escena } from '../escenas/Escena';
import '../estilos/portada.css';
import '../estilos/central.css';

const ALAS: Record<Producto, { t: string; p: string; piezas: string[] }> = {
  docs: { t: 'Para tus documentos', p: 'Une, convierte, firma, traduce o escanea.', piezas: ['unir', 'pdf-a-word', 'firmar', 'traducir'] },
  img: { t: 'Para tus fotos', p: 'Aligera, recorta, amplía o quita el fondo.', piezas: ['i-comprimir', 'i-fondo', 'i-editor', 'i-meme'] },
  audio: { t: 'Para tu música y tu voz', p: 'Corta, une, convierte, graba o pasa a texto.', piezas: ['a-cortar', 'a-convertir', 'a-grabar', 'a-texto'] },
  video: { t: 'Para tus vídeos', p: 'Corta, comprime, subtitula o pasa a GIF.', piezas: ['v-cortar', 'v-comprimir', 'v-encuadre', 'v-subtitulos'] },
  crear: { t: 'Para lo que inventes', p: 'Currículums, facturas, invitaciones y carteles.', piezas: ['c-cv', 'c-invitacion', 'c-tarjeta', 'c-publicacion'] },
};
/** «Tengo … y quiero …» */
const FRASES: [string, [string, string][]][] = [
  ['un PDF', [['que pese menos', 'comprimir'], ['juntarlo con otros', 'unir'], ['pasarlo a Word', 'pdf-a-word'], ['firmarlo', 'firmar'], ['escribir encima', 'editar'], ['tachar datos personales', 'censurar'], ['ponerle contraseña', 'proteger'], ['leerlo en otro idioma', 'traducir'], ['entenderlo en un minuto', 'resumir']]],
  ['una foto', [['quitarle el fondo', 'i-fondo'], ['que pese menos', 'i-comprimir'], ['verla más grande', 'i-ampliar'], ['tapar una cara', 'i-caras'], ['retocarla', 'i-editor'], ['pasarla a JPG', 'i-a-jpg'], ['hacer un meme', 'i-meme'], ['convertirla en PDF', 'jpg-a-pdf']]],
  ['muchas fotos', [['juntarlas en un PDF', 'jpg-a-pdf'], ['la misma medida para todas', 'i-redimensionar'], ['ponerles mi nombre', 'i-marca'], ['hacer un GIF', 'i-desde-jpg']]],
  ['una canción', [['quedarme con un trozo', 'a-cortar'], ['hacer mi tono de llamada', 'a-tono'], ['pasarla a MP3', 'a-convertir'], ['juntarla con otra', 'a-unir'], ['que pese menos', 'a-comprimir'], ['tocarla más despacio', 'a-velocidad']]],
  ['una nota de voz', [['leerla en vez de oírla', 'a-texto'], ['que se oiga más alto', 'a-volumen'], ['quitarle el ruido', 'a-ruido'], ['saltar los silencios', 'a-silencios']]],
  ['un vídeo', [['que quepa en un correo', 'v-comprimir'], ['quedarme con lo bueno', 'v-cortar'], ['ponerle subtítulos', 'v-subtitulos'], ['hacerlo vertical', 'v-encuadre'], ['ponerle música', 'v-sonido'], ['hacer un GIF', 'v-gif'], ['pasarlo a MP4', 'v-convertir'], ['ponerlo derecho', 'v-girar'], ['sacar una foto', 'v-fotogramas'], ['quedarme con su música', 'a-video'], ['leer lo que dicen', 'a-texto']]],
  ['varios clips', [['juntarlos en uno', 'v-unir'], ['ponerles mi logotipo', 'v-marca']]],
  ['algo que decir', [['grabarlo', 'a-grabar'], ['enseñarlo en mi pantalla', 'v-grabar'], ['contarlo en redes', 'c-publicacion'], ['que se lea en la calle', 'c-cartel'], ['exponerlo con diapositivas', 'c-presentacion']]],
  ['una entrevista', [['llevar mi hoja de vida', 'c-cv'], ['dejar mi tarjeta', 'c-tarjeta']]],
  ['una fiesta', [['invitar a todos', 'c-invitacion'], ['contarla en una historia', 'c-historia']]],
  ['un negocio', [['cobrar a un cliente', 'c-factura'], ['poner la carta al día', 'c-menu'], ['repartir tarjetas', 'c-tarjeta'], ['anunciar una oferta', 'c-cartel']]],
  ['un curso', [['dar un diploma a cada alumno', 'c-certificado'], ['preparar las diapositivas', 'c-presentacion']]],
  ['un papel', [['digitalizarlo con la cámara', 'escanear'], ['copiar su texto', 'ocr']]],
  ['un Word', [['enviarlo sin que se mueva nada', 'word-a-pdf'], ['quedarme con lo importante', 'resumir']]],
  ['un Excel', [['imprimirlo con sus columnas', 'excel-a-pdf']]],
  ['una presentación', [['repartirla en PDF', 'powerpoint-a-pdf']]],
  ['una página HTML', [['guardarla en PDF', 'html-a-pdf'], ['guardarla como imagen', 'i-html']]],
  ['un PDF que no se abre', [['arreglarlo', 'reparar'], ['quitarle la contraseña', 'desbloquear']]],
];

function Ala({ p, viva, abierta }: { p: Producto; viva: number; abierta?: boolean }) {
  const x = ALAS[p];
  return <a class={`ala ${abierta ? 'abierta' : ''}`} href={enlace(PRODUCTOS[p].ruta)}><div class="ala-texto"><Etiqueta p={p} alto={42} /><h2><span class="ver">{PRODUCTOS[p].nombre}. </span>{x.t}</h2><p>{x.p}</p><span class="ala-va">{herramientas(p).length} herramientas<Icono n="sigue" t={20} g={2.6} /></span></div>
    <div class="ala-piezas" aria-hidden="true">{x.piezas.map((id, i) => <span key={id} class={`c-${CATEGORIAS[porId.get(id)!.cat].color}`}><Escena id={id} alto={84} viva={viva === i} /></span>)}</div></a>;
}
/** Texto que se pulsa para cambiarlo: el desplegable del sistema va encima, invisible. */
const Hueco = ({ v, ops, pon, nombre }: { v: number; ops: string[]; pon: (i: number) => void; nombre: string }) => <span class="hueco"><span aria-hidden="true">{ops[v]}<Icono n="abajo" t={22} g={2.8} /></span><select aria-label={nombre} value={v} onChange={(e) => pon(+e.currentTarget.value)}>{ops.map((o, i) => <option key={o} value={i}>{o}</option>)}</select></span>;
function Frase() {
  const [a, ponA] = useState(0), [b, ponB] = useState(0), h = porId.get(FRASES[a][1][b][1])!, p = productoDe(h);
  return <section class="frase ancho" aria-labelledby="t-frase"><div class="frase-texto"><h2 id="t-frase">Completa la frase</h2>
    <p class="frase-l">Tengo <Hueco nombre="Qué tienes" v={a} ops={FRASES.map((f) => f[0])} pon={(i) => { ponA(i); ponB(0); }} /> y quiero <Hueco key={a} nombre="Qué quieres" v={b} ops={FRASES[a][1].map((x) => x[0])} pon={ponB} />.</p></div>
    <div class="frase-sale" aria-live="polite"><a key={h.id} class={`frase-carta c-${CATEGORIAS[h.cat].color}`} href={enlace('/' + h.slug)}><span class="frase-dibujo"><Escena id={h.id} alto={168} viva /></span><span class="frase-pie"><span class="crece"><b>{h.nombre}</b><small>{h.corto}</small></span><Etiqueta p={p} alto={26} /><i class="ver">{PRODUCTOS[p].nombre}</i><Icono n="sigue" t={26} g={2.6} /></span></a></div></section>;
}
export function Central() {
  const { f, pon, ocupada, entra, encima } = useEntrada(null), [viva, ponV] = useState(0), [lado, ponL] = useState<Producto | ''>('');
  useEffect(() => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t = setInterval(() => ponV((v) => (v + 1) % 4), 2800); return () => clearInterval(t); }, []);
  // Al arrastrar ya se sabe el tipo: se abre el ala que le toca
  useEffect(() => { const e = (e: DragEvent) => { const ts = [...(e.dataTransfer?.items ?? [])].filter((x) => x.kind === 'file').map((x) => x.type); if (ts.length) ponL(ts.every((t) => tipoDe('', t) === 'imagen') ? 'img' : ts.every((t) => /^video\//.test(t)) ? 'video' : ts.every((t) => /^(audio|video)\//.test(t)) ? 'audio' : ts.some(Boolean) ? 'docs' : ''); }; addEventListener('dragenter', e); return () => removeEventListener('dragenter', e); }, []);
  const mias = Object.entries(usos.value).filter(([k, n]) => n > 1 && porId.has(k)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => porId.get(k)!);
  return <main id="principal" class="portada central">
    <section class="heroe tapete"><div class="ancho central-dentro"><div class="central-cab"><h1>¿Qué tienes entre manos?</h1><p>Plego son cinco talleres en un mismo pliego: documentos, fotos, sonido, vídeo y diseños. Gratis, sin registro y sin que nada salga de tu dispositivo.</p></div>
      {f ? <div class="heroe-hoja sombra llena central-ficha"><div class="hoja"><Propuesta f={f} p={null} alQuitar={() => pon(null)} /></div></div>
        : <><div class="folleto" data-lado={encima ? lado || 'todos' : undefined}>{TODOS.map((p, i) => <Ala key={p} p={p} viva={(viva + i) % 4} abierta={encima && lado === p} />)}</div>
          <div class="central-suelta"><p>{ocupada ? 'Mirándolo por dentro…' : encima ? (lado ? `Suéltalo: va a ${PRODUCTOS[lado].nombre}` : 'Suéltalo aquí') : <><b>¿No sabes cuál?</b> Suelta aquí cualquier archivo y Plego te dice qué puede hacer con él.</>}</p><BotonArchivo acepta={['pdf', 'imagen', 'word', 'powerpoint', 'excel', 'html', 'audio', 'video']} varios alElegir={entra} clase="boton coral"><Icono n={ocupada ? 'girad' : 'carpeta'} clase={ocupada ? 'girando' : ''} />Elegir archivo</BotonArchivo></div></>}</div></section>
    {mias.length > 1 && <section class="ancho mias central-mias"><h3>Las que más usas</h3><div>{mias.map((h) => <LineaHerramienta key={h.id} h={h} />)}</div></section>}
    <Frase />
    <section class="casa ancho"><div class="casa-texto"><h2>Un taller que cabe en tu navegador</h2><p>Otras webs te piden que subas el archivo a sus ordenadores. Aquí pasa al revés: las herramientas vienen al tuyo.</p><a class="boton" href={enlace('/privacidad')}>Ver qué pasa con tus archivos</a></div>
      <ol class="casa-pasos"><li><Icono n="ordenador" t={26} /><div><b>Nada se sube</b><p>Los archivos se abren y se guardan en tu dispositivo. Si algo necesita internet, te lo decimos antes.</p></div></li><li><Icono n="rayo" t={26} /><div><b>Sin cuenta y sin sellos</b><p>No hay registro, ni marcas de Plego en lo que haces, ni un máximo de archivos al día.</p></div></li><li><Icono n="mundo" t={26} /><div><b>También sin conexión</b><p>Después de la primera visita se abre aunque no haya red, y puedes instalarlo como una aplicación.</p></div></li></ol></section>
    <Ayuda p="general" />
  </main>;
}
