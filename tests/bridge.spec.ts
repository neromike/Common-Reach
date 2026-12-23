import { test, expect, type Page } from "@playwright/test";
import { rooms } from "../src/bridge/room";
import { walkTo } from "./walking";
import { commandSeat, forwardDesk, fieldOfView, inCabin, inOffice, lift, office, podium, standFromSeat, walk, walkArea } from "../src/bridge/locations";

// The hosted runner rasterizes WebGL on shared CPUs. Keep the full CSS
// viewport, controls and animations while shading fewer pixels per frame.
if (process.env.CI) {
  test.use({ deviceScaleFactor: 0.5 });
  test.describe.configure({ timeout: 180000 });
}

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
  expect(p.z).toBeGreaterThan(forwardDesk(0).z + forwardDesk(0).depth / 2);
  const side = { x: podium.x, z: 3.25 };
  walk(side, 0, -100, 0);
  expect(side.z).toBeGreaterThan(podium.z + podium.radius);
  expect(commandSeat.x).toBe(0);
  expect(commandSeat.z - rooms.bridge.front).toBeCloseTo(lift.z - commandSeat.z);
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
    // The forward hull on Deck 03 is beyond the player’s cabin door.
    walk(p, 0, -20, 0, area, 1);
    expect(p.z).toBe(area.forward);
    walk(p, -40, 0, 0, area);
    expect(p.x).toBe(-area.width);
  }
});

test("all three sofa cushions give a clear forward step around the coffee table", () => {
  const sofa = { x: 3.694, z: 0.69, width: 3.45, depth: 1.104, angle: -Math.PI / 2 };
  const table = { x: 2.459, z: 0.69, width: 2.059, depth: 0.861, angle: -Math.PI / 2 };
  const area = walkArea("lounge", [sofa, table]);
  for (const approach of [-1, 1]) {
    for (const cushion of [-1, 0, 1]) {
      const seat = { ...sofa, z: sofa.z + cushion * 1.008 };
      const standing = standFromSeat(seat, Math.PI / 2, { x: 2, z: approach * 3 }, area);
      const start = { ...standing };
      expect(start.x).toBeLessThan(sofa.x - 0.8);
      expect(Math.abs(start.z - table.z)).toBeGreaterThan(table.width / 2 + 0.26);
      walk(standing, -1, 0, 0, area);
      expect(standing.x).toBeCloseTo(start.x - 1);
      expect(standing.z).toBeCloseTo(start.z);
    }
  }
});

async function face(page: Page, name: string) {
  await page.keyboard.press("m");
  await page.getByRole("dialog").getByRole("button", { name, exact: true }).click();
}

async function approach(page: Page, landmark: string, prompt = landmark) {
  await face(page, landmark);
  await walkTo(page, button(page, prompt));
}

async function ride(page: Page, destination: string) {
  await page.keyboard.press("l");
  await walkTo(page, button(page, destination));
  await button(page, destination).click();
  await expect(button(page, "Step out")).toBeVisible({ timeout: 35000 });
  await button(page, "Step out").click();
}

async function start(page: Page) {
  await page.goto("./");
  await expect(button(page, "Nearby objects")).toBeEnabled({ timeout: 15000 });
}

