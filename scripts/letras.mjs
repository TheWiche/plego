// Letras para los documentos de oficina: copia las libres y prepara gemelas de las de pago, con su misma altura de renglón.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
const PESO = { R: '400Regular', B: '700Bold', I: '400Regular_Italic', BI: '700Bold_Italic' };
/** Cambia el nombre, la altura y, si hace falta, la anchura de un TTF. Las licencias OFL piden otro nombre para las modificadas. */
export function retoca(b, { como, alto, ancho = 1 }, estilo) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = v.getUint16(4), ts = []; for (let i = 0; i < n; i++) { const p = 12 + 16 * i, tag = b.toString('latin1', p, p + 4), o = v.getUint32(p + 8), l = v.getUint32(p + 12); ts.push({ tag, d: Buffer.from(b.subarray(o, o + l)) }); }
  const t = (x) => ts.find((y) => y.tag === x)?.d, em = t('head').readUInt16BE(18), [a, d] = alto.map((x) => Math.round(x * em)), hh = t('hhea'), os = t('OS/2'); hh.writeInt16BE(a, 4); hh.writeInt16BE(-d, 6); hh.writeInt16BE(0, 8); os.writeInt16BE(a, 68); os.writeInt16BE(-d, 70); os.writeInt16BE(0, 72); os.writeUInt16BE(a, 74); os.writeUInt16BE(d, 76);
  if (ancho !== 1) { // solo el paso entre letras: el dibujo no se toca y se centra en su hueco
    const k = hh.readUInt16BE(34), hm = t('hmtx'); for (let i = 0; i < k; i++) { const w = hm.readUInt16BE(4 * i), z = Math.round(w * ancho); hm.writeUInt16BE(z, 4 * i); } hh.writeUInt16BE(Math.round(hh.readUInt16BE(10) * ancho), 10);
  }
  const nm = t('name'), c = nm.readUInt16BE(2), so = nm.readUInt16BE(4), rs = [], sub = { R: 'Regular', B: 'Bold', I: 'Italic', BI: 'Bold Italic' }[estilo], pon = { 1: como, 2: sub, 3: `${como} ${sub}`, 4: `${como}${estilo === 'R' ? '' : ' ' + sub}`, 6: `${como.replace(/ /g, '')}-${sub.replace(/ /g, '')}` };
  for (let i = 0; i < c; i++) { const p = 6 + 12 * i, r = [0, 2, 4, 6, 8, 10].map((q) => nm.readUInt16BE(p + q)); if (r[0] !== 3 || r[1] !== 1 || [16, 17, 21, 22, 25].includes(r[3])) continue; const x = pon[r[3]]; rs.push([r.slice(0, 4), x ? Buffer.from(x, 'utf16le').swap16() : nm.subarray(so + r[5], so + r[5] + r[4])]); }
  const cab = Buffer.alloc(6 + 12 * rs.length), cu = []; cab.writeUInt16BE(rs.length, 2); cab.writeUInt16BE(cab.length, 4); let o = 0; rs.forEach(([r, x], i) => { r.concat(x.length, o).forEach((q, j) => cab.writeUInt16BE(q, 6 + 12 * i + 2 * j)); cu.push(x); o += x.length; }); ts.find((x) => x.tag === 'name').d = Buffer.concat([cab, ...cu]);
  const suma = (x) => { let s = 0; for (let i = 0; i < x.length; i += 4) s = (s + (i + 4 <= x.length ? x.readUInt32BE(i) : Buffer.concat([x.subarray(i), Buffer.alloc(4)]).readUInt32BE(0))) >>> 0; return s; };
  t('head').writeUInt32BE(0, 8); const ca = Buffer.from(b.subarray(0, 12 + 16 * n)), out = [ca]; let q = ca.length; ts.forEach((x, i) => { const p = 12 + 16 * i; ca.writeUInt32BE(suma(x.d), p + 4); ca.writeUInt32BE(q, p + 8); ca.writeUInt32BE(x.d.length, p + 12); const r = (4 - (x.d.length % 4)) % 4; x.en = q; out.push(x.d, Buffer.alloc(r)); q += x.d.length + r; });
  const f = Buffer.concat(out); f.writeUInt32BE((0xb1b0afba - suma(f)) >>> 0, ts.find((x) => x.tag === 'head').en + 8); return f;
}
const LISTA = JSON.parse(await readFile(path.join(import.meta.dirname, '../src/motor/letras.json'), 'utf8'));
/** Para cada letra y estilo: `web` es su nombre en vendor/fuentes; `ofi`, el del motor de ofimática. */
export async function letrasDeOficina(nm) {
  const out = []; for (const [id, L] of Object.entries(LISTA)) {
    const base = path.join(nm, '@expo-google-fonts', L.p), todos = (await readdir(base, { recursive: true })).filter((x) => x.endsWith('.ttf')), lee = async (e) => { const f = todos.find((x) => x.endsWith(`_${e}.ttf`)); if (!f) throw new Error(`Falta ${L.p} ${e}`); return readFile(path.join(base, f)); };
    for (const s of ['R', 'B', 'I', 'BI']) if (new RegExp(s === 'BI' ? '^RBI$' : s).test(L.e ?? 'RBI')) { const b = await lee(PESO[s]), d = L.como ? retoca(b, L, s) : b; out.push({ web: `${id}-${s}.ttf`, ofi: `Plego-${id}-${s}.ttf`, d }); }
    for (const e of L.mas ?? []) out.push({ ofi: `Plego-${id}-${e}.ttf`, d: await lee(e) });
  } return out;
}
/** Nombre de familia (y el largo, si lo hay) escrito dentro de un TTF u OTF. */
export function nombresDe(b) { const n = b.readUInt16BE(4), xs = []; for (let i = 0; i < n; i++) { const p = 12 + 16 * i; if (b.toString('latin1', p, p + 4) !== 'name') continue; const o = b.readUInt32BE(p + 8), c = b.readUInt16BE(o + 2), s = o + b.readUInt16BE(o + 4); for (let j = 0; j < c; j++) { const q = o + 6 + 12 * j; if (b.readUInt16BE(q) === 3 && [1, 16].includes(b.readUInt16BE(q + 6))) { const a = s + b.readUInt16BE(q + 10); xs.push(Buffer.from(b.subarray(a, a + b.readUInt16BE(q + 8))).swap16().toString('utf16le')); } } } return xs; }
/** Reglas para que el motor de ofimática sepa por cuál cambiar cada letra que no tiene. */
export function reglas(instaladas) {
  const de = [], e = (s) => s.replace(/&/g, '&amp;'), rg = (a, b) => de.push(`<match target="pattern"><test name="family" compare="eq" ignore-blanks="true"><string>${e(a)}</string></test><edit name="family" mode="assign" binding="same"><string>${e(b)}</string></edit></match>`);
  const MAS = ['Thin', 'ExtraLight', 'Light', 'Book', 'Medium', 'SemiBold', 'Semibold', 'Semilight', 'Demi', 'ExtraBold', 'Black', 'Heavy', 'Condensed'];
  for (const L of Object.values(LISTA)) { const real = L.como ?? L.de[0].replace(/\b\w/g, (c) => c.toUpperCase()).replace(/^Dm /, 'DM '); for (const x of L.de) { if (x !== real.toLowerCase()) rg(x, real); for (const m of MAS) if (!(L.mas ?? []).some((q) => q.slice(3) === m && x === L.de[0]) && !L.de.includes(`${x} ${m.toLowerCase()}`)) rg(`${x} ${m}`, /semi|demi|bold|black|heavy/i.test(m) && !/light/i.test(m) && L.mas?.includes('600SemiBold') ? `${real} SemiBold` : real); } }
  for (const [a, b] of [['Calibri Light', 'Carlito'], ['Candara', 'Carlito'], ['Corbel', 'Carlito'], ['Constantia', 'Caladea'], ['Helvetica Neue', 'Liberation Sans'], ['Helvetica Light', 'Liberation Sans'], ['Verdana', 'DejaVu Sans'], ['Tahoma', 'DejaVu Sans Condensed'], ['Consolas', 'Liberation Mono'], ['Lucida Sans', 'DejaVu Sans'], ['Arial Nova', 'Liberation Sans'], ['Univers', 'Liberation Sans'], ['Arial Black', 'DejaVu Sans']]) rg(a, b);
  // Lo que nadie conoce sale sin remates, que es lo que casi siempre se esperaba
  const si = new Set([...instaladas, ...de.map((r) => /<string>([^<]*)/.exec(r)[1]), 'Times New Roman', 'Times', 'Arial', 'Helvetica', 'Courier New', 'Courier', 'Calibri', 'Cambria', 'Cambria Math', 'Symbol', 'Wingdings', 'Wingdings 2', 'Wingdings 3', 'Webdings', 'Zapf Dingbats', 'Marlett', 'MT Extra', 'StarSymbol', 'OpenSymbol', 'serif', 'sans-serif', 'monospace', 'sans', 'mono', 'system-ui', 'cursive', 'fantasy', 'emoji', 'math'].map((x) => x.toLowerCase()));
  de.push(`<match target="pattern">${[...si].map((x) => `<test qual="first" name="family" compare="not_eq" ignore-blanks="true"><string>${e(x)}</string></test>`).join('')}<edit name="family" mode="assign" binding="same"><string>Open Sans</string></edit></match>`);
  return `<?xml version="1.0"?>\n<!DOCTYPE fontconfig SYSTEM "fonts.dtd">\n<fontconfig>\n${de.join('\n')}\n</fontconfig>\n`;
}
