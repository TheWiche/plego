import { signal } from '@preact/signals';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const leer = () => {
  let p = location.pathname;
  if (BASE && p.startsWith(BASE)) p = p.slice(BASE.length);
  return '/' + p.replace(/^\/+|\/+$/g, '').replace(/(^|\/)index\.html$/, '');
};
export const ruta = signal(leer());
export const enlace = (r: string) => (BASE + (r.startsWith('/') ? r : '/' + r)) || '/';

export function ir(r: string, { sustituye = false } = {}) {
  const [camino, hash] = r.split('#');
  history[sustituye ? 'replaceState' : 'pushState'](null, '', enlace(camino) + (hash ? '#' + hash : ''));
  const cambia = () => { ruta.value = leer(); window.scrollTo(0, 0); };
  const sinMov = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!sinMov && document.startViewTransition) document.startViewTransition(async () => { cambia(); await new Promise((r) => setTimeout(r)); });
  else cambia();
}
addEventListener('popstate', () => { ruta.value = leer(); });

/** Intercepta enlaces internos para navegar sin recargar. */
document.addEventListener('click', (e: MouseEvent) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin) return;
  if (BASE && !a.pathname.startsWith(BASE)) return;
  if (a.pathname === location.pathname && a.hash) return;
  if (/\.[a-z0-9]+$/i.test(a.pathname)) return;
  e.preventDefault();
  ir('/' + a.pathname.slice(BASE.length).replace(/^\/+/, '') + a.hash);
});
