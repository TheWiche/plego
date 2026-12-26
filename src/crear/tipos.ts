// Un diseño es una plantilla + unos datos + los retoques hechos a mano. Las hojas se vuelven a montar con cada cambio.
/** Color de la paleta ('1' principal, '2' acento, '3' suave, 'p' papel, 't' tinta, 's' tinta suave) o #rrggbb. Admite opacidad: '1/.3'. */
export type Tinta = string;
export interface Paleta { id: string; n: string; c: Record<'1' | '2' | '3' | 'p' | 't' | 's', string> }
interface Base { id: string; x: number; y: number; w: number; h: number; /** giro en grados */ r?: number; o?: number; /** adorno de fondo: no se coge al tocar */ fijo?: boolean; /** dato del formulario del que sale */ campo?: string; /** no sale en la lista de bloqueos */ extra?: boolean; /** candado puesto a mano */ sujeto?: boolean; /** orden cambiado a mano */ z?: number }
export interface PTexto extends Base { k: 't'; t: string; /** letra: 'a' títulos, 'b' texto o una familia */ l: string; n?: boolean; i?: boolean; s: number; c: Tinta; al?: 'i' | 'c' | 'd'; v?: 'a' | 'm' | 'b'; /** interlineado */ int?: number; /** separación en em */ esp?: number; may?: boolean; /** hasta dónde puede encoger */ min?: number; fc?: Tinta }
export interface Encuadre { x: number; y: number; z: number }
export type Marco = 'rect' | 'circulo' | 'arco' | 'mancha' | 'flor' | 'hoja' | 'hex' | 'papel';
export interface PFoto extends Base { k: 'f'; foto: string | null; enc?: Encuadre; marco?: Marco; rad?: number; filtro?: 'gris' | 'duo' | 'calida' | 'fria'; bc?: Tinta; bg?: number; entera?: boolean }
export interface PForma extends Base { k: 's'; /** 'rect', 'elipse' o un trazado M L C Z en una caja vb */ d: string; vb?: [number, number]; c?: Tinta | null; gr?: [Tinta, Tinta, number]; bc?: Tinta; bg?: number; rad?: number; raya?: number[] }
export interface PQr extends Base { k: 'q'; t: string; c: Tinta }
export type Pieza = PTexto | PFoto | PForma | PQr;
export interface Hoja { fondo: Tinta; gr?: [Tinta, Tinta, number]; ps: Pieza[]; /** medida propia (reverso, hojas de otro tamaño) */ nota?: string; /** índice en la lista de diapositivas */ de?: number }
export interface Estilo { pal: string; /** colores tocados a mano */ col?: Partial<Paleta['c']>; par: string; /** letras tocadas a mano */ a?: string; b?: string }
export type Tipo = 'cv' | 'factura' | 'tarjeta' | 'presentacion' | 'invitacion' | 'cartel' | 'certificado' | 'menu' | 'publicacion' | 'historia' | 'libre';
export type Datos = Record<string, any>;
/** Retoque de una pieza de la plantilla. La posición va en diferencias, para que siga a su sitio cuando el diseño se recoloca. */
export type Cambio = { [k in keyof PTexto | keyof PFoto | keyof PForma]?: any } & { dx?: number; dy?: number; fuera?: boolean };
export interface Diseno { v: 1; id: string; tipo: Tipo; nombre: string; plantilla: string; medida: string; w: number; h: number; datos: Datos; estilo: Estilo; /** por plantilla: pieza → cambios */ cambios: Record<string, Record<string, Cambio>>; extras: (Pieza & { hoja: number })[]; fondos?: Record<number, { fondo: Tinta; gr?: [Tinta, Tinta, number] }>; t: number }
export interface Ctx { w: number; h: number; /** datos ya completados con la muestra */ d: Datos; e: Estilo }
export interface Plantilla { id: string; n: string; tipo: Tipo; pal: string; par: string; /** medidas que mejor le sientan; la primera es la suya */ medida?: string; muestra?: Datos; hace: (c: Ctx) => Hoja[] }
export interface Medida { id: string; n: string; w: number; h: number; /** 'pt' se imprime; 'px' es para pantalla */ u: 'pt' | 'px'; nota?: string }
