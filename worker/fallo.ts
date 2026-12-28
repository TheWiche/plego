/** Error con texto pensado para la persona y su código HTTP. */
export class Fallo extends Error { constructor(m: string, public codigo = 400) { super(m); } }
