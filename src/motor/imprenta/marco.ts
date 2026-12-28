// Página oculta donde el navegador compone el documento con las mismas letras que irán en el PDF.
import { LETRAS as OTRAS, letraDe, type Familia } from '../letras';
import { V, absoluto } from '../../nucleo/pdfjs';

/** Las dos últimas, con la altura de Windows: ahay la línea base cae donde la pone Office. */
const LETRAS: [Familia, string, string?, string?][] = [['sans', 'arimo'], ['serif', 'tinos'], ['mono', 'cousine'], ['carlito', 'carlito', '95.2%', '26.9%'], ['caladea', 'caladea', '90%', '25%']];
const DIRECTAS: Record<string, Familia> = { arial: 'sans', helvetica: 'sans', 'helvetica neue': 'sans', arimo: 'sans', 'liberation sans': 'sans', calibri: 'carlito', carlito: 'carlito', 'calibri light': 'carlito', cambria: 'caladea', caladea: 'caladea', 'cambria math': 'caladea', 'times new roman': 'serif', times: 'serif', tinos: 'serif', 'liberation serif': 'serif', 'courier new': 'mono', courier: 'mono', cousine: 'mono', consolas: 'mono', menlo: 'mono', monaco: 'mono', 'liberation mono': 'mono', serif: 'serif', 'ui-serif': 'serif', monospace: 'mono', 'ui-monospace': 'mono', 'sans-serif': 'sans', 'system-ui': 'sans', 'ui-sans-serif': 'sans', cursive: 'sans', fantasy: 'sans' };
const cache = new Map<string, Familia>();
/** De una lista CSS de tipografías a la que Plego sabe incrustar con medidas iguales o parecidas. */
export function familiaDe(css: string): Familia {
  const y = cache.get(css); if (y) return y; let r: Familia = 'sans';
  for (const n of css.split(',').map((x) => x.trim().replace(/^["']|["']$/g, '').toLowerCase())) { if (n.startsWith('pl-')) { r = n.slice(3) as Familia; break; } const d = DIRECTAS[n] ?? letraDe(n); if (d) { r = d; break; } if (/mono|code|consol|courier|typewriter|terminal/.test(n)) { r = 'mono'; break; } if (/(?<!sans[- ]?)serif|times|georgia|garamond|palatino|baskerville|bodoni|didot|book ?antiqua|bookman|century|minion|merriweather|playfair|lora|roman|charter|constantia|libre/.test(n)) { r = 'serif'; break; } if (/sans|grotesk|gothic|verdana|tahoma|segoe|roboto|inter|open|lato|montserrat|franklin|trebuchet|futura|univers|frutiger/.test(n)) { r = 'sans'; break; } }
  cache.set(css, r); return r;
}
export interface Marco { doc: Document; win: Window & typeof globalThis; ancho: (px: number) => void; cierra: () => void; asc: (f: Familia, b: boolean, i: boolean) => number }
export const BASE_CSS = '*,::before,::after{font-kerning:none!important;font-variant-ligatures:none!important;hyphens:manual!important;animation:none!important;transition:none!important;text-rendering:optimizeSpeed!important}html{-webkit-text-size-adjust:100%;text-size-adjust:100%}';
/** `html` puede ser un documento completo; los guiones nunca se ejecutan. */
export async function abreMarco(html: string, ancho: number, alto = 900): Promise<Marco> {
  const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.title = 'Composición'; f.style.cssText = `position:fixed;left:0;top:0;width:${ancho}px;height:${alto}px;border:0;visibility:hidden;pointer-events:none;z-index:-1;transform:translateX(-200vw)`;
  const lista = new Promise<void>((ok) => { f.onload = () => ok(); setTimeout(ok, 15000); }); f.srcdoc = html; document.body.append(f); await lista; const doc = f.contentDocument!, win = f.contentWindow as Window & typeof globalThis;
  for (const [id, arch, asc, desc] of LETRAS) for (const [s, w, st] of [['R', '400', 'normal'], ['B', '700', 'normal'], ['I', '400', 'italic'], ['BI', '700', 'italic']]) { const c = new win.FontFace(`pl-${id}`, `url("${absoluto(V + `fuentes/${arch}-${s}.ttf`)}")`, { weight: w, style: st, ...(asc ? { ascentOverride: asc, descentOverride: desc, lineGapOverride: '0%' } : {}) }); doc.fonts.add(c); }
  for (const [id, L] of Object.entries(OTRAS)) { const e = L.e ?? 'RBI'; for (const [s, st, hay] of [['R', 'normal', true], ['B', 'normal', e.includes('B')], ['I', 'italic', e.includes('I')], ['BI', 'italic', e === 'RBI']] as const) if (hay) doc.fonts.add(new win.FontFace(`pl-${id}`, `url("${absoluto(V + `fuentes/${id}-${s}.ttf`)}")`, { weight: s[0] === 'B' ? '700' : e.includes('B') ? '400' : '1 1000', style: st, ascentOverride: `${L.alto[0] * 100}%`, descentOverride: `${L.alto[1] * 100}%`, lineGapOverride: '0%' } as any)); }
  const e = doc.createElement('style'); e.textContent = BASE_CSS; doc.head.append(e); const cx = doc.createElement('canvas').getContext('2d')!, as = new Map<string, number>();
  return { doc, win, ancho: (px) => { f.style.width = px + 'px'; }, cierra: () => f.remove(), asc: (fa, b, i) => { const k = fa + +b + +i; let v = as.get(k); if (v === undefined) { cx.font = `${i ? 'italic ' : ''}${b ? 700 : 400} 200px "pl-${fa}"`; v = cx.measureText('Hg').fontBoundingBoxAscent / 200; as.set(k, v); } return v; } };
}
/** Cambia cada tipografía por su equivalente incrustable y espera a que estén cargadas. */
export async function visteLetras(m: Marco, raiz: Element = m.doc.documentElement) {
  const todos = [raiz, ...raiz.querySelectorAll<HTMLElement>('*')] as HTMLElement[], usadas = new Set<string>(), pon: [HTMLElement, Familia][] = [];
  for (const e of todos) { if (!(e as any).style) continue; const cs = m.win.getComputedStyle(e), f = familiaDe(cs.fontFamily); usadas.add(`${+cs.fontWeight >= 600 ? 700 : 400}|${cs.fontStyle === 'normal' ? '' : 'italic'}|${f}`); const p = e.parentElement; if (!p || e === raiz || familiaDe(m.win.getComputedStyle(p).fontFamily) !== f || cs.fontFamily !== m.win.getComputedStyle(p).fontFamily) pon.push([e, f]); }
  for (const [e, f] of pon) e.style.setProperty('font-family', `"pl-${f}"`, 'important');
  await Promise.all([...usadas].map((u) => { const [w, i, f] = u.split('|'); return m.doc.fonts.load(`${i} ${w} 16px "pl-${f}"`, 'AáЖΩ').catch(() => {}); })); await m.doc.fonts.ready;
}
