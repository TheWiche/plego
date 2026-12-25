import { CATEGORIAS, PRODUCTOS, categorias, herramientas } from '../herramientas/catalogo';
import { enlace, producto } from '../nucleo/ruta';
import { Logo } from './Logo';
export function Pie() {
  const p = producto.value, o = p === 'img' ? 'docs' : 'img';
  return <footer class="pie"><div class="ancho"><div class="pie-marca"><Logo alto={46} p={p} /><p>{PRODUCTOS[p].lema}. Funciona también sin conexión.</p><ul><li><a href={enlace(PRODUCTOS[o].ruta)}>{PRODUCTOS[o].nombre}: {PRODUCTOS[o].que.toLowerCase().replace('pdf', 'PDF')}</a></li>{p === 'docs' && <li><a href={enlace('/flujos')}>Flujos</a></li>}<li><a href={enlace('/privacidad')}>Qué pasa con tus archivos</a></li></ul></div>
    <div class="pie-listas">{categorias(p).map((c) => <section key={c}><h2>{CATEGORIAS[c].nombre}</h2><ul>{herramientas(p).filter((h) => h.cat === c).map((h) => <li key={h.id}><a href={enlace('/' + h.slug)}>{h.nombre}</a></li>)}</ul></section>)}</div></div></footer>;
}
