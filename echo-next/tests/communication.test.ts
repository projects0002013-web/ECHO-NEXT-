import { it, expect } from "vitest";
import { predict, matches } from "../src/services/communication";
import {
  initialState,
  exportCards,
  readCards,
  exportBackup,
  restoreBackup,
  loadState,
  saveState,
} from "../src/database/store";
it("ranks next words and complete history entries by frequency", () => {
  expect(predict("I ", ["I need water", "I want", "I need help"])).toEqual([
    "I need",
    "I want",
  ]);
  expect(predict("", ["Yes", "No", "No"])).toEqual(["No", "Yes"]);
});
it("matches concept groups and requires every search token", () => {
  expect(matches("I need water.", "вода need")).toBe(true);
  expect(matches("I need water.", "вода боль")).toBe(false);
});
it("exports only cards, remaps references and rejects altered files", async () => {
  const s = initialState();
  s.history.push({ id: "a", text: "secret", at: 1 });
  const raw = await exportCards(s);
  expect(raw).not.toContain("secret");
  const cards = await readCards(raw);
  expect(cards.categories[0].id).not.toBe(s.categories[0].id);
  expect(cards.phrases[0].categoryId).toBe(cards.categories[0].id);
  await expect(readCards(raw.replace("Everyday", "Changed"))).rejects.toThrow();
});
it("checks backup before opening a write transaction", async () => {
  const s = initialState();
  await saveState(s);
  const raw = await exportBackup(s);
  await expect(
    restoreBackup(raw.replace("Everyday", "Changed")),
  ).rejects.toThrow(/checksum/);
  expect(await loadState()).toEqual(s);
});
