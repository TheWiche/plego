import './antiguos';
import { produce, type Pedido } from './hoja';
self.onmessage = async ({ data }: MessageEvent<{ id: number; p: Pedido }>) => { try { const r = await produce(data.p); data.p.mapa.close(); (self as unknown as Worker).postMessage({ id: data.id, r }, [r.datos.buffer]); } catch (e) { (self as unknown as Worker).postMessage({ id: data.id, error: String((e as Error)?.message ?? e) }); } };
