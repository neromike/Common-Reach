import { test, expect, type Page } from "@playwright/test";
import { fieldOfView, inCabin, inOffice, lift, office, podium, walk, walkArea } from "../src/bridge/locations";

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

test("the captain’s room shares a wall with the bridge and only the open gap is walkable", () => {
  const area = walkArea("bridge", []);
  const p = { x: 0, z: office.z };
  walk(p, 20, 0, 1, area, 0.1);
  expect(inOffice(p)).toBe(false);
  walk(p, 0, -3, 0, area, 1);
  walk(p, 20, 0, 0, area, 1);
  expect(inOffice(p)).toBe(false);
  walk(p, 0, 3, 0, area, 1);
  walk(p, 20, 0, 0, area, 1);
  expect(inOffice(p)).toBe(true);
  expect(p.x).toBeLessThan(office.x + office.length);
  walk(p, 0, 20, 0, area);
  expect(p.z).toBeLessThan(office.z + office.halfWidth);
  walk(p, -20, 0, 0, area, 1);
  expect(inOffice(p)).toBe(true);
  walk(p, 0, office.z - p.z, 0, area);
  walk(p, -4, 0, 0, area, 1);
  expect(inOffice(p)).toBe(false);
});

test("furniture and walls block large movement steps on each deck", () => {
  for (const id of ["lounge", "quarters", "workroom"] as const) {
    const area = walkArea(id, [{ x: 2, z: 2, width: 2, depth: 1, angle: 0.2 }]);
    const p = { x: 2, z: 6 };
    walk(p, 0, -4, 0, area);
    expect(p.z).toBeGreaterThan(2.5);
    walk(p, -2, 0, 0, area);
    walk(p, 0, -20, 0, area);
    expect(p.z).toBe(area.forward);
    walk(p, -40, 0, 0, area);
    expect(p.x).toBe(-area.width);
  }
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

test("walk to the captain’s desk, consult the library and return to the bridge", async ({ page }) => {
  await page.goto("./");
  await expect(button(page, "Use Science console")).toBeVisible();
  await expect(button(page, "Captain’s desk")).toBeHidden();
  await button(page, "Face captain’s room").click();
  await page.keyboard.down("w");
  await expect(button(page, "Face bridge")).toBeVisible({ timeout: 20000 });
  await page.keyboard.up("w");
  await expect(button(page, "Use Engineering console")).toBeHidden();
  await button(page, "Captain’s desk").click();
  await expect(page.getByRole("heading", { name: "Command", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await button(page, "Library").click();
  await expect(page.getByRole("heading", { name: "Research library" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("b");
  await page.keyboard.down("w");
  await expect(button(page, "Face captain’s room")).toBeVisible({ timeout: 15000 });
  await page.keyboard.up("w");
  await page.keyboard.press("r");
  await expect(button(page, "Use Science console")).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("08:00");
});

test("the bridge watch boards keep Tactical and Operations available", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("./");
  await expect(button(page, "Use Science console")).toBeVisible();
  // Both 3D screens are clickable at the entry point, before the labels
  // appear on approach. Aim at the outer half of each on a 16:9 display.
  await page.mouse.click(136, 356);
  await expect(page.getByRole("heading", { name: "Kepler approach" })).toBeVisible();
  await button(page, "Track probe by optics").click();
  await page.keyboard.press("Escape");
  await expect(button(page, "Use Science console")).toBeVisible();
  await page.mouse.click(1118, 356);
  await expect(page.getByRole("heading", { name: "Helm & coordination" })).toBeVisible();
  await page.keyboard.press("m");
  const directory = page.getByRole("dialog", { name: "Deck directory" });
  await expect(directory.getByRole("button", { name: "Flight plot" })).toBeVisible();
  await expect(directory.getByRole("button", { name: "Systems status" })).toBeVisible();
  await directory.getByRole("button", { name: "Captain’s desk" }).click();
  await expect(page.getByRole("heading", { name: "Command", exact: true })).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("08:02");
});

test("walk through the automatic doors, travel from inside and return", async ({ page }) => {
  await page.goto("./");
  await expect(button(page, "Use Science console")).toBeVisible();
  await button(page, "Face lift").click();
  await expect(button(page, "Call lift")).toBeVisible();
  const travel = button(page, "Choose deck");
  await expect(travel).toBeHidden();
  await page.keyboard.down("w");
  await expect(travel).toBeVisible({ timeout: 20000 });
  await page.keyboard.up("w");
  await page.keyboard.press("e");
  const liftPanel = page.getByRole("dialog", { name: "Lift" });
  await expect(liftPanel.getByRole("button", { name: "Bridge" })).toBeDisabled();
  await liftPanel.getByRole("button", { name: "Observation lounge" }).click();
  await expect(button(page, "Step out")).toBeVisible({ timeout: 15000 });
  await page.keyboard.down("w");
  await expect(button(page, "Crew table")).toBeVisible();
  await page.keyboard.up("w");
  await button(page, "Crew table").click();
  await expect(page.getByRole("heading", { name: "Morning over Caelus" })).toBeVisible();
  await button(page, "Back to observation lounge").click();
  await page.keyboard.press("l");
  await page.keyboard.down("w");
  await expect(travel).toBeVisible({ timeout: 15000 });
  await page.keyboard.up("w");
  await travel.click();
  await page.keyboard.press("1");
  await expect(button(page, "Step out")).toBeVisible({ timeout: 15000 });
  await page.keyboard.down("w");
  await expect(button(page, "Use Science console")).toBeVisible({ timeout: 15000 });
  await page.keyboard.up("w");
  await expect(page.getByRole("banner")).toContainText("08:00");
});



test("visit the workroom and quarters, operate their equipment and resume there", async ({ page }) => {
  await page.goto("./");
  await expect(button(page, "Use Science console")).toBeVisible({ timeout: 15000 });
  await page.keyboard.press("m");
  await page.keyboard.press("2");
  await button(page, "Receiver").click();
  await button(page, "Isolate receiver").click();
  await expect(page.getByRole("banner")).toContainText("08:02");
  await page.keyboard.press("Escape");
  await button(page, "Scout bay").click();
  await expect(button(page, "Deploy scout")).toBeEnabled();
  await page.keyboard.press("Escape");
  await button(page, "Field manual").click();
  await expect(page.getByRole("heading", { name: "Testing the reference" })).toBeVisible();
  await button(page, "Deck directory").click();
  await button(page, "Your quarters").click();
  await button(page, "Evening lighting").click();
  await expect(button(page, "Day lighting")).toBeVisible();
  await page.reload();
  await expect(button(page, "Day lighting")).toBeVisible({ timeout: 15000 });
  await button(page, "Messages").click();
  await expect(page.getByRole("main")).toContainText("Suggested next step");
  await page.keyboard.press("Escape");
  await page.keyboard.press("m");
  await page.getByRole("dialog").getByRole("button", { name: "Personal records" }).click();
  await expect(page.getByRole("heading", { name: "Research library" })).toBeVisible();
  await page.keyboard.press("1");
  await expect(button(page, "Use Engineering console")).toBeVisible();
  await button(page, "Use Engineering console").click();
  await expect(page.getByRole("main")).toContainText("Isolated supply and clock");
  await expect(page.getByRole("banner")).toContainText("08:02");
});

test("the lounge table setting persists and only shared breakfast advances time", async ({ page }) => {
  await page.goto("./");
  await button(page, "Deck directory").click();
  await button(page, "Observation lounge").click();
  await button(page, "Fabricator").click();
  await page.getByRole("button", { name: /Orchard bowl/ }).click();
  await page.reload();
  await button(page, "Fabricator").click();
  await expect(page.getByRole("button", { name: /Orchard bowl/ })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await button(page, "Telescope").click();
  await expect(button(page, "Open orbital survey")).toBeVisible();
  await page.keyboard.press("Escape");
  await button(page, "Crew table").click();
  await expect(page.getByRole("banner")).toContainText("08:00");
  await button(page, "Breakfast with Imani").click();
  await expect(page.getByRole("banner")).toContainText("08:05");
  await page.keyboard.press("Escape");
  await expect(button(page, "Crew table")).toBeVisible();
});
