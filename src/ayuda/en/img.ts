// Lo que se busca y se pregunta de cada herramienta: título y descripción para los buscadores, y preguntas frecuentes.
import type { Ayudas } from '../tipos';
export default {
  'i-comprimir': { t: 'Compress images free: JPG, PNG and WebP', d: 'Shrink your photos without visible loss, or set a maximum in KB. Many at once, free, and never uploaded to a server.', q: [
    ['How do I reduce the file size of a photo?', 'Drop the image, look at the before and after and move the quality until you\'re happy. You download the lighter version right away.'],
    ['How do I get an image under 100 KB?', 'Choose “Up to a size” and type 100 KB. Plego finds the best quality that fits and, if needed, makes the image slightly smaller.'],
    ['Can I compress many photos at once?', 'Yes, drop them all together and download them in a ZIP. There\'s no maximum number of images.'],
    ['Which format is the lightest?', 'AVIF and WebP are much lighter than JPG at the same quality. Use JPG if it has to open in any old program.'],
  ] },
  'i-redimensionar': { t: 'Resize images free, in pixels or for social media', d: 'Change the size of a photo in pixels, by percentage or to fit each social network. Many at once, free, and nothing is uploaded.', q: [
    ['How do I resize an image?', 'Drop the photo and type the width or height in pixels. The other side is worked out so the photo doesn\'t get distorted.'],
    ['What size does Instagram use?', '1080 × 1350 pixels for portrait posts, 1080 × 1080 for square ones and 1080 × 1920 for stories. They\'re all in the list of sizes.'],
    ['Is quality lost when resizing?', 'Making it smaller, you won\'t notice. If you want it bigger, use Upscale image, which rebuilds the detail.'],
    ['Can I resize many photos to the same size?', 'Yes. Drop them all, choose the size and decide whether they fit whole, fill the space or stretch.'],
  ] },
  'i-ampliar': { t: 'Upscale images free without losing quality', d: 'Make a photo 2 or 4 times bigger with artificial intelligence, without blur. Free, no watermark, and your photo isn\'t uploaded.', q: [
    ['How do I increase the resolution of a photo?', 'Drop it and choose how much it should grow. A neural network rebuilds the detail on your device and you can compare the result.'],
    ['Can it fix a blurry photo?', 'It improves small photos and screenshots, but it can\'t work miracles on a shaky or out-of-focus one. Detail that was never captured has to be imagined.'],
    ['How long does it take?', 'It depends on the size and your device: seconds on a recent computer, a little longer on a phone. If it\'s slow, try a smaller increase.'],
    ['Does it work for drawings and logos?', 'Yes, edges come out very clean. If you have the logo as an SVG, that already scales without limit.'],
  ] },
  'i-recortar': { t: 'Crop images free, into a circle too', d: 'Crop photos to an exact size, square, 16:9 or round for your profile. Several at once, free, and nothing is uploaded.', q: [
    ['How do I crop a photo into a circle?', 'Choose the round crop, center the face and download as PNG. The corners come out transparent.'],
    ['How do I crop to exact pixels?', 'Type the width and height of the frame and move it where you want.'],
    ['Can I crop an animated GIF?', 'Yes. Every frame is cropped and the animation keeps working.'],
    ['Does cropping lower the quality?', 'It doesn\'t touch what\'s inside. The photo only loses the pixels you leave out.'],
  ] },
  'i-girar': { t: 'Rotate and straighten photos free', d: 'Rotate, flip or straighten one photo or many at once. Free, no sign-up, and your images aren\'t uploaded to any server.', q: [
    ['How do I rotate a photo and save it?', 'Tap the photo for a quarter turn. When it\'s upright, download it and it stays that way for good.'],
    ['Why does my photo look sideways in some programs?', 'The camera stores a note with the orientation and not every program reads it. When you rotate it here, the pixels themselves are put in place.'],
    ['How do I fix a selfie with backwards text?', 'Press “Flip” and the image turns around as if in a mirror.'],
    ['Can I straighten a tilted horizon?', 'Yes, with the degrees control. Plego crops just enough to avoid empty corners.'],
  ] },
  'i-fondo': { t: 'Remove the background from a photo free', d: 'Erase the background of an image and leave it transparent, white or over another photo. Free, full resolution, nothing uploaded.', q: [
    ['How do I remove the background from an image?', 'Drop the photo. Plego finds the person, animal or object and erases the rest. Download it as PNG to keep the transparency.'],
    ['How do I put a white background on a product photo?', 'Remove the background, then choose white and the square format. That\'s what Amazon and many shops ask for.'],
    ['Is the download full resolution?', 'Yes, at the size of your photo, free and with no watermark.'],
    ['What if it removes too much or leaves something behind?', 'Use the brush. One mode brings back what\'s missing and the other erases what\'s left over.'],
  ] },
  'i-a-jpg': { t: 'Convert to JPG free: HEIC, PNG, WebP, RAW', d: 'Turn HEIC, PNG, WebP, AVIF, GIF, TIFF, SVG, PSD or RAW into JPG. Many photos at once, free, and never uploaded to a server.', q: [
    ['How do I convert iPhone HEIC photos to JPG?', 'Drop the HEIC photos here and download them as JPG. It works on Windows, Android and Mac with nothing to install.'],
    ['How do I convert WebP to JPG?', 'The same way: drop it and download the JPG, which opens in any program.'],
    ['What happens to a transparent background?', 'JPG doesn\'t support transparency, so it\'s filled with the color you choose, or white if you don\'t pick one.'],
    ['Does it open camera RAW files?', 'Yes, from Canon, Nikon, Sony, Fujifilm, Panasonic, Olympus and others, plus DNG.'],
  ] },
  'i-desde-jpg': { t: 'Convert JPG to PNG, WebP, AVIF or GIF free', d: 'Turn JPG into PNG, WebP or AVIF, or join several photos into an animated GIF. Free, many at once, and nothing is uploaded.', q: [
    ['How do I convert JPG to PNG?', 'Drop the photos, choose PNG and download. If you also want a transparent background, use Remove background.'],
    ['How do I make a GIF from several photos?', 'Choose GIF, drag the photos into order and decide how long each one lasts. You see it move before saving.'],
    ['Does quality improve from JPG to PNG?', 'No, a PNG can\'t bring back what the JPG already lost. It just avoids losing more if you keep editing.'],
    ['WebP or AVIF for my website?', 'AVIF is lighter and WebP opens in more programs. Both work in current browsers.'],
  ] },
  'i-html': { t: 'Convert HTML to image: JPG, PNG or SVG', d: 'Turn an HTML or MHTML file into a JPG, PNG or SVG image of the whole page, or paste your code. Free, no extensions and nothing uploaded.', q: [
    ['Can I convert an HTML file to PNG?', 'Yes, drop it and it\'s composed on your device, at the phone, tablet or computer width you choose.'],
    ['How do I take a full-page screenshot of a website?', 'Open it in your browser and save it with Ctrl + S as a “single file” (.mhtml). Drop it here and you get the whole page, top to bottom, in a single image.'],
    ['Why doesn\'t a site look the same as in my browser?', 'If you saved it before it finished loading, parts will be missing. Scroll to the end and save it as a “single file”.'],
    ['What is SVG good for?', 'Enlarging the capture without pixelated letters, for example in a presentation.'],
  ] },
  'i-editor': { t: 'Free online photo editor, no sign-up', d: 'Adjust light and color, apply filters, crop, write, draw and add frames. A free photo editor with no watermark and no uploads.', q: [
    ['How do I edit a photo free without installing anything?', 'Drop the photo and the workshop opens in your browser, on phone or computer. Everything you do can be undone.'],
    ['Can I add text to a photo?', 'Yes, with several fonts, colors and an outline. There are also stickers, shapes and freehand drawing.'],
    ['How do I brighten a dark photo?', 'Press “Automatic” and, if you want more, raise the light and the shadows. Hold the eye to compare.'],
    ['Do edited photos have a watermark?', 'No. They download clean and at their own size.'],
  ] },
  'i-meme': { t: 'Meme generator: free and with no watermark', d: 'Make memes with your photos or with our own templates, write the line and download. Free, no sign-up and no watermark.', q: [
    ['How do I make a meme with my own photo?', 'Drop the photo, write the text and place it on top, at the bottom or anywhere. The letters adjust by themselves.'],
    ['What font do memes use?', 'The classic one is bold and white with a black outline, and it\'s already set. You can change it.'],
    ['Can I use the templates freely?', 'Yes, the drawings were made by Plego and you can use them for anything.'],
    ['How do I put the text outside the photo?', 'Choose the option with the text outside. It adds a strip and the image stays clean.'],
  ] },
  'i-marca': { t: 'Add a watermark to photos free', d: 'Put your name or logo on one photo or hundreds at once. Free, with a live preview, and your images aren\'t uploaded.', q: [
    ['How do I add my logo to many photos at once?', 'Drop the photos, add the logo and drag it into place. It lands in the same spot on all of them and you download a ZIP.'],
    ['Where should I place the mark?', 'In a corner it\'s discreet but easy to crop. To protect the photo, use a soft mosaic across the whole image.'],
    ['Can I use only text?', 'Yes, your name or your account for example, with any font, color and transparency.'],
    ['Are my originals changed?', 'No. You download marked copies and your photos stay as they were.'],
  ] },
  'i-caras': { t: 'Blur faces in photos free online', d: 'Blur or pixelate faces, license plates and private details. Plego finds the faces by itself. Free, and the image isn\'t uploaded.', q: [
    ['How do I blur a face in a photo?', 'Drop the photo and the faces come up already covered. Tap the ones you want visible and download.'],
    ['Can the blur be undone?', 'Not from the file you download: the original pixels are gone. For very sensitive details, cover them with a solid color.'],
    ['Can I cover license plates or names?', 'Yes. Draw a box over anything you want to hide.'],
    ['Does anyone see my photos?', 'No. The search for faces happens on your device and the photos aren\'t sent.'],
  ] },
} satisfies Ayudas as Ayudas;
