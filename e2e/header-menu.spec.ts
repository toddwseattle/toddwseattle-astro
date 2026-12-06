import { expect, test } from "@playwright/test";

test.describe("Header", () => {
  test.describe("mobile", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("menu toggle opens and closes the mobile nav", async ({ page }) => {
      await page.goto("/about/");

      const toggle = page.getByRole("button", { name: "Toggle menu" });
      const mobileNav = page.locator("#mobile-nav");

      await expect(toggle).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(mobileNav).toBeHidden();

      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(mobileNav).toBeVisible();
      await expect(
        mobileNav.getByRole("link", { name: "Writing" }),
      ).toHaveAttribute("href", "/writing/");

      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(mobileNav).toBeHidden();
    });

    test("mobile nav link navigates", async ({ page }) => {
      await page.goto("/about/");
      await page.getByRole("button", { name: "Toggle menu" }).click();
      await page
        .locator("#mobile-nav")
        .getByRole("link", { name: "Teaching" })
        .click();
      await expect(page).toHaveURL(/\/teaching\/$/);
    });
  });

  test("desktop shows the nav and hides the toggle", async ({ page }) => {
    await page.goto("/about/");
    await expect(
      page.getByRole("button", { name: "Toggle menu" }),
    ).toBeHidden();
    await expect(
      page.locator("header nav").first().getByRole("link", { name: "Writing" }),
    ).toBeVisible();
  });

  test("content pages ship no React islands", async ({ page }) => {
    for (const path of ["/", "/about/", "/writing/", "/consulting/"]) {
      await page.goto(path);
      await expect(page.locator("astro-island"), path).toHaveCount(0);
    }
  });
});
