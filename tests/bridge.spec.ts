import { test, expect, type Page } from "@playwright/test";
import { fieldOfView, inCabin, lift, podium, walk } from "../src/bridge/locations";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("the bridge caps horizontal perspective and keeps the player inside the room", () => {
  for (const aspect of [0.46, 1, 4 / 3, 16 / 9, 21 / 9, 32 / 9]) {
    const angle = fieldOfView(aspect);
    expect(angle).toBeLessThanOrEqual(60);
    const horizontal = 2 * Math.atan(aspect * Math.tan(angle * Math.PI / 360)) * 180 / Math.PI;
    expect(horizontal).toBeLessThanOrEqual(76.001);
  }
  const p = { x: 0, z: 3.25 };
  walk(p, 0, -100, 0);
  expect(p.z).toBeGreaterThan(podium.z + podium.radius);
  walk(p, 0, 100, 0);
  expect(p.z).toBeLessThan(lift.z);
  walk(p, 0, 5, 0.1);
  expect(p.z).toBeLessThan(lift.z);
  walk(p, 0, 5, 1);
  expect(inCabin(p)).toBe(true);
  expect(p.z).toBeLessThan(lift.z + lift.depth);
  walk(p, 0, -4.5, 1);
  expect(p.z).toBeLessThan(lift.z - 2);
  walk(p, 3, 0, 1);
  expect(p.x).toBeCloseTo(3);
  walk(p, 0, 10, 1);
  expect(p.z).toBeLessThan(lift.z - 1.8);
});

test("console assignments persist and Tactical orders use the same campaign", async ({ page }) => {
  await page.goto("./");
  await button(page, "Configure Forward left workstation").click();
  const settings = page.getByRole("dialog", { name: "Configure workstation" });
  await expect(settings.getByRole("button", { pressed: true })).toHaveText("Science");
  await settings.getByRole("button", { name: "Tactical" }).click();
  await expect(button(page, "Use Tactical console")).toBeVisible();
  await page.reload();
  await expect(page.locator(".marker.near")).toContainText("Tactical");
  await page.keyboard.press("e");
  await expect(page.getByRole("heading", { name: "Kepler approach" })).toBeVisible();
  await button(page, "Track probe by optics").click();
  await expect(page.getByRole("img", { name: /Optical track recorded/ })).toBeVisible();
  await expect(page.getByText("28 min left")).toBeVisible();
  await button(page, "Review departure options").click();
  await expect(page.getByRole("heading", { name: "Command", exact: true })).toBeVisible();
  await page.keyboard.press("1");
  await page.keyboard.press("f");
  await settings.getByRole("combobox").selectOption("aftLeft");
  await settings.getByRole("button", { name: "Command" }).click();
  await page.keyboard.press("l");
  await button(page, "Use Command console").click();
  await expect(page.getByRole("banner")).toContainText("08:02");
  await page.keyboard.press("6");
  await expect(page.getByText("28 min left")).toBeVisible();
});

test("Meridian answers from the current readings and restores the player's view", async ({ page }) => {
  await page.goto("./");
  await expect(button(page, "Talk to Meridian")).toBeVisible();
  await page.keyboard.press("d");
  const near = page.locator(".marker.near");
  await expect(near).toContainText("Engineering");
  const pose = await near.getAttribute("style");
  await button(page, "Talk to Meridian").click();
  const field = page.getByRole("textbox", { name: "Ask Meridian" });
  await field.fill("How hot is the receiver?");
  await field.press("Enter");
  await expect(page.getByRole("log")).toContainText("Receiver heat is 18%");
  await page.keyboard.press("Escape");
  await expect(near).toHaveAttribute("style", pose!);
  await page.keyboard.press("6");
  await button(page, "Track probe by optics").click();
  await expect(page.getByRole("banner")).toContainText("08:02");
  await page.keyboard.press("c");
  await expect(field).toHaveValue("");
  await button(page, "Receiver heat").click();
  await expect(page.getByRole("log")).toContainText("Receiver heat is 16%");
  await button(page, "Open Engineering").click();
  await expect(page.getByRole("heading", { name: "Power & cooling" })).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("08:02");
});

test("walk through the automatic doors, travel from inside and return", async ({ page }) => {
  await page.goto("./");
  await expect(button(page, "Use Science console")).toBeVisible();
  await button(page, "Face lift").click();
  await expect(button(page, "Call lift")).toBeVisible();
  const travel = button(page, "Travel to lounge");
  await expect(travel).toBeHidden();
  await page.keyboard.down("w");
  await expect(travel).toBeVisible({ timeout: 20000 });
  await page.keyboard.up("w");
  await page.keyboard.press("e");
  await expect(page.getByRole("heading", { name: "Morning over Caelus" })).toBeVisible({ timeout: 10000 });
  await button(page, "Back to bridge").click();
  await page.keyboard.down("w");
  await expect(button(page, "Use Science console")).toBeVisible({ timeout: 15000 });
  await page.keyboard.up("w");
  await expect(page.getByRole("banner")).toContainText("08:00");
});
