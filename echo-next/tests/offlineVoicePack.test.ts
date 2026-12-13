import { describe, expect, it } from "vitest";
import { normalizePackPhrase, splitPackedPhrase } from "../src/services/offlineVoicePack";
import { readFileSync } from "node:fs";
describe("Russian prerecorded voice pack", () => {
  it("normalizes punctuation, case and whitespace", () => {
    expect(normalizePackPhrase("  ПРИВЕТ!")).toBe("привет");
    expect(normalizePackPhrase("Ещё   немного")).toBe("еще немного");
  });
  it("constructs complete sentences without dropping words", () => {
    expect(splitPackedPhrase("Я хочу пить", ["Я", "Хочу", "Пить"])).toEqual(["Я", "Хочу", "Пить"]);
    expect(splitPackedPhrase("Я хочу яблоко", ["Я", "Хочу"])).toBeUndefined();
  });
  it("contains 199 independently addressable MP3 clips", () => {
    const root = new URL("../public/voice-pack/", import.meta.url);
    const pack = JSON.parse(readFileSync(new URL("index.json", root), "utf8"));
    expect(Object.keys(pack.phrases).length).toBe(199);
    for (const [shard, offset, length] of Object.values(pack.phrases) as number[][]) {
      const bytes = readFileSync(new URL(`pack-${shard}.bin`, root));
      expect(length).toBeGreaterThan(100);
      expect(offset + length).toBeLessThanOrEqual(bytes.length);
      expect(bytes.subarray(offset, offset + 3).toString()).toBe("ID3");
    }
  });
});

it("rejects malformed voice pack manifests without accepting incorrect offsets", async () => {
  const { isValidVoicePack } = await import("../src/services/offlineVoicePack");
  const good = { version: 2, voice: "ECHO", shards: 1, phrases: { Да: [0, 0, 10] } };
  expect(isValidVoicePack(good)).toBe(true);
  for (const entry of [[1, 0, 10], [0, -1, 10], [0, 0, 0], [0, 0.5, 10], [0, 0, Infinity]]) {
    expect(isValidVoicePack({ ...good, phrases: { Да: entry } })).toBe(false);
  }
  expect(isValidVoicePack({ ...good, shards: 1.5 })).toBe(false);
  expect(isValidVoicePack({ ...good, phrases: {} })).toBe(false);
});

it("contains 197 independently addressable female clips without replacing male recordings", async () => {
  const { isValidVoicePack } = await import("../src/services/offlineVoicePack");
  const root = new URL("../public/voice-pack-female/", import.meta.url);
  const pack = JSON.parse(readFileSync(new URL("index.json", root), "utf8"));
  expect(isValidVoicePack(pack)).toBe(true);
  expect(pack.voice).toBe("ECHO Female");
  expect(Object.keys(pack.phrases)).toHaveLength(197);
  expect(pack.phrases["У меня болит грудь"]).toBeDefined();
  expect(pack.phrases["Я хочу пить"]).toBeDefined();
  for (const [shard, offset, length] of Object.values(pack.phrases) as number[][]) {
    const bytes = readFileSync(new URL(`pack-${shard}.bin`, root));
    expect(offset + length).toBeLessThanOrEqual(bytes.length);
    expect(bytes.subarray(offset, offset + 3).toString()).toBe("ID3");
  }
});
