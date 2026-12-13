import { test, expect, ADSENSE_SRC } from "./fixtures";

test.describe("home page", () => {
  test("renders the intro and every section", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Muffafa | Personal Portfolio");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Hello, I'm Muhammed Mustafa Savar."
    );

    for (const name of ["About Me", "My projects", "My skills", "My experience", "Contact me"]) {
      const heading = page.getByRole("heading", { level: 2, name: new RegExp(name, "i") });
      await heading.scrollIntoViewIfNeeded();
      await expect(heading).toBeVisible();
    }
  });

  test("scroll animations reveal sections", async ({ page }) => {
    await page.goto("/");
    const about = page.locator("#about");
    await about.scrollIntoViewIfNeeded();
    await expect(about).toHaveCSS("opacity", "1");
    await expect(about).toHaveCSS("transform", /none|matrix\(1, 0, 0, 1, 0, 0\)/);

    const firstSkill = page.locator("#skills li").first();
    await firstSkill.scrollIntoViewIfNeeded();
    await expect(firstSkill).toHaveCSS("opacity", "1");
  });

  test("portrait image loads", async ({ page }) => {
    await page.goto("/");
    const portrait = page.getByAltText("Muhammed Mustafa Savar portrait");
    await expect(portrait).toBeVisible();
    await expect
      .poll(() => portrait.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
      .toBeGreaterThan(0);
  });

  test("project cards render and their images are served", async ({ page }) => {
    await page.goto("/");
    const projects = page.locator("#projects h3");
    await expect(projects).toHaveCount(5);
    await expect(projects.first()).toContainText("Chainiversity");

    // The screenshots are hidden on small screens, so request them directly.
    // This also checks that quality=95 is allowed by the image optimizer.
    const images = page.getByAltText("Project I worked on");
    await expect(images).toHaveCount(5);
    for (const src of await images.evaluateAll((imgs) =>
      imgs.map((img) => (img as HTMLImageElement).currentSrc || (img as HTMLImageElement).src)
    )) {
      expect(src).toContain("q=95");
      const response = await page.request.get(src);
      expect(response.status(), src).toBe(200);
      expect(response.headers()["content-type"]).toMatch(/^image\//);
    }
  });

  test("winner ribbon expands on hover", async ({ page, isMobile }) => {
    test.skip(isMobile, "hover only");
    await page.goto("/");
    const ribbon = page.getByText("Second Place ($4000)");
    await ribbon.scrollIntoViewIfNeeded();
    // The card scales with scroll position, so the pointer can miss while it settles.
    await expect(async () => {
      await ribbon.hover();
      await expect(page.getByText("Chainlink Hackathon")).toBeVisible({ timeout: 1_000 });
    }).toPass();
  });

  test("skills and experience timeline render", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#skills li")).toHaveCount(36);

    const timeline = page.locator("#experience .vertical-timeline-element");
    await expect(timeline).toHaveCount(5);
    // Timeline entries stay hidden until they scroll into view.
    for (const entry of await timeline.all()) {
      await entry.scrollIntoViewIfNeeded();
      await expect(entry.getByRole("heading", { level: 3 })).toBeVisible();
      await expect(entry.locator(".vertical-timeline-element-icon svg")).toBeVisible();
    }
    await expect(timeline.first().getByRole("heading", { level: 3 })).toHaveText(
      /entalpi - full stack developer/i
    );
  });

  test("CV is downloadable", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /show cv/i })).toHaveAttribute(
      "href",
      "/cv_online_muhammed_mustafa_savar.pdf"
    );
    const response = await page.request.get("/cv_online_muhammed_mustafa_savar.pdf");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("application/pdf");
  });

  test("icons and web manifest linked from <head> are served", async ({ page }) => {
    await page.goto("/");
    const hrefs = await page
      .locator('head link[rel="icon"], head link[rel="apple-touch-icon"], head link[rel="manifest"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
    expect(hrefs).toEqual(
      expect.arrayContaining(["/site.webmanifest", "/apple-touch-icon.png", "/favicon-32x32.png", "/favicon-16x16.png"])
    );

    const manifest = await (await page.request.get("/site.webmanifest")).json();
    const iconPaths = manifest.icons.map((icon: { src: string }) => icon.src);
    for (const path of [...hrefs, ...iconPaths, "/favicon.ico"]) {
      expect((await page.request.get(path)).status(), path).toBe(200);
    }
  });

  test("footer is shown", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(`© ${new Date().getFullYear()} Muffafa. All rights reserved.`)).toBeAttached();
  });
});

test.describe("Google AdSense", () => {
  for (const path of ["/", "/ai", "/go/github", "/go/external?url=https%3A%2F%2Fgithub.com%2Fmuffafa"]) {
    test(`script is in the server-rendered <head> of ${path}`, async ({ request }) => {
      const html = await (await request.get(path)).text();
      const head = html.slice(html.indexOf("<head>"), html.indexOf("</head>"));
      const tag = head.match(/<script[^>]*adsbygoogle\.js[^>]*>/)?.[0];
      expect(tag, "AdSense <script> in <head>").toBeDefined();
      expect(tag).toContain(`src="${ADSENSE_SRC}"`);
      expect(tag).toContain('crossorigin="anonymous"');
      expect(tag).toMatch(/\basync\b/);
    });
  }

  test("script is in the live DOM once", async ({ page }) => {
    await page.goto("/");
    const script = page.locator(`head script[src="${ADSENSE_SRC}"]`);
    await expect(script).toHaveCount(1);
    await expect(script).toHaveAttribute("crossorigin", "anonymous");
  });

  test.describe("404 page", () => {
    test.use({ allowedConsoleErrors: [/status of 404/] });

    // For notFound() Next.js streams the layout's <head> tags in its RSC data and
    // React adds them on hydration, so check the live DOM instead.
    test("script is added to <head> after hydration", async ({ page }) => {
      await page.goto("/go/does-not-exist");
      await expect(page.locator(`head script[src="${ADSENSE_SRC}"]`)).toHaveCount(1);
    });
  });
});
