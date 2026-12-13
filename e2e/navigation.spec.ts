import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

const sections = ["About", "Projects", "Skills", "Experience", "Contact", "Home"] as const;

/** Waits until smooth scrolling has stopped, like a reader would before clicking again. */
async function waitForScrollEnd(page: Page) {
  let last = -1;
  await expect
    .poll(async () => {
      const y = await page.evaluate(() => window.scrollY);
      const settled = y === last;
      last = y;
      return settled;
    }, { intervals: [150] })
    .toBe(true);
}

test("header links scroll to their section and mark it active", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation");

  for (const name of sections) {
    const link = nav.getByRole("link", { name, exact: true });
    await link.click();
    await expect(page).toHaveURL(new RegExp(`#${name.toLowerCase()}$`));
    await expect(page.locator(`#${name.toLowerCase()}`)).toBeInViewport();
    await expect(link).toHaveClass(/text-gray-950/);
    await waitForScrollEnd(page);
  }
});

test("header and footer are hidden on redirect pages", async ({ page }) => {
  await page.goto("/go/github");
  await expect(page.getByText(/Redirecting in/)).toBeVisible();
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.locator("footer")).toHaveCount(0);
});
