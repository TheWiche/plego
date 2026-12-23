// Prólogo del obrero de Tesseract: los diccionarios propios salen de aquí y el resto del registro público, con copia local para usarlos sin conexión.
(() => {
  const PROPIOS = ['spa', 'eng'], original = self.fetch.bind(self);
  self.fetch = async (u, o) => {
    const m = /\/([a-z_]+)\.traineddata\.gz$/.exec(String(u)); if (!m) return original(u, o);
    const l = m[1], url = PROPIOS.includes(l) ? new URL('lang/' + l + '.traineddata.gz', self.location.href).href : 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/' + l + '/4.0.0_best_int/' + l + '.traineddata.gz';
    const c = await caches.open('plego-idiomas').catch(() => null), ya = c && (await c.match(url).catch(() => null)); if (ya) return ya;
    const r = await original(url); if (r.ok && c) await c.put(url, r.clone()).catch(() => {}); return r;
  };
})();
