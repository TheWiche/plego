import { lazy, Suspense } from 'preact/compat';
import { useEffect } from 'preact/hooks';
import { PRODUCTOS, porSlug, productoDe } from './herramientas/catalogo';
import { ruta } from './nucleo/ruta';
import { Cabecera, Paleta, paleta } from './ui/Cabecera';
import { Pie } from './ui/Pie';
import { Avisos, Dialogos } from './ui/piezas';
import { Portada } from './paginas/Portada';
import './ui/PideClave';

const Herramienta = lazy(() => import('./paginas/Herramienta'));
const Flujos = lazy(() => import('./paginas/Flujos')), Privacidad = lazy(() => import('./paginas/Privacidad')), Captura = lazy(() => import('./paginas/Captura'));
const Nada = lazy(() => import('./paginas/NoEsta'));
export function App() {
  const r = ruta.value, h = porSlug.get(r.slice(1));
  useEffect(() => { document.title = h ? `${h.nombre} · ${PRODUCTOS[productoDe(h)].nombre}` : r === '/' ? `${PRODUCTOS.docs.nombre} · ${PRODUCTOS.docs.lema}` : r === '/img' ? `${PRODUCTOS.img.nombre} · ${PRODUCTOS.img.lema}` : document.title; }, [r]);
  return <><Cabecera /><Suspense fallback={<main id="principal" style="min-height:70vh" />}>{r === '/' ? <Portada key="docs" p="docs" /> : r === '/img' ? <Portada key="img" p="img" /> : h ? <Herramienta key={h.id} h={h} /> : r === '/flujos' ? <Flujos /> : r === '/privacidad' ? <Privacidad /> : r === '/captura' ? <Captura /> : <Nada key={r} />}</Suspense><Pie />{paleta.value && <Paleta />}<Dialogos /><Avisos /></>;
}