test("console assignments persist and Tactical orders use the same campaign", async ({ page }) => {
  await start(page);
  await approach(page, "Forward left", "Use Science console");
  await button(page, "Configure Forward left workstation").click();
  const settings = page.getByRole("dialog", { name: "Configure workstation" });
  await expect(settings.getByRole("button", { pressed: true })).toHaveText("Science");
  await expect(settings.getByRole("combobox")).toHaveCount(0);
  await settings.getByRole("button", { name: "Tactical" }).click();
  await expect(button(page, "Use Tactical console")).toBeVisible();
  await page.reload();
  await expect(button(page, "Nearby objects")).toBeEnabled({ timeout: 15000 });
  await face(page, "Forward left");
  await expect(page.locator(".target-port .waypoint")).toContainText("Tactical");
  await walkTo(page, button(page, "Use Tactical console"));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Kepler approach" })).toBeVisible();
  await button(page, "Track probe by optics").click();
  await expect(page.getByRole("img", { name: /Optical track recorded/ })).toBeVisible();
  await expect(page.getByText("28 min left")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("f");
  await settings.getByRole("button", { name: "Command" }).click();
  await button(page, "Use Command console").click();
  await expect(page.getByRole("heading", { name: "Command", exact: true })).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("08:02");
});

test("Meridian only answers up close and restores the player's view", async ({ page }) => {
  await start(page);
  await page.keyboard.press("c");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await approach(page, "Meridian", "Talk to Meridian");
  const marker = page.locator(".target-computer");
  await expect(marker).toHaveClass(/near/);
  await button(page, "Talk to Meridian").click();
  const field = page.getByRole("textbox", { name: "Ask Meridian" });
  await field.fill("How hot is the receiver?");
  await field.press("Enter");
  await expect(page.getByRole("log")).toContainText("Receiver heat is 18%");
  await expect(button(page, "Open Engineering")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(marker).toBeVisible();
  await page.keyboard.press("c");
  await expect(field).toHaveValue("");
  await button(page, "Receiver heat").click();
  await expect(page.getByRole("log")).toContainText("Receiver heat is 18%");
});

test("walk to the captain’s desk, consult the library and return to the bridge", async ({ page }) => {
  await start(page);
  await expect(button(page, "Captain’s desk")).toBeHidden();
  await button(page, "Face captain’s room").click();
  await walkTo(page, button(page, "Face bridge"));
  await approach(page, "Captain’s desk");
  await expect(button(page, "Face bridge")).toBeVisible();
  await expect(button(page, "Use Engineering console")).toBeHidden();
  await page.mouse.click(640, 360);
  await expect(page.getByRole("heading", { name: "Command", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await approach(page, "Library");
  await button(page, "Library").click();
  await expect(page.getByRole("heading", { name: "Research library" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("b");
  await walkTo(page, button(page, "Face captain’s room"));
  await expect(page.getByRole("banner")).toContainText("08:00");
});

test("the deck map and station shortcuts cannot move the player or operate distant boards", async ({ page }) => {
  await start(page);
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(button(page, "Face lift")).toHaveCount(0);
  await expect(button(page, "Recenter view")).toHaveCount(0);
  for (const key of ["1", "2", "3", "4", "5", "6", "f"]) await page.keyboard.press(key);
  await page.mouse.click(136, 356);
  await page.mouse.click(1118, 356);
  await expect(page.getByRole("main")).toBeHidden();
  await page.keyboard.press("m");
  const directory = page.getByRole("dialog", { name: "Deck directory" });
  await expect(directory.getByRole("button", { name: "Observation lounge" })).toBeDisabled();
  await page.keyboard.press("4");
  await expect(directory).toBeVisible();
  await directory.getByRole("button", { name: "Systems status" }).click();
  await expect(page.getByRole("main")).toBeHidden();
  await expect(button(page, "Deck directory")).toContainText("Bridge");
  await walkTo(page, button(page, "Systems status"));
  await button(page, "Systems status").click();
  await expect(page.getByRole("heading", { name: "Helm & coordination" })).toBeVisible();
});

test("use the turbolift, operate the receiver and carry the scanner back", async ({ page }) => {
  await start(page);
  await page.keyboard.down("Shift");
  try { await ride(page, "Engineering workroom"); }
  finally { await page.keyboard.up("Shift"); }
  await expect(button(page, "Receiver")).toBeHidden();
  await approach(page, "Receiver");
  await page.mouse.click(640, 360);
  await button(page, "Isolate receiver").click();
  await expect(page.getByRole("banner")).toContainText("08:02");
  await page.keyboard.press("Escape");
  await button(page, "Nearby objects").click();
  await button(page, "Field scanner").click();
  await button(page, "Pick up").click();
  await ride(page, "Bridge");
  await expect(button(page, "Deck directory")).toContainText("Bridge");
  await approach(page, "Forward right", "Use Engineering console");
  await button(page, "Use Engineering console").click();
  await expect(page.getByRole("main")).toContainText("Isolated supply and clock");
  await page.keyboard.press("Escape");
  await expect(button(page, "Slot 1 · Field scanner")).toBeVisible();
  await page.keyboard.press("1");
  await button(page, "Use · Scan surroundings").click();
  await expect(page.getByRole("status")).toContainText("Bridge");
});

test("settings survive a reload in quarters without moving to a different deck", async ({ page }) => {
  await start(page);
  await ride(page, "Crew quarters");
  await expect(button(page, "Messages")).toBeHidden();
  await walkTo(page, page.getByRole("heading", { name: "Your cabin" }));
  await approach(page, "Evening lighting");
  await button(page, "Evening lighting").click();
  await expect(button(page, "Day lighting")).toBeVisible();
  await page.reload();
  await expect(button(page, "Nearby objects")).toBeEnabled({ timeout: 15000 });
  await face(page, "Your cabin");
  await walkTo(page, page.getByRole("heading", { name: "Your cabin" }));
  await face(page, "Day lighting");
  await expect(page.locator(".target-lights .waypoint")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".target-lights .waypoint")).toContainText("Day lighting");
  await approach(page, "Messages");
  await page.mouse.click(640, 360);
  await expect(page.getByRole("main")).toContainText("Suggested next step");
  await page.keyboard.press("1");
  await expect(page.getByRole("banner")).toContainText("Crew quarters");
  await page.keyboard.press("Escape");
  await approach(page, "Personal records");
  await button(page, "Personal records").click();
  await expect(page.getByRole("heading", { name: "Research library" })).toBeVisible();
});

test("examine a water gauge, harvest and move a tree, sit, then drop it on another deck", async ({ page }) => {
  await start(page);
  await ride(page, "Observation lounge");
  await face(page, "Crew table");
  await walkTo(page, button(page, "Examine Orange tree"));
  await button(page, "Nearby objects").click();
  await button(page, "Water level meter").click();
  await expect(page.locator(".inventory")).toContainText("two-thirds full");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.down("s");
  try {
    await expect(page.locator(".inventory")).toContainText("Out of reach", { timeout: 10000 });
  } finally {
    await page.keyboard.up("s");
  }
  await page.keyboard.press("Escape");
  await walkTo(page, button(page, "Examine Orange tree"));
  await page.mouse.click(640, 360);
  await button(page, "Use · Pick an orange").click();
  await expect(page.locator(".inventory")).toContainText("ripe orange");
  await button(page, "Pick up").click();
  await walkTo(page, button(page, "Crew table"));
  await button(page, "Nearby objects").click();
  await button(page, "Crew chair").first().click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button(page, "Stand up")).toBeVisible();
  await button(page, "Stand up").click();
  await ride(page, "Bridge");
  await page.reload();
  await expect(button(page, "Nearby objects")).toBeEnabled({ timeout: 15000 });
  await button(page, "Slot 1 · Fresh orange").click();
  await button(page, "Use · Eat orange").click();
  await expect(page.locator(".inventory")).toContainText("citrus oil");
  await expect(button(page, "Slot 1 · Empty")).toBeDisabled();
  await button(page, "Slot 2 · Orange tree").click();
  await button(page, "Drop").click();
  await expect(button(page, "Examine Orange tree")).toBeVisible();
  await page.reload();
  await expect(button(page, "Nearby objects")).toBeEnabled({ timeout: 15000 });
  await button(page, "Nearby objects").click();
  await button(page, "Orange tree").click();
  await expect(button(page, "Pick up")).toBeVisible();
  await button(page, "Use · Pick an orange").click();
  await expect(page.locator(".inventory")).toContainText("need more time");
  await expect(page.getByRole("banner")).toContainText("08:00");
});

test("walking forward after sitting faces away from the sofa, even after looking around", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("meridian.ship", JSON.stringify({ room: "lounge" })));
  await page.goto("./");
  await expect(button(page, "Nearby objects")).toBeEnabled({ timeout: 20000 });
  await expect(page.getByText("Drag to look", { exact: true })).toHaveCount(0);
  const drag = async (dx: number, dy: number) => {
    await page.mouse.move(340, 320);
    await page.mouse.down();
    await page.mouse.move(340 + dx, 320 + dy, { steps: 4 });
    await page.mouse.up();
  };
  await drag(250, 81);
  await walkTo(page, button(page, "Sit on Sofa · 3"));
  await page.mouse.click(640, 360);
  await expect(button(page, "Stand up")).toBeVisible();
  await drag(170, -25);
  await page.keyboard.press("w");
  await expect(button(page, "Stand up")).toBeHidden();
  // The crew table is across the room from the sofa, behind the approach.
  await face(page, "Crew table");
  const distance = page.locator(".target-meal .waypoint small");
  await expect(distance).toBeVisible();
  const initial = parseFloat(await distance.innerText());
  await page.keyboard.down("w");
  try {
    await expect.poll(async () => parseFloat(await distance.innerText()), { timeout: 10000 }).toBeLessThan(initial - 0.6);
  } finally { await page.keyboard.up("w"); }
});

test("replicate one dish, collect it after reload and keep shared breakfast separate", async ({ page }) => {
  await start(page);
  await ride(page, "Observation lounge");
  await approach(page, "Replicator");
  await button(page, "Replicator").click();
  await page.getByRole("button", { name: /Orchard bowl/ }).click();
  await expect(button(page, "Pick up Orchard bowl")).toBeVisible();
  await expect(button(page, "Slot 1 · Empty")).toBeDisabled();
  await page.reload();
  await expect(button(page, "Nearby objects")).toBeEnabled({ timeout: 15000 });
  await approach(page, "Replicator", "Pick up Orchard bowl");
  await button(page, "Pick up Orchard bowl").click();
  await expect(button(page, "Slot 1 · Orchard bowl")).toBeEnabled();
  await button(page, "Replicator").click();
  await page.getByRole("button", { name: /Tea for two/ }).click();
  await page.keyboard.press("Enter");
  await expect(button(page, "Slot 2 · Tea for two")).toBeEnabled();
  await page.keyboard.press("1");
  await button(page, "Use · Eat fruit").click();
  await expect(button(page, "Slot 1 · Empty")).toBeDisabled();
  await expect(button(page, "Slot 2 · Tea for two")).toBeEnabled();
  await page.keyboard.press("Escape");
  await approach(page, "Telescope");
  await button(page, "Telescope").click();
  await expect(button(page, "Open orbital survey")).toBeVisible();
  await page.keyboard.press("Escape");
  await approach(page, "Crew table");
  await button(page, "Crew table").click();
  await expect(page.getByRole("banner")).toContainText("08:00");
  await button(page, "Breakfast with Imani").click();
  await expect(page.getByRole("banner")).toContainText("08:05");
  await page.keyboard.press("Escape");
  await expect(button(page, "Crew table")).toBeVisible();
  await button(page, "Nearby objects").click();
  await walkTo(page, button(page, "Crew chair").first());
  await button(page, "Crew chair").first().click();
  await button(page, "Slot 2 · Tea for two").click();
  await button(page, "Place on table").click();
  await expect(button(page, "Slot 2 · Empty")).toBeDisabled();
  await button(page, "Close details").click();
  await expect(button(page, "Examine Tea for two")).toBeVisible();
  await page.mouse.click(640, 360);
  await button(page, "Pick up").click();
  await button(page, "Slot 1 · Tea for two").click();
  await button(page, "Place on table").click();
  await button(page, "Use · Drink tea").click();
  await expect(page.locator(".inventory")).toContainText("orange lingers");
  await expect(button(page, "Examine Tea for two")).toBeHidden();
});


test("click cabin storage, walk away, then retrieve a saved item from the same wardrobe", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    if (localStorage.getItem("meridian.ship")) return;
    localStorage.setItem("meridian.ship", JSON.stringify({ room: "quarters" }));
    const prop = { id: "captain-tree", item: "tree", name: "Orange tree", description: "A tree beside the desk.",
      x: 2, y: 1.3, z: 2, width: 1.6, height: 2.6, depth: 0.8 };
    localStorage.setItem("meridian.inventory", JSON.stringify({ "captain-tree": { room: "carried", prop } }));
  });
  await page.goto("./");
  const panel = page.locator(".inventory");
  const open = async () => {
    await expect(button(page, "Nearby objects")).toBeEnabled({ timeout: 20000 });
    await walkTo(page, page.getByRole("heading", { name: "Your cabin" }));
    await approach(page, "Wardrobes", "Open Left wardrobe");
    await page.mouse.click(640, 360);
    await expect(panel).toContainText("Left wardrobe");
  };
  // Check the scene behind the inventory panel as well as the saved list.
  // Reduced motion keeps the camera and cabinet still between transfers.
  const shelf = () => page.screenshot({ clip: { x: 545, y: 140, width: 225, height: 220 }, scale: "css" });
  await open();
  await expect(panel).toContainText("Empty");
  const empty = await shelf();
  await button(page, "Orange tree Store").click();
  await expect(panel).toContainText("Orange tree stored");
  await expect.poll(async () => (await shelf()).equals(empty)).toBe(false);
  await page.keyboard.down("s");
  try { await expect(panel).toBeHidden({ timeout: 15000 }); }
  finally { await page.keyboard.up("s"); }
  await page.reload();
  await open();
  const saved = await shelf();
  await button(page, "Orange tree Take").click();
  await expect(panel).toContainText("Empty");
  await expect.poll(async () => (await shelf()).equals(saved)).toBe(false);
  await page.keyboard.press("Escape");
  await approach(page, "Dresser", "Open Dresser");
  await page.mouse.click(640, 360);
  await expect(panel).toContainText("Dresser");
  await button(page, "Orange tree Store").click();
  await button(page, "Orange tree Take").click();
  await page.keyboard.press("1");
  await expect(panel).toContainText("dwarf orange tree");
  await expect(panel).not.toContainText("desk");
});


test("the bridge command seat faces forward and the hotbar replaces the I shortcut", async ({ page }) => {
  await start(page);
  await expect(page.getByRole("group", { name: "Inventory slots" }).getByRole("button", { name: /^Slot / })).toHaveCount(8);
  await page.keyboard.press("i");
  await expect(page.locator(".inventory")).toHaveCount(0);
  await face(page, "Captain’s chair");
  await expect(button(page, "Sit on Captain’s chair")).toBeVisible();
  await page.mouse.click(640, 360);
  await expect(button(page, "Stand up")).toBeVisible();
  await expect(page.locator(".marker")).toHaveCount(0);
  await expect(button(page, "Manual helm")).toBeVisible();
  await page.keyboard.press("w");
  await expect(button(page, "Stand up")).toBeHidden();
});

test("talk to Imani in the hall and let her take both passengers to the lounge", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("meridian.ship")) localStorage.setItem("meridian.ship", JSON.stringify({ room: "quarters" }));
  });
  await page.goto("./");
  await button(page, "Nearby objects").click({ timeout: 20000 });
  await button(page, "Imani Vale").click({ timeout: 18000 });
  const conversation = page.getByRole("dialog", { name: "Imani Vale" });
  await expect(conversation).toBeVisible();
  await button(page, "Where are you headed?").click();
  await expect(conversation).toContainText("Deck four");
  await page.keyboard.press("l");
  await page.keyboard.press("4");
  await expect(button(page, "Deck directory")).toContainText("Crew quarters");
  await page.keyboard.press("Escape");
  await expect(conversation).toHaveCount(0);
  await page.keyboard.press("l");
  await walkTo(page, button(page, "Observation lounge"));
  await expect(button(page, "Crew quarters")).toBeDisabled();
  // Leave the panel alone. The passenger calls her own deck.
  await expect(button(page, "Step out")).toBeVisible({ timeout: 35000 });
  await expect(button(page, "Deck directory")).toContainText("Observation lounge");
  await expect(page.getByRole("banner")).toContainText("08:00");
  await button(page, "Step out").click();
  await expect(page.getByRole("group", { name: "Inventory slots" })).toBeVisible();
});


