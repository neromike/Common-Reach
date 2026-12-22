import { test, expect } from "@playwright/test";

test("the installed build reloads both the watch and orbital survey offline", async ({ context, page }) => {
  await page.addInitScript(() => localStorage.setItem("meridian.graphics", "off"));
  await page.goto("./");
  const verifyPack = async () => {
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("Offline ready", { timeout: 30_000 });
  };
  await verifyPack();
  // The registration can outlive a cached file. Reopening online should repair it.
  const removed = await page.evaluate(async () => {
    const key = (await caches.keys()).find(name => name.startsWith("common-reach:"))!;
    return (await caches.open(key)).delete("./survey.html");
  });
  expect(removed).toBe(true);
  await page.reload();
  await verifyPack();

  await context.setOffline(true);
  const game = await page.reload();
  expect(game?.fromServiceWorker()).toBe(true);
  await page.getByRole("navigation").getByRole("button", { name: "Science" }).click();
  await expect(page.getByRole("heading", { name: "Science", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Run scan" }).click();
  await expect(page.getByRole("banner")).toContainText("08:02");
  await verifyPack();

  const survey = await page.goto("./survey.html");
  expect(survey?.fromServiceWorker()).toBe(true);
  await expect(page.getByRole("heading", { name: "Caelus" })).toBeVisible();
  await page.goto("./");
  await expect(page.getByRole("banner")).toContainText("08:02");
});
