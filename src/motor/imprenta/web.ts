// HTML → PDF en el propio navegador, con texto seleccionable y enlaces vivos.
import { motor } from '../cliente';
import { Cancelado } from '../../nucleo/util';
import { Compositor, color, enTrozo, rebana, trocea } from './componer';
import { abreMarco, visteLetras } from './marco';
import { despliega, esperaFotos, materializa, quitaTapaderas } from './preparar';
import type { Hoja, Op } from './tipos';

export interface OpWeb { /** ancho de la ventana en píxeles */ ancho: number; /** en puntos; null = una sola página larga */ papel: { ancho: number; alto: number } | null; margen: number; limpia?: boolean; url?: string; css?: string; titulo?: string; pie?: (i: number, n: number) => string }
export function preparaHtml(html: string, url?: string): string {
  const d = new DOMParser().parseFromString(html, 'text/html'); for (const e of d.querySelectorAll('script, meta[http-equiv], iframe, object, embed, link[rel~="preload"], link[rel~="modulepreload"], link[rel~="prefetch"]')) e.remove(); for (const e of d.querySelectorAll('*')) for (const a of [...e.attributes]) if (/^on/i.test(a.name)) e.removeAttribute(a.name);
  if (url && !d.querySelector('base[href]')) { const b = d.createElement('base'); b.href = url; d.head.prepend(b); } for (const l of d.querySelectorAll('link[rel~="stylesheet"][href]')) l.setAttribute('crossorigin', 'anonymous');
  for (const i of d.querySelectorAll('img')) { const p = i.getAttribute('src') ?? '', q = i.getAttribute('data-src') || i.getAttribute('data-lazy-src') || i.getAttribute('data-original'); if (q && (!p || /^data:|blank|placeholder|spacer/.test(p))) i.setAttribute('src', q); if (/^(https?:)?\/\//.test(i.getAttribute('src') ?? '') || url) i.setAttribute('crossorigin', 'anonymous'); i.removeAttribute('loading'); } return '<!doctype html>' + d.documentElement.outerHTML;
}
export async function webAPdf(html: string, o: OpWeb, avance: (f: number | null, t?: string) => void = () => {}, senal?: AbortSignal): Promise<Uint8Array> {
  avance(0.05, 'Componiendo la página'); const m = await abreMarco(preparaHtml(html, o.url), o.ancho); try {
    const { doc, win } = m; if (o.css) { const s = doc.createElement('style'); s.textContent = o.css; doc.head.append(s); } await esperaFotos(doc); if (senal?.aborted) throw new Cancelado(); if (o.limpia) quitaTapaderas(doc, win); materializa(doc, win); await visteLetras(m); despliega(doc, win); await esperaFotos(doc, 3000); avance(0.3, 'Leyendo la página');
    const W = Math.min(Math.max(o.ancho, doc.documentElement.scrollWidth), o.ancho * 1.7), C = new Compositor(m), raiz = doc.documentElement; await C.lee(raiz, { x: 0, y: 0 }); if (senal?.aborted) throw new Cancelado(); let alto = Math.max(20, C.fin, C.atomos.reduce((a, x) => Math.max(a, x.y1), 0)); const fondo = [raiz, doc.body].map((e) => color(win.getComputedStyle(e).backgroundColor)).find((c) => c[1] > 0.01), bajo = o.papel ? 0 : C.fin;
    const [Pw, Ph] = o.papel ? [o.papel.ancho, o.papel.alto] : [(W * 72) / 96 + 2 * o.margen, 0], esc = (Pw - 2 * o.margen) / W, mg = o.margen / esc; if (!o.papel) alto = Math.max(alto, bajo); const Hp = o.papel ? Ph / esc : Math.min(alto + 2 * mg, 14400 / esc), H = Hp - 2 * mg, ts = trocea(alto, () => H, C.atomos, o.papel ? C.cortes : [], { cabs: C.cabs }), dib = C.ops.filter((q, i) => !(i < 3 && q.k === 'caja' && fondo && q.c === fondo[0] && q.w >= W - 2)), pie = o.pie;
    const hs: Hoja[] = ts.map((t, i) => { const x: Op[] = [], h = t.cab ? t.cab.h1 - t.cab.h0 : 0; if (fondo && fondo[0] !== '#ffffff') x.push({ k: 'caja', x: 0, y: 0, w: Pw / esc, h: Hp, c: fondo[0], a: fondo[1] }); if (pie) { const s = pie(i, ts.length), tam = 8 / esc, w = C.mide(s, tam, 'sans', false, false); x.push({ k: 'texto', y: Hp - mg * 0.45, tam, f: 'sans', b: false, i: false, c: '#6b77a6', a: 1, t: [[Pw / esc - mg - w, s, w]], alto: tam }); } if (t.cab) x.push(...rebana(dib, t.cab.h0, t.cab.h1, mg, mg - t.cab.h0, Pw / esc, false)); x.push(...rebana(dib, t.a, t.b, mg, mg + h - t.a, Pw / esc, i === ts.length - 1)); return { ancho: Pw / esc, alto: Hp, esc, ops: x }; });
    const donde = (y: number): [number, number] => { const h = enTrozo(ts, y), t = ts[h]; return [h, y - t.a + mg + (t.cab ? t.cab.h1 - t.cab.h0 : 0)]; }, an: Record<string, [number, number]> = {}; for (const [id, y] of C.anclas) an[id] = donde(y); avance(0.7, 'Escribiendo el PDF'); const marcas = C.titulos.length > 1 && C.titulos.length < 400 ? C.titulos.map((t) => { const [hoja, y] = donde(t.y); return { t: t.t, n: t.n, hoja, y }; }) : [];
    return await motor((f) => avance(0.7 + 0.3 * f, 'Escribiendo el PDF')).imprimir({ hojas: hs, fotos: C.fotos, titulo: o.titulo ?? (doc.title.trim() || undefined), idioma: doc.documentElement.lang || undefined, marcas, anclas: an });
  } finally { m.cierra(); }
}
