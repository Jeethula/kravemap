import { test, expect } from "@playwright/test";

test.describe("KraveMap public routes & responsive layout", () => {
  test("landing page preserves KraveMap branding and links to /home", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Kravemap/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Join Beta with Google/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Share a KraveCard/i })).toBeVisible();
  });

  test("login and legal routes render cleanly", async ({ page }) => {
    await page.goto("/login");
    await expect(
      page.getByRole("button", { name: /Continue with Google/i })
    ).toBeVisible();

    await page.goto("/legal/privacy");
    await expect(page.getByRole("heading", { name: /Privacy Policy/i })).toBeVisible();
  });
});
