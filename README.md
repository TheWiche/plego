<p align="center"><img src="public/iconos/portada.png" alt="Plego" width="640"></p>

# Plego

Todas las herramientas PDF, en el navegador y sin subir los archivos. Funciona en teléfonos y en ordenadores, se puede instalar y sigue funcionando sin conexión.

## Herramientas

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
| `src/herramientas/catalogo.ts` | La lista de herramientas: nombres, textos, pasos y consejos |
| `src/taller` | La pantalla de cada herramienta |
| `src/motor` | Los motores que leen y escriben archivos |
| `src/nucleo` | Piezas comunes: documentos, texto, firma, traducción, cifrado |
| `worker` | El servidor opcional |

## Pruebas

```sh
npm run build
npm test                                       # todas, en ordenador y en móvil
node tests/run.mjs --solo unir,firmar --modo movil
node tests/antiguo.mjs http://localhost:8787   # imita un navegador de hace un par de años
```

Usan Playwright con Chromium, que hay que tener instalado aparte.

## Publicar

```sh
npm run deploy    # Cloudflare Workers, con wrangler
```

Con `PLEGO_URL=https://midominio.example` al compilar se añaden el mapa del sitio y las direcciones canónicas; con `PLEGO_BASE=/carpeta/`, se publica dentro de una carpeta.

También sirve cualquier alojamiento estático con el contenido de `dist`. Sin el servidor no están disponibles abrir una dirección web, conectar el móvil con el ordenador, pedir una firma a distancia ni descargar idiomas nuevos para traducir. Lo demás funciona igual.

### Qué pasa por el servidor

- **Direcciones web**: descarga la página pública que se le pide.
- **Móvil y ordenador, y firmas a distancia**: lo que se envía va cifrado de extremo a extremo; la clave viaja en el enlace y el servidor no la recibe. Los documentos para firmar se borran a los 14 días.
- **Idiomas**: entrega los modelos de traducción. El texto se traduce en el dispositivo.

Los idiomas de OCR que no son español o inglés se descargan de jsDelivr.

## Con qué está hecho

[pdf.js](https://mozilla.github.io/pdf.js/), [PDFium](https://pdfium.googlesource.com/pdfium/), [qpdf](https://qpdf.sourceforge.io/), [pdf-lib](https://github.com/cantoo-scribe/pdf-lib), [LibreOffice](https://www.libreoffice.org/) en WebAssembly, [Tesseract](https://github.com/tesseract-ocr/tesseract), [Bergamot](https://browser.mt/) con los [modelos de traducción de Mozilla](https://mozilla.github.io/translations/firefox-models/), [node-forge](https://github.com/digitalbazaar/forge), [libheif](https://github.com/strukturag/libheif), [Preact](https://preactjs.com/) y [Vite](https://vite.dev/). Cada proyecto conserva su licencia.
