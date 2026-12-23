import { CATEGORIAS, HERRAMIENTAS, ORDEN_CATEGORIAS } from '../herramientas/catalogo';
import { enlace } from '../nucleo/ruta';
import { Logo } from './Logo';
export function Pie() {
  return <footer class="pie"><div class="ancho"><div class="pie-marca"><Logo alto={44} /><p>Todas las herramientas PDF en tu navegador. Funciona también sin conexión.</p><ul><li><a href={enlace('/flujos')}>Flujos</a></li><li><a href={enlace('/privacidad')}>Qué pasa con tus archivos</a></li></ul></div>
    <div class="pie-listas">{ORDEN_CATEGORIAS.map((c) => <section key={c}><h2>{CATEGORIAS[c].nombre}</h2><ul>{HERRAMIENTAS.filter((h) => h.cat === c).map((h) => <li key={h.id}><a href={enlace('/' + h.slug)}>{h.nombre}</a></li>)}</ul></section>)}</div></div></footer>;
}
