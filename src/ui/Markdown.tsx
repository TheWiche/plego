// Vista de Markdown: lo justo para enseñar bien lo que produce Plego.
import type { ComponentChildren } from 'preact';

const esc = (s: string) => s.replace(/\\([\\`*_[\]<|#>+\-.()])/g, '$1').replace(/&(lt|gt|amp);/g, (_, k) => ({ lt: '<', gt: '>', amp: '&' })[k as 'lt']!);
type Fotos = (ruta: string) => string | undefined;
/** `alPagina` convierte las referencias [p. 3] en botones. */
function linea(t: string, fotos?: Fotos, alPagina?: (n: number) => void): ComponentChildren[] {
  const o: ComponentChildren[] = [], re = /(`+)([^`]+?)\1|!\[([^\]]*)\]\(([^)\s]+)\)|\[((?:\\.|[^\]\\])*)\]\(([^)\s]+)\)|(\*\*\*|\*\*|\*|~~)(?=\S)((?:\\.|(?!\7)[\s\S])*?\S)\7|<(sup|sub)>(.*?)<\/\9>|<br ?\/?>|[[(]p(?:ág)?\. ?(\d+(?:, ?\d+)*)[\])]/g; let i = 0, m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    if (m.index && t[m.index - 1] === '\\' && t[m.index - 2] !== '\\') { re.lastIndex = m.index + 1; continue; } if (m.index > i) o.push(esc(t.slice(i, m.index))); i = re.lastIndex; const k = o.length;
    if (m[1]) o.push(<code key={k}>{m[2]}</code>); else if (m[4]) { const u = fotos?.(m[4]); o.push(u ? <img key={k} src={u} alt={m[3]} loading="lazy" /> : null); } else if (m[6] !== undefined) o.push(/^(https?:|mailto:|tel:|#)/i.test(m[6]) ? <a key={k} href={m[6]} target="_blank" rel="noopener noreferrer">{linea(m[5], fotos)}</a> : <span key={k}>{linea(m[5], fotos)}</span>);
    else if (m[7]) { const h = linea(m[8], fotos, alPagina); o.push(m[7] === '***' ? <strong key={k}><em>{h}</em></strong> : m[7] === '**' ? <strong key={k}>{h}</strong> : m[7] === '*' ? <em key={k}>{h}</em> : <s key={k}>{h}</s>); } else if (m[9]) o.push(m[9] === 'sup' ? <sup key={k}>{esc(m[10])}</sup> : <sub key={k}>{esc(m[10])}</sub>);
    else if (m[11]) o.push(...m[11].split(/, ?/).map((n, j) => alPagina ? <button key={k + 'p' + j} type="button" class="ref" title={`Ver la página ${n}`} onClick={() => alPagina(+n)}>{n}</button> : <span key={k + 'p' + j} class="ref">{n}</span>)); else o.push(<br key={k} />);
  }
  if (i < t.length) o.push(esc(t.slice(i))); return o;
}
interface Item { t: string; hijos: Item[]; num?: number; hecho?: boolean }
export function Markdown({ texto, fotos, alPagina }: { texto: string; fotos?: Fotos; alPagina?: (n: number) => void }) {
  const ls = texto.replace(/\r/g, '').split('\n'), o: ComponentChildren[] = [], L = (t: string) => linea(t, fotos, alPagina); let i = 0;
  const pinta = (xs: Item[], k: string): ComponentChildren => { const num = xs[0].num !== undefined; const hs = xs.map((x, j) => <li key={j} class={x.hecho === undefined ? undefined : 'hace'}>{x.hecho !== undefined && <input type="checkbox" checked={x.hecho} disabled aria-label={x.hecho ? 'Hecho' : 'Pendiente'} />}{L(x.t)}{x.hijos.length > 0 && pinta(x.hijos, k + j)}</li>); return num ? <ol key={k} start={xs[0].num}>{hs}</ol> : <ul key={k}>{hs}</ul>; };
  while (i < ls.length) {
    const l = ls[i], k = 'b' + i; let m: RegExpExecArray | null; if (!l.trim()) { i++; continue; } if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) { const T = `h${Math.min(6, m[1].length + 1)}` as 'h2'; o.push(<T key={k}>{L(m[2])}</T>); i++; continue; }
    if (/^```/.test(l)) { const c: string[] = []; i++; while (i < ls.length && !/^```/.test(ls[i])) c.push(ls[i++]); i++; o.push(<pre key={k}><code>{c.join('\n')}</code></pre>); continue; } if ((m = /^<!-- (.*) -->$/.exec(l))) { o.push(<p key={k} class="md-pagina">{m[1]}</p>); i++; continue; } if (/^(-{3,}|\*{3,})$/.test(l.trim())) { o.push(<hr key={k} />); i++; continue; }
    if (/^\|/.test(l) && /^\|?[\s:|-]+$/.test(ls[i + 1] ?? '')) { const f = (r: string) => r.replace(/^\||\|\s*$/g, '').split(/(?<!\\)\|/).map((c) => c.trim()), cab = f(l), al = f(ls[i + 1]).map((c) => (/^:.*:$/.test(c) ? 'center' : /:$/.test(c) ? 'right' : undefined)); i += 2; const fs: string[][] = []; while (i < ls.length && /^\|/.test(ls[i])) fs.push(f(ls[i++])); o.push(<div key={k} class="md-tabla" tabIndex={0}><table>{cab.some(Boolean) && <thead><tr>{cab.map((c, j) => <th key={j} style={{ textAlign: al[j] }}>{L(c)}</th>)}</tr></thead>}<tbody>{fs.map((r, a) => <tr key={a}>{r.map((c, j) => <td key={j} style={{ textAlign: al[j] }}>{L(c)}</td>)}</tr>)}</tbody></table></div>); continue; }
    if (/^>\s?/.test(l)) { const c: string[] = []; while (i < ls.length && /^>\s?/.test(ls[i])) c.push(ls[i++].replace(/^>\s?/, '')); o.push(<blockquote key={k}>{L(c.join(' '))}</blockquote>); continue; }
    const li = /^(\s*)(?:([-*+])|(\d+)[.)])\s+(\[[ xX]\]\s)?(.*)$/; if (li.test(l)) { const raiz: Item[] = [], pila: { s: number; xs: Item[] }[] = [{ s: 0, xs: raiz }]; while (i < ls.length) { const q = li.exec(ls[i]); if (!q) { if (ls[i].trim() && /^\s+/.test(ls[i])) { const u = pila.at(-1)!.xs.at(-1); if (u) u.t += ' ' + ls[i].trim(); i++; continue; } break; } const s = q[1].length; while (pila.length > 1 && s < pila.at(-1)!.s) pila.pop(); if (s > pila.at(-1)!.s + 1 && pila.at(-1)!.xs.length) pila.push({ s, xs: pila.at(-1)!.xs.at(-1)!.hijos }); pila.at(-1)!.xs.push({ t: q[5], hijos: [], num: q[3] ? +q[3] : undefined, hecho: q[4] ? /x/i.test(q[4]) : undefined }); i++; } o.push(pinta(raiz, k)); continue; }
    const c: string[] = [l]; i++; while (i < ls.length && ls[i].trim() && !/^(#{1,6}\s|```|\||>|\s*[-*+]\s|\s*\d+[.)]\s)/.test(ls[i])) c.push(ls[i++]); o.push(<p key={k}>{L(c.join(' '))}</p>);
  }
  return <div class="md">{o}</div>;
}
