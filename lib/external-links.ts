import { projectsData, socialLinks } from "./data";

/**
 * The only addresses /go/external sends visitors to: the external links the
 * site itself shows. Any other address would let anyone use this domain to
 * send people to a phishing or malicious site.
 * Add a link to lib/data.ts and it is allowed here too.
 */
const allowedExternalUrls: ReadonlySet<string> = new Set([
  ...Object.values(socialLinks),
  ...projectsData.map((project) => project.link),
]);

export function isAllowedExternalUrl(url: unknown): url is string {
  return typeof url === "string" && allowedExternalUrls.has(url);
}
