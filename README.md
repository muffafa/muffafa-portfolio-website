# Muffafa — Personal Portfolio

The personal portfolio of **Muhammed Mustafa Savar** (muffafa), a full-stack developer who builds web-based AI solutions.

**Live site: [www.muffafa.com](https://www.muffafa.com)**

## Features

- One-page portfolio: intro, about, projects, skills, experience timeline and contact
- Light and dark mode: follows the system setting and remembers your choice
- Scroll animations with Motion
- Contact form built on a Server Action, protected by Cloudflare Turnstile and rate limiting; emails are sent with Resend and React Email
- Short links with a 5-second redirect page: `/go/github`, `/go/linkedin`, `/go/twitter`, `/go/blog`, `/go/youtube`, `/go/cv` and `/ai`
- External links open in a new tab through `/go/external`, which only redirects to links the site itself shows (see [`lib/external-links.ts`](lib/external-links.ts))
- Responsive layout, Vercel Analytics and Speed Insights, Google AdSense

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Server Actions, Turbopack)
- [React 19](https://react.dev) and [TypeScript](https://www.typescriptlang.org)
- [Tailwind CSS 4](https://tailwindcss.com)
- [Motion](https://motion.dev)
- [React Email](https://react.email) and [Resend](https://resend.com)
- [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/)
- [Playwright](https://playwright.dev) for end-to-end tests
- Hosted on [Vercel](https://vercel.com)

## Getting started

You need Node.js 20.9 or later and [pnpm](https://pnpm.io).

```bash
pnpm install
cp .env.example .env.local   # then fill in your keys
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable                         | Used for                                   |
| -------------------------------- | ------------------------------------------ |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | The Turnstile widget on the contact form   |
| `TURNSTILE_SECRET_KEY`           | Checking Turnstile tokens on the server    |
| `RESEND_API_KEY`                 | Sending contact form emails through Resend |

`.env.example` also lists Cloudflare's test keys, which work on `localhost`. The address that receives contact form emails is set in [`actions/sendEmail.ts`](actions/sendEmail.ts).

## Scripts

| Command         | What it does                        |
| --------------- | ----------------------------------- |
| `pnpm dev`      | Start the development server        |
| `pnpm build`    | Create a production build           |
| `pnpm start`    | Serve the production build          |
| `pnpm lint`     | Run ESLint                          |
| `pnpm test:e2e` | Run the Playwright end-to-end tests |

## Tests

`pnpm test:e2e` builds the site and tests it in Chromium, Firefox, mobile Chrome and mobile Safari. Install the browsers once with `pnpm exec playwright install`.

The tests cover every section, navigation, the theme switch, redirects, external links and the contact form from end to end. They run with Cloudflare's always-passing Turnstile test keys and a local stand-in for the Resend API ([`e2e/mock-resend-server.mjs`](e2e/mock-resend-server.mjs)), so no real email is sent. Every other third-party request is stubbed; only Turnstile needs internet access.

The test run builds into `.next` with the test keys, so run `pnpm build` again before `pnpm start` with your own keys.

## Project structure

```text
app/                  routes: home page, /ai, /go/[slug], /go/external, 404
components/           page sections and UI components
context/              active section and theme state
lib/data.ts           site content: navigation, experience, projects, skills
lib/redirects.ts      short links served at /go/<name>
lib/external-links.ts external links /go/external may redirect to
actions/sendEmail.ts  contact form Server Action
email/                contact form email template (React Email)
e2e/                  Playwright tests
public/               images, icons, web manifest and CV
```

To change the content of the site, edit [`lib/data.ts`](lib/data.ts).

## Credits

Originally based on ByteGrad's [Next.js portfolio website tutorial](https://youtu.be/sUKptmUVIBM).
