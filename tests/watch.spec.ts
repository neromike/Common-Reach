import { test, expect, type Page } from "@playwright/test";
import { walkTo } from "./walking";

function controls(page: Page) {
  const button = (name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
  const station = (name: string) => page.getByRole("navigation").getByRole("button", { name }).click();
  const clock = (time: string) => expect(page.getByRole("banner")).toContainText(time);
  return { button, station, clock };
}

test("walk, look and operate the nearest bridge console", async ({ page }) => {
  const { button } = controls(page);
  await page.goto("./");
  const port = page.locator(".marker.target-port");
  await expect(button("Nearby objects")).toBeEnabled({ timeout: 15000 });
  await expect(page.locator(".marker")).toHaveCount(0);
  await expect(page.getByText("Current assignment")).toHaveCount(0);
  await expect(button("Use Science console")).toBeHidden();
  for (const key of ["2", "f"]) await page.keyboard.press(key);
  await expect(page.getByRole("main")).toBeHidden();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("e");
  await expect(page.getByRole("complementary", { name: "Nearby objects" })).toBeVisible();
  await button("Close details").click();
  await page.keyboard.press("m");
  await button("Forward left").click();
  await expect(port.locator(".waypoint")).toBeVisible();
  await expect(port.locator("small")).toHaveText(/\d+\.\d m/);
  await expect(page.locator(".marker")).toHaveCount(1);
  await walkTo(page, button("Use Science console"));
  await expect(port).toHaveClass(/\bnear\b/);
  await page.keyboard.press("e");
  await expect(page.locator(".inventory")).toContainText("Forward left workstation");
  await page.keyboard.press("Escape");
  await page.mouse.click(640, 360);
  await expect(page.locator(".inventory")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Science" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Use Science console")).toBeVisible();
  // Recentring the view must leave the officer at the desk.
  await page.keyboard.press("r");
  await expect(port).toHaveCount(0);
  await page.keyboard.press("m");
  await button("Forward left").click();
  await expect(button("Use Science console")).toBeVisible();
  await page.keyboard.press("m");
  await button("Forward right").click();
  await walkTo(page, button("Use Engineering console"));
  await button("Use Engineering console").click();
  await expect(page.getByRole("heading", { name: "Power & cooling" })).toBeVisible();
});

test("compare traces, resume mid-watch, publish and revisit the record", async ({ page }) => {
  const { button, station, clock } = controls(page);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem("meridian.graphics", "off"));
  // The simulation worker restores IndexedDB after the document loads.
  // Wait for the terminal to mount before checking the restored clock.
  const ready = () => expect(page.getByRole("navigation", { name: "Stations" })).toBeVisible({ timeout: 20000 });
  await page.goto("./");
  await ready();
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
  await ready();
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
    await expect(button("Nearby objects")).toBeEnabled({ timeout: 15000 });
    await button("Deck directory").tap();
    await button("Turbolift").tap();
    await expect(button("Call lift")).toBeHidden();
    await walkTo(page, button("Crew quarters"), true);
    await expect(button("Bridge")).toBeDisabled();
    await button("Crew quarters").tap();
    await expect(button("Step out")).toBeInViewport({ timeout: 15000 });
    await button("Step out").tap();
    // Wait for the first frame on the landing before starting a new touch.
    await expect(button("Nearby objects")).toBeEnabled();
    await expect(button("Deck directory")).toContainText("Crew quarters");
    await walkTo(page, page.getByRole("heading", { name: "Your cabin" }), true);
    await button("Deck directory").tap();
    const directory = page.getByRole("dialog", { name: "Deck directory" });
    await expect(directory.getByRole("button", { name: "Observation lounge" })).toBeDisabled();
    await directory.getByRole("button", { name: "Messages" }).tap();
    await expect(page.locator(".marker.target-messages .waypoint")).toBeVisible();
    await walkTo(page, button("Messages"), true);
    await button("Messages").tap();
    await expect(page.getByRole("main")).toContainText("12 m apart");
    await button("Back to crew quarters").tap();
    await expect(button("Messages")).toBeInViewport();
  });

  test("walk with the touch pad, open Science and continue in terminal mode", async ({ page }) => {
    const { button, clock, station } = controls(page);
    await page.goto("./");
    await expect(button("Nearby objects")).toBeEnabled({ timeout: 15000 });
    await button("Deck directory").tap();
    await button("Forward left").tap();
    await walkTo(page, button("Use Science console"), true);
    await button("Use Science console").tap();
    await button("Run scan").tap();
    await clock("08:02");
    await expect(page.locator(".result")).toBeInViewport();
    await button("Compare traces").tap();
    await page.getByRole("textbox").fill("Check the reference.");
    await expect(page.getByRole("navigation", { name: "Stations" })).toBeHidden();
    await button("Pause").tap();
    await page.getByRole("checkbox", { name: "First-person bridge" }).uncheck();
    await button("Resume").tap();
    await station("Engineering");
    await button("Isolate receiver").tap();
    await clock("08:04");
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
    await button("Open deck directory").tap();
    await button("Observation lounge").tap();
    await page.getByRole("dialog").getByRole("button", { name: "Crew table" }).tap();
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
