// Las órdenes de impresión escritas como SVG: vectores de verdad, con las letras convertidas en trazados para que se vea igual en todas partes.
import fontkit from '@cantoo/fontkit';
import { bytesFuente } from '../base';
import { caja, lleva } from './dibujo';
import type { Impresion } from './tipos';
const n = (v: number) => String(Math.round(v * 100) / 100), esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
export async function aSvg(I: Impresion): Promise<string> {
  const h = I.hojas[0], defs: string[] = [], out: string[] = [], letras = new Map<string, any>(), signos = new Map<string, string>(), fotos = new Map<number, string>(); let nc = 0, hondo = 0;
  const letra = async (f: any, b: boolean, i: boolean) => { const k = `${f}${+b}${+i}`; let l = letras.get(k); if (!l) { const F: any = (fontkit as any).create(await bytesFuente(f, b, i)); l = { F, k, em: F.unitsPerEm }; letras.set(k, l); } return l; }, op = (a: number, q = '') => (a < 0.995 ? ` ${q}opacity="${n(a)}"` : ''), raya = (d?: number[]) => (d ? ` stroke-dasharray="${d.map(n).join(' ')}"${d[0] < 0.1 ? ' stroke-linecap="round"' : ''}` : '');
  for (const o of h.ops) switch (o.k) {
    case 'caja': out.push(`<path d="${caja(o.x, o.y, o.w, o.h, o.r)}" fill="${o.c}"${op(o.a)}/>`); break;
    case 'marco': out.push(`<path d="${caja(o.x, o.y, o.w, o.h, o.r)}" fill="none" stroke="${o.c}" stroke-width="${n(o.g)}"${op(o.a)}${raya(o.d)}/>`); break;
    case 'raya': out.push(`<path d="M${n(o.x)} ${n(o.y)}L${n(o.x2)} ${n(o.y2)}" stroke="${o.c}" stroke-width="${n(o.g)}"${op(o.a)}${raya(o.d)}/>`); break;
    case 'poli': { const d = lleva(o.d, o.x, o.y, o.w, o.h); if (o.c) out.push(`<path d="${d}" fill="${o.c}"${o.nz ? '' : ' fill-rule="evenodd"'}${op(o.a)}/>`); if (o.bc && o.g) out.push(`<path d="${d}" fill="none" stroke="${o.bc}" stroke-width="${n(o.g)}" stroke-linejoin="round"${op(o.ba ?? 1)}${raya(o.t)}/>`); break; }
    case 'mete': defs.push(`<clipPath id="c${++nc}"><path d="${o.p ? lleva(o.p, o.x, o.y, o.w, o.h) : caja(o.x, o.y, o.w, o.h, o.r)}"${o.p && !o.nz ? ' clip-rule="evenodd"' : ''}/></clipPath>`); out.push(`<g clip-path="url(#c${nc})">`); hondo++; break;
    case 'gira': out.push(`<g transform="translate(${n(o.x)} ${n(o.y)}) rotate(${n(o.g)}) scale(${o.sx ?? 1} ${o.sy ?? 1}) translate(${n(-o.x)} ${n(-o.y)})">`); hondo++; break;
    case 'saca': if (hondo) { out.push('</g>'); hondo--; } break;
    case 'foto': { let id = fotos.get(o.n); if (!id) { const b = I.fotos[o.n]; if (!b) break; id = 'f' + o.n; fotos.set(o.n, id); defs.push(`<image id="${id}" width="1" height="1" preserveAspectRatio="none" href="data:image/${b[0] === 0xff ? 'jpeg' : 'png'};base64,${b64(b)}"/>`); } out.push(`<use href="#${id}" transform="translate(${n(o.x)} ${n(o.y)}) scale(${n(o.w)} ${n(o.h)})"${op(o.a)}/>`); break; }
    case 'texto': { const L = await letra(o.f, o.b, o.i), k = o.tam / L.em, sep = o.sep ?? 0; for (const [X, t, w] of o.t) { const cs = [...t.normalize('NFC')], sabe = cs.every((c) => L.F.hasGlyphForCodePoint(c.codePointAt(0)!)), lugar = o.v ? `translate(${n(o.y)} ${n(X)}) rotate(${o.v > 0 ? 90 : -90})` : `translate(${n(X)} ${n(o.y)})`; if (!sabe) { out.push(`<text transform="${lugar}" font-size="${n(o.tam)}" font-family="sans-serif" fill="${o.c}"${w > 0 ? ` textLength="${n(w)}" lengthAdjust="spacingAndGlyphs"` : ''}${op(o.a)}>${esc(t)}</text>`); continue; }
      let x = 0; const us: string[] = []; for (const c of cs) { const g = L.F.glyphForCodePoint(c.codePointAt(0)!), id0 = L.k + c; let id = signos.get(id0); if (id === undefined) { const d = g.path.toSVG(); id = d ? 'g' + signos.size : ''; signos.set(id0, id); if (d) defs.push(`<path id="${id}" d="${d.replace(/-?\d+\.\d+/g, (v: string) => n(+v))}"/>`); } if (id) us.push(`<use href="#${id}"${x ? ` x="${n(x)}"` : ''}/>`); x += g.advanceWidth + sep / k; } const nat = (x - sep / k) * k, e = w > 0 && nat > 0 && Math.abs(w - nat) > 0.3 ? Math.min(1.6, Math.max(0.6, w / nat)) : 1; if (us.length) out.push(`<g transform="${lugar} scale(${(k * e).toFixed(5)} ${(-k).toFixed(5)})" fill="${o.c}"${op(o.a)}>${us.join('')}</g>`); } break; }
  }
  while (hondo-- > 0) out.push('</g>'); return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(h.ancho)}" height="${n(h.alto)}" viewBox="0 0 ${n(h.ancho)} ${n(h.alto)}">${I.titulo ? `<title>${esc(I.titulo)}</title>` : ''}<defs>${defs.join('')}</defs><path d="M0 0h${n(h.ancho)}v${n(h.alto)}H0Z" fill="#fff"/>${out.join('')}</svg>`;
}
