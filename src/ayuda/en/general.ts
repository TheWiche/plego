// Lo que se busca y se pregunta de cada herramienta: título y descripción para los buscadores, y preguntas frecuentes.
import type { Ayudas } from '../tipos';
export default {
  'general': { t: 'Free online tools: PDF, photos, video and audio', d: 'More than 80 free tools for PDF, images, audio, video and design. No sign-up, no watermark, and your files are never uploaded.', q: [
    ['Is Plego really free?', 'Yes. Every tool is free, with no sign-up, no watermark and no maximum number of uses per day.'],
    ['Are my files uploaded to the internet?', 'No. They\'re opened and saved inside your browser. The few things that need a connection, like connecting your phone to your computer, tell you first.'],
    ['Do I have to install anything?', 'No. It works in the browser on Windows, Mac, Linux, Android, iPhone and iPad. If you like, you can install it as an app.'],
    ['Is there a maximum file size?', 'Plego sets none. The limit is your device\'s memory: a computer can handle bigger files than a phone.'],
    ['Does it work offline?', 'Yes, after the first visit. The bigger engines download the first time you use them and stay saved.'],
    ['Can I use it at work?', 'Yes, for commercial purposes too. Since documents never leave the device, it suits contracts, payroll or client data.'],
  ] },
  'docs': { t: 'Free PDF tools that don\'t upload your files', d: 'Merge, split, compress, convert, edit, sign and translate PDFs. 33 free tools, no sign-up, and your files never leave your device.', q: [
    ['What can I do with a PDF here?', 'Merge it, split it, compress it, edit it, sign it, translate it, protect it and turn it into Word, Excel, PowerPoint or images, and back again.'],
    ['Is it safe for private documents?', 'Yes. The PDF opens in your browser and doesn\'t travel to any server. You can check it by disconnecting the internet and using the tool.'],
    ['Is it an alternative to iLovePDF or Smallpdf?', 'It does the same jobs, with one difference: files aren\'t uploaded here. There are no daily limits or paid version either.'],
    ['Can I repeat the same steps with many files?', 'Yes. In Flows you chain several tools, for example merge, compress and number, and run them in one go.'],
  ] },
  'img': { t: 'Free image tools with no uploads', d: 'Compress, resize, crop, convert, upscale and remove the background of your photos. Free, no sign-up, and no image is uploaded.', q: [
    ['Can I process many photos at once?', 'Yes. Almost every tool takes batches and hands you the result in a ZIP.'],
    ['Does it open iPhone HEIC and camera RAW photos?', 'Yes, as well as JPG, PNG, WebP, AVIF, GIF, TIFF, SVG, BMP and PSD.'],
    ['Do you keep my photos?', 'No. They never reach a server. Your own device does the work, including the parts that use artificial intelligence.'],
    ['Do images come out with a watermark?', 'No, only if you add one.'],
  ] },
  'audio': { t: 'Free online audio tools', d: 'Cut, merge, convert, record, clean and transcribe audio in your browser. Free, no sign-up, and your recordings aren\'t uploaded.', q: [
    ['Which audio formats does it open?', 'MP3, M4A, WAV, OGG, OPUS, FLAC, AAC, WMA, AMR, AIFF and the sound of videos.'],
    ['Can I edit WhatsApp voice notes?', 'Yes: cut them, merge them, turn them into MP3, make them louder or convert them to text.'],
    ['Are my recordings private?', 'Yes. They aren\'t sent anywhere, not even to turn them into text.'],
    ['Does it work on a phone?', 'Yes, on Android and iPhone, with no apps to install.'],
  ] },
  'video': { t: 'Free video tools with no uploads', d: 'Cut, merge, compress, convert, subtitle and record video in your browser. Free, no watermark, and your videos aren\'t uploaded.', q: [
    ['Do I need a powerful computer?', 'Not to cut, rotate or mute, which are instant. Compressing or subtitling long videos does benefit from a recent device.'],
    ['Do videos come out with a watermark?', 'No, and there\'s no length limit either.'],
    ['Why is it faster than other sites?', 'Because there\'s no uploading and downloading: the work happens directly on your device.'],
    ['Which browser works best?', 'Chrome and Edge read the most formats. On iPhone, use Safari with a recent version of iOS.'],
  ] },
  'crear': { t: 'Free design maker: resumes, invoices, posters', d: 'Resumes, invoices, cards, invitations, posters and social posts with 82 templates. Free, no sign-up and no watermark.', q: [
    ['Are the templates free?', 'All of them, with no paid version and no watermark. You can use them for your business too.'],
    ['Do I need design skills?', 'No. You type your details and the template rearranges itself so everything falls into place.'],
    ['Where are my designs saved?', 'On this device. To move them to another, download the project as a .plego file.'],
    ['Which formats can I download?', 'PDF for printing, and PNG or JPG for sharing.'],
  ] },
} satisfies Ayudas as Ayudas;
