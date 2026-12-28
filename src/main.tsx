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
// Recién publicada una versión, una pieza puede tardar unos segundos en llegar a todas partes: se recarga, cada vez con más espera
let espera = false; addEventListener('vite:preloadError', (e) => {
  let n = 0, t = 0; try { [n, t] = JSON.parse(sessionStorage.getItem('plego-recarga') ?? '[0,0]') as [number, number]; } catch { /* valor antiguo */ } if (!t || Date.now() - t > 12e4) n = 0; if (espera) { e.preventDefault(); return; } if (n > 4 || !navigator.onLine) return;
  espera = true; e.preventDefault(); sessionStorage.setItem('plego-recarga', JSON.stringify([n + 1, Date.now()])); const u = /https?:\/\/[^\s'"]+/.exec(String((e as Event & { payload?: Error }).payload?.message ?? ''))?.[0];
  setTimeout(() => { void (u ? fetch(u, { cache: 'reload' }).catch(() => {}) : Promise.resolve()).then(() => location.reload()); }, [0, 2000, 4000, 8000, 12000][n]);
});
