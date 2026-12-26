// Lo que se busca y se pregunta de cada herramienta: título y descripción para los buscadores, y preguntas frecuentes.
import type { Ayudas } from '../tipos';
export default {
  'a-cortar': { t: 'Cut audio and MP3 free online', d: 'Trim songs, voice notes and recordings, even pieces in the middle, and listen before saving. Free, and the file isn\'t uploaded.', q: [
    ['How do I cut an MP3?', 'Drop the file, mark where the part you want starts and ends, and download it. You hear it already cut before saving.'],
    ['Can I remove a piece from the middle?', 'Yes. Cut on both sides of what you don\'t want and fold that piece away. The rest stays joined.'],
    ['Is quality lost when cutting?', 'Not if you choose “Without recompressing”. The audio is copied as it is and only its length changes.'],
    ['Can I cut WhatsApp voice notes?', 'Yes, it opens WhatsApp\'s OPUS and OGG files, and you can save them as MP3.'],
  ] },
  'a-unir': { t: 'Merge audio and MP3 files free into one', d: 'Join songs, voice notes and recordings in a single file, with pauses or a smooth blend. Free, no limits, nothing uploaded.', q: [
    ['How do I combine several MP3s into one?', 'Drop the files, put them in order and download the result as a single audio file.'],
    ['Can I merge different audio formats?', 'Yes. Mix MP3, WAV, M4A, OGG, voice notes and even the sound of a video.'],
    ['How do I make one song fade into the next?', 'Choose the blend and set the seconds. The end of one melts into the start of the next.'],
    ['Why is one audio louder than another?', 'Because they were recorded at different levels. Turn on “Same volume” and Plego evens them out.'],
  ] },
  'a-silencios': { t: 'Remove silence from audio free', d: 'Delete pauses and gaps from a recording automatically and shorten podcasts, classes and meetings. Free, and nothing is uploaded.', q: [
    ['How do I remove silence from audio automatically?', 'Drop the recording. Plego marks the pauses, tells you how much time you save and you download the audio without them.'],
    ['Will the voice sound rushed?', 'Not if you leave a little air between sentences. You decide how much and can listen first.'],
    ['What if it doesn\'t detect the pauses?', 'That\'s usually background noise. Raise the threshold for what counts as silence, or clean the noise first.'],
    ['Is it good for podcasts?', 'Yes, it\'s one of the biggest time savers when editing an interview.'],
  ] },
  'a-tono': { t: 'Ringtone maker free: iPhone and Android', d: 'Turn a song into a ringtone, M4R for iPhone or MP3 for Android. Free, with fades, and the song isn\'t uploaded.', q: [
    ['How do I make a ringtone from a song?', 'Drop the song, choose the moment you like and download the ringtone for your phone.'],
    ['How do I put an M4R ringtone on an iPhone?', 'Move it to the iPhone and open it with GarageBand to use it as a ringtone, or drag it in from Finder or iTunes with the phone connected to your computer.'],
    ['How long can a ringtone be?', 'Up to 30 seconds for calls on iPhone. Android has no strict limit.'],
    ['How do I set it on Android?', 'Download the MP3 and pick it in Settings, Sound, Phone ringtone.'],
  ] },
  'a-grabar': { t: 'Record audio online free with your microphone', d: 'Record your voice in the browser, make several takes and save them as MP3 or WAV. Free, no time limit, and nothing is uploaded.', q: [
    ['How do I record my voice on a computer?', 'Press record and allow the microphone. When you finish, listen to the take, trim it if needed and download it.'],
    ['Is the recording uploaded?', 'No. It stays on your device until you download it or delete it.'],
    ['Is there a maximum length?', 'No. For very long recordings, your device\'s memory decides.'],
    ['Why can\'t it use my microphone?', 'The permission was probably denied. Press the padlock next to the address, allow the microphone and reload the page.'],
  ] },
  'a-texto': { t: 'Transcribe audio to text free', d: 'Turn voice notes, interviews and classes into text or SRT subtitles. Free, no minute limit, and the recording isn\'t uploaded.', q: [
    ['How do I transcribe audio to text?', 'Drop the file and wait while Plego listens. Then correct anything you like and download the text, a Word file or the subtitles.'],
    ['Can I turn a WhatsApp voice note into text?', 'Yes. Share the note, save it on your phone and open it here. It reads the OPUS format WhatsApp uses.'],
    ['Which languages does it understand?', 'Dozens, including English, Spanish, Portuguese, French, Italian and German. It recognizes the language by itself.'],
    ['How accurate is it?', 'With a clear voice, very. With noise, several people at once or strong accents, check it over; the accurate mode makes fewer mistakes.'],
  ] },
  'a-volumen': { t: 'Increase audio volume free: louder MP3', d: 'Make an MP3 or a quiet recording louder without distortion, or even out several files. Free, and nothing is uploaded.', q: [
    ['How do I make an MP3 louder?', 'Drop the file and choose “Make it sound right”, or raise the decibels by hand. Compare and download.'],
    ['Will it distort if I raise it a lot?', 'No. Plego holds the peaks back just before they clip.'],
    ['Can I set several files to the same level?', 'Yes. Drop them together and they all come out at the same perceived volume.'],
    ['How do I balance two people in an interview?', 'Use “Even out voices”. It raises whoever is far from the microphone and lowers whoever is close.'],
  ] },
  'a-ruido': { t: 'Remove background noise from audio free', d: 'Clean traffic, wind, fans and hum from a recording and leave a clear voice. Free, with before and after, and nothing uploaded.', q: [
    ['How do I remove background noise from a recording?', 'Drop the audio and choose “Save the voice”. Compare before and after and adjust the strength.'],
    ['Does it work with music?', 'For music use “Constant noise”, which removes hiss or hum without touching the instruments.'],
    ['Can it remove other voices?', 'Not completely: background voices are too similar to the main one. It lowers distant ones but doesn\'t erase them.'],
    ['Why does the voice sound metallic?', 'It\'s been cleaned too hard. Lower the strength a little: some leftover noise is better than a strange voice.'],
  ] },
  'a-velocidad': { t: 'Change audio speed and pitch free', d: 'Speed up or slow down audio without changing the voice, or raise and lower its pitch. Free, for studying, singing or playing.', q: [
    ['How do I speed up audio without changing the voice?', 'Move the speed and leave the pitch at zero. An hour of class at 1.5× takes 40 minutes and the voice sounds normal.'],
    ['How do I lower the key of a song to sing it?', 'Change the pitch in semitones: try −2 and keep going until it\'s comfortable. The length doesn\'t change.'],
    ['Can I slow down a song to learn it?', 'Yes. At 0.75× the notes are easy to hear and the tuning stays the same.'],
    ['How do I make a chipmunk voice?', 'Use “Like a tape” and speed it up: the faster it goes, the higher it sounds.'],
  ] },
  'a-convertir': { t: 'Convert audio free to MP3, WAV, M4A or OGG', d: 'Turn M4A, WAV, OPUS, OGG, FLAC, WMA or AMR into MP3 and other formats. Many at once, free, and your files aren\'t uploaded.', q: [
    ['How do I convert M4A to MP3?', 'Drop the file, choose MP3 and download it. You can convert many at once.'],
    ['How do I turn a WhatsApp voice note into MP3?', 'Save the note (it\'s an OPUS or OGG file), drop it here and choose MP3.'],
    ['Which format should I choose?', 'MP3 to share, WAV to edit, FLAC to store music without loss and M4A for Apple devices.'],
    ['Does MP3 to WAV improve the sound?', 'No. The WAV is heavier but doesn\'t bring back what the MP3 removed.'],
  ] },
  'a-comprimir': { t: 'Compress audio and MP3 free', d: 'Reduce the size of an MP3, WAV or recording, or set a maximum in MB. Free, several at once, and nothing is uploaded.', q: [
    ['How do I make an audio file smaller?', 'Drop it and choose how hard to squeeze. You see the final size before downloading.'],
    ['How do I email a long recording?', 'Set a maximum size, 20 MB for example, and Plego works out the quality that fits.'],
    ['Is the difference noticeable?', 'Hardly at all with voice. With music you start to notice below 128 kbps.'],
    ['Which is lighter, WAV or MP3?', 'MP3. A WAV can be ten times heavier for the same length.'],
  ] },
  'a-video': { t: 'Convert video to MP3 free: MP4 to MP3', d: 'Take the sound out of an MP4, MOV, MKV or WebM video and save it as MP3. Free, no size limit, and the video isn\'t uploaded.', q: [
    ['How do I convert an MP4 video to MP3?', 'Drop the video, choose MP3 and download the sound. There\'s no program to install.'],
    ['Can I extract only part of the sound?', 'Yes. Convert it and then open it in Cut audio.'],
    ['How do I extract it without losing quality?', 'Choose “As is”. The video\'s original sound is copied without recompressing, in a few seconds.'],
    ['Can I paste a YouTube link?', 'No. Plego works with files you already have on your device.'],
  ] },
} satisfies Ayudas as Ayudas;
