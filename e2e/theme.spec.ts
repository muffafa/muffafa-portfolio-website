import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

/** How the browser computes `background-color: <cssColor>`. */
const computedColor = (page: Page, cssColor: string) =>
  page.evaluate((color) => {
    const probe = document.createElement("div");
    probe.style.backgroundColor = color;
    document.body.append(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  }, cssColor);

test.describe("theme switch", () => {
  test.use({ colorScheme: "light" });

  test("toggles dark mode and remembers the choice", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    const pageBackground = page.locator("div:has(> main)");
    // The only fixed-position button on the page is the theme switch.
    const toggle = page.locator("button.fixed");

    await expect(html).not.toHaveClass(/\bdark\b/);
    await expect(pageBackground).toHaveCSS("background-color", await computedColor(page, "var(--color-gray-50)"));

    await toggle.click();
    await expect(html).toHaveClass(/\bdark\b/);
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");
    // dark:bg-gray-900 must actually apply (Tailwind v4 dark variant).
    await expect(pageBackground).toHaveCSS("background-color", await computedColor(page, "var(--color-gray-900)"));

    await page.reload();
    await expect(html).toHaveClass(/\bdark\b/);

    await toggle.click();
    await expect(html).not.toHaveClass(/\bdark\b/);
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("light");
  });
});

test.describe("system preference", () => {
  test.use({ colorScheme: "dark" });

  test("uses dark mode when the OS prefers it and nothing is saved", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  });
});
