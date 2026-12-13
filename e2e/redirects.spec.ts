import { test, expect } from "./fixtures";

// The redirect page counts down for 5 seconds before leaving.
const REDIRECT_TIMEOUT = 10_000;

test.describe("redirect pages", () => {
  test("/go/[slug] counts down and redirects", async ({ page }) => {
    await page.goto("/go/github");
    await expect(page.getByRole("heading", { name: /Redirecting in \ds/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "https://github.com/muffafa" })).toBeVisible();
    await expect(page.getByAltText("Muffafa Logo")).toBeVisible();
    await page.waitForURL("https://github.com/muffafa", { timeout: REDIRECT_TIMEOUT });
  });

  test("/go/cv points at the CV", async ({ page }) => {
    await page.goto("/go/cv");
    await expect(page.getByRole("link", { name: "/cv_online_muhammed_mustafa_savar.pdf" })).toHaveAttribute(
      "href",
      "/cv_online_muhammed_mustafa_savar.pdf"
    );
  });

  test("/ai redirects to the form", async ({ page }) => {
    await page.goto("/ai");
    await expect(page.getByText(/You are being redirected to/)).toContainText("docs.google.com/forms");
    await page.waitForURL(/^https:\/\/docs\.google\.com\/forms\//, { timeout: REDIRECT_TIMEOUT });
  });

  test("/go/external redirects to a link the site shows", async ({ page }) => {
    await page.goto(`/go/external?url=${encodeURIComponent("https://github.com/cukurovablock/tyche")}`);
    await expect(page.getByRole("link", { name: "https://github.com/cukurovablock/tyche" })).toBeVisible();
    await page.waitForURL("https://github.com/cukurovablock/tyche", { timeout: REDIRECT_TIMEOUT });
  });

  test("/go/external allows every external link on the home page", async ({ page }) => {
    await page.goto("/");
    const hrefs = await page
      .locator('a[href^="http"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
    expect(hrefs.length).toBeGreaterThanOrEqual(8);

    for (const href of new Set(hrefs)) {
      const response = await page.request.get(`/go/external?url=${encodeURIComponent(href)}`, {
        maxRedirects: 0,
      });
      expect(response.status(), `${href} should be allowed (add it to lib/data.ts)`).toBe(200);
      expect(await response.text()).toContain("Redirecting in");
    }
  });

  // Addresses the site does not link to. The javascript:, data: and vbscript:
  // ones would also run code on this site (XSS) instead of leaving it.
  const refusedUrls = [
    "https://example.com/some/page",
    "https://github.com/muffafa.evil.example",
    "https://github.com/muffafa/",
    "//example.com",
    "javascript:window.__xss=1",
    "JaVaScRiPt:window.__xss=1",
    " javascript:window.__xss=1",
    "java\tscript:window.__xss=1",
    "data:text/html,<script>window.__xss=1</script>",
    "vbscript:msgbox(1)",
    "/relative/path",
    "not a url",
  ];
  for (const url of refusedUrls) {
    test(`/go/external refuses ${JSON.stringify(url)}`, async ({ page }) => {
      await page.goto(`/go/external?url=${encodeURIComponent(url)}`);
      await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Muhammed Mustafa Savar");
      // Give a would-be redirect countdown time to fire.
      await page.waitForTimeout(6_000);
      expect(await page.evaluate(() => (window as { __xss?: number }).__xss)).toBeUndefined();
      await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
    });
  }

  test("/go/external ignores a repeated url parameter", async ({ page }) => {
    const allowed = encodeURIComponent("https://github.com/muffafa");
    await page.goto(`/go/external?url=${allowed}&url=${allowed}`);
    await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
  });

  test("/go/external without a url goes home", async ({ page }) => {
    await page.goto("/go/external");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Muhammed Mustafa Savar");
  });

  test.describe("unknown slug", () => {
    test.use({ allowedConsoleErrors: [/status of 404/] });

    test("shows the 404 page", async ({ page }) => {
      const response = await page.goto("/go/does-not-exist");
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { name: "404 - Page Not Found" })).toBeVisible();
      await page.getByRole("link", { name: "Go back home" }).click();
      await expect(page).toHaveURL(/\/$/);
    });
  });
});

test.describe("external links", () => {
  test("open in a new tab through the redirect page", async ({ page }) => {
    await page.goto("/");

    const popupPromise = page.waitForEvent("popup");
    await page.locator('a[href="https://linkedin.com/in/muffafa"]').click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL(/\/go\/external\?url=https%3A%2F%2Flinkedin\.com%2Fin%2Fmuffafa$/);
    await expect(popup.getByRole("link", { name: "https://linkedin.com/in/muffafa" })).toBeVisible();
    // The portfolio stays open in the original tab.
    await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
  });

  test("project cards open their link", async ({ page }) => {
    await page.goto("/");
    const card = page.locator('#projects a[href="https://github.com/cukurovablock/tyche"]');
    await card.scrollIntoViewIfNeeded();

    const popupPromise = page.waitForEvent("popup");
    await card.click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL(/\/go\/external\?url=https%3A%2F%2Fgithub\.com%2Fcukurovablock%2Ftyche$/);
  });
});
