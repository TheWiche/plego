// Datos personales que suelen taparse: se reconocen por su forma y, si la tienen, por su cifra de control.
import { hallazgo, textoDe, type Hallazgo } from './palabras';
import type { Doc } from './documento';
export type TipoDato = 'correo' | 'telefono' | 'documento' | 'cuenta' | 'tarjeta' | 'persona' | 'fecha' | 'importe' | 'web';
export const DATOS: { v: TipoDato; t: string }[] = [{ v: 'correo', t: 'Correos' }, { v: 'telefono', t: 'Teléfonos' }, { v: 'documento', t: 'DNI y documentos' }, { v: 'cuenta', t: 'IBAN y cuentas' }, { v: 'tarjeta', t: 'Tarjetas' }, { v: 'persona', t: 'Personas' }, { v: 'fecha', t: 'Fechas' }, { v: 'importe', t: 'Importes' }, { v: 'web', t: 'Direcciones web' }];
const cifras = (s: string) => s.replace(/\D/g, ''), LETRA = 'TRWAGMYFPDXBNJZSQVHLCKE';
const dni = (s: string) => { const m = /^([XYZ]?)[-\s.]?([\d.\s]{7,11})[-\s]?([A-Z])$/.exec(s.toUpperCase()); if (!m) return false; const n = cifras(m[2]); if (n.length !== (m[1] ? 7 : 8)) return false; return LETRA[+(m[1] ? 'XYZ'.indexOf(m[1]) + n : n) % 23] === m[3]; };
const cif = (s: string) => { const m = /^([ABCDEFGHJNPQRSUVW])[-\s]?(\d{7})[-\s]?([0-9A-J])$/.exec(s.toUpperCase()); if (!m) return false; let t = 0; [...m[2]].forEach((c, i) => { const n = +c * (i % 2 ? 1 : 2); t += n > 9 ? n - 9 : n; }); const k = (10 - (t % 10)) % 10; return m[3] === String(k) || m[3] === 'JABCDEFGHI'[k]; };
const iban = (s: string) => { const x = s.replace(/\s/g, '').toUpperCase(); if (x.length < 15 || x.length > 34) return false; const t = (x.slice(4) + x.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55)); let r = 0; for (const c of t) r = (r * 10 + +c) % 97; return r === 1; };
const luhn = (s: string) => { const n = cifras(s); if (n.length < 13 || n.length > 19 || /^(\d)\1+$/.test(n)) return false; let t = 0; [...n].reverse().forEach((c, i) => { let v = +c; if (i % 2) { v *= 2; if (v > 9) v -= 9; } t += v; }); return t % 10 === 0; };
const B = '(?<![\\p{L}\\p{N}])', F = '(?![\\p{L}\\p{N}])', MES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|sept?iembre|octubre|noviembre|diciembre|january|february|march|april|may|june|july|august|september|october|november|december';
interface Regla { v: TipoDato; re: RegExp; /** grupo que se tapa */ g?: number; vale?: (s: string) => boolean }
const REGLAS: Regla[] = [
  { v: 'correo', re: /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu },
  { v: 'cuenta', re: new RegExp(`${B}[A-Z]{2}\\d{2}(?:[ \\u00a0-]?[A-Z0-9]{4}){2,7}(?:[ \\u00a0-]?[A-Z0-9]{1,4})?${F}`, 'gu'), vale: iban },
  { v: 'cuenta', re: /(?:cuenta|cta|account|acct|CCC|CLABE|CBU)\b[^\d\n]{0,28}?((?:\d[ .-]?){8,23}\d)(?!\d)/giu, g: 1 },
  { v: 'tarjeta', re: /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/gu, vale: luhn },
  { v: 'documento', re: new RegExp(`${B}(?:[XYZ][-. ]?\\d{7}|\\d{2}\\.?\\d{3}\\.?\\d{3})[- ]?[A-Z]${F}`, 'gu'), vale: dni },
  { v: 'documento', re: new RegExp(`${B}[ABCDEFGHJNPQRSUVW][- ]?\\d{7}[- ]?[0-9A-J]${F}`, 'gu'), vale: cif },
  { v: 'documento', re: /(?<![\p{L}\p{N}])(?:C\. ?C\.?|c[ée]dula(?: de (?:ciudadan[ií]a|identidad|extranjer[ií]a))?|NIT|RUT|RUN|DNI|NIF|NIE|CIF|CUIT|CUIL|RFC|CURP|RUC|pasaporte|passport|SSN|documento(?: de identidad)?|identificaci[oó]n|n[úu]mero de identificaci[oó]n)\s*(?:n(?:\.?\s?[ºo°]\.?|[úu]m\.?|ro\.?|o\.)|#)?\s*:?\s*((?=(?:[^\s,;]*\d){5})[A-Z0-9][A-Z0-9.\-/]{4,22}[A-Z0-9])/giu, g: 1 },
  { v: 'telefono', re: /(?<![\p{L}\p{N}+.,-])(?:\+|00)\d{1,3}[ .-]?(?:\(?\d{1,4}\)?[ .-]?){2,5}\d{2,4}(?!\d)/gu, vale: (s) => { const n = cifras(s).length; return n >= 9 && n <= 15; } },
  { v: 'telefono', re: /(?<![\p{L}\p{N}.,/-])(?:[6789]\d{2}[ .-]?\d{3}[ .-]?\d{3}|[6789]\d{2}(?:[ .-]\d{2}){3}|[89]\d(?:[ .-]\d{3})(?:[ .-]?\d{2}){2}|3\d{2}[ .-]?\d{3}[ .-]?\d{4}|\(\d{2,4}\) ?\d{3,4}[ .-]?\d{3,4})(?![\d\p{L}]|[.,]\d)/gu },
  { v: 'telefono', re: /(?:tel[ée]fono|tel|tfno|tlf|m[óo]vil|celular|cel|fax|whatsapp|phone|mobile)\b\.?\s*(?:n\.?[ºo°])?\s*:?\s*(\(?\+?\d(?:[\d ().-]{5,18})\d)(?!\d)/giu, g: 1 },
  { v: 'persona', re: /(?<![\p{L}\p{N}])(?:D\.ª?|Dña\.?|Don|Doña|Sr\.?|Sra\.?|Srta\.?|Dr\.?|Dra\.?|Mr\.?|Mrs\.?|Ms\.?)\s+(\p{Lu}[\p{L}'’.-]+(?:[ \n]+(?:(?:de|del|la|las|los|y|e|i|da|dos|van|von)[ \n]+)*\p{Lu}[\p{L}'’-]+){0,4})/gu, g: 1 },
  { v: 'persona', re: /(?:^|\n)[ \t]*(?:nombre(?: completo| y apellidos)?|apellidos(?: y nombre)?|titular|firmado|fdo\.?|name|full name)\s*:\s*(\p{Lu}[\p{L}'’.-]+(?:[ ,]+(?:(?:de|del|la|las|los|y|da|dos|van|von) )*\p{Lu}[\p{L}'’-]+){1,5})/giu, g: 1, vale: (s) => /^\p{Lu}/u.test(s) },
  { v: 'fecha', re: new RegExp(`${B}(?:\\d{1,2}[/.-]\\d{1,2}[/.-](?:\\d{4}|\\d{2})|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}(?:\\s+de)?\\s+(?:${MES})(?:\\s+(?:de|del))?\\s+\\d{4}|(?:${MES})\\s+\\d{1,2},?\\s+\\d{4})${F}`, 'giu') },
  { v: 'importe', re: /(?<![\p{L}\p{N}.,])(?:(?:[€$£]|US\$|COP|MXN|USD|EUR)\s?-?\d[\d.,]*\d|(?:[€$£])\s?\d|-?\d[\d.,]*\s?(?:€|EUR|USD|COP|MXN|euros?|d[óo]lares|pesos)(?![\p{L}]))/giu },
  { v: 'web', re: /(?:https?:\/\/|www\.)[^\s<>"'()]+[^\s<>"'().,;:]/giu },
];
export type Hallado = Hallazgo & { de: TipoDato };
export async function datosDe(d: Doc, avisa: (l: Hallado[], f: number) => void, vivo: () => boolean): Promise<Hallado[]> {
  const o: Hallado[] = [], n = d.paginas.value; for (let p = 1; p <= n && vivo(); p++) {
    const t = await textoDe(d, p), ya: [number, number][] = []; for (const r of REGLAS) for (const m of t.t.matchAll(r.re)) { const s = r.g ? m[r.g] : m[0]; if (!s || (r.vale && !r.vale(s))) continue; const i = m.index! + (r.g ? m[0].lastIndexOf(s) : 0), f = i + s.trimEnd().length; if (ya.some(([a, z]) => i < z && f > a)) continue; ya.push([i, f]); const h = hallazgo(t, p, i, f); if (h.cajas.length) o.push({ ...h, de: r.v }); } if (p % 25 === 0 || p === n) avisa([...o], p / n);
  } return o;
}
