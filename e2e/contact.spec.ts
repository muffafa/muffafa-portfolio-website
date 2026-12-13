import { randomInt } from "node:crypto";
import type { Page } from "@playwright/test";
import { test, expect, MOCK_RESEND_URL } from "./fixtures";

type MockEmail = { id: string; subject: string; reply_to: string | string[]; html: string };

/**
 * The server action rate-limits by x-forwarded-for, so give each test its own
 * client IP; otherwise parallel tests would block each other.
 */
async function assignOwnClientIp(page: Page) {
  const ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
  await page.route(
    (url) => url.hostname === "127.0.0.1",
    (route) =>
      route.request().method() === "POST"
        ? route.continue({ headers: { ...route.request().headers(), "x-forwarded-for": ip } })
        : route.fallback()
  );
}

async function openContactForm(page: Page) {
  await assignOwnClientIp(page);
  await page.goto("/#contact");
  const form = page.locator("#contact form");
  await form.scrollIntoViewIfNeeded();
  // Turnstile (test site key) must hand the form a token before it can be sent.
  await expect(form.locator('input[name="token"]')).not.toHaveValue("", { timeout: 45_000 });
  return form;
}

test.describe("contact form", () => {
  test("sends the message by email", async ({ page, request }) => {
    const form = await openContactForm(page);
    const sender = `e2e-${Date.now()}-${randomInt(1e6)}@example.com`;
    const message = `Hello from Playwright! <b>not html</b> ${sender}`;

    await form.getByPlaceholder("Your email").fill(sender);
    await form.getByPlaceholder("Your message").fill(message);
    await form.getByRole("button", { name: /submit/i }).click();

    await expect(page.getByText("Email sent successfully!")).toBeVisible();
    await expect(form.getByPlaceholder("Your email")).toHaveValue("");
    await expect(form.getByPlaceholder("Your message")).toHaveValue("");

    const emails: MockEmail[] = await (await request.get(`${MOCK_RESEND_URL}/__emails`)).json();
    const email = emails.find((e) => [e.reply_to].flat().includes(sender));
    expect(email, "the mock Resend API received the email").toBeDefined();
    expect(email!.subject).toBe("Message from contact form");
    expect(email!.html).toContain("You received the following message from the contact form");
    expect(email!.html).toMatch(/The sender(&#x27;|')s email is:/);
    expect(email!.html).toContain(sender);
    // The message is escaped, not injected as HTML.
    expect(email!.html).toContain("&lt;b&gt;not html&lt;/b&gt;");
  });

  test("rate-limits a second message within a minute", async ({ page }) => {
    const form = await openContactForm(page);
    const send = async () => {
      await form.getByPlaceholder("Your email").fill(`e2e-rate-${randomInt(1e6)}@example.com`);
      await form.getByPlaceholder("Your message").fill("rate limit check");
      await form.getByRole("button", { name: /submit/i }).click();
    };

    await send();
    await expect(page.getByText("Email sent successfully!")).toBeVisible();
    await expect(form.locator('input[name="token"]')).not.toHaveValue("", { timeout: 45_000 });
    await send();
    await expect(page.getByText("Please wait a minute before sending another message.")).toBeVisible();
  });

  test("requires an email and a message", async ({ page }) => {
    const form = await openContactForm(page);
    await form.getByRole("button", { name: /submit/i }).click();
    const email = form.getByPlaceholder("Your email");
    expect(await email.evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);

    await email.fill("not-an-email");
    await form.getByRole("button", { name: /submit/i }).click();
    expect(await email.evaluate((el: HTMLInputElement) => el.validity.typeMismatch)).toBe(true);
    await expect(page.getByText("Email sent successfully!")).toHaveCount(0);
  });
});
