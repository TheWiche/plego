/** Ayuda de una herramienta: título y descripción para los buscadores y preguntas frecuentes. */
export interface Ayuda { t: string; d: string; q: [pregunta: string, respuesta: string][] }
export type Ayudas = Record<string, Ayuda>;
/** Una tarea concreta explicada paso a paso, con la herramienta que la hace. */
export interface Guia { id: string; slug: string; h: string; t: string; d: string; r: string; pasos: string[]; x: [titulo: string, texto: string][]; ver: string[] }
