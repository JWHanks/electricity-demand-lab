export type Cell = string | number | boolean | null;
export type Row = Record<string, Cell>;
export type Context = Record<string, string | number>;
export type Partition = {
  context: Context; rows: number; json_path: string; json_bytes: number;
  json_decoded_bytes: number; download_path: string; csv_gzip_bytes: number;
  json_sha256: string; csv_sha256: string;
};
export type Dataset = {
  dataset: string; source_id: string; source_member: string; evidence: string;
  units: string; note: string; columns: string[]; json_columns: string[];
  partitions: Partition[];
};
type Payload = { release: string; dataset: string; context: Context; columns: string[]; rows: Cell[][] };
export type Loaded = { rows: Row[]; dataset: Dataset; partition: Partition; elapsed: number; cacheHit: boolean };
export class AvailabilityError extends Error { constructor(message: string) { super(message); this.name = 'AvailabilityError'; } }

export function sameContext(a: Context, b: Context): boolean {
  return Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => String(a[k]) === String(b[k]));
}
export function safePath(path: string): string {
  if (!/^[a-zA-Z0-9_.\/-]+$/.test(path) || path.startsWith('/') || path.split('/').includes('..')) throw new Error('Invalid publication path.');
  return path;
}
async function boundedBytes(stream: ReadableStream<Uint8Array>, max: number): Promise<Uint8Array> {
  const reader = stream.getReader(); const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) { const {done, value} = await reader.read(); if (done) break; size += value.byteLength;
      if (size > max) throw new Error('This data partition exceeds the decoded-size budget.'); chunks.push(value); }
  } catch (e) { await reader.cancel(); throw e; }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; } return bytes;
}
export async function decodeJSON(bytes: Uint8Array, max = 10_000_000): Promise<unknown> {
  let decoded = bytes;
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot decode the archived gzip data. Use a current browser, or download the CSV file.');
    const stream = new Blob([new Uint8Array(bytes)]).stream().pipeThrough(new DecompressionStream('gzip'));
    decoded = await boundedBytes(stream, max);
  }
  if (decoded.byteLength > max) throw new Error('This data partition exceeds the decoded-size budget.');
  try { return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(decoded)); }
  catch { throw new Error('The archived data is not valid UTF-8 JSON.'); }
}
export function validatePayload(value: unknown, id: string, release: string, p: Partition): Payload {
  const x = value as Payload;
  if (!x || x.dataset !== id || x.release !== release || !x.context || !sameContext(x.context, p.context) ||
      !Array.isArray(x.columns) || !x.columns.every(c => typeof c === 'string') ||
      new Set([...Object.keys(x.context), ...x.columns]).size !== Object.keys(x.context).length + x.columns.length ||
      !Array.isArray(x.rows) || x.rows.length !== p.rows || x.rows.some(r => !Array.isArray(r) || r.length !== x.columns.length ||
        r.some(v => v !== null && !['string', 'number', 'boolean'].includes(typeof v)))) throw new Error('The data does not match its publication schema or selection.');
  return x;
}
export const metrics: { requests: {path: string; bytes: number; elapsed: number; kind: string}[] } = { requests: [] };
export class PublicationClient {
  readonly base: string; readonly release: string;
  private fetcher: typeof fetch;
  private metadata = new Map<string, Promise<Dataset>>();
  private cache = new Map<string, { value: Omit<Loaded, 'elapsed' | 'cacheHit'>; estimate: number; decoded: number }>();
  readonly maxRetainedBytes: number;
  constructor(base: string, fetcher: typeof fetch = fetch, maxRetainedBytes = 32_000_000, release = 'EDL-publication-2026-12-27-v1') {
    this.release = release; this.base = base.endsWith('/') ? base : base + '/'; this.fetcher = fetcher.bind(globalThis); this.maxRetainedBytes = maxRetainedBytes;
  }
  url(path: string): string { return this.base + safePath(path); }
  async dataset(id: string): Promise<Dataset> {
    safePath(id);
    let promise = this.metadata.get(id);
    if (!promise) {
      promise = (async () => {
        const started = performance.now(); const path = 'metadata/' + id + '.json';
        const response = await this.fetcher(this.url(path));
        if (!response.ok) throw new Error('The publication index could not be loaded (HTTP ' + response.status + ').');
        const bytes = new Uint8Array(await response.arrayBuffer()); const value = await decodeJSON(bytes) as Dataset;
        if (value.dataset !== id || !Array.isArray(value.partitions) || !value.partitions.every(p => p.context && Number.isInteger(p.rows) && p.rows >= 0 && p.json_path && p.download_path)) throw new Error('Invalid publication index.');
        metrics.requests.push({path, bytes: bytes.byteLength, elapsed: performance.now() - started, kind: 'index'});
        return value;
      })();
      this.metadata.set(id, promise);
      promise.catch(() => this.metadata.delete(id));
    }
    return promise;
  }
  async load(id: string, context: Context, signal?: AbortSignal): Promise<Loaded> {
    const started = performance.now(); const dataset = await this.dataset(id); signal?.throwIfAborted();
    const partition = dataset.partitions.find(p => sameContext(p.context, context));
    if (!partition) throw new AvailabilityError('No archived result exists for this combination. The study does not cover every geography, model or horizon.');
    const key = partition.json_path; const hit = this.cache.get(key);
    if (hit) { this.cache.delete(key); this.cache.set(key, hit); return {...hit.value, elapsed: performance.now() - started, cacheHit: true}; }
    const response = await this.fetcher(this.url(key), {signal});
    if (!response.ok) throw new Error('Archived data could not be loaded (HTTP ' + response.status + '). Please retry.');
    const bytes = new Uint8Array(await response.arrayBuffer()); signal?.throwIfAborted();
    if (bytes.byteLength > 2_000_000 && bytes[0] === 0x1f && bytes[1] === 0x8b) throw new Error('This data partition exceeds the transfer budget.');
    const payload = validatePayload(await decodeJSON(bytes), id, this.release, partition); signal?.throwIfAborted();
    if (new Set([...Object.keys(payload.context), ...payload.columns]).size !== dataset.json_columns.length ||
        dataset.json_columns.some(c => !(c in payload.context) && !payload.columns.includes(c))) throw new Error('Unexpected data fields.');
    const rows = payload.rows.map(values => ({...payload.context, ...Object.fromEntries(payload.columns.map((c,i) => [c, values[i]]))}));
    const value = {rows, dataset, partition}; const estimate = partition.json_decoded_bytes * 5;
    if (estimate <= this.maxRetainedBytes) {
      while (this.cache.size >= 24 || this.cacheStats().estimatedBytes + estimate > this.maxRetainedBytes) this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(key, {value, estimate, decoded: partition.json_decoded_bytes});
    }
    metrics.requests.push({path: key, bytes: bytes.byteLength, elapsed: performance.now() - started, kind: 'partition'});
    return {...value, elapsed: performance.now() - started, cacheHit: false};
  }
  cacheStats() { const entries = [...this.cache.values()]; return {entries: entries.length, estimatedBytes: entries.reduce((n,e) => n+e.estimate,0), decodedBytes: entries.reduce((n,e) => n+e.decoded,0), limit: this.maxRetainedBytes}; }
  clear() { this.cache.clear(); }
}

