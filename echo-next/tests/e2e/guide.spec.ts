import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const [width, height] of [
  [320, 568],
  [1280, 800],
  [667, 375],
]) {
  test(
    "first visit highlights real controls and finishes at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("./#library");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Back" })).toBeDisabled();
      await dialog.getByText("Next").click();
      await dialog.getByText("Back").click();
      const targets = [
        ".communicate-grid .phrase-speak",
        "#composer",
        ".voice-engine-nav",
        "#offline-pack button",
        "#supertonic-voice-engine h2",
        ".category-list .section-head",
        "[data-guide=appearance]",
      ];
      for (const [i, selector] of targets.entries()) {
        await expect(dialog.getByRole("progressbar")).toHaveAttribute(
          "value",
          String(i + 1),
        );
        await expect(dialog.getByRole("heading")).toBeFocused();
        const ring = page.locator(".guide-ring");
        await expect
          .poll(async () => {
            const box = await ring.boundingBox(),
              el = await page.locator(selector).first().boundingBox(),
              modal = await dialog.boundingBox();
            return !!(
              box &&
              el &&
              modal &&
              Math.abs(box.y + 5 - el.y) < 2 &&
              Math.abs(box.x + 5 - el.x) < 2 &&
              box.y >= 0 &&
              box.y + box.height <= modal.y &&
              modal.x >= 0 &&
              modal.x + modal.width <= width
            );
          })
          .toBeTruthy();
        await dialog
          .getByRole("button", { name: i === 6 ? "Finish" : "Next" })
          .click();
      }
      await expect(dialog).toHaveCount(0);
      await expect(page.locator(".category-list")).toBeVisible();
      expect(
        await page.evaluate(() => localStorage.getItem("echo-guide-v1")),
      ).toBe("done");
      await page.reload();
      await expect(page.locator(".category-list")).toBeVisible();
      await expect(dialog).toHaveCount(0);
    },
  );
}
test("skip, replay offline, escape, and retain profile settings", async ({
  page,
  context,
}) => {
  await page.goto("./#settings");
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Skip").click();
  expect(await page.evaluate(() => localStorage.getItem("echo-guide-v1"))).toBe(
    "skipped",
  );
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  const replay = page.getByRole("button", { name: "Restart guide" });
  await expect(replay).toBeVisible();
  await replay.click();
  for (let i = 0; i < 6; i++) await dialog.getByText("Next").click();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(replay).toBeFocused();
});
test("guide accessibility and interface translations", async ({ page }) => {
  await page.goto("./#settings");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(
    (
      await new AxeBuilder({ page })
        .include(".echo-guide")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.keyboard.press("Escape");
  for (const [code, restart, next] of [
    ["ru", "Пройти обучение заново", "Далее"],
    ["be", "Прайсці навучанне нанова", "Далей"],
  ]) {
    await page.locator(".settings-grid select").first().selectOption(code);
    await page.getByText(restart, { exact: true }).click();
    await dialog.getByText(next, { exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.locator(".settings-grid select").first()).toHaveValue(
      code,
    );
  }
});
