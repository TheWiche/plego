// Obrero de traducción: envuelve bergamot-translator (MPL-2.0) y traduce frases con modelos guardados en el dispositivo.
/* global importScripts */
let M, servicio; const modelos = new Map();
const NAT = { int8_prepare_a: 'int8PrepareAFallback', int8_prepare_b: 'int8PrepareBFallback', int8_prepare_b_from_transposed: 'int8PrepareBFromTransposedFallback', int8_prepare_b_from_quantized_transposed: 'int8PrepareBFromQuantizedTransposedFallback', int8_prepare_bias: 'int8PrepareBiasFallback', int8_multiply_and_add_bias: 'int8MultiplyAndAddBiasFallback', int8_select_columns_of_b: 'int8SelectColumnsOfBFallback' };
const listo = (async () => {
  const wasm = await WebAssembly.compileStreaming(fetch(new URL('bergamot.wasm', self.location))).catch(async () => WebAssembly.compile(await (await fetch(new URL('bergamot.wasm', self.location))).arrayBuffer()));
  await new Promise((bien, mal) => { self.Module = { INITIAL_MEMORY: 234291200, print() {}, printErr() {}, onAbort: mal, instantiateWasm(info, acepta) { WebAssembly.instantiate(wasm, { ...info, wasm_gemm: Object.fromEntries(Object.entries(NAT).map(([k, n]) => [k, (...a) => self.Module.asm[n](...a)])) }).then((i) => acepta(i), mal); return {}; }, onRuntimeInitialized: () => bien() }; importScripts('bergamot.js'); });
  M = self.Module; servicio = new M.BlockingService({ cacheSize: 0 });
})();
const memoria = (b, al) => { const v = new Int8Array(b), m = new M.AlignedMemory(v.byteLength, al); m.getByteArrayView().set(v); return m; };
const CONF = 'beam-size: 1\nnormalize: 1.0\nword-penalty: 0\ncpu-threads: 0\ngemm-precision: int8shiftAlphaAll\nskip-cost: true\nalignment: soft\nquiet: true\nquiet-translation: true\nmax-length-break: 128\nmini-batch-words: 1024\nworkspace: 128\nmax-length-factor: 2.0\n';
const hacer = {
  carga({ clave, modelo, atajos, vocs }) { if (modelos.has(clave)) return; const vs = new M.AlignedMemoryList(); for (const v of vocs) vs.push_back(memoria(v, 64)); modelos.set(clave, new M.TranslationModel(CONF, memoria(modelo, 256), memoria(atajos, 64), vs, null)); },
  traduce({ claves, textos, html }) {
    const e = new M.VectorString(), o = new M.VectorResponseOptions(); for (const t of textos) { e.push_back(t); o.push_back({ alignment: false, html, qualityScores: false }); } const ms = claves.map((k) => modelos.get(k)), r = ms.length > 1 ? servicio.translateViaPivoting(ms[0], ms[1], e, o) : servicio.translate(ms[0], e, o); e.delete(); o.delete(); const s = []; for (let i = 0; i < r.size(); i++) s.push(r.get(i).getTranslatedText()); r.delete(); return s;
  },
};
self.onmessage = async ({ data: { id, fn, a } }) => { try { await listo; self.postMessage({ id, r: hacer[fn](a) }); } catch (e) { self.postMessage({ id, e: String((e && e.message) || e) }); } };
