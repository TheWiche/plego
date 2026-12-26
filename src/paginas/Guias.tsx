// Guías: una tarea concreta, cómo se hace y la herramienta que la hace.
import { useEffect, useState } from 'preact/hooks';
import type { Guia } from '../ayuda/tipos';
import { CATEGORIAS, PRODUCTOS, TODOS, porId, productoDe } from '../herramientas/catalogo';
import { enlace, ruta } from '../nucleo/ruta';
import { Escena } from '../escenas/Escena';
import { TarjetasGuia, guias } from '../ui/Ayuda';
import { LineaHerramienta } from '../ui/Cabecera';
import { Icono } from '../ui/Icono';
import NoEsta from './NoEsta';
import '../estilos/herramienta.css';
export default function Guias() {
  const [gs, pon] = useState<Guia[] | null>(null), s = ruta.value.split('/')[2], g = s && gs?.find((x) => x.slug === s); useEffect(() => { guias().then(pon).catch(() => pon([])); }, []);
  useEffect(() => { if (gs && !s) document.title = 'Guías paso a paso · Plego'; else if (g) document.title = `${g.t} · Plego`; }, [gs, s]);
  if (!gs) return <main id="principal" style="min-height:100vh" />; if (s && !g) return <NoEsta />;
  if (!g) return <main id="principal" class="entrada c-coral guia"><section class="entrada-cab"><div class="ancho"><div class="entrada-texto"><h1>Guías paso a paso</h1><p class="entrada-intro">Respuestas cortas a lo que más se busca sobre PDF, fotos, audio, vídeo y diseños, con la herramienta para hacerlo en el momento.</p></div><Escena id="flujos" alto={190} viva /></div></section>
    <div class="ancho guias-t">{TODOS.map((p) => { const l = gs.filter((x) => productoDe(porId.get(x.h)!) === p); return l.length > 0 && <section key={p}><h2>{PRODUCTOS[p].nombre}</h2><TarjetasGuia gs={l} /></section>; })}</div></main>;
  const h = porId.get(g.h)!;
  return <main id="principal" class={`entrada c-${CATEGORIAS[h.cat].color} guia`}><section class="entrada-cab"><div class="ancho"><div class="entrada-texto"><p class="entrada-cat"><a href={enlace('/guias')}>Guías paso a paso</a></p><h1>{g.t}</h1><p class="entrada-intro">{g.r}</p><p style="margin-top:22px"><a class="boton coral grande" href={enlace('/' + h.slug)}>{h.nombre}<Icono n="sigue" /></a></p></div><Escena id={h.id} alto={190} viva /></div></section>
    <div class="ancho guia-c"><article><h2>Cómo se hace</h2><ol class="guia-p">{g.pasos.map((p) => <li key={p}>{p}</li>)}</ol>{g.x.map(([t, x]) => <section key={t}><h3>{t}</h3><p>{x}</p></section>)}</article>
      <aside><h2>Herramientas de esta guía</h2>{[g.h, ...g.ver].map((i) => <LineaHerramienta key={i} h={porId.get(i)!} />)}</aside></div></main>;
}
