// Usage: node scripts/pack-audio.mjs <input directory> <new output directory> <voice label>
// Input files: one MP3 per complete phrase, named exactly as the spoken phrase.
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
const [input, output, voice] = process.argv.slice(2);
if (!input || !output || !voice?.trim()) throw new Error("Usage: node scripts/pack-audio.mjs INPUT NEW_OUTPUT VOICE");
const names = (await readdir(resolve(input), { withFileTypes: true })).filter(e => e.isFile() && /\.mp3$/i.test(e.name)).map(e => e.name).sort();
if (!names.length || names.length > 10000) throw new Error("Expected 1–10000 named MP3 recordings");
const phrases = Object.create(null);
const shards = [];
let parts = [], offset = 0, total = 0;
function flush() {
  if (!parts.length) return;
  shards.push(Buffer.concat(parts)); parts = []; offset = 0;
}
for (const name of names) {
  const phrase = name.slice(0, -4).normalize("NFC").trim();
  if (!phrase || Object.hasOwn(phrases, phrase)) throw new Error("Invalid or duplicate phrase: " + name);
  const data = await readFile(join(resolve(input), name));
  if (data.length < 100 || !(data.subarray(0, 3).toString() === "ID3" || (data[0] === 255 && (data[1] & 224) === 224))) throw new Error("Not an MP3: " + name);
  total += data.length;
  if (total > 64 * 1024 * 1024) throw new Error("Pack exceeds 64 MiB");
  if (offset && offset + data.length > 1024 * 1024) flush();
  phrases[phrase] = [shards.length, offset, data.length];
  parts.push(data); offset += data.length;
}
flush();
if (shards.length > 100) throw new Error("Pack exceeds 100 shards");
await mkdir(resolve(output)); // Never overwrite an existing pack.
for (const [i, data] of shards.entries()) await writeFile(join(resolve(output), `pack-${i}.bin`), data, { flag: "wx" });
await writeFile(join(resolve(output), "index.json"), JSON.stringify({version:2, voice, shards:shards.length, phrases}), {flag:"wx"});
console.log(`Packed ${names.length} recordings in ${shards.length} shards (${total} bytes).`);