export function csvText(rows: Row[], columns?: string[]): string {
  const keys = columns || [...new Set(rows.flatMap(r => Object.keys(r)))];
  const cell = (v: Cell | undefined) => { if (v === null || v === undefined) return ''; const s = String(v); return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s; };
  return keys.map(cell).join(',') + '\r\n' + rows.map(r => keys.map(k => cell(r[k])).join(',')).join('\r\n') + '\r\n';
}
export function number(value: Cell | undefined): number | null { return typeof value === 'number' && Number.isFinite(value) ? value : null; }
export function eiaValue(row: Row, measure: string): number | null {
  const n = number(row[measure]); return n === null ? null : measure === 'sales_mwh' || measure === 'revenue_kusd' ? n/1000 : n;
}
export function yoy(rows: Row[], measure: string, frequency: string): Row[] {
  const byDate = new Map(rows.map(r => [String(r.period), r]));
  return rows.map(r => { const date = String(r.period); const previous = frequency === 'A' ? String(Number(date)-1) : String(Number(date.slice(0,4))-1)+date.slice(4);
    const a = eiaValue(r, measure); const b = byDate.has(previous) ? eiaValue(byDate.get(previous)!,measure) : null;
    return {...r, display_value: a === null || b === null || b === 0 ? null : 100*(a/b-1)}; });
}