test("plot a jump from Navigation, enter orbit and take the manual helm from the chair", async ({ page }) => {
  await start(page);
  await approach(page, "Navigation", "Navigation console");
  await page.mouse.click(640, 360);
  const nav = page.getByRole("dialog", { name: "Navigation" });
  await button(page, "Zoom out to sector").click();
  await button(page, "Select Aster system").click();
  await button(page, "Zoom in to Aster").click();
  await button(page, "Select Haven").click();
  await button(page, "Plot course").click();
  await expect(nav.locator(".sm-course")).toBeVisible();
  await expect(nav).toContainText("Aster · Haven");
  await button(page, "Engage jump drive").click();
  await expect(nav.getByRole("heading", { name: "Aster system" })).toBeVisible({ timeout: 15000 });
  await expect(nav).toContainText("In orbit", { timeout: 25000 });
  await page.keyboard.press("Escape");
  await approach(page, "Captain’s chair", "Sit on Captain’s chair");
  await button(page, "Sit on Captain’s chair").click();
  await button(page, "Manual helm").click();
  await expect(nav).toContainText("In orbit · Haven");
  await page.keyboard.down("w");
  try { await expect(button(page, "Brake")).toBeVisible(); }
  finally { await page.keyboard.up("w"); }
  await expect(nav).toContainText("Coasting");
  const coords = nav.getByLabel("Ship coordinates");
  const released = await coords.textContent();
  await expect(coords).not.toHaveText(released!);
  await page.keyboard.press("Space");
  await expect(nav).toContainText("Holding position");
  const stopped = await coords.textContent();
  await page.keyboard.down("e");
  try { await expect(coords).not.toHaveText(stopped!); }
  finally { await page.keyboard.up("e"); }
  await page.keyboard.press("Space");
  await expect(nav).toContainText("Holding position");
  const saved = await coords.textContent();
  await page.keyboard.press("Escape");
  await expect(button(page, "Stand up")).toBeVisible();
  await page.reload();
  await expect(button(page, "Nearby objects")).toBeEnabled({ timeout: 20000 });
  await approach(page, "Navigation", "Navigation console");
  await page.keyboard.press("n");
  await expect(nav.getByLabel("Ship coordinates")).toHaveText(saved!);
  await expect(nav).toContainText("Aster system");
  await expect(page.locator(".ship-clock")).toContainText("08:00");
});

