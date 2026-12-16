import { test, expect } from "@playwright/test";

test.describe("Mobile-First UI/UX & Production Auth Audit (320px & Desktop)", () => {
  test("/card works without login and /home redirects to /login when logged out", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/card", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: /Create a KraveCard/i })
    ).toBeVisible();

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);

    await page.goto("/home", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login/);
  });

  test("/login shows Google SSO only (no mock login buttons)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("button", { name: /Continue with Google/i })
    ).toBeVisible();
    await expect(
      page.getByText(/Local Dev Demo Accounts/i)
    ).toHaveCount(0);
  });
});
