// Lector de flujos de contenido PDF: produce operadores con sus operandos y su posición en bytes.
export type Operando = number | string | boolean | null | Nombre | Cadena | Operando[] | { [k: string]: Operando };
export class Nombre { constructor(public n: string) {} }
export class Cadena { constructor(public b: Uint8Array, public hex: boolean) {} }
export interface Instruccion { op: string; args: Operando[]; ini: number; fin: number; imagen?: Uint8Array }

const BL = new Uint8Array(256), DE = new Uint8Array(256);
for (const c of [0, 9, 10, 12, 13, 32]) BL[c] = 1;
for (const c of '()<>[]{}/%') DE[c.charCodeAt(0)] = 1;
const hx = (c: number) => (c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1);

export function* leerFlujo(b: Uint8Array): Generator<Instruccion> {
  let i = 0; const n = b.length; let args: Operando[] = [], ini = -1;
  const salta = () => { for (;;) { while (i < n && BL[b[i]]) i++; if (b[i] === 37) { while (i < n && b[i] !== 10 && b[i] !== 13) i++; } else return; } };
  const palabra = () => { const a = i; while (i < n && !BL[b[i]] && !DE[b[i]]) i++; let s = ''; for (let k = a; k < i; k++) s += String.fromCharCode(b[k]); return s; };
  const valor = (): { v?: Operando; op?: string; cierra?: string } => {
    salta(); if (i >= n) return { cierra: 'fin' };
    const c = b[i];
    if (c === 47) { i++; const s = palabra(); return { v: new Nombre(s.replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))) }; }
    if (c === 40) {
      i++; const o: number[] = []; let p = 1;
      while (i < n) {
        let x = b[i++];
        if (x === 92) {
          x = b[i++];
          if (x === 110) o.push(10); else if (x === 114) o.push(13); else if (x === 116) o.push(9); else if (x === 98) o.push(8); else if (x === 102) o.push(12);
          else if (x >= 48 && x <= 55) { let v = x - 48; for (let k = 0; k < 2 && b[i] >= 48 && b[i] <= 55; k++) v = v * 8 + b[i++] - 48; o.push(v & 255); }
          else if (x === 13) { if (b[i] === 10) i++; } else if (x !== 10) o.push(x);
        } else if (x === 40) { p++; o.push(x); } else if (x === 41) { if (!--p) break; o.push(x); } else o.push(x);
      }
      return { v: new Cadena(Uint8Array.from(o), false) };
    }
    if (c === 60 && b[i + 1] === 60) {
      i += 2; const d: { [k: string]: Operando } = {};
      for (;;) { const k = valor(); if (k.cierra) break; const w = valor(); if (w.cierra) break; if (k.v instanceof Nombre) d[k.v.n] = w.v as Operando; }
      return { v: d };
    }
    if (c === 60) { i++; const o: number[] = []; let h = -1; while (i < n && b[i] !== 62) { const v = hx(b[i++]); if (v < 0) continue; if (h < 0) h = v; else { o.push(h * 16 + v); h = -1; } } i++; if (h >= 0) o.push(h * 16); return { v: new Cadena(Uint8Array.from(o), true) }; }
    if (c === 62 && b[i + 1] === 62) { i += 2; return { cierra: '>>' }; }
    if (c === 91) { i++; const a: Operando[] = []; for (;;) { const x = valor(); if (x.cierra) break; if (x.op !== undefined) continue; a.push(x.v as Operando); } return { v: a }; }
    if (c === 93) { i++; return { cierra: ']' }; }
    if (DE[c]) { i++; return { v: null }; }
    const s = palabra(); if (!s) { i++; return { v: null }; }
    if (/^[+-]?[\d.]/.test(s) || /^-+[\d.]/.test(s)) { const v = parseFloat(s.replace(/^-+/, '-')); return { v: Number.isFinite(v) ? v : 0 }; }
    if (s === 'true') return { v: true }; if (s === 'false') return { v: false }; if (s === 'null') return { v: null };
    return { op: s };
  };
  for (;;) {
    salta(); if (i >= n) return;
    if (ini < 0) ini = i;
    const x = valor();
    if (x.cierra) { if (x.cierra === 'fin') return; continue; }
    if (x.op === undefined) { args.push(x.v as Operando); continue; }
    if (x.op === 'BI') {
      const d: { [k: string]: Operando } = {};
      for (;;) { const k = valor(); if (k.op === 'ID' || k.cierra === 'fin') break; const w = valor(); if (k.v instanceof Nombre && w.v !== undefined) d[k.v.n] = w.v; }
      i++; const a = i;
      for (; i < n; i++) if (b[i] === 69 && b[i + 1] === 73 && BL[b[i - 1]] && (i + 2 >= n || BL[b[i + 2]])) {
        // Lo que sigue a EI debe parecer texto de operadores, no datos de imagen
        let ok = true; for (let k = i + 3; k < Math.min(n, i + 13); k++) if (b[k] > 127 || (b[k] < 32 && !BL[b[k]])) { ok = false; break; }
        if (ok) break;
      }
      const dat = b.subarray(a, Math.max(a, i - 1)); i += 2;
      yield { op: 'BI', args: [d], ini, fin: i, imagen: dat }; args = []; ini = -1; continue;
    }
    yield { op: x.op, args, ini, fin: i }; args = []; ini = -1;
  }
}

const LAT = (s: string) => { const o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; };
export const fmt = (v: number) => (Number.isInteger(v) ? `${v}` : v.toFixed(4).replace(/\.?0+$/, ''));
export function escribirOperando(o: Operando): string {
  if (typeof o === 'number') return fmt(o);
  if (o === null) return 'null';
  if (typeof o === 'boolean') return String(o);
  if (o instanceof Nombre) return '/' + o.n.replace(/[^!-~]|[#()<>[\]{}/%]/g, (c) => '#' + c.charCodeAt(0).toString(16).padStart(2, '0'));
  if (o instanceof Cadena) return '<' + Array.from(o.b, (x) => x.toString(16).padStart(2, '0')).join('') + '>';
  if (Array.isArray(o)) return '[' + o.map(escribirOperando).join(' ') + ']';
  if (typeof o === 'object') return '<<' + Object.entries(o).map(([k, v]) => `/${k} ${escribirOperando(v)}`).join(' ') + '>>';
  return String(o);
}
/** Junta trozos (texto latin1 o bytes) en un solo flujo. */
export function juntar(xs: (string | Uint8Array)[]) {
  const p = xs.map((x) => (typeof x === 'string' ? LAT(x) : x)); const o = new Uint8Array(p.reduce((a, x) => a + x.length, 0)); let k = 0;
  for (const x of p) { o.set(x, k); k += x.length; }
  return o;
}
