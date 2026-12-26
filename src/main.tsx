import './nucleo/antiguos';
import { render } from 'preact';
import './estilos/fuentes.css';
import './estilos/base.css';
import './estilos/armazon.css';
import { App, previa } from './App';

const raiz = document.getElementById('app')!;
void previa().then(() => { raiz.textContent = ''; render(<App />, raiz); });

// Modo sin conexión: primero lo imprescindible y, con el navegador desocupado, el resto de herramientas
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').then(() => navigator.serviceWorker.ready).then((r) => { if (!crossOriginIsolated && !sessionStorage.getItem('plego-aislada')) { sessionStorage.setItem('plego-aislada', '1'); if (!document.documentElement.hasAttribute('data-taller') && !location.hash) return location.reload(); } const c = (navigator as any).connection; if (!c?.saveData && !/2g/.test(c?.effectiveType ?? '')) setTimeout(() => r.active?.postMessage('resto'), 4000); }).catch(() => {}); });
// Tras una actualización, una pieza antigua puede haber desaparecido: se recarga una vez
addEventListener('vite:preloadError', (e) => { if (sessionStorage.getItem('plego-recarga')) return; sessionStorage.setItem('plego-recarga', '1'); e.preventDefault(); location.reload(); });
