// Lo que se busca y se pregunta de cada herramienta: título y descripción para los buscadores, y preguntas frecuentes.
import type { Ayudas } from '../tipos';
export default {
  'v-cortar': { t: 'Cut video free online with no watermark', d: 'Trim the start, the end or pieces in the middle of a video. Free, in seconds, no watermark, and the file isn\'t uploaded.', q: [
    ['How do I cut a video without losing quality?', 'Drop it, mark the cuts and choose “Instant”. The picture is copied as it is and it\'s done in seconds.'],
    ['Can I remove a piece from the middle?', 'Yes. Cut on both sides and fold away what you don\'t want; the rest stays joined.'],
    ['Is there a size limit?', 'Plego sets none, and since the video isn\'t uploaded there\'s no waiting. Very large files work better on a computer.'],
    ['Does it work on a phone?', 'Yes, in Chrome for Android and in recent versions of Safari on iPhone.'],
  ] },
  'v-unir': { t: 'Merge videos free with no watermark', d: 'Join several videos into one, even with different sizes, with fades and even volume. Free, no sign-up, nothing uploaded.', q: [
    ['How do I combine several videos into one?', 'Drop the clips, drag them into order, watch them play through and download the MP4.'],
    ['Can I merge vertical and horizontal videos?', 'Yes. Choose the final format and those that don\'t match are filled with a blurred background or a color.'],
    ['Can I add transitions?', 'Yes, a fade that blends the picture and sound of one clip into the next.'],
    ['Does it add a watermark?', 'No, never.'],
  ] },
  'v-velocidad': { t: 'Slow motion or fast: change video speed free', d: 'Speed up a video to 8× or put it in slow motion with natural voices. Free, no watermark, and the file isn\'t uploaded.', q: [
    ['How do I speed up a video?', 'Drop it, choose the speed and see how it looks. At 2× it lasts half as long.'],
    ['How do I make slow motion?', 'Lower the speed to 0.5× or 0.25×. It looks smoother if you filmed at 60 or 120 frames per second.'],
    ['Will voices sound high-pitched?', 'Not if you keep the original pitch. Turn that option off for the chipmunk effect.'],
    ['How do I make a timelapse?', 'Film normally and set it to 8×, without sound or with music on top.'],
  ] },
  'v-encuadre': { t: 'Crop video to vertical free: TikTok and Reels', d: 'Turn a horizontal video into 9:16, square or any size, or remove black bars. Free, no watermark, and nothing is uploaded.', q: [
    ['How do I make a horizontal video vertical?', 'Choose 9:16 and move the frame over what matters. If you don\'t want to lose anything, use “Show it all” with a blurred background.'],
    ['What size does TikTok use?', '9:16, which means 1080 × 1920 pixels. It\'s the same for Reels, Shorts and stories.'],
    ['How do I remove black bars?', 'Choose “Free” and adjust the frame to the real picture.'],
    ['Is quality lost?', 'Very little. The picture changes, so it\'s compressed again at high quality.'],
  ] },
  'v-girar': { t: 'Rotate a video free and save it upright', d: 'Rotate a video 90° or 180°, or mirror it. Free, in seconds, several at once, and your videos aren\'t uploaded.', q: [
    ['How do I rotate a video filmed sideways?', 'Drop it and press rotate until it\'s upright. Download it and it will look right everywhere.'],
    ['Is quality lost?', 'None when rotating an MP4 or MOV, because only the stored orientation changes. Mirroring does compress the picture again.'],
    ['How do I fix a video with backwards text?', 'Use “Mirror”. It\'s typical of the front camera.'],
    ['Can I rotate several at once?', 'Yes, all together or each one separately.'],
  ] },
  'v-marca': { t: 'Add a watermark or logo to a video free', d: 'Put your logo or a text on one video or many, and choose place, size and transparency. Free, and nothing is uploaded.', q: [
    ['How do I add my logo to a video?', 'Drop the video, add the logo and drag it to its corner. A PNG with a transparent background looks best.'],
    ['Can I add fixed text?', 'Yes, your account or website for example, in any font and color.'],
    ['Can I mark many videos at once?', 'Yes. The mark keeps its proportion on all of them, even with different sizes.'],
    ['Does Plego add its own mark?', 'No, only yours appears.'],
  ] },
  'v-subtitulos': { t: 'Add subtitles to video free, automatically', d: 'Create automatic subtitles, correct them and burn them in or download the SRT. Free, no minute limit, and nothing is uploaded.', q: [
    ['How do I add subtitles to a video automatically?', 'Drop the video and let Plego listen. It writes each sentence with its time; you correct, choose the style and download.'],
    ['What is an SRT file?', 'A text file with the sentences and their times. YouTube, VLC and many TVs accept it next to the video.'],
    ['Can I use my own subtitles?', 'Yes. Open your SRT or VTT, adjust it and burn it into the picture.'],
    ['Which languages does it work in?', 'Dozens, such as English, Spanish, Portuguese or French. It writes in the language spoken in the video.'],
  ] },
  'v-sonido': { t: 'Remove sound from a video or add music free', d: 'Mute a video, add background music or replace its audio. Free, no loss of picture quality, and the file isn\'t uploaded.', q: [
    ['How do I remove the sound from a video?', 'Drop it, choose to mute it and download. The picture isn\'t touched, so it\'s done in seconds.'],
    ['How do I add background music to a video?', 'Add your song and set its volume below the voice. It repeats to the end and fades out gently.'],
    ['Can I replace the audio with another file?', 'Yes, choose to replace the sound and drop the new audio.'],
    ['Can I use any song?', 'Technically yes, but to publish it you need permission or royalty-free music. Social networks usually mute the rest.'],
  ] },
  'v-grabar': { t: 'Free online screen recorder, nothing to install', d: 'Record your screen, a tab or your camera with sound, trim it and save it as MP4. Free, no limit and no watermark.', q: [
    ['How do I record my computer screen?', 'Press record, choose a tab, a window or the whole screen, and press stop when you finish.'],
    ['How do I record the sound too?', 'Tick the share audio box in the browser\'s window. You can add your microphone to explain what you\'re doing.'],
    ['Can I record my phone\'s screen?', 'Not from the browser, because phones don\'t allow it. Use the recorder built into Android or iPhone and trim the video here.'],
    ['Is there a time limit?', 'Plego sets none. For very long recordings, your device\'s memory decides.'],
  ] },
  'v-fotogramas': { t: 'Extract frames from a video free', d: 'Capture the exact frame of a video, or save an image every few seconds, as JPG or PNG. Free, and the file isn\'t uploaded.', q: [
    ['How do I take a good-quality photo from a video?', 'Pause the video, step frame by frame to the sharpest one and save it. It comes out at the video\'s real size.'],
    ['Why does it look blurry?', 'Because there was movement at that instant. Try the frames next to it.'],
    ['Can I extract many photos at once?', 'Yes, ask for one every few seconds and download them in a ZIP.'],
    ['Is it better than a screenshot?', 'Yes. A screenshot depends on the size of your screen, and this saves the original pixels.'],
  ] },
  'v-comprimir': { t: 'Compress video free: reduce file size', d: 'Shrink a video for WhatsApp, email or the web, or set a maximum in MB. Free, no watermark, and nothing is uploaded.', q: [
    ['How do I reduce the size of a video?', 'Drop it, choose how hard to squeeze and check a one-second sample first. Then download the lighter MP4.'],
    ['How do I make a video fit in WhatsApp or Discord?', 'Choose “Up to a size” and type the limit, 10 or 16 MB for example. Plego adjusts size and quality to fit.'],
    ['Will I notice the loss of quality?', 'Hardly, with the gentle option. Phone videos carry plenty of room and often drop to less than half.'],
    ['How long does it take?', 'It depends on the length and your device. With no upload or download, it usually beats sites that rely on a server.'],
  ] },
  'v-convertir': { t: 'Convert video to MP4 free: MOV, MKV, WebM', d: 'Turn MOV, MKV, WebM or TS into MP4, and MP4 into other formats. Free, often in seconds, and the video isn\'t uploaded.', q: [
    ['How do I convert an iPhone MOV to MP4?', 'Drop it and choose MP4. Often only the wrapper has to change, so it comes out identical in seconds.'],
    ['Is quality lost when converting?', 'If the video inside already suits the new format, none. If it has to be rebuilt, Plego uses high quality.'],
    ['Why won\'t an MKV play on my TV?', 'Because of the wrapper or the type of video inside. As MP4 it opens on almost any device.'],
    ['What if my browser can\'t read the video?', 'Plego tells you when you open it. Try an up-to-date Chrome or Edge, which read more types.'],
  ] },
  'v-gif': { t: 'Convert video to GIF free: MP4 to GIF', d: 'Make an animated GIF from the seconds you choose and set its size and speed. Free, no watermark, and nothing is uploaded.', q: [
    ['How do I make a GIF from a video?', 'Drop the video, choose a few seconds on the film strip and download it as a GIF.'],
    ['Why is the GIF so heavy?', 'It\'s an old format that stores each picture almost whole. Shorten it, reduce the size or lower the frames per second.'],
    ['How long should it be?', 'Between 2 and 4 seconds. With “Back and forth” the loop has no jump.'],
    ['Do GIFs have sound?', 'No, the format doesn\'t allow it. If you need sound, share the video as MP4.'],
  ] },
  'v-desde-gif': { t: 'Convert GIF to MP4 free for Instagram', d: 'Turn an animated GIF into an MP4 video for Instagram, WhatsApp or your TV. Free, lighter, and never uploaded to a server.', q: [
    ['How do I post a GIF on Instagram?', 'Convert it to MP4 here and post it as a normal video. Instagram doesn\'t animate the GIFs you upload.'],
    ['Why turn it into a video?', 'Because it\'s far lighter and moves in places that don\'t accept GIFs.'],
    ['Does it loop like the GIF?', 'The MP4 plays once, but you can ask for it to repeat several times inside the video itself.'],
    ['Does it work with animated WebP?', 'Yes, just like a GIF.'],
  ] },
} satisfies Ayudas as Ayudas;
