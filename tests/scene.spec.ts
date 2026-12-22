import { test, expect } from "@playwright/test";

for (const width of [1280, 390]) {
  test("survey at width " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.setViewportSize({ width, height: 800 });
    await page.goto("./survey.html", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading")).toHaveText("Caelus");
    await expect(page.locator("p")).toBeHidden();
    await page.locator("#spin").click();
    await expect(page.locator("#spin")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await page.screenshot({ path: "test-results/" + width + ".png" });
    const clip = { x: width / 2 - 80, y: 240, width: 160, height: 160 };
    const before = await page.screenshot({ clip });
    await page.getByLabel("Zoom in").click();
    await page.mouse.move(0, 0);
    expect(before.equals(await page.screenshot({ clip }))).toBeFalsy();
    await page.getByLabel("Reset view").click();
    await page.getByLabel("Next planet").click();
    await page.getByText("Planet data").click();
    await expect(page.locator("dl")).toContainText("4,187 km");
    await page.getByLabel("Previous planet").click();
    await expect(page.locator("dl")).toContainText("58,230 km");
    expect(errors).toEqual([]);
  });
}