test("pan and zoom a system without changing the selected course or moving a pin", async ({ page }) => {
  await start(page);
  await face(page, "Captain’s chair");
  await button(page, "Sit on Captain’s chair").click();
  await button(page, "Star chart").click();
  const map = page.locator(".star-map");
  const box = (await map.boundingBox())!;
  const center = async () => {
    const star = (await button(page, "Select Helion").boundingBox())!;
    return { x: star.x + star.width / 2, y: star.y + star.height / 2 };
  };
  const x = box.x + 210, y = box.y + 100;
  await page.mouse.click(x, y);
  const pin = page.locator(".destination p");
  await expect(page.getByRole("heading", { name: "Waypoint" })).toBeVisible();
  const coords = await pin.innerText();
  await button(page, "Plot course").click();
  const origin = await center();
  await page.mouse.move(x, y + 100);
  await page.mouse.down();
  await page.mouse.move(x + 80, y + 135, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await center()).x).toBeCloseTo(origin.x + 80, 0);
  await expect(page.locator(".sm-course")).toBeVisible();
  await expect(pin).toHaveText(coords);
  await page.mouse.move(x + 80, y + 35);
  await page.mouse.wheel(0, -160);
  await expect.poll(async () => (await center()).x).toBeGreaterThan(origin.x + 100);
  await expect(button(page, "Fit system")).not.toHaveText("1×");
  await button(page, "Select Vesper").click();
  await page.mouse.click(x + 80, y + 35);
  await expect(pin).toHaveText(coords);
  await button(page, "Fit system").click();
  await expect.poll(async () => (await center()).x).toBeCloseTo(origin.x, 0);
  await button(page, "Zoom in").click();
  await expect(button(page, "Fit system")).toHaveText("1.5×");
  await button(page, "Zoom out").click();
  await expect(button(page, "Fit system")).toHaveText("1×");
});

