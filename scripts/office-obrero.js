// Prólogo del obrero de LibreOffice: sirve sus dos ficheros grandes uniendo y descomprimiendo los trozos al vuelo.
{
  const base = self.location.href.replace(/[^/]*$/, ''), pide = self.fetch.bind(self), clave = new URL(self.location.href).search;
  let indice, bajado = 0;
  // La página vigila esta memoria para saber si el motor sigue vivo
  const M = WebAssembly.Memory, N = function (d) { const m = new M(d); if (d.shared) self.postMessage({ type: 'memoria', memoria: m.buffer }); return m; }; N.prototype = M.prototype; WebAssembly.Memory = N;
  console.log = console.info = console.debug = () => {};
  self.fetch = async (u, o) => {
    const n = String(u.url ?? u).split('/').pop().split('?')[0];
    if (n !== 'soffice.wasm' && n !== 'soffice.data') return pide(u, o);
    indice ??= pide(base + 'indice.json' + clave).then((r) => r.json());
    const todo = await indice, f = todo[n], total = Object.values(todo).flatMap((q) => q.partes).reduce((a, p) => a + p.bytes, 0);
    let i = 0, lector = null;
    const crudo = new ReadableStream({
      async pull(c) {
        for (;;) {
          if (!lector) { if (i === f.partes.length) { c.close(); return; } const r = await pide(base + f.partes[i++].nombre + clave); if (!r.ok) throw new Error('No se pudo bajar ' + n); lector = r.body.getReader(); }
          const { done, value } = await lector.read(); if (done) { lector = null; continue; }
          bajado += value.length; self.postMessage({ type: 'baja', hecho: bajado, total }); c.enqueue(value); return;
        }
      },
    });
    return new Response(crudo.pipeThrough(new DecompressionStream('gzip')), { headers: { 'content-type': n.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream', 'content-length': String(f.bytes) } });
  };
}
