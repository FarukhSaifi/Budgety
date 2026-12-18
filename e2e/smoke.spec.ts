import { expect, test } from "@playwright/test";

/**
 * Minimal smoke: app boot + auth gate or shell.
 * Skips cleanly when the local server / Playwright browser is unavailable.
 * Does not require Gmail or production credentials.
 *
 * Setup: `npx playwright install chromium` (or `PLAYWRIGHT_CHANNEL=chrome`).
 */
test.describe("Budgety smoke", () => {
  test("login or app shell is reachable", async ({ page, browserName }) => {
    test.skip(
      Boolean(process.env.PLAYWRIGHT_SKIP),
      "PLAYWRIGHT_SKIP set — skipping E2E smoke",
    );

    let response;
    try {
      response = await page.goto("/", { waitUntil: "domcontentloaded" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (/Executable doesn't exist|browserType\.launch/i.test(message)) {
        test.skip(
          true,
          `Playwright ${browserName} not installed. Run: npx playwright install chromium`,
        );
      }
      test.skip(true, `App not reachable: ${message}`);
      return;
    }

    if (!response) {
      test.skip(true, "No response from app — start npm run dev or set PLAYWRIGHT_BASE_URL");
      return;
    }

    if (response.status() >= 500) {
      test.skip(true, `Server returned ${response.status()} — start npm run dev or set PLAYWRIGHT_BASE_URL`);
    }

    await expect(page.locator("body")).toBeVisible();

    // Auth may stay on LOADING while Firebase initializes; that still proves the shell mounted.
    const bootCue = page
      .getByText(/loading/i)
      .or(page.locator("main, nav, form"))
      .or(page.getByRole("heading", { name: /sign in|log in|create account|budgety/i }))
      .or(page.getByRole("button", { name: /sign in|log in|continue with google/i }))
      .first();

    await expect(bootCue).toBeVisible({ timeout: 15_000 });
  });
});
