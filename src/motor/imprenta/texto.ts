// Texto sin formato → PDF: averigua la codificación y respeta columnas, tabuladores y saltos de página.
import { webAPdf } from './web';
export function decodifica(b: Uint8Array): string {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  let t: string; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1252').decode(b); } return t.replace(/^\ufeff/, '');
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export async function txtAPdf(b: Uint8Array, o: { titulo?: string } = {}, avance: (f: number | null, t?: string) => void = () => {}, senal?: AbortSignal): Promise<Uint8Array> {
  const ls = decodifica(b).replace(/\r\n?/g, '\n').split('\n'), llenas = ls.filter((l) => l.trim()), col = llenas.filter((l) => /\t|\S {3,}\S|^[\s|+─│┌└├=_-]{4,}/.test(l)).length / (llenas.length || 1) > 0.08, corta = llenas.length > 6 && llenas.filter((l) => l.length > 50 && l.length < 90).length / llenas.length > 0.5;
  const mono = col || corta, max = mono ? Math.min(132, Math.max(80, ...ls.map((l) => l.replace(/\t/g, '        ').length))) : 0, ancho = mono ? Math.ceil(max * 7.21 + 4) : 640, bl: string[] = []; let a: string[] = [], salto = false;
  const cierra = () => { if (a.length || salto) bl.push(`<pre${salto ? ' style="break-before:page"' : ''}>${a.map((l) => esc(l) || ' ').join('\n')}</pre>`); a = []; salto = false; };
  for (const l of ls) { const ps = l.split('\f'); ps.forEach((x, i) => { if (i) { cierra(); salto = bl.length > 0; } a.push(x); if (a.length >= 120) cierra(); }); } cierra();
  const html = `<!doctype html><html lang="es"><head><title>${esc(o.titulo ?? '')}</title><style>body{margin:0;color:#111}pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;tab-size:8;font:${mono ? '12px/1.4 "Courier New"' : '15px/1.5 Calibri'}}</style></head><body>${bl.join('')}</body></html>`, u = 595.28 - 2 * 51;
  return webAPdf(html, { ancho: mono ? Math.max(ancho, Math.round((u * 96) / 72)) : Math.round((u * 96) / 72), papel: { ancho: 595.28, alto: 841.89 }, margen: 51, titulo: o.titulo }, avance, senal);
}
