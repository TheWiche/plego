// Reconocimiento de texto con Tesseract en el propio dispositivo, varias páginas a la vez.
import { LENG } from './idioma';
import type { Worker as Lector } from 'tesseract.js';
import type { Palabra } from '../motor/capa';
import { cancelarMotor, motor } from '../motor/cliente';
import { gris, inclinacion } from './papel';
import { V, absoluto } from './pdfjs';
import { Aviso, Cancelado, enCola, esMovil } from './util';

export const IDIOMAS: [string, string][] = [['spa', 'Español'], ['eng', 'Inglés'], ['cat', 'Catalán'], ['glg', 'Gallego'], ['eus', 'Euskera'], ['por', 'Portugués'], ['fra', 'Francés'], ['ita', 'Italiano'], ['deu', 'Alemán'], ['nld', 'Neerlandés'], ['pol', 'Polaco'], ['ron', 'Rumano'], ['swe', 'Sueco'], ['dan', 'Danés'], ['nor', 'Noruego'], ['fin', 'Finés'], ['ces', 'Checo'], ['slk', 'Eslovaco'], ['slv', 'Esloveno'], ['hrv', 'Croata'], ['hun', 'Húngaro'], ['ell', 'Griego'], ['tur', 'Turco'], ['rus', 'Ruso'], ['ukr', 'Ucraniano'], ['bul', 'Búlgaro'], ['srp', 'Serbio'], ['ara', 'Árabe'], ['heb', 'Hebreo'], ['fas', 'Persa'], ['hin', 'Hindi'], ['ben', 'Bengalí'], ['chi_sim', 'Chino simplificado'], ['chi_tra', 'Chino tradicional'], ['jpn', 'Japonés'], ['kor', 'Coreano'], ['vie', 'Vietnamita'], ['tha', 'Tailandés'], ['ind', 'Indonesio'], ['msa', 'Malayo'], ['tgl', 'Tagalo'], ['lat', 'Latín'], ['epo', 'Esperanto'], ['est', 'Estonio'], ['lav', 'Letón'], ['lit', 'Lituano'], ['isl', 'Islandés'], ['gle', 'Irlandés'], ['cym', 'Galés'], ['afr', 'Afrikáans'], ['sqi', 'Albanés'], ['mkd', 'Macedonio'], ['bel', 'Bielorruso'], ['kat', 'Georgiano'], ['hye', 'Armenio'], ['urd', 'Urdu'], ['tam', 'Tamil'], ['tel', 'Telugu'], ['swa', 'Suajili']];
export const idiomaPropio = () => { const l = navigator.language.slice(0, 2), m: Record<string, string> = { es: 'spa', en: 'eng', ca: 'cat', gl: 'glg', eu: 'eus', pt: 'por', fr: 'fra', it: 'ita', de: 'deu' }; return m[l] ?? (LENG === 'en' ? 'eng' : 'spa'); };

let lectores: Lector[] = [], para = '';
async function prepara(idiomas: string[], n: number, avance?: (f: number) => void): Promise<Lector[]> {
  const k = idiomas.join('+'); if (k !== para) { await suelta(); para = k; } const { createWorker, OEM } = await import('tesseract.js');
  while (lectores.length < n) {
    const i = lectores.length, w = await createWorker(k, OEM.LSTM_ONLY, { workerPath: absoluto(V + 'ocr/obrero.js'), corePath: absoluto(V + 'ocr'), workerBlobURL: false, cacheMethod: 'none', langPath: absoluto(V + 'ocr/lang'), logger: (m: any) => { if (!i && m.status === 'loading language traineddata') avance?.(m.progress * 0.5); }, errorHandler: () => {} } as any).catch((e) => { throw new Aviso(/fetch|network/i.test(String(e)) ? 'No se ha podido descargar el diccionario de ese idioma. Comprueba la conexión.' : 'El lector de texto no ha podido arrancar en este navegador.'); });
    if (para !== k) { w.terminate(); throw new Cancelado(); } await w.setParameters({ user_defined_dpi: '300', preserve_interword_spaces: '1' } as any); lectores.push(w);
  } return lectores.slice(0, n);
}
export async function suelta() { const l = lectores; lectores = []; para = ''; await Promise.all(l.map((w) => w.terminate().catch(() => {}))); }

