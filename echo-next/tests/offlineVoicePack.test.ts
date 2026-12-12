import { describe, expect, it } from "vitest";
import { normalizePackPhrase } from "../src/services/offlineVoicePack";
import { readFileSync } from "node:fs";
describe("Russian prerecorded voice pack", () => {
  it("normalizes punctuation, case and whitespace", () => {
    expect(normalizePackPhrase("  ПРИВЕТ!")).toBe("привет");
    expect(normalizePackPhrase("Ещё   немного")).toBe("еще немного");
  });
  it("contains at least 200 independently addressable MP3 clips", () => {
    const root = new URL("../public/voice-pack/", import.meta.url);
    const pack = JSON.parse(readFileSync(new URL("index.json", root), "utf8"));
    expect(Object.keys(pack.phrases).length).toBeGreaterThanOrEqual(200);
    for (const [shard, offset, length] of Object.values(pack.phrases) as number[][]) {
      const bytes = readFileSync(new URL(`pack-${shard}.bin`, root));
      expect(length).toBeGreaterThan(100);
      expect(offset + length).toBeLessThanOrEqual(bytes.length);
      expect(bytes.subarray(offset, offset + 3).toString()).toBe("ID3");
    }
  });
});
