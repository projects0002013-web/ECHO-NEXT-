type Entry = [number, number, number];
type Pack = { version: number; voice: string; shards: number; phrases: Record<string, Entry> };
const CACHE = "echo-russian-voice-pack-v1";
const base = () => new URL(import.meta.env.BASE_URL + "voice-pack/", location.origin);
const url = (file: string) => new URL(file, base()).href;
export const normalizePackPhrase = (text: string) =>
  text.normalize("NFC").toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/[.!?…]+$/u, "").trim().replace(/\s+/g, " ");
async function index(cache: Cache): Promise<Pack | undefined> {
  const response = await cache.match(url("index.json"));
  return response ? await response.json() as Pack : undefined;
}
export async function voicePackStatus(): Promise<number> {
  if (!("caches" in globalThis)) return 0;
  const cache = await caches.open(CACHE);
  const pack = await index(cache);
  if (!pack) return 0;
  for (let i = 0; i < pack.shards; i++) {
    if (!await cache.match(url(`pack-${i}.bin`))) return 0;
  }
  return Object.keys(pack.phrases).length;
}
export async function installVoicePack(progress: (done: number, total: number) => void): Promise<number> {
  const cache = await caches.open(CACHE);
  const response = await fetch(url("index.json"));
  if (!response.ok) throw new Error("Voice pack unavailable");
  const pack = await response.json() as Pack;
  if (pack.version !== 1 || pack.shards < 1 || pack.shards > 100) throw new Error("Invalid voice pack");
  progress(0, pack.shards);
  for (let i = 0; i < pack.shards; i++) {
    const key = url(`pack-${i}.bin`);
    const audio = await fetch(key);
    if (!audio.ok) throw new Error("Voice pack download interrupted");
    const bytes = await audio.arrayBuffer();
    for (const [shard, offset, length] of Object.values(pack.phrases)) {
      if (shard === i && (offset < 0 || length <= 0 || offset + length > bytes.byteLength)) throw new Error("Incomplete voice pack");
    }
    await cache.put(key, new Response(bytes));
    progress(i + 1, pack.shards);
  }
  await cache.put(url("index.json"), new Response(JSON.stringify(pack)));
  return Object.keys(pack.phrases).length;
}
export async function listPackedPhrases(): Promise<string[]> {
  if (!("caches" in globalThis)) return [];
  const pack = await index(await caches.open(CACHE));
  return pack ? Object.keys(pack.phrases) : [];
}
export async function getPackedSpeech(text: string): Promise<Blob | undefined> {
  if (!("caches" in globalThis)) return;
  const cache = await caches.open(CACHE);
  const pack = await index(cache);
  if (!pack) return;
  const normalized = normalizePackPhrase(text);
  if (!normalized) return;
  const exact = Object.hasOwn(pack.phrases, text.trim()) ? pack.phrases[text.trim()] : undefined;
  const match = exact ? [text, exact] as [string, Entry] : Object.entries(pack.phrases).find(([phrase]) => normalizePackPhrase(phrase) === normalized);
  if (!match) return;
  const [shard, offset, length] = match[1];
  const response = await cache.match(url(`pack-${shard}.bin`));
  if (!response) return;
  const bytes = await response.arrayBuffer();
  if (offset + length > bytes.byteLength) return;
  return new Blob([bytes.slice(offset, offset + length)], { type: "audio/mpeg" });
}
