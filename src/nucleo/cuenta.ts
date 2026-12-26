// Cuenta usos sueltos («alguien ha unido un PDF») para saber qué mejorar. Sin cookies, sin identificar a nadie y sin nada de los archivos.
import { LENG } from './idioma';
import { API } from './servidor';
type Que = 'visita' | 'pagina' | 'origen' | 'equipo' | 'uso' | 'baja' | 'fallo' | 'rotura' | 'dona';
const CLAVE = 'plego-no-contar', nav = navigator as Navigator & { globalPrivacyControl?: boolean };
/** Si el navegador ya pide que no se le siga, no se cuenta nada. */
export const pideQueNo = () => nav.doNotTrack === '1' || nav.globalPrivacyControl === true;
export const cuentame = () => { try { return !localStorage.getItem(CLAVE); } catch { return true; } };
export function ponCuentame(si: boolean) { try { if (si) localStorage.removeItem(CLAVE); else localStorage.setItem(CLAVE, '1'); } catch { /* sin almacenamiento */ } if (!si) cola = []; }
const robot = navigator.webdriver || /bot|crawl|spider|lighthouse|headless/i.test(navigator.userAgent);
let cola: [Que, string][] = [], espera = 0;
function manda() { clearTimeout(espera); espera = 0; if (!cola.length) return; const b = JSON.stringify(cola.splice(0, 24)); try { if (!navigator.sendBeacon?.(API + 'cuenta', b)) void fetch(API + 'cuenta', { method: 'POST', body: b, keepalive: true }).catch(() => {}); } catch { /* sin red */ } if (cola.length) manda(); }
export function cuenta(que: Que, clave: string) { if (!import.meta.env.PROD || robot || pideQueNo() || !cuentame()) return; cola.push([que, clave]); espera ||= window.setTimeout(manda, 2500); }
addEventListener('pagehide', manda); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') manda(); });
/** Una visita es llegar desde fuera. No se deja ninguna marca en el dispositivo: basta con mirar de dónde se viene. */
export function visita() {
  const n = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined; if (n && n.type !== 'navigate') return; let o = 'directo'; try { if (document.referrer) { const h = new URL(document.referrer).hostname.replace(/^www\./, ''); if (h === location.hostname.replace(/^www\./, '')) return; o = h.toLowerCase(); } } catch { /* rara */ }
  const m = matchMedia('(pointer: coarse)').matches; cuenta('visita', LENG); cuenta('origen', o); cuenta('equipo', !m ? 'pc' : Math.min(screen.width, screen.height) >= 700 ? 'tableta' : 'movil');
}
