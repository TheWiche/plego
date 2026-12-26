<p align="center"><img src="public/iconos/portada-docs.png" alt="Plego Docs" width="400"> <img src="public/iconos/portada-img.png" alt="Plego Img" width="400"> <img src="public/iconos/portada-audio.png" alt="Plego Audio" width="400"> <img src="public/iconos/portada-video.png" alt="Plego Vídeo" width="400"> <img src="public/iconos/portada-crear.png" alt="Plego Crear" width="400"></p>

# Plego

Todas las herramientas PDF (**Plego Docs**), de imagen (**Plego Img**), de audio (**Plego Audio**) y de vídeo (**Plego Vídeo**), y un taller de diseño con plantillas (**Plego Crear**), en el navegador y sin subir los archivos. Funciona en teléfonos y en ordenadores, se puede instalar y sigue funcionando sin conexión.

## Plego Docs

| | |
|---|---|
| **Organizar** | Unir, dividir, ordenar, extraer, eliminar, rotar |
| **Convertir a PDF** | Word, PowerPoint, Excel, imágenes, páginas web, escanear con la cámara |
| **Convertir desde PDF** | Word, PowerPoint, Excel, imágenes, Markdown, PDF/A |
| **Optimizar** | Comprimir, reparar, OCR |
| **Editar** | Editar, formularios, numerar, marca de agua, recortar, censurar |
| **Seguridad** | Proteger, desbloquear, firmar (dibujo, certificado digital y firma a distancia) |
| **Entender** | Resumir, comparar, traducir |
| **Flujos** | Encadenar varias herramientas y repetirlas de una vez |

## Plego Img

| | |
|---|---|
| **Peso y tamaño** | Comprimir, redimensionar, ampliar con más detalle |
| **Recortar y girar** | Recortar, girar y enderezar, quitar el fondo |
| **Cambiar de formato** | A JPG (HEIC, RAW, PSD, TIFF, SVG…), desde JPG (PNG, WebP, AVIF, GIF animado), página web a imagen o SVG |
| **Retocar y crear** | Editor de fotos, memes, marca de agua |
| **Proteger** | Pixelar caras y matrículas |

Los GIF y WebP animados siguen moviéndose al comprimirlos, cambiarles la medida, recortarlos o marcarlos.

## Plego Audio

Doce herramientas: cortar, unir, quitar silencios, tono de llamada, grabar, voz a texto, subir volumen, quitar ruido, velocidad y tono, convertir, comprimir y vídeo a MP3. El sonido es una tira de papel que se corta y se pliega, y lo que suena antes de guardar es exactamente lo que se guarda.

Abre MP3, WAV, M4A, AAC, OGG, OPUS, FLAC, AIFF, WMA, CAF, AMR y el sonido de casi cualquier vídeo, también en navegadores sin descodificadores propios. La voz a texto usa Whisper con onnxruntime; la red (78 o 250 MB) se descarga la primera vez a través del Worker y se queda en el dispositivo.

## Plego Vídeo

Catorce herramientas: cortar, unir, velocidad, recortar el encuadre, girar, marca y texto, subtítulos (los escribe solo), quitar o poner sonido, grabar pantalla o cámara, sacar fotos, comprimir, convertir, vídeo a GIF y GIF a vídeo. El vídeo es una tira de película que se corta y se pliega. Usa el codificador del propio equipo (WebCodecs) y, cuando basta con cambiar el envoltorio, no toca la imagen.

## Plego Crear

Hojas de vida, facturas, presentaciones, certificados, tarjetas, invitaciones, carteles, cartas de restaurante, publicaciones, historias y lienzos en blanco, con 82 plantillas. Cada diseño es una plantilla, unos datos y unos cambios a mano: la hoja se vuelve a maquetar cada vez que se escribe, y al cambiar de plantilla los datos se quedan.

El PDF es vectorial, con las letras incrustadas, texto que se puede buscar, sangrado y marcas de corte; las tarjetas salen también repartidas en una hoja. Los diseños se guardan en el dispositivo y un archivo `.plego` los lleva a otro. Las letras son de Google Fonts, con licencia OFL.

Al cambiar una plantilla hay que rehacer sus miniaturas, con el servidor de desarrollo en marcha: `node scripts/plantillas.mjs`.

## Desarrollo

Hace falta Node 22.18 o posterior.

```sh
npm install
npm run dev                          # la aplicación
npx wrangler dev --port 8787         # opcional: el servidor, en otra terminal
```

`npm run build` copia los motores a `public/vendor`, comprueba los tipos, compila y genera una página por herramienta en `dist`.

| Carpeta | Qué hay |
|---|---|
| `src/herramientas` | Las listas de herramientas de Docs, Img, Audio, Vídeo y Crear: nombres, textos, pasos y consejos |
| `src/taller` | La pantalla de cada herramienta (las de imagen, en `src/taller/img`; las de audio, en `src/taller/audio`; las de vídeo, en `src/taller/video`) |
| `src/crear` | Plego Crear: plantillas, maquetación, editor y PDF |
| `src/video` | Motor de vídeo: abrir, montar, componer cada fotograma, guardar, copiar sin recodificar y GIF |
| `src/sonido` | Motor de audio: abrir, montar, transformar, escuchar, guardar y pasar la voz a texto |
| `src/imagen` | Los motores de imagen: códecs, GIF y WebP animados, filtros, inteligencia artificial |
| `public/modelos` | Los modelos de inteligencia artificial, que se descargan al usarlos |
| `src/motor` | Los motores que leen y escriben archivos |
| `src/nucleo` | Piezas comunes: documentos, texto, firma, traducción, cifrado |
| `worker` | El servidor opcional |