/** Mapa de grises en formato PGM: se copia al lector sin comprimir nada. */
function pgm(g: Uint8Array, w: number, h: number) { const c = new TextEncoder().encode(`P5\n${w} ${h}\n255\n`), b = new Uint8Array(c.length + g.length); b.set(c); b.set(g, c.length); return new Blob([b]); }
function gira(im: ImageData, grados: number): ImageData { const c = document.createElement('canvas'), q = Math.round(grados / 90) % 2 !== 0 && Math.abs(grados) >= 89; c.width = q ? im.height : im.width; c.height = q ? im.width : im.height; const x = c.getContext('2d', { willReadFrequently: true })!, t = document.createElement('canvas'); t.width = im.width; t.height = im.height; t.getContext('2d')!.putImageData(im, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.translate(c.width / 2, c.height / 2); x.rotate((grados * Math.PI) / 180); x.drawImage(t, -im.width / 2, -im.height / 2); const r = x.getImageData(0, 0, c.width, c.height); c.width = t.width = 0; return r; }

export interface Leida { pag: number; palabras: Palabra[]; seguridad: number; giro: number; grados: number; texto: string }
interface Bruta { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number }; baseline?: { x0: number; y0: number; x1: number; y1: number } }
/** Pasa lo que devuelve Tesseract a palabras en puntos. */
function ordena(blocks: any[] | null, esc: number): { palabras: Palabra[]; seguridad: number; texto: string; /** letras en palabras largas y claras: solo salen con la hoja derecha, aunque el idioma no sea el suyo */ firmes: number } {
  const out: Palabra[] = []; let s = 0, n = 0, firmes = 0, texto = ''; const inv = 1 / esc;
  for (const b of blocks ?? []) for (const p of b.paragraphs ?? []) { let tp = '', ant: { h: number; x1: number } | null = null; const anchoP = p.bbox.x1 - p.bbox.x0; for (const l of p.lines ?? []) {
    const ws = (l.words as Bruta[]).filter((w) => { const t = w.text.trim(), alnum = /[\p{L}\p{N}]/u.test(t); return t && (alnum ? w.confidence > 22 || t.length > 4 : w.confidence > 55) && w.bbox.x1 > w.bbox.x0; }); if (!ws.length) continue; const med = ws.reduce((a, w) => a + w.confidence, 0) / ws.length; if (med < 28 || (ws.length === 1 && ws[0].text.trim().length < 3 && med < 60)) continue;
    const ra = l.rowAttributes ?? l.row_attributes, alto = ra?.rowHeight ?? ra?.row_height ?? l.bbox.y1 - l.bbox.y0, bl = l.baseline ?? { x0: l.bbox.x0, y0: l.bbox.y1, x1: l.bbox.x1, y1: l.bbox.y1 }, m = bl.x1 > bl.x0 ? (bl.y1 - bl.y0) / (bl.x1 - bl.x0) : 0, h = (Math.min(alto, (l.bbox.y1 - l.bbox.y0) * 1.5) || l.bbox.y1 - l.bbox.y0) * 1.12; // la altura del renglón se queda corta frente al cuerpo de la letra
    ws.forEach((w, i) => { const base = bl.y0 + m * ((w.bbox.x0 + w.bbox.x1) / 2 - bl.x0), sg = ws[i + 1]; out.push({ texto: w.text.trim(), x: w.bbox.x0 * inv, y: (base - h * 0.78) * inv, w: (w.bbox.x1 - w.bbox.x0) * inv, h: h * inv, base: base * inv, sigue: sg ? Math.max(0, sg.bbox.x0 - w.bbox.x1) * inv : undefined }); s += w.confidence * w.text.length; n += w.text.length; if (w.confidence > 60 && /^\p{L}{4,}[.,;:]?$/u.test(w.text.trim())) firmes += w.text.length; }); const lin = ws.map((w) => w.text.trim()).join(' ').replace(/^[*»+▪●◦]\s+(?=\S)/, '• '), otro = ant && (Math.abs(h - ant.h) > ant.h * 0.17 || /^([•▪◦*»–—-]|\d{1,3}[.)])\s/.test(lin) || (ant.x1 < p.bbox.x1 - anchoP * 0.22 && /^[\p{Lu}\d«¿¡(]/u.test(lin))); tp += (tp ? (otro ? '\n' : /-$/.test(tp) ? '' : ' ') : '') + lin; ant = { h, x1: ws.at(-1)!.bbox.x1 }; if (/[\p{L}]-$/u.test(tp)) tp = tp.slice(0, -1) + '\u0002'; tp = tp.replace(/\u0002 ?/g, ''); } if (tp) texto += tp + '\n\n'; }
  return { palabras: out, seguridad: n ? s / n : 0, texto: texto.trim(), firmes };
}
export interface OpOcr { idiomas: string[]; enderezar?: boolean; paginas?: number[]; avance?: (f: number | null, t?: string) => void; senal?: AbortSignal; alLeer?: (l: Leida) => void }
/** Páginas que no tienen texto que se pueda seleccionar. */
export const sinTexto = (b: Uint8Array): Promise<number[]> => motor().mudas(b);
/** Lee las páginas indicadas y devuelve el PDF con su capa de texto. */
export async function ocrPdf(b: Uint8Array, { idiomas, enderezar, paginas, avance = () => {}, senal, alLeer }: OpOcr): Promise<{ bytes: Uint8Array; leidas: Leida[] }> {
  const ps = paginas ?? (await sinTexto(b)); if (!ps.length) return { bytes: b, leidas: [] }; const corta = () => { suelta(); cancelarMotor(); }; senal?.addEventListener('abort', corta, { once: true });
  try {
    const nuc = navigator.hardwareConcurrency || 4, N = Math.min(ps.length, esMovil() ? (nuc >= 6 ? 2 : 1) : Math.max(1, Math.min(4, Math.floor(nuc / 2)))); avance(0.01, 'Preparando el lector'); const med = await motor().medidas(b), ls = await prepara(idiomas, 1, (f) => avance(f * 0.06, 'Preparando el lector')); if (N > 1) ls.push(...(await prepara(idiomas, N)).slice(1)); senal?.throwIfAborted(); const libres = [...ls]; let hechas = 0; const leidas: Leida[] = [];
    await enCola(ps, N, async (pag) => {
      senal?.throwIfAborted(); const w = libres.pop()!; try {
        const m = med[pag - 1], esc = Math.min(300 / 72, Math.sqrt((esMovil() ? 7e6 : 11e6) / (m.ancho * m.alto)), 3400 / Math.max(m.ancho, m.alto) + 1); let im = await motor().mapa(b, pag, esc), e = im.width / m.ancho, grados = 0, giro = 0;
        if (enderezar) { grados = inclinacion(gris(im), im.width, im.height).grados; if (Math.abs(grados) < 0.2) grados = 0; else im = gira(im, -grados); }
        const lee = async (x: ImageData, ee: number) => ordena((await w.recognize(pgm(gris(x), x.width, x.height) as any, {}, { blocks: true, text: false } as any)).data.blocks as any, ee); let r = await lee(im, e);
        if (enderezar && r.seguridad < 62) { const base = r.firmes; let mejor = r.seguridad * Math.min(1, r.palabras.length / 12); for (const g of [180, 90, 270]) { const y = gira(im, g), q = await lee(y, e), n = q.seguridad * Math.min(1, q.palabras.length / 12); if (n > mejor + 12 && q.firmes > 20 && q.firmes > base * 2) { mejor = n; r = q; giro = g; } if (n > 80) break; } }
        const l: Leida = { pag, palabras: r.palabras, seguridad: r.seguridad, texto: r.texto, giro, grados }; leidas.push(l); alLeer?.(l);
      } finally { libres.push(w); } avance(0.08 + 0.86 * (++hechas / ps.length), ps.length > 1 ? `Leyendo: ${hechas} de ${ps.length} páginas` : 'Leyendo la página');
    });
    senal?.throwIfAborted(); leidas.sort((x, y) => x.pag - y.pag); avance(0.96, 'Colocando el texto'); const t = leidas.filter((l) => l.grados), g = leidas.filter((l) => l.giro); let out = b; if (t.length) out = await motor().inclinar(out, t.map((l) => ({ pag: l.pag, grados: l.grados }))); if (g.length) { const gs = new Array(med.length).fill(0); for (const l of g) gs[l.pag - 1] = l.giro; out = await motor().rotar(out, gs); }
    return { bytes: await motor().capaOcr(out, leidas.filter((l) => l.palabras.length).map((l) => ({ pag: l.pag, palabras: l.palabras }))), leidas };
  } catch (e) { if (senal?.aborted) throw new Cancelado(); throw e; } finally { senal?.removeEventListener('abort', corta); if (esMovil()) suelta(); }
}
