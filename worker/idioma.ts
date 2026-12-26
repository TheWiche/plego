// Lo que dice el servidor, en el idioma de la web que lo llama (/en/api/… → inglés).
const EN: Record<string, string> = {
  'Esa dirección ya es un PDF. Descárgalo y ábrelo en Plego.': 'That address is already a PDF. Download it and open it in Plego.',
  'Esa dirección no lleva a una página web.': "That address doesn't lead to a web page.",
  'Esa página no deja entrar sin permiso. Guárdala desde tu navegador y suelta aquí el archivo.': 'That page needs permission to open. Save it from your browser and drop the file here.',
  'Esa página no existe.': "That page doesn't exist.", 'La página tarda demasiado en responder.': 'The page is taking too long to respond.',
  'Demasiadas peticiones seguidas. Espera un minuto.': 'Too many requests in a row. Wait a minute.', 'El motor de escucha no responde ahora mismo.': "The listening engine isn't responding right now.",
  'Esa dirección no es pública y no se puede abrir.': "That address isn't public and can't be opened.", 'Esa dirección usa un puerto que no se puede abrir.': "That address uses a port that can't be opened.",
  'Esa página pesa demasiado.': 'That page is too heavy.', 'Ese idioma no responde ahora mismo.': "That language isn't responding right now.", 'La dirección no es válida.': "The address isn't valid.",
  'La lista de idiomas no responde ahora mismo.': "The language list isn't responding right now.", 'La página redirige demasiadas veces.': 'The page redirects too many times.', 'No se ha podido llegar a esa página.': "That page couldn't be reached.",
  'No existe.': "It doesn't exist.", 'No hay texto suficiente.': "There isn't enough text.", 'Solo se pueden abrir direcciones http y https.': 'Only http and https addresses can be opened.', 'Tipo de archivo no permitido.': 'File type not allowed.',
  'El documento es demasiado grande para enviarlo. El límite son 24 MB.': 'The document is too big to send. The limit is 24 MB.', 'El documento firmado es demasiado grande.': 'The signed document is too big.', 'El enlace está incompleto.': 'The link is incomplete.',
  'El servidor no ha podido hacerlo. Prueba otra vez.': "The server couldn't do it. Try again.", 'Ese sobre ya existe.': 'That envelope already exists.', 'Este documento ya se firmó.': 'This document has already been signed.',
  'Este enlace ha caducado o ya no existe.': 'This link has expired or no longer exists.', 'Falta la conexión.': 'The connection is missing.', 'Faltan datos.': 'Some data is missing.', 'No permitido.': 'Not allowed.', 'Ya no está disponible.': "It's no longer available.",
};
const TODOS: Record<string, Record<string, string>> = { en: EN };
/** Separa el idioma de la dirección: «/en/api/estado» → ['en', '/api/estado']. */
export function idiomaDe(ruta: string): [string, string] { const m = /^\/([a-z]{2})(\/api\/.*)$/.exec(ruta); return m && TODOS[m[1]] ? [m[1], m[2]] : ['es', ruta]; }
export async function enSuIdioma(r: Response, l: string): Promise<Response> { if (l === 'es' || r.ok || r.webSocket || !/json/.test(r.headers.get('content-type') ?? '')) return r; const j = (await r.json()) as { error?: string }; return Response.json({ ...j, error: TODOS[l][j.error ?? ''] ?? j.error }, { status: r.status, headers: r.headers }); }
