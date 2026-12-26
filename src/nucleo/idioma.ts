import { SUFIJOS } from 'virtual:idiomas';
// Idioma en el que se compiló esta copia. El código está en español; las demás se hacen con los diccionarios de idiomas/.
export const LENG: string = import.meta.env.VITE_LENG ?? 'es';
/** Para números, fechas y nombres. */
export const LOCAL = ({ en: 'en-US', pt: 'pt-BR' } as Record<string, string>)[LENG] ?? LENG;
/** Moneda con la que empiezan los diseños. */
export const MONEDA = ({ en: 'USD', pt: 'BRL' } as Record<string, string>)[LENG] ?? 'EUR';
/** Raíz de lo que comparten todos los idiomas: motores, letras, muestras y servidor. */
export const RAIZ: string = import.meta.env.VITE_RAIZ ?? import.meta.env.BASE_URL;
/** Nombre de un idioma dentro de una frase: en inglés va con mayúscula. */
export const enFrase = (t: string) => (LENG === 'en' ? t : t.toLowerCase());
/** Lo que Plego añade al nombre de un archivo: «foto-girada». */
export const enNombre = (s: string) => SUFIJOS[s] ?? s;
/** Decimales con coma o con punto. */
export const decimal = (s: string) => (LENG === 'en' ? s : s.replace('.', ','));
