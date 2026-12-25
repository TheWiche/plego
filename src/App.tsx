import { lazy, Suspense } from 'preact/compat';
import { useEffect } from 'preact/hooks';
import { CENTRAL, PRODUCTOS, porSlug, productoDe } from './herramientas/catalogo';
import { enlace, ruta } from './nucleo/ruta';
import { Cabecera, Paleta, paleta } from './ui/Cabecera';
import { Pie } from './ui/Pie';
import { Avisos, Dialogos } from './ui/piezas';
import { Portada } from './paginas/Portada';
import { Central } from './paginas/Central';
import './ui/PideClave';

const Herramienta = lazy(() => import('./paginas/Herramienta'));
const Flujos = lazy(() => import('./paginas/Flujos')), Privacidad = lazy(() => import('./paginas/Privacidad')), Captura = lazy(() => import('./paginas/Captura'));
const Nada = lazy(() => import('./paginas/NoEsta'));
// Direcciones de cuando Docs vivía en la raíz
const vieja = ruta.value; if (vieja === '/flujos' || porSlug.has('docs' + vieja)) { history.replaceState(null, '', enlace('/docs' + vieja) + location.search + location.hash); ruta.value = '/docs' + vieja; }
export function App() {
  const r = ruta.value, h = porSlug.get(r.slice(1));
  useEffect(() => { document.title = h ? `${h.nombre} · ${PRODUCTOS[productoDe(h)].nombre}` : r === '/' ? CENTRAL.titulo : r === '/docs' ? `${PRODUCTOS.docs.nombre} · ${PRODUCTOS.docs.lema}` : r === '/img' ? `${PRODUCTOS.img.nombre} · ${PRODUCTOS.img.lema}` : document.title; }, [r]);
  return <><Cabecera /><Suspense fallback={<main id="principal" style="min-height:70vh" />}>{r === '/' ? <Central /> : r === '/docs' ? <Portada key="docs" p="docs" /> : r === '/img' ? <Portada key="img" p="img" /> : h ? <Herramienta key={h.id} h={h} /> : r === '/docs/flujos' ? <Flujos /> : r === '/privacidad' ? <Privacidad /> : r === '/captura' ? <Captura /> : <Nada key={r} />}</Suspense><Pie />{paleta.value && <Paleta />}<Dialogos /><Avisos /></>;
}
