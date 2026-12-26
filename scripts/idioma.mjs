// Una sola web, escrita en español, y varios idiomas: al compilar, cada texto del código se cambia por su traducción.
// Los diccionarios están en idiomas/<idioma>/*.json: { "texto en español": "traducción" }. `archivo.tsx|texto` manda sobre `texto`.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { parseSync } from 'rolldown/utils';
export const RAIZ = path.resolve(import.meta.dirname, '..');
const TIPOS = new Set(['TSTypeAnnotation', 'TSTypeParameterInstantiation', 'TSTypeParameterDeclaration', 'TSInterfaceDeclaration', 'TSTypeAliasDeclaration', 'ImportDeclaration', 'ExportAllDeclaration', 'TSEnumDeclaration']);
const DICE = new Set(['t', 'd', 'aria-label', 'title', 'alt', 'placeholder', 'rotulo', 'ayuda', 'titulo', 'nota', 'texto', 'text', 'dice', 'marcador', 'cab', 'pie', 'etiqueta', 'nombre']);
const sola = (k) => /^\p{Ll}+$/u.test(k);
/** Cada trozo de texto del archivo: dónde está, su clave y cómo volver a escribirlo. */
export function textos(archivo, codigo) {
  const { program, errors } = parseSync(archivo, codigo); if (errors.length) throw new Error(`${archivo}: ${errors[0].message}`); const r = [];
  // `habla`: (en `t: 'texto'` puede ser un rótulo o una orden interna: vale 'prop' y la palabra suelta no se toca)
  //  el trozo acaba a la vista (texto de una etiqueta, de un rótulo, de un plural…). Una palabra suelta en minúscula solo se traduce ahí.
  const baja = (n, padre, campo, habla) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { for (const x of n) baja(x, padre, campo, habla); return; } if (!n.type) return;
    if (TIPOS.has(n.type)) return; if (n.type === 'TSAsExpression' || n.type === 'TSSatisfiesExpression' || n.type === 'TSNonNullExpression' || n.type === 'ParenthesizedExpression') return baja(n.expression, n, 'expression', habla);
    if (n.type === 'Literal') { if (typeof n.value === 'string' && n.value) r.push({ a: n.start, z: n.end, k: n.value, q: padre?.type === 'JSXAttribute' ? 'attr' : 'lit', campo, padre, habla }); return; }
    if (n.type === 'JSXText') { const t = n.value.replace(/\s+/g, ' ').trim(); if (t) r.push({ a: n.start, z: n.end, k: t, q: 'jsx', crudo: codigo.slice(n.start, n.end), habla: true }); return; }
    if (n.type === 'TemplateLiteral') { const k = n.quasis.map((q, i) => (i ? `{${i - 1}}` : '') + q.value.cooked).join(''), h = habla ?? (/\p{L} |[ ,.]\p{L}/u.test(k) && !/[<;=]/.test(k)); r.push({ a: n.start, z: n.end, k, q: 'tpl', ex: n.expressions.map((e) => [e.start, e.end]), padre, habla: h }); for (const e of n.expressions) baja(e, n, 'expressions', !!h); return; }
    if (n.type === 'TaggedTemplateExpression') return;
    if (n.type === 'JSXAttribute') { const m = n.name.name; return baja(n.value, n, 'value', DICE.has(m) ? true : false); }
    if (n.type === 'JSXExpressionContainer') return baja(n.expression, n, 'expression', padre?.type === 'JSXAttribute' ? habla : true);
    if (n.type === 'ConditionalExpression') { baja(n.test, n, 'test', false); baja(n.consequent, n, 'consequent', habla); return baja(n.alternate, n, 'alternate', habla); }
    if (n.type === 'LogicalExpression') { baja(n.left, n, 'left', n.operator === '&&' ? false : habla); return baja(n.right, n, 'right', habla); }
    if (n.type === 'BinaryExpression') { const h = n.operator === '+' ? habla : false; baja(n.left, n, 'left', h); return baja(n.right, n, 'right', h); }
    if (n.type === 'CallExpression') { baja(n.callee, n, 'callee', false); const h = n.callee.name === 'plural' || n.callee.name === 'avisar' ? true : false; return baja(n.arguments, n, 'arguments', h); }
    const sigue = n.type === 'JSXElement' || n.type === 'JSXFragment' || n.type === 'JSXOpeningElement' || n.type === 'ArrayExpression' ? habla : undefined;
    for (const c in n) if (c !== 'type' && c !== 'start' && c !== 'end' && c !== 'typeAnnotation' && c !== 'returnType' && c !== 'typeArguments' && c !== 'typeParameters' && c !== 'source') baja(n[c], n, c, n.type === 'Property' && c === 'value' && DICE.has(n.key.name) ? 'prop' : sigue);
  }; baja(program); return r;
}
/** Los que hay y dónde vive cada uno. */
export const IDIOMAS = { es: { nombre: 'Español', local: 'es_ES', base: '' }, en: { nombre: 'English', local: 'en_US', base: 'en/' } };
const RUTA = /^\/?(docs|img|audio|video|crear|guias)\/[\w-]+$/;
/** Direcciones en español → en ese idioma, sin la barra. */
export const rutas = (len) => { const o = {}; for (const [k, v] of diccionario(len)) if (/^\/[a-z-]+(\/[\w-]+)?$/.test(k)) o[k.slice(1)] = v.slice(1); return o; };
export function diccionario(len) { const d = new Map(), dir = path.join(RAIZ, 'idiomas', len); if (existsSync(dir)) for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) for (const [k, v] of Object.entries(JSON.parse(readFileSync(path.join(dir, f), 'utf8')))) d.set(k, v); for (const [k, v] of [...d]) if (RUTA.test(k) && k[0] !== '/') d.set('/' + k, '/' + v); return d; }
const plantilla = (s) => s.replace(/[\\`]|\$\{/g, (c) => '\\' + c), jsx = (s) => (/[{}<>]/.test(s) ? `{${JSON.stringify(s)}}` : s);
export function traduce(archivo, codigo, dic) {
  const rel = path.basename(archivo), xs = textos(archivo, codigo), usa = (x) => (x.k === '%' ? undefined : (x.padre?.type === 'BinaryExpression' && x.padre.operator !== '+' ? undefined : dic.get(`${rel}|${x.k}`)) ?? (sola(x.k) && x.habla !== true ? undefined : dic.get(x.k)));
  const rango = (a, z) => { let o = '', i = a; for (const x of xs) { if (x.a < i || x.z > z || x.a < a) continue; const v = usa(x); let t; if (x.q === 'tpl') { const ex = x.ex.map(([p, q]) => rango(p, q)); if (v === undefined) { t = ''; let j = x.a; x.ex.forEach(([p, q], n) => { t += codigo.slice(j, p) + ex[n]; j = q; }); t += codigo.slice(j, x.z); } else t = '`' + v.split(/\{(\d+)\}/).map((s, n) => (n % 2 ? '${' + ex[+s] + '}' : plantilla(s))).join('') + '`'; } else if (v === undefined) t = codigo.slice(x.a, x.z); else if (x.q === 'jsx') { const m = /^(\s*)[\s\S]*?(\s*)$/.exec(x.crudo); t = m[1] + jsx(v) + m[2]; } else t = x.q === 'attr' ? `{${JSON.stringify(v)}}` : x.campo === 'key' && !x.padre?.computed ? codigo.slice(x.a, x.z) : JSON.stringify(v); o += codigo.slice(i, x.a) + t; i = x.z; } return o + codigo.slice(i, z); };
  const r = rango(0, codigo.length); return dic.get('%') === 'junto' ? r.replace(/\} %(?!\d)/g, '}%') : r;
}
/** Para Vite, también en los hilos de trabajo. */
export const enIdioma = (len, raiz = '/') => { let dic; return { name: 'plego-idioma', enforce: 'pre', transformIndexHtml: { order: 'pre', handler: (h) => { const d = diccionario(len); return h.replace('lang="es"', `lang="${len}"`).replaceAll('%RAIZ%', raiz).replace(/(<noscript><p[^>]*>)([^<]*)/, (_, a, t) => a + (d.get(t) ?? t)); } }, buildStart() { dic = diccionario(len); }, resolveId(id) { if (id === 'virtual:idiomas') return '\0' + id; }, load(id) { if (id !== '\0virtual:idiomas') return; const mia = rutas(len), l = Object.keys(IDIOMAS).filter((x) => x !== len).map((x) => { const r = rutas(x), es = new Set([...Object.keys(mia), ...Object.keys(r)]); return { len: x, ...IDIOMAS[x], rutas: Object.fromEntries([...es].map((k) => [mia[k] ?? k, r[k] ?? k])) }; }); const mias = path.join(RAIZ, 'idiomas', len, 'publico/ejemplos'), suf = Object.fromEntries([...diccionario(len)].filter(([k]) => k.startsWith('nombre|')).map(([k, v]) => [k.slice(7), v])); return `export const OTROS = ${JSON.stringify(l)}, SUFIJOS = ${JSON.stringify(suf)}, MUESTRAS = ${JSON.stringify(existsSync(mias) ? readdirSync(mias) : [])};`; }, transform(c, id) { const f = id.split('?')[0]; if (!f.startsWith(path.join(RAIZ, 'src')) || !/\.tsx?$/.test(f)) return; if (len === 'es' || f.includes('/src/ayuda/')) return; dic ??= diccionario(len); return { code: traduce(f, c, dic), map: null }; } }; };
