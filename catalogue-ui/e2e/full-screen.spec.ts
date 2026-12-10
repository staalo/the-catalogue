import type { Page } from "@playwright/test";
import { account, expect, openLogin, submitLogin, test } from "./account";

// An Android TV box whose browser reports itself as a phone.
// Phones and tablets get the same full-screen layout.
const tvBoxUserAgent =
  "Mozilla/5.0 (Linux; Android 14; STB-1000 Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36";

async function enterLibrary(page: Page) {
  await openLogin(page);
  await submitLogin(page, account.email, account.password);
  await expect(page.getByRole("button", { name: "open profile" })).toBeVisible();
}

test.describe("on a TV box", () => {
  test.use({ userAgent: tvBoxUserAgent });

  test("opens details and the player as pages, and Back steps out of them", async ({ page }) => {
    await enterLibrary(page);

    await page.getByRole("button", { name: "More info" }).click();
    const details = page.getByRole("region", { name: "Dune details" });
    await expect(details.getByRole("heading", { name: "Dune" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(details.getByRole("button", { name: "Back" })).toBeFocused();

    await details.getByRole("button", { name: "Play now" }).click();
    const player = page.getByRole("region", { name: "Playing Dune" });
    await expect(player.getByRole("heading", { name: "Dune" })).toBeVisible();
    await expect(details).toBeHidden();

    // The remote's Back button goes back in the browser history.
    await page.goBack();
    await expect(player).toHaveCount(0);
    await expect(details).toBeVisible();

    await page.goBack();
    await expect(details).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Dune" })).toBeVisible();
  });

  test("the Back buttons on the pages close them too", async ({ page }) => {
    await enterLibrary(page);

    await page.getByRole("button", { name: "Play", exact: true }).click();
    const player = page.getByRole("region", { name: "Playing Dune" });
    await expect(player).toBeVisible();

    await player.getByRole("button", { name: "Back" }).click();
    await expect(player).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Dune" })).toBeVisible();

    // The app's own Back moved the history back too, so there is nothing left to undo.
    await page.getByRole("button", { name: "More info" }).click();
    await expect(page.getByRole("region", { name: "Dune details" })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("region", { name: "Dune details" })).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Dune" })).toBeVisible();
  });

  test("Forward reopens the views that Back closed", async ({ page }) => {
    await enterLibrary(page);

    await page.getByRole("button", { name: "More info" }).click();
    const details = page.getByRole("region", { name: "Dune details" });
    await details.getByRole("button", { name: "Play now" }).click();
    const player = page.getByRole("region", { name: "Playing Dune" });
    await expect(player).toBeVisible();

    await page.goBack();
    await expect(player).toHaveCount(0);
    await expect(details).toBeVisible();

    await page.goForward();
    await expect(player.getByRole("heading", { name: "Dune" })).toBeVisible();
    await expect(details).toBeHidden();

    // Back again steps out of the reopened player straight away.
    await page.goBack();
    await expect(player).toHaveCount(0);
    await expect(details).toBeVisible();

    // The same after closing the details with the page's own Back button.
    await details.getByRole("button", { name: "Back" }).click();
    await expect(details).toHaveCount(0);
    await page.goForward();
    await expect(details.getByRole("heading", { name: "Dune" })).toBeVisible();
    await page.goBack();
    await expect(details).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Dune" })).toBeVisible();
  });

  test("can switch back to dialogs in the profile", async ({ page }) => {
    await enterLibrary(page);

    await page.getByRole("button", { name: "open profile" }).click();
    const profile = page.getByRole("dialog");
    await expect(
      profile.getByRole("radio", { name: "Automatically (full screen on this device)" }),
    ).toBeChecked();
    await profile.getByRole("radio", { name: "In dialogs" }).check();
    await profile.getByRole("button", { name: "close" }).click();
    await expect(profile).toBeHidden();

    await page.getByRole("button", { name: "More info" }).click();
    await expect(page.getByRole("dialog").getByRole("heading", { name: "Dune" })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: "open profile" })).toBeVisible();
    await page.getByRole("button", { name: "More info" }).click();
    await expect(page.getByRole("dialog").getByRole("heading", { name: "Dune" })).toBeVisible();
  });
});

test("a desktop browser keeps the dialogs", async ({ page }) => {
  await enterLibrary(page);

  await page.getByRole("button", { name: "More info" }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Dune" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Dune details" })).toHaveCount(0);
});
