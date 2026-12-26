// Mira un documento y propone lo que le vendría bien, con el motivo.
import { abrir, bytes, pdfDe, type Doc } from './documento';
import { motor } from '../motor/cliente';
import { peso, plural } from './util';
import { extension, tipoDe, type Producto } from '../herramientas/catalogo';

export interface Consejo { id: string; por: string }
export interface Ficha { doc: Doc; /** varias fotos a la vez */ docs?: Doc[]; datos: string[]; consejos: Consejo[] }

const RARAS = /^(heic|heif|tiff?|psd|bmp|avif|jfif|cr[23]|nef|arw|sr2|srw|dng|orf|rw2|pef|raf|raw)$/;
/** Lo que salta a la vista de una foto: medidas, peso, formato y datos escondidos. */
async function miraFoto(doc: Doc): Promise<Ficha> {
  const c: Consejo[] = [], e = extension(doc.nombre), datos = [e.toUpperCase().replace('JPEG', 'JPG'), peso(doc.peso)]; let w = 0, h = 0, alfa = false;
  try { const { aMapa } = await import('./fotos'), m = await aMapa(doc.datos, doc.nombre); w = m.width; h = m.height; const k = document.createElement('canvas'); k.width = k.height = 24; const x = k.getContext('2d', { willReadFrequently: true })!; x.drawImage(m, 0, 0, 24, 24); alfa = x.getImageData(0, 0, 24, 24).data.some((v, i) => i % 4 === 3 && v < 250); m.close(); datos.unshift(`${w} × ${h}`); } catch { /* se verá al abrirla */ }
  const { datosFoto } = await import('../imagen/exif'), x = await datosFoto(doc.datos).catch(() => null); if (x?.lugar) datos.push('con ubicación');
  if (RARAS.test(e)) c.push({ id: 'i-a-jpg', por: `Los ${e.toUpperCase()} no se abren en todas partes; un JPG, sí` }); if (doc.peso > 6e5) c.push({ id: 'i-comprimir', por: `Pesa ${peso(doc.peso)}: puede quedarse en bastante menos` });
  if (w && Math.max(w, h) < 1100 && e !== 'svg') c.push({ id: 'i-ampliar', por: 'Es pequeña: hazla más grande sin que se vea borrosa' }); if (Math.max(w, h) > 2600) c.push({ id: 'i-redimensionar', por: `Mide ${w} píxeles de ancho, más de lo que cabe en una pantalla` });
  const mas: Consejo[] = [...(alfa ? [] : [{ id: 'i-fondo', por: 'Deja solo la figura, con fondo transparente' }]), { id: 'i-editor', por: 'Luz, filtros, textos y pegatinas' }, { id: 'i-caras', por: x?.lugar ? 'Tapa caras y borra la ubicación que lleva dentro' : 'Tapa caras o matrículas antes de publicarla' }, { id: 'i-recortar', por: 'Quédate con la parte que importa' }, { id: 'jpg-a-pdf', por: 'Pásala a PDF con el tamaño de página que quieras' }];
  for (const m of mas) if (c.length < 5) c.push(m); return { doc, datos, consejos: c };
}
export async function miraFotos(docs: Doc[]): Promise<Ficha> {
  const t = docs.reduce((a, d) => a + d.peso, 0), raras = docs.filter((d) => RARAS.test(extension(d.nombre))).length;
  return { doc: docs[0], docs, datos: [peso(t)], consejos: [...(raras ? [{ id: 'i-a-jpg', por: `Hay ${plural(raras, 'foto')} en un formato que no se abre en todas partes` }] : []), { id: 'i-comprimir', por: `Pesan ${peso(t)} entre todas` }, { id: 'i-redimensionar', por: 'Todas a la misma medida' }, { id: 'i-marca', por: 'Fírmalas de una vez' }, { id: 'i-desde-jpg', por: 'Júntalas en un GIF animado' }, { id: 'jpg-a-pdf', por: 'Ponlas en un solo PDF' }].slice(0, 5) };
}
/** De un audio: cuánto dura, en qué formato viene y, si es corto, lo alto que suena. */
async function miraSonido(doc: Doc): Promise<Ficha> {
  const { infoYa, minutos, ondaLista } = await import('../sonido/sonido'), i = infoYa(doc)!, c: Consejo[] = [], e = extension(doc.nombre), datos = [minutos(i.dur), e.toUpperCase(), peso(doc.peso)], pesa = doc.tipo === 'audio' && doc.peso > 2e7 && (i.kbps ?? 999) > 140;
  if (doc.tipo === 'video') c.push({ id: 'a-video', por: 'Quédate solo con el sonido' }); else if (!/^(mp3|m4a)$/.test(e)) c.push({ id: 'a-convertir', por: `Los ${e.toUpperCase()} no suenan en todas partes; un MP3, sí` });
  if (pesa) c.push({ id: 'a-comprimir', por: `Pesa ${peso(doc.peso)}: puede quedarse en bastante menos` }); if (i.dur < 900) { const o = await ondaLista(doc).catch(() => null); if (o && o.lufs > -60 && o.lufs < -21) c.push({ id: 'a-volumen', por: 'Suena flojo: súbelo sin que se rompa' }); }
  const mas: Consejo[] = [{ id: 'a-cortar', por: 'Quédate con el trozo que quieres' }, { id: 'a-texto', por: 'Si hay alguien hablando, léelo en vez de oírlo' }, { id: 'a-ruido', por: 'Quita el zumbido y el ruido de la calle' }, { id: 'a-silencios', por: 'Pliega las pausas y ahorra tiempo' }, { id: 'a-tono', por: 'Haz un tono para tu móvil' }];
  for (const m of mas) if (c.length < 5) c.push(m); return { doc, datos, consejos: c };
}
/** De un vídeo: medidas, duración y lo que pide a gritos. */
async function miraVideo(doc: Doc): Promise<Ficha> {
  const { infoV, tieneSonido } = await import('../video/video'), { minutos } = await import('../sonido/sonido'), i = infoV(doc), e = extension(doc.nombre), son = tieneSonido(doc), c: Consejo[] = [], datos = [minutos(i.dur), `${i.w} × ${i.h}`, peso(doc.peso)];
  if (doc.peso > 1.6e7) c.push({ id: 'v-comprimir', por: `Pesa ${peso(doc.peso)}: hazlo caber en un chat o un correo` }); if (i.f !== 'mp4' || i.codec !== 'avc') c.push({ id: 'v-convertir', por: `Los ${e.toUpperCase()} no se abren en todas partes; un MP4, sí` }); if (i.dur < 12) c.push({ id: 'v-gif', por: 'Es cortito: queda bien en bucle' });
  const mas: Consejo[] = [{ id: 'v-cortar', por: 'Quédate con los trozos buenos' }, ...(son ? [{ id: 'a-video', por: 'Quédate solo con su sonido' }] : []), ...(i.w > i.h ? [{ id: 'v-encuadre', por: 'Hazlo vertical para las redes' }] : []), ...(son ? [{ id: 'v-subtitulos', por: 'Si hay alguien hablando, ponle subtítulos' }, { id: 'v-sonido', por: 'Quítale el sonido o ponle música' }] : [{ id: 'v-sonido', por: 'No tiene sonido: ponle música' }]), { id: 'v-fotogramas', por: 'Saca una foto del mejor momento' }];
  for (const m of mas) if (c.length < 5) c.push(m); return { doc, datos, consejos: c };
}
export async function mira(f: File, p: Producto = 'docs'): Promise<Ficha> {
  if (p !== 'audio' && tipoDe(f.name, f.type) === 'video') try { return await miraVideo(await abrir(f, f.name, { video: true })); } catch (e) { if (p === 'video') throw e; /* no se ve, pero igual se oye */ }
  const doc = await abrir(f, f.name, { conBloqueo: true }), c: Consejo[] = [], datos = [peso(doc.peso)];
  if (doc.tipo === 'audio' || doc.tipo === 'video') return miraSonido(doc);
  if (doc.tipo === 'imagen' && p === 'img') return miraFoto(doc);
  if (doc.tipo === 'imagen') return { doc, datos, consejos: [{ id: 'jpg-a-pdf', por: 'Pásala a PDF con el tamaño de página que quieras' }, { id: 'escanear', por: 'Endereza y limpia si es la foto de un papel' }, { id: 'ocr', por: 'Copia el texto que aparece en ella' }, { id: 'i-editor', por: 'Retócala: luz, filtros, textos y pegatinas' }] };
  if (doc.tipo === 'word') return { doc, datos, consejos: [{ id: 'word-a-pdf', por: 'Para enviarlo sin que se mueva nada' }, { id: 'resumir', por: 'Saca lo importante en un minuto' }] };
  if (doc.tipo === 'excel') return { doc, datos, consejos: [{ id: 'excel-a-pdf', por: 'Para imprimirlo o enviarlo con las columnas en su sitio' }] };
  if (doc.tipo === 'powerpoint') return { doc, datos, consejos: [{ id: 'powerpoint-a-pdf', por: 'Una página por diapositiva' }] };
  if (doc.tipo === 'html') { const c = [{ id: 'html-a-pdf', por: 'Guárdalo como PDF con sus enlaces' }, { id: 'i-html', por: 'Conviértelo en una imagen de la página entera' }]; return { doc, datos, consejos: p === 'img' ? c.reverse() : c }; }
  if (doc.bloqueado) return { doc, datos: [...datos, 'con contraseña'], consejos: [{ id: 'desbloquear', por: 'Pide contraseña para abrirse' }] };
  const n = doc.paginas.value; datos.unshift(plural(n, 'página')); if (doc.cifrado) { datos.push('con límites'); c.push({ id: 'desbloquear', por: 'Tiene límites para imprimir o copiar' }); }
  const pdf = await pdfDe(doc), b = await bytes(doc.datos); const [letras, campos, medidas] = await Promise.all([motor().cuentaTexto(b, 40).catch(() => [] as number[]), pdf.getFieldObjects().catch(() => null), motor().medidas(b).catch(() => [])]);
  const nc = campos ? Object.values(campos).flat().filter((x: any) => x.type && x.type !== 'button').length : 0; if (nc) { datos.push(plural(nc, 'campo')); c.push({ id: 'formularios', por: `Tiene ${plural(nc, 'campo')} para rellenar` }); }
  const sin = letras.filter((x) => x < 12).length; if (letras.length && sin > letras.length * 0.6) { datos.push('parece un escaneo'); c.push({ id: 'ocr', por: 'Es un escaneo: conviértelo en texto que se pueda buscar' }); }
  const porPag = doc.peso / Math.max(1, n); if (doc.peso > 4e6 || (doc.peso > 1.2e6 && porPag > 3e5)) c.push({ id: 'comprimir', por: `Pesa ${peso(doc.peso)}: puede quedarse en bastante menos` });
  const ap = medidas.filter((m) => m.ancho > m.alto * 1.05).length; if (ap && ap < medidas.length && medidas.length > 1) c.push({ id: 'rotar', por: `Mezcla ${plural(ap, 'página apaisada', 'páginas apaisadas')} con otras verticales` });
  if (n >= 30) c.push({ id: 'dividir', por: `Son ${n} páginas: llévate solo la parte que usas` }, { id: 'resumir', por: 'Es largo: empieza por un resumen' });
  const mas: Consejo[] = [{ id: 'editar', por: 'Escribe, corrige o resalta encima' }, { id: 'firmar', por: 'Pon tu firma o pídesela a alguien' }, { id: 'pdf-a-word', por: 'Edítalo como un documento normal' }, { id: 'proteger', por: 'Ponle contraseña antes de enviarlo' }, { id: 'ordenar', por: 'Mueve, gira o quita páginas' }];
  for (const m of mas) if (c.length < 5 && !c.some((x) => x.id === m.id)) c.push(m); return { doc, datos, consejos: c.slice(0, 6) };
}
