// Qué letra libre ocupa el sitio de cada una que piden los documentos.
import datos from './letras.json';
const BASE = { sans: 'arimo', serif: 'tinos', mono: 'cousine', carlito: 'carlito', caladea: 'caladea', caveat: 'caveat', dancing: 'dancing-script', sacramento: 'sacramento', apple: 'homemade-apple', anton: 'anton', bangers: 'bangers' } as const;
export type Familia = keyof typeof BASE | keyof typeof datos;
interface Letra { de: string[]; /** cuánto sube y baja el renglón, en proporción al tamaño */ alto: number[]; /** estilos que tiene */ e?: string }
export const LETRAS = datos as unknown as Record<string, Letra>;
const UNA = new Set<string>(['caveat', 'dancing', 'sacramento', 'apple', 'anton', 'bangers']);
/** Archivo del estilo pedido, o del más parecido que exista. */
export function archivoDe(f: Familia, b = false, i = false): string { const L = LETRAS[f], e = UNA.has(f) ? 'R' : L?.e ?? 'RBI'; return `${L ? f : BASE[f as keyof typeof BASE]}-${(b && e.includes('B') ? 'B' : '') + (i && e.includes('I') ? 'I' : '') || 'R'}`; }
const POR = new Map<string, Familia>(Object.entries(LETRAS).flatMap(([k, L]) => L.de.map((n) => [n, k as Familia] as const)));
const GRUESO = /[ -]?\b(thin|extra ?light|semi ?light|light|book|medium|demi|semi ?bold|demi ?bold|extra ?bold|ultra ?bold|bold|black|heavy|condensed|regular)$/;
/** «Montserrat SemiBold» → montserrat */
export function letraDe(n: string): Familia | undefined { let x = n.toLowerCase().trim(); for (let k = 0; k < 3; k++) { const y = POR.get(x); if (y) return y; const z = x.replace(GRUESO, ''); if (z === x) return; x = z; } }
/** El grosor que va dentro del nombre de la letra. */
export const gruesa = (n?: string) => !!n && /\b(semi ?bold|demi|demi ?bold|extra ?bold|ultra ?bold|bold|black|heavy)$/i.test(n);
