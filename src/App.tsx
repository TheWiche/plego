import { guias } from './ui/Ayuda';
import { lazy, Suspense } from 'preact/compat';
import { useEffect, useRef } from 'preact/hooks';
import { CENTRAL, PRODUCTOS, TODOS, porSlug, productoDe } from './herramientas/catalogo';
import { enlace, ruta } from './nucleo/ruta';
import { Cabecera, Paleta, paleta } from './ui/Cabecera';
import { Pie } from './ui/Pie';
import { Avisos, Dialogos } from './ui/piezas';
import { Portada } from './paginas/Portada';
import { Central } from './paginas/Central';
import { Ofrece } from './ui/Idiomas';
import './ui/PideClave';

const Herramienta = lazy(() => import('./paginas/Herramienta'));
const Crear = lazy(() => import('./paginas/Crear'));
const Flujos = lazy(() => import('./paginas/Flujos')), Privacidad = lazy(() => import('./paginas/Privacidad')), Captura = lazy(() => import('./paginas/Captura')), Guias = lazy(() => import('./paginas/Guias'));
const Nada = lazy(() => import('./paginas/NoEsta'));
// Direcciones de cuando Docs vivía en la raíz
const vieja = ruta.value; if (vieja === '/flujos' || porSlug.has('docs' + vieja)) { history.replaceState(null, '', enlace('/docs' + vieja) + location.search + location.hash); ruta.value = '/docs' + vieja; }
/** Trae la página pedida antes de pintar nada: mientras, se sigue viendo la que ya venía escrita. */
export function previa(): Promise<unknown> { const r = ruta.value, h = porSlug.get(r.slice(1)); return (h ? (productoDe(h) === 'crear' ? import('./paginas/Crear') : import('./paginas/Herramienta')) : r === '/guias' || r.startsWith('/guias/') ? Promise.all([import('./paginas/Guias'), guias()]) : Promise.resolve()).catch(() => {}); }
export function App() {
  const r = ruta.value, h = porSlug.get(r.slice(1)), casa = TODOS.find((p) => PRODUCTOS[p].ruta === r);
  // La primera página ya trae su título puesto
  const primera = useRef(true); useEffect(() => { if (primera.current) { primera.current = false; if (document.querySelector('link[rel=canonical]')) return; } document.title = h ? `${h.nombre} · ${PRODUCTOS[productoDe(h)].nombre}` : r === '/' ? CENTRAL.titulo : casa ? `${PRODUCTOS[casa].nombre} · ${PRODUCTOS[casa].lema}` : document.title; }, [r]);
  return <><Cabecera /><Suspense fallback={<main id="principal" style="min-height:100vh" />}>{r === '/' ? <Central /> : casa ? <Portada key={casa} p={casa} /> : h && productoDe(h) === 'crear' ? <Crear key={h.id} h={h} /> : h ? <Herramienta key={h.id} h={h} /> : r === '/docs/flujos' ? <Flujos /> : r === '/privacidad' ? <Privacidad /> : r === '/captura' ? <Captura /> : r === '/guias' || r.startsWith('/guias/') ? <Guias key={r} /> : <Nada key={r} />}</Suspense><Pie />{paleta.value && <Paleta />}{r !== '/captura' && <Ofrece />}<Dialogos /><Avisos /></>;
}
