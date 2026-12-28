// Convierte la maqueta en Markdown limpio, con tablas, listas, enlaces e imágenes.
import { textoParrafo, type Bloque, type Maqueta, type Parrafo, type Tabla, type Tramo } from './analizar';
import { aBlob } from './leer';
import type { Archivo } from '../../nucleo/entrega';

const limpia = (s: string) => s.replace(/([\\`*_[\]<])/g, '\\$1');
const inline = (ts: Tramo[], celda = false) => {
  const gs: { t: string; b: boolean; i: boolean; k: boolean; x: boolean; u?: string; p?: string }[] = [];
  for (const t of ts) { const g = { t: t.tab ? ' ' : t.t, b: t.tipo.negrita, i: t.tipo.cursiva, k: t.tipo.mono, x: !!t.tach, u: t.url, p: t.pos }, u = gs.at(-1); if (!g.t.trim() && u) { u.t += g.t; continue; } if (u && u.b === g.b && u.i === g.i && u.k === g.k && u.x === g.x && u.u === g.u && u.p === g.p) u.t += g.t; else gs.push(g); }
  return gs.map((g) => { const a = /^\s*/.exec(g.t)![0], z = /\s*$/.exec(g.t)![0]; let s = g.t.trim(); if (!s) return g.t; s = g.k ? '`' + s.replace(/`/g, '') + '`' : limpia(s); if (g.p) s = g.p === 'sup' ? `<sup>${s}</sup>` : `<sub>${s}</sub>`; if (g.x) s = `~~${s}~~`; if (g.b && g.i) s = `***${s}***`; else if (g.b) s = `**${s}**`; else if (g.i) s = `*${s}*`; if (g.u) s = `[${s}](${g.u.replace(/[()\s]/g, encodeURIComponent)})`; return a + s + z; }).join('').replace(celda ? /\|/g : /(?!)/g, '\\|');
};
export interface OpMd { imagenes?: boolean; paginas?: boolean; repetidos?: boolean }
export async function aMarkdown(M: Maqueta, { imagenes = true, paginas = false, repetidos = false }: OpMd = {}): Promise<{ texto: string; imagenes: Archivo[] }> {
  const o: string[] = [], ims: Archivo[] = []; let codigo: string[] | null = null, abierto: { p: Parrafo; i: number } | null = null, grupo = -1; const mono = M.fuente === 'Courier New';
  const cierra = () => { if (codigo) { o.push('```\n' + codigo.join('\n') + '\n```'); codigo = null; } };
  const nivelMin = Math.min(6, ...M.paginas.flatMap((p) => p.franjas.flatMap((f) => f.columnas.flatMap((c) => c.bloques))).map((b) => (b.clase === 'parrafo' && b.nivel) || 9));
  const pon = async (b: Bloque, x0: number): Promise<void> => {
    if (b.clase === 'parrafo') {
      const tx = textoParrafo(b); if (!tx.trim()) return; if (!mono && b.tramos.every((t) => t.tipo.mono || !t.t.trim())) { const sang = Math.max(0, Math.round((b.x0 - x0) / (b.tam * 0.55))); (codigo ??= []).push(' '.repeat(sang) + tx); return; } cierra();
      if (b.nivel) { o.push('#'.repeat(Math.min(6, b.nivel - nivelMin + 1)) + ' ' + inline(b.tramos.map((t) => ({ ...t, tipo: { ...t.tipo, negrita: false } }))).trim()); abierto = null; return; }
      if (b.lista) { const m = /[☐☒✓✔]/.test(b.lista.marca) ? (b.lista.marca === '☐' ? '- [ ]' : '- [x]') : b.lista.tipo === 'punto' ? '-' : b.lista.fmt === 'decimal' ? `${b.lista.n}.` : `- ${b.lista.marca}`, l = '    '.repeat(b.lista.nivel) + m + ' ' + inline(b.tramos).trim(), u = o.at(-1); const junta = b.lista.nivel > 0 || b.lista.grupo === grupo || grupo < 0; if (!b.lista.nivel) grupo = b.lista.grupo; if (u && junta && /^\s*(-|\d+\.)\s/.test(u)) o[o.length - 1] = u + '\n' + l; else o.push(l); abierto = null; return; }
      const t = inline(b.tramos).trim().replace(/^(#{1,6}\s|>|[-+]\s|\d+[.)]\s)/, (k) => (/^\d/.test(k) ? k.replace(/([.)])/, '\\$1') : '\\' + k)); if (abierto && /^[\p{Ll}(«"]/u.test(tx) && !/^\S*(@|\w\.\w)/.test(tx) && !/[.:;!?»"]$/.test(textoParrafo(abierto.p).trim())) { const v = o[abierto.i]; o[abierto.i] = /\p{L}[-‐]$/u.test(v) ? v.slice(0, -1) + t : v + ' ' + t; } else o.push(t); abierto = { p: b, i: o.length - 1 }; return;
    }
    cierra(); if (b.clase === 'filete') { return; } abierto = null;
    if (b.clase === 'figura') { if (!imagenes || (b.x1 - b.x0) * (b.y1 - b.y0) < 260) return; const l = await b.lienzo(); if (!l) return; const d = await aBlob(l), n = `imagenes/imagen-${ims.length + 1}.${d.type === 'image/png' ? 'png' : 'jpg'}`; ims.push({ nombre: n, datos: d }); o.push(`![Imagen ${ims.length}](${n})`); return; }
    if (b.tipo === 'lado' || b.celdas.length < 3 || b.xs.length < 3) { for (const c of [...b.celdas].sort((u, v) => u.f - v.f || u.c - v.c)) for (const q of c.bloques) await pon(q, c.x0); cierra(); return; }
    o.push(tabla(b));
  };
  const plano = (bs: Bloque[]): Parrafo[] => bs.flatMap((b) => (b.clase === 'parrafo' ? [b] : b.clase === 'tabla' ? b.celdas.flatMap((c) => plano(c.bloques)) : []));
  const tabla = (t: Tabla) => { const nx = t.xs.length - 1, ny = t.ys.length - 1, g = Array.from({ length: ny }, () => new Array<string>(nx).fill('')); for (const c of t.celdas) g[c.f][c.c] = plano(c.bloques).map((p) => (p.lista ? p.lista.marca + ' ' : '') + inline(p.tramos, true).trim()).join('<br>'); const al = Array.from({ length: nx }, (_, j) => { const v = t.celdas.filter((c) => c.c === j && c.f > 0 && c.cs === 1).flatMap((c) => plano(c.bloques)).map((p) => p.alin), n = (a: string) => v.filter((q) => q === a).length; return n('der') > v.length / 2 ? '---:' : n('centro') > v.length / 2 ? ':---:' : '---'; }); const filas = g.filter((r) => r.some((c) => c)), cab = (filas[0] ?? []).map((c) => c.replace(/^\*\*(.*)\*\*$/, '$1')); return [cab, al, ...filas.slice(1)].map((r) => `| ${r.join(' | ')} |`).join('\n'); };
  for (let i = 0; i < M.paginas.length; i++) { const p = M.paginas[i]; if (paginas && (i || M.paginas.length > 1)) { cierra(); o.push(`<!-- Página ${p.n} -->`); abierto = null; } if (repetidos) for (const b of p.cabecera) await pon(b, 0); for (const f of p.franjas) for (const c of f.columnas) for (const b of c.bloques) await pon(b, c.x0); cierra(); if (repetidos) for (const b of p.pie) await pon(b, 0); }
  cierra(); return { texto: o.join('\n\n') + '\n', imagenes: ims };
}
