export const validateString = (
  value: unknown,
  maxLength: number
): value is string => {
  if (!value || typeof value !== "string" || value.length > maxLength) {
    return false;
  }

  return true;
};

export const getErrorMessage = (error: unknown): string => {
  let message: string;

  if (error instanceof Error) {
    message = error.message;
  } else if (error && typeof error === "object" && "message" in error) {
    message = String(error.message);
  } else if (typeof error === "string") {
    message = error;
  } else {
    message = "Something went wrong";
  }

  return message;
};

/**
 * Whether the browser can safely be sent to `url`: an http(s) URL or, with
 * `allowRelative`, a path on this site. Anything else (javascript:, data:, ...)
 * would run code on this site instead of navigating away from it.
 * Uses the same URL parser as the browser, so tricks like "JaVaScRiPt:",
 * leading spaces or tabs inside the scheme are caught too.
 */
export function isSafeRedirectUrl(
  url: unknown,
  { allowRelative = false } = {}
): url is string {
  if (typeof url !== "string" || url === "") {
    return false;
  }
  try {
    // Relative URLs resolve against the (https) base; absolute URLs ignore it.
    const parsed = allowRelative
      ? new URL(url, "https://relative.invalid")
      : new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getRedirectUrl(url: string): string {
  try {
    const urlObject = new URL(url);
    // Check if the URL is external (not our domain)
    if (urlObject.host !== window.location.host) {
      // Return the redirect path
      return `/go/external?url=${encodeURIComponent(url)}`;
    }
  } catch (e) {
    // If URL parsing fails, return the original URL
    console.warn('Invalid URL:', url);
  }
  return url;
}
