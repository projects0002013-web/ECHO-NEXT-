type Entry = [number, number, number];
type Pack = { version: number; voice: string; shards: number; phrases: Record<string, Entry> };
export type OfflineVoice = "male" | "female";
const cacheName = (voice: OfflineVoice) => voice === "female" ? "echo-russian-female-voice-pack-v2" : "echo-russian-voice-pack-v2";
const base = (voice: OfflineVoice) => new URL(import.meta.env.BASE_URL + (voice === "female" ? "voice-pack-female/" : "voice-pack/"), location.origin);
const url = (file: string, voice: OfflineVoice) => new URL(file, base(voice)).href;
export const normalizePackPhrase = (text: string) =>
  text.trim().normalize("NFC").toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/[.!?…]+$/u, "").trim().replace(/\s+/g, " ");
export function isValidVoicePack(value: unknown): value is Pack {
  if (!value || typeof value !== "object") return false;
  const p = value as Pack;
  if (p.version !== 2 || typeof p.voice !== "string" || !Number.isInteger(p.shards) || p.shards < 1 || p.shards > 100 || !p.phrases || typeof p.phrases !== "object" || Array.isArray(p.phrases)) return false;
  const entries = Object.entries(p.phrases);
  return entries.length > 0 && entries.length <= 10000 && entries.every(([phrase, entry]) =>
    !!phrase.trim() && Array.isArray(entry) && entry.length === 3 &&
    entry.every(Number.isSafeInteger) && entry[0] >= 0 && entry[0] < p.shards &&
    entry[1] >= 0 && entry[2] > 0 && Number.isSafeInteger(entry[1] + entry[2]));
}
async function index(cache: Cache, voice: OfflineVoice): Promise<Pack | undefined> {
  const response = await cache.match(url("index.json", voice));
  if (!response) return;
  const pack: unknown = await response.json().catch(() => undefined);
  return isValidVoicePack(pack) ? pack : undefined;
}
export async function voicePackStatus(voice: OfflineVoice = "male"): Promise<number> {
  if (!("caches" in globalThis)) return 0;
  const cache = await caches.open(cacheName(voice));
  const pack = await index(cache, voice);
  if (!pack) return 0;
  for (let i = 0; i < pack.shards; i++) {
    if (!await cache.match(url(`pack-${i}.bin`, voice))) return 0;
  }
  return Object.keys(pack.phrases).length;
}
export async function installVoicePack(progress: (done: number, total: number) => void, voice: OfflineVoice = "male"): Promise<number> {
  const cache = await caches.open(cacheName(voice));
  const response = await fetch(url("index.json", voice));
  if (!response.ok) throw new Error("Voice pack unavailable");
  const pack = await response.json() as Pack;
  if (!isValidVoicePack(pack)) throw new Error("Invalid voice pack");
  progress(0, pack.shards);
  const downloaded: ArrayBuffer[] = [];
  let totalBytes = 0;
  for (let i = 0; i < pack.shards; i++) {
    const key = url(`pack-${i}.bin`, voice);
    const audio = await fetch(key);
    if (!audio.ok) throw new Error("Voice pack download interrupted");
    const bytes = await audio.arrayBuffer();
    totalBytes += bytes.byteLength;
    if (totalBytes > 64 * 1024 * 1024) throw new Error("Voice pack exceeds the download limit");
    for (const [shard, offset, length] of Object.values(pack.phrases)) {
      if (shard === i && (offset < 0 || length <= 0 || offset + length > bytes.byteLength)) throw new Error("Incomplete voice pack");
    }
    downloaded.push(bytes);
    progress(i + 1, pack.shards);
  }
  for (let i = 0; i < downloaded.length; i++) await cache.put(url(`pack-${i}.bin`, voice), new Response(downloaded[i]));
  await cache.put(url("index.json", voice), new Response(JSON.stringify(pack)));
  return Object.keys(pack.phrases).length;
}
export async function listPackedPhrases(voice: OfflineVoice = "male"): Promise<string[]> {
  if (!("caches" in globalThis)) return [];
  const pack = await index(await caches.open(cacheName(voice)), voice);
  return pack ? Object.keys(pack.phrases) : [];
}
export async function getPackedSpeech(text: string, voice: OfflineVoice = "male"): Promise<Blob | undefined> {
  if (!("caches" in globalThis)) return;
  const cache = await caches.open(cacheName(voice));
  const pack = await index(cache, voice);
  if (!pack) return;
  const normalized = normalizePackPhrase(text);
  if (!normalized) return;
  const exact = Object.hasOwn(pack.phrases, text.trim()) ? pack.phrases[text.trim()] : undefined;
  const match = exact ? [text, exact] as [string, Entry] : Object.entries(pack.phrases).find(([phrase]) => normalizePackPhrase(phrase) === normalized);
  if (!match) return;
  const [shard, offset, length] = match[1];
  const response = await cache.match(url(`pack-${shard}.bin`, voice));
  if (!response) return;
  const bytes = await response.arrayBuffer();
  if (offset + length > bytes.byteLength) return;
  return new Blob([bytes.slice(offset, offset + length)], { type: "audio/mpeg" });
}

/** Only use a complete sequence: never omit an unknown word. */
export function splitPackedPhrase(text: string, phrases: string[]): string[] | undefined {
  const words = normalizePackPhrase(text).split(/\s+/u);
  if (words.length < 2 || words.length > 100) return;
  const available = new Map(phrases.map(p => [normalizePackPhrase(p), p]));
  const paths: (string[] | undefined)[] = Array(words.length + 1);
  paths[words.length] = [];
  for (let i = words.length - 1; i >= 0; i--) {
    for (let j = words.length; j > i; j--) {
      const phrase = available.get(words.slice(i, j).join(" "));
      if (phrase && paths[j]) { paths[i] = [phrase, ...paths[j]!]; break; }
    }
  }
  return paths[0];
}
export async function getPackedSequence(text: string, voice: OfflineVoice = "male"): Promise<Blob[] | undefined> {
  const exact = await getPackedSpeech(text, voice);
  if (exact) return [exact];
  const sequence = splitPackedPhrase(text, await listPackedPhrases(voice));
  if (!sequence) return;
  const blobs = await Promise.all(sequence.map(p => getPackedSpeech(p, voice)));
  if (blobs.every((b): b is Blob => !!b)) return blobs;
}
