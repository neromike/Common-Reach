import { expect, type Locator, type Page } from "@playwright/test";

// Use the visible interaction prompt as the stopping point. Travel time
// depends on device frame rate and the lift must actually open for entry.
export async function walkTo(page: Page, target: Locator, touch = false) {
  // Poll frequently enough to stop before walking past an angled desk.
  const arrival = () => expect.poll(() => target.isVisible(), { intervals: [40], timeout: 20000 }).toBe(true);
  if (!touch) {
    await page.keyboard.down("w");
    try {
      await arrival();
    } finally {
      await page.keyboard.up("w");
    }
    return;
  }
  const pad = (await page.locator(".joystick").boundingBox())!;
  const session = await page.context().newCDPSession(page);
  const point = { x: pad.x + pad.width / 2, y: pad.y + 12 };
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  try {
    await arrival();
  } finally {
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await session.detach();
  }
}