## Idiomas y buscadores

La web se escribe en español y se compila una vez por idioma. `scripts/idioma.mjs` cambia cada texto por el de `idiomas/<idioma>/*.json`, y el inglés sale en `/en/` con sus propias direcciones (`idiomas/en/rutas.json`).

- `node scripts/idioma-revisa.mjs en`: comprueba que cada traducción encaja en su sitio.
- `src/ayuda/<idioma>`: título y descripción para buscadores, preguntas frecuentes y guías de cada página.
- `scripts/prerender.mjs`: escribe cada página ya con su texto, sus datos estructurados, los enlaces entre idiomas y el mapa del sitio.
- `idiomas/<idioma>/publico`: miniaturas, imágenes al compartir y archivos de ejemplo propios de ese idioma. Se crean con `scripts/plantillas.mjs`, `scripts/portadas.mjs` y `scripts/ejemplos.py`.

Para añadir otro: su línea en `IDIOMAS`, su carpeta de `idiomas`, su carpeta de `src/ayuda` y su `vite build` con `PLEGO_LENG`.

## Pruebas

```sh
npm run build
npm test                                       # todas, en ordenador y en móvil
node tests/run.mjs --solo unir,firmar --modo movil
node tests/antiguo.mjs http://localhost:8787   # imita un navegador de hace un par de años
node tests/central.mjs http://localhost:8787   # la página central y las direcciones antiguas
node tests/crear.mjs --url http://localhost:8787    # Plego Crear
```

Usan Playwright con Chromium, que hay que tener instalado aparte.

`node tests/idioma.mjs en run` (o `crear`, o `central`) pasa las mismas pruebas en inglés. `tests/panel.mjs` prueba el panel y la donación; al principio explica cómo arrancarlo.

## Panel de administración

`/admin` enseña qué se usa y deja cambiar, sin tocar el código, el botón de donación, un aviso para toda la web, las herramientas en pausa y los códigos de Google y Bing.

- **Activarlo**: se inventa un código largo con letras y números, se pone su huella en `ADMIN_ALTA` (`printf CODIGO | sha256sum`, en mayúsculas y sin guiones) y se escribe en `/admin`. Sirve una vez. Para recuperar el acceso se cambia la huella por la de un código nuevo.
- **Contraseña**: el navegador la tritura (PBKDF2, 600.000 vueltas) y el servidor solo guarda una huella del resultado.
- **Recuento** (`src/nucleo/cuenta.ts`, `worker/panel.ts`): sumas por día, sin cookies, direcciones de red ni nombres de archivo. No cuenta a quien lo apaga en «Qué pasa con tus archivos» ni a quien navega con «No rastrear» o GPC.

## Publicar

```sh
npm run deploy    # Cloudflare Workers, con wrangler
```

O enlazando el repositorio en Cloudflare (Workers y Pages → Crear → Importar un repositorio), para que cada cambio se publique solo: nombre `plego`, orden de compilación `npm run build` y orden de despliegue `npx wrangler deploy`.

El servidor completa solo las direcciones del mapa del sitio y de la imagen que sale al compartir, sea cual sea el dominio. En un alojamiento sin él, compila con `PLEGO_URL=https://midominio.example`. Con `PLEGO_BASE=/carpeta/`, se publica dentro de una carpeta.

También sirve cualquier alojamiento estático con el contenido de `dist`. Sin el servidor no están disponibles abrir una dirección web, conectar el móvil con el ordenador, pedir una firma a distancia ni descargar idiomas nuevos para traducir. Lo demás funciona igual.

### Qué pasa por el servidor

- **Direcciones web**: descarga la página pública que se le pide.
- **Móvil y ordenador, y firmas a distancia**: lo que se envía va cifrado de extremo a extremo; la clave viaja en el enlace y el servidor no la recibe. Los documentos para firmar se borran a los 14 días.
- **Idiomas**: entrega los modelos de traducción. El texto se traduce en el dispositivo.

Los idiomas de OCR que no son español o inglés se descargan de jsDelivr.

## Con qué está hecho

[pdf.js](https://mozilla.github.io/pdf.js/), [PDFium](https://pdfium.googlesource.com/pdfium/), [qpdf](https://qpdf.sourceforge.io/), [pdf-lib](https://github.com/cantoo-scribe/pdf-lib), [LibreOffice](https://www.libreoffice.org/) en WebAssembly, [Tesseract](https://github.com/tesseract-ocr/tesseract), [Bergamot](https://browser.mt/) con los [modelos de traducción de Mozilla](https://mozilla.github.io/translations/firefox-models/), [node-forge](https://github.com/digitalbazaar/forge), [libheif](https://github.com/strukturag/libheif), [Preact](https://preactjs.com/) y [Vite](https://vite.dev/). 

Para las imágenes: [jSquash](https://github.com/jamsinclair/jSquash) (MozJPEG, libwebp, libavif y OxiPNG), [LibRaw](https://www.libraw.org/), [SVGO](https://svgo.dev/), [omggif](https://github.com/deanm/omggif) y [ONNX Runtime Web](https://onnxruntime.ai/), con estos modelos: [IS-Net](https://github.com/xuebinqin/DIS) y [U²-Net](https://github.com/xuebinqin/U-2-Net) (Apache 2.0) para el fondo, [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) (BSD de 3 cláusulas) para ampliar y [YuNet](https://github.com/opencv/opencv_zoo) (MIT) para las caras.

Cada proyecto conserva su licencia. Las fotos de ejemplo son de dominio público: cuadros del Metropolitan Museum of Art y del Cleveland Museum of Art, y fotografías CC0 de scikit-image. Las pegatinas y las plantillas de memes están dibujadas para Plego.
