import { test, expect } from "@playwright/test";
test("build, undo, present and save a phrase on a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("./#communicate");
  const board = page.locator("section.board");
  await board.locator("summary").click();
  await board.getByLabel("Card language").selectOption("ru");
  for (const name of ["Я", "хочу", "воды"])
    await board.getByRole("button", { name, exact: true }).click();
  await expect(page.locator("#composer")).toHaveValue("Я хочу воды");
  await board.getByText("Undo", { exact: false }).click();
  await expect(page.locator("#composer")).toHaveValue("Я хочу");
  await board.getByRole("button", { name: "воды", exact: true }).click();
  await board.getByText("Show message").click();
  await expect(page.getByRole("dialog")).toContainText("Я хочу воды");
  await page.keyboard.press("Escape");
  await board.getByText("Save sentence").click();
  await expect(
    page.getByText("Saved to favorites", { exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".phrase-speak").filter({ hasText: "Я хочу воды" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.locator(".phrase-speak").filter({ hasText: "Я хочу воды" }),
  ).toBeVisible();
  await board.locator("summary").click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await board.getByText("Scan cards").click();
  await expect(
    board.getByRole("button", { name: "Yes", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(board.getByText("Scan cards")).toBeVisible();
});
test("profile settings remain separate across reloads", async ({ page }) => {
  await page.goto("./#settings");
  const select = page.getByLabel("Local profile", { exact: true });
  const history = page.getByLabel("Pause and hide history");
  await history.check();
  await select.selectOption("2");
  await expect(select).toHaveValue("2");
  await expect(history).not.toBeChecked();
  await select.selectOption("1");
  await expect(select).toHaveValue("1");
  await expect(history).toBeChecked();
});
test("guide opens from offline cache", async ({ page, context }) => {
  await page.goto("./");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await page.goto("./about/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "карточками",
  );
});
test("duplicate background events save the microphone clip once", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["microphone"]);
  await page.goto("./#voice");
  await page.getByLabel("Recording name").fill("Pause sample");
  await page
    .getByRole("button", { name: "Start recording", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Stop & save", exact: true }),
  ).toBeVisible();
  await page.waitForTimeout(550);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    document.dispatchEvent(new Event("visibilitychange"));
    Reflect.deleteProperty(document, "hidden");
  });
  await expect(page.getByRole("button", { name: /Pause sample/ })).toHaveCount(
    1,
  );
  await page.reload();
  await expect(page.getByRole("button", { name: /Pause sample/ })).toHaveCount(
    1,
  );
});
