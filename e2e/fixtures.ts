import { test as base, expect } from "@playwright/test";

export { expect };

// Keep in sync with playwright.config.ts.
export const MOCK_RESEND_URL = "http://127.0.0.1:3211";

export const ADSENSE_SRC =
  "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4361361009257047";

// Every request except those to the site itself and to Turnstile (the only
// third party the tests really talk to). A RegExp rather than a function, so
// Playwright only intercepts these requests: intercepting the site's own
// requests changes load timing enough to make WebKit drop smooth scrolls.
const THIRD_PARTY_URL = /^https?:\/\/(?!(?:127\.0\.0\.1|localhost|challenges\.cloudflare\.com)[:/])/;

// Console errors that are expected when the site runs outside Vercel.
const IGNORED_CONSOLE_ERRORS = [
  /\/_vercel\//, // Vercel Analytics / Speed Insights scripts only exist on Vercel
  /challenges\.cloudflare\.com/, // Turnstile's own noise (e.g. private access token probes)
];

type Fixtures = {
  /** Extra console errors a test expects, such as a 404 for a missing page. */
  allowedConsoleErrors: RegExp[];
  consoleErrors: string[];
};

export const test = base.extend<Fixtures>({
  context: async ({ context }, use) => {
    // Keep tests hermetic: answer every other third-party request with a stub,
    // so following an external link or a redirect never leaves this machine.
    await context.route(THIRD_PARTY_URL, (route) => {
      const url = new URL(route.request().url());
      if (url.hostname === "pagead2.googlesyndication.com") {
        return route.fulfill({ contentType: "text/javascript", body: "" });
      }
      return route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><title>external stub</title><p>${url.href}</p>`,
      });
    });
    await use(context);
  },

  allowedConsoleErrors: [[], { option: true }],

  consoleErrors: [
    async ({ page, allowedConsoleErrors }, use) => {
      const errors: string[] = [];
      const ignored = [...IGNORED_CONSOLE_ERRORS, ...allowedConsoleErrors];
      page.on("console", (msg) => {
        if (msg.type() !== "error") return;
        const where = `${msg.text()} @ ${msg.location().url}`;
        if (ignored.some((re) => re.test(where))) return;
        errors.push(where);
      });
      page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
      await use(errors);
      expect(errors, "the page logged unexpected errors").toEqual([]);
    },
    { auto: true },
  ],
});