test("tap a local waypoint, then dock and undock on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page);
  await page.keyboard.press("n");
  await walkTo(page, button(page, "Navigation console"));
  await button(page, "Navigation console").click();
  const nav = page.getByRole("dialog", { name: "Navigation" });
  const map = nav.locator(".star-map");
  const bounds = (await map.boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", span = 0) => session.send("Input.dispatchTouchEvent", {
    type, touchPoints: span ? [-1, 1].map((side, id) => ({
      x: bounds.x + bounds.width / 2 + side * span, y: bounds.y + bounds.height / 2, id: id + 1,
    })) : [],
  });
  await touch("touchStart", 40);
  await touch("touchMove", 80);
  await touch("touchEnd");
  await session.detach();
  await expect(button(page, "Fit system")).toHaveText("2×");
  await expect(nav.getByRole("heading", { name: "Caelus" })).toBeVisible();
  await button(page, "Fit system").click();
  await map.click({ position: { x: 80, y: 50 } });
  await expect(nav.getByRole("heading", { name: "Waypoint" })).toBeVisible();
  await button(page, "Select Kepler Station").click();
  await button(page, "Plot course").click();
  await expect(nav.locator(".sm-course")).toBeVisible();
  await button(page, "Engage thrusters").click();
  await button(page, "Manual helm").click();
  await expect(nav).toContainText("Docked · Kepler Station", { timeout: 20000 });
  await button(page, "Undock").click();
  await expect(button(page, "Dock at Kepler Station")).toBeVisible();
  await button(page, "Yaw left").click();
  await expect(nav).toContainText("Thrusters");
  await expect(nav.evaluate(el => el.scrollWidth <= el.clientWidth)).resolves.toBe(true);
});
