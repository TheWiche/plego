// Lo que les falta a los navegadores de hace un par de años y usan las bibliotecas. Va lo primero, en la página y en cada hilo.
const pon = (o: any, k: PropertyKey, value: unknown) => { if (!o[k]) Object.defineProperty(o, k, { value, configurable: true, writable: true }); };
pon(Promise, 'withResolvers', function (this: PromiseConstructor) { let resolve!: (v: unknown) => void, reject!: (e: unknown) => void; const promise = new this((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; });
pon(Promise, 'try', function (this: PromiseConstructor, f: (...a: unknown[]) => unknown, ...a: unknown[]) { return new this((ok) => ok(f(...a))); });
pon(URL, 'parse', (u: string, b?: string) => { try { return new URL(u, b); } catch { return null; } });
if (typeof ReadableStream !== 'undefined') {
  const recorre = async function* (this: ReadableStream, { preventCancel = false } = {}) { const l = this.getReader(); let fin = false; try { for (;;) { const { done, value } = await l.read(); if (done) { fin = true; return; } yield value; } } catch (e) { fin = true; throw e; } finally { if (!fin && !preventCancel) await l.cancel(); l.releaseLock(); } };
  pon(ReadableStream.prototype, 'values', recorre); pon(ReadableStream.prototype, Symbol.asyncIterator, recorre);
}
export {};
