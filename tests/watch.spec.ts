import { test, expect, type Page } from "@playwright/test";

function controls(page: Page) {
  const button = (name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
  const station = (name: string) => page.getByRole("navigation").getByRole("button", { name }).click();
  const clock = (time: string) => expect(page.getByRole("banner")).toContainText(time);
  return { button, station, clock };
}

test("walk, look and operate the nearest bridge console", async ({ page }) => {
  await page.goto("./");
  const marker = page.locator(".marker.near");
  await expect(marker).toContainText("Science");
  const start = await marker.getAttribute("style");
  await page.keyboard.press("w");
  await expect(marker).not.toHaveAttribute("style", start!);
  await page.keyboard.press("r");
  await expect(marker).toHaveAttribute("style", start!);
  await page.keyboard.press("ArrowRight");
  await expect(marker).not.toHaveAttribute("style", start!);
  await page.keyboard.press("e");
  await expect(page.getByRole("heading", { name: "Science" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(marker).toBeVisible();
  await page.keyboard.press("r");
  await page.keyboard.press("d");
  await expect(marker).toContainText("Engineering");
  await marker.click();
  await expect(page.getByRole("heading", { name: "Power & cooling" })).toBeVisible();
});

test("compare traces, resume mid-watch, publish and revisit the record", async ({ page }) => {
  const { button, station, clock } = controls(page);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("./");
  await button("View briefing").click();
  await expect(page.getByRole("main")).toContainText("12 m apart");
  await button("Open Science").click();
  await button("Run scan").click();
  await clock("08:02");
  await button("Compare traces").click();
  await expect(page.getByRole("combobox", { name: "Compare with" })).toHaveValue("1");
  await expect(page.getByText(/No displacement detected/).filter({ visible: true })).toBeVisible();
  await page.getByRole("textbox").fill("Verify phase 3 with a separate clock.");
  await button("Save note").click();
  await expect(button("Save note")).toBeDisabled();
  await button("Review hypotheses").click();
  await button(/Field coupling/).click();
  await expect(button(/Field coupling/)).toHaveAttribute("aria-pressed", "true");
  await station("Engineering");
  await button("Isolate receiver").click();
  await clock("08:04");
  await button("Pause").click();
  await button("Save now").click();
  await expect(page.getByRole("dialog")).toContainText("Saved on this device");
  await page.reload();
  await clock("08:04");
  await station("Science");
  await button("Active ranging").click();
  await button("6 min · Fine").click();
  await expect(page.locator(".scanner")).toContainText("96 kW");
  await button("Run scan").click();
  await clock("08:10");
  await expect(page.locator(".result")).toContainText("Peak +6 m");
  await button("Hypotheses").click();
  await expect(button(/Field coupling/)).toHaveAttribute("aria-pressed", "true");
  await expect(button(/Field coupling/)).toContainText("Supported");
  await station("Command");
  await button(/Publish the diagnosis/).click();
  await button("Send recommendation").click();
  await button("Join Tomas").click();
  await expect(page.getByRole("main")).toContainText("pilot handbook");
  await button("Start next watch").click();
  await expect(page.getByRole("main")).toContainText("A Second Position");
  await button("Library").click();
  await expect(page.getByRole("main")).toContainText("Verify phase 3 with a separate clock.");
  await page.getByText("Saved traces (3)").click();
  await expect(page.getByRole("main")).toContainText("±0.25 m");
  await station("Engineering");
  await expect(button("Isolate receiver")).toBeDisabled();
  expect(errors).toEqual([]);
});

test.describe("phone bridge", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("walk into the lift and use its panel on a narrow screen", async ({ page }) => {
    const { button } = controls(page);
    await page.goto("./");
    await expect(button("Talk to Meridian")).toBeVisible({ timeout: 15000 });
    await button("Face lift").tap();
    await expect(button("Call lift")).toBeVisible();
    const pad = (await page.locator(".joystick").boundingBox())!;
    const touch = await page.context().newCDPSession(page);
    const point = { x: pad.x + pad.width / 2, y: pad.y + 12 };
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
    await expect(button("Travel to lounge")).toBeInViewport({ timeout: 20000 });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await button("Travel to lounge").tap();
    await expect(page.getByRole("heading", { name: "Morning over Caelus" })).toBeVisible({ timeout: 10000 });
  });

  test("walk with the touch pad, open Science and continue in terminal mode", async ({ page }) => {
    const { button, clock, station } = controls(page);
    await page.goto("./");
    const marker = page.locator(".marker").filter({ has: button("Use Science console") });
    await expect(marker).toBeVisible();
    const initial = await marker.getAttribute("style");
    const pad = (await page.locator(".joystick").boundingBox())!;
    const touch = await page.context().newCDPSession(page);
    const point = { x: pad.x + pad.width / 2, y: pad.y + 12 };
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
    await expect(marker).not.toHaveAttribute("style", initial!);
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await button("Recenter view").tap();
    await expect(marker).toHaveAttribute("style", initial!);
    await button("Use Science console").tap();
    await button("Run scan").tap();
    await clock("08:02");
    await expect(page.locator(".result")).toBeInViewport();
    await button("Compare traces").tap();
    await page.getByRole("textbox").fill("Check the reference.");
    await station("Engineering");
    await button("Isolate receiver").tap();
    await clock("08:04");
    await button("Pause").tap();
    await page.getByRole("checkbox", { name: "First-person bridge" }).uncheck();
    await button("Resume").tap();
    await page.reload();
    await clock("08:04");
    await expect(page.locator("canvas")).toHaveCount(0);
    await station("Science");
    await button("Compare traces").tap();
    await expect(page.getByRole("textbox")).toHaveValue("Check the reference.");
  });
});

test.describe("portrait terminal without WebGL", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("share breakfast and authorize a cautious departure by touch", async ({ page }) => {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind: string, ...args: unknown[]) {
        return kind === "webgl2" ? null : get.call(this, kind, ...args);
      } as typeof get;
    });
    await page.goto("./");
    const { button, station, clock } = controls(page);
    await expect(page.getByRole("alert")).toContainText("WebGL 2");
    await button("Dismiss").tap();
    await button("Ship computer").tap();
    await button("Where’s the lift?").tap();
    await expect(page.getByRole("log")).toContainText("Deck 04");
    await button("Close computer").tap();
    await button("Lounge").tap();
    await button("Breakfast with Imani").tap();
    await expect(page.getByRole("main")).toContainText("eclipse");
    await clock("08:05");
    await station("Science");
    await button("Run scan").tap();
    await clock("08:07");
    await expect(page.locator(".result")).toBeInViewport();
    await station("Command");
    await button(/Guide by optics/).tap();
    await button("Send recommendation").tap();
    await expect(page.getByRole("main")).toContainText("safely past the probe");
    await button("Join Tomas").tap();
    await expect(page.getByRole("main")).toContainText("thanking us");
    await page.reload();
    await clock("08:07");
    await button("View debrief").tap();
    await expect(page.getByRole("main")).toContainText("remains unresolved");
    expect(await page.locator("main").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
});
