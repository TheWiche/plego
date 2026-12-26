// Navegadores sin decodificadores propios (iPhone antes de iOS 26, Firefox en Android): cada formato trae el suyo en WebAssembly o JavaScript.
import { AudioSample, CustomAudioDecoder, registerDecoder, type AudioCodec, type EncodedPacket } from 'mediabunny';
interface Salido { channelData: Float32Array[]; samplesDecoded: number; sampleRate: number }
interface Maquina { da(ps: Uint8Array[]): Salido | Promise<Salido>; suelta(): void }
const PRUEBA: Partial<Record<AudioCodec, [string, number, Uint8Array?]>> = { aac: ['mp4a.40.2', 44100, new Uint8Array([0x12, 0x10])], mp3: ['mp3', 44100], opus: ['opus', 48000], flac: ['flac', 44100, undefined], vorbis: ['vorbis', 44100, undefined] };
const faltan = new Set<AudioCodec>();
/** Sin cabecera de FLAC o Vorbis no se puede preguntar: si falta alguno de los básicos, se dan por perdidos también. */
async function mira() {
  if (typeof AudioDecoder === 'undefined') { for (const c of Object.keys(PRUEBA)) faltan.add(c as AudioCodec); return; }
  for (const c of ['aac', 'mp3', 'opus'] as const) { const [codec, sampleRate, description] = PRUEBA[c]!; if (!(await AudioDecoder.isConfigSupported({ codec, sampleRate, numberOfChannels: 2, description }).then((r) => r.supported, () => false))) faltan.add(c); }
}
const lazos = (d: Uint8Array) => { let i = 1; const n: number[] = []; for (let k = 0; k < d[0]; k++) { let s = 0; while (d[i] === 255) { s += 255; i++; } s += d[i++]; n.push(s); } const o: Uint8Array[] = []; for (const s of n) { o.push(d.slice(i, i + s)); i += s; } o.push(d.slice(i)); return o; };
const vista = (d: AllowSharedBufferSource | undefined) => (d ? ArrayBuffer.isView(d) ? new Uint8Array(d.buffer as ArrayBuffer, d.byteOffset, d.byteLength) : new Uint8Array(d as ArrayBuffer) : new Uint8Array(0));
async function maquina(codec: AudioCodec, cfg: AudioDecoderConfig): Promise<Maquina> {
  const ch = cfg.numberOfChannels, desc = vista(cfg.description);
  if (codec === 'opus') { const { OpusDecoder } = await import('opus-decoder'), h = desc.length >= 19 ? desc : null, varios = h && h[18] ? { streamCount: h[19], coupledStreamCount: h[20], channelMappingTable: [...h.subarray(21, 21 + h[9])] } : ch > 2 ? {} : { streamCount: 1, coupledStreamCount: ch - 1, channelMappingTable: ch === 2 ? [0, 1] : [0] }, d = new OpusDecoder({ channels: ch, preSkip: 0, ...varios } as any); await d.ready; return { da: (p) => d.decodeFrames(p), suelta: () => d.free() }; }
  if (codec === 'mp3') { const { MPEGDecoder } = await import('mpg123-decoder'), d = new MPEGDecoder({ enableGapless: false }); await d.ready; return { da: (p) => d.decodeFrames(p), suelta: () => d.free() }; }
  if (codec === 'flac') { const { FLACDecoder } = await import('@wasm-audio-decoders/flac'), d = new FLACDecoder(); await d.ready; return { da: (p) => d.decodeFrames(p), suelta: () => d.free() }; }
  if (codec === 'vorbis') { const V: any = (await import('@wasm-audio-decoders/ogg-vorbis')), d = new V.OggVorbisDecoder(); await d.ready; const [a, , c] = lazos(desc), m = d._decoder; m.sendSetupHeader(a); m.sendSetupHeader(c); m.initDsp(); return { da: (p) => m.decodePackets(p), suelta: () => d.free() }; }
  const { createAacDecoder, parseAacAudioSpecificConfig } = await import('@ts-audio/aac'); const HZ = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000], hz = Math.max(0, HZ.indexOf(cfg.sampleRate)), asc = desc.length ? desc : new Uint8Array([0x10 | (hz >> 1), ((hz & 1) << 7) | (ch << 3)]), cf = parseAacAudioSpecificConfig(asc), d = createAacDecoder({ codecDescription: asc, codec: 'aac', sampleRate: cf.samplingFrequency, channels: cf.channels } as any) as any;
  const une = (rs: ({ sampleRate: number; channels: Float32Array[] } | null | undefined)[]): Salido => { const xs = rs.filter((r) => r?.channels[0]?.length) as { sampleRate: number; channels: Float32Array[] }[], n = xs.reduce((a, x) => a + x.channels[0].length, 0), o = Array.from({ length: xs[0]?.channels.length ?? 1 }, () => new Float32Array(n)); let i = 0; for (const x of xs) { x.channels.forEach((c, k) => o[k]?.set(c, i)); i += x.channels[0].length; } return { channelData: o, samplesDecoded: n, sampleRate: xs[0]?.sampleRate ?? cf.samplingFrequency }; };
  return { da: (ps) => une(ps.map((data) => d.decode({ data }))), suelta: () => d.close?.() };
}
class Casero extends CustomAudioDecoder {
  static supports(c: AudioCodec) { return faltan.has(c); }
  m!: Maquina; cola: EncodedPacket[] = [];
  async init() { this.m = await maquina(this.codec, this.config); }
  async vacia() { const ps = this.cola; if (!ps.length) return; this.cola = []; const r = await this.m.da(ps.map((p) => p.data)); if (!r.samplesDecoded) return; const n = r.samplesDecoded, ch = r.channelData.length, d = new Float32Array(n * ch); r.channelData.forEach((c, k) => d.set(c.subarray(0, n), k * n)); this.onSample(new AudioSample({ data: d, format: 'f32-planar', numberOfChannels: ch, sampleRate: r.sampleRate, timestamp: ps[0].timestamp })); }
  async decode(p: EncodedPacket) { this.cola.push(p); if (this.cola.length >= 8) await this.vacia(); }
  flush() { return this.vacia(); }
  close() { this.m?.suelta(); }
}
let listo: Promise<void> | null = null;
export const respaldo = () => (listo ??= mira().then(() => { if (faltan.size) registerDecoder(Casero); }));
export const sinNativo = () => typeof AudioDecoder === 'undefined';
