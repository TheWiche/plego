import { CATEGORIAS, PRODUCTOS, TODOS, categorias, herramientas, porId, type Producto } from '../herramientas/catalogo';
import { enlace, producto } from '../nucleo/ruta';
import { Idiomas } from './Idiomas';
import { ApoyoPie } from './Apoyo';
import { Logo } from './Logo';
/** Lo más pedido de cada producto, para la página central. */
const CLASICAS: Record<Producto, string[]> = { docs: ['unir', 'comprimir', 'pdf-a-word', 'word-a-pdf', 'editar', 'firmar', 'escanear', 'traducir'], img: ['i-comprimir', 'i-redimensionar', 'i-fondo', 'i-a-jpg', 'i-ampliar', 'i-editor', 'i-meme', 'i-caras'], audio: ['a-cortar', 'a-convertir', 'a-unir', 'a-texto', 'a-grabar', 'a-video', 'a-volumen', 'a-ruido'], video: ['v-cortar', 'v-comprimir', 'v-unir', 'v-subtitulos', 'v-encuadre', 'v-gif', 'v-convertir', 'v-grabar'], crear: ['c-cv', 'c-factura', 'c-tarjeta', 'c-invitacion', 'c-cartel', 'c-publicacion', 'c-presentacion', 'c-certificado'] };
export function Pie() {
  const p = producto.value, otros: Producto[] = TODOS.filter((x) => x !== p);
  return <footer class="pie"><div class="ancho"><div class="pie-marca"><a class="pie-logo" href={enlace('/')} aria-label="Plego, página central"><Logo alto={46} p={p ?? undefined} /></a><p>{p ? PRODUCTOS[p].lema : 'PDF, fotos, audio, vídeo y diseños, sin subir tus archivos'}. Funciona también sin conexión.</p><ul>{otros.map((x) => <li key={x}><a href={enlace(PRODUCTOS[x].ruta)}>{PRODUCTOS[x].nombre}: {PRODUCTOS[x].que.toLowerCase().replace('pdf', 'PDF')}</a></li>)}{p === 'docs' && <li><a href={enlace('/docs/flujos')}>Flujos</a></li>}<li><a href={enlace('/guias')}>Guías paso a paso</a></li><li><a href={enlace('/privacidad')}>Qué pasa con tus archivos</a></li><ApoyoPie /></ul><Idiomas /></div>
    <div class="pie-listas">{p ? categorias(p).map((c) => <section key={c}><h2>{CATEGORIAS[c].nombre}</h2><ul>{herramientas(p).filter((h) => h.cat === c).map((h) => <li key={h.id}><a href={enlace('/' + h.slug)}>{h.nombre}</a></li>)}</ul></section>) : otros.map((x) => <section key={x}><h2>{PRODUCTOS[x].nombre}</h2><ul>{CLASICAS[x].map((id) => porId.get(id)!).map((h) => <li key={h.id}><a href={enlace('/' + h.slug)}>{h.nombre}</a></li>)}<li><a class="pie-todas" href={enlace(PRODUCTOS[x].ruta)}>Ver las {herramientas(x).length}</a></li></ul></section>)}</div></div></footer>;
}
