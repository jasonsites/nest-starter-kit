import {
  EMAIL, mailtoRecipients, parseValidHref, telNumber,
} from './href';
import { SanitizeOptions, isAllowedHref, sanitizeOptions } from './sanitize';

// No scheme normalizeHref accepts has a dot, so `example.com:8080` is a host
// and port rather than a scheme named `example.com`.
const SCHEME = /^[a-z][a-z0-9+-]*:/i;

// The host must end in a top-level domain. This rules out `sdf`, `localhost`,
// and IP addresses. The URL parser has already converted Unicode domains to
// punycode (`xn--`).
const TLD = /\.(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i;

function hasDomain(url: URL) {
  return TLD.test(url.hostname);
}

// E.164 caps a number, country code included, at 15 digits. The floor of 7
// rejects fragments like `tel:12`. Only the length is checked, for any
// country, not whether the number is assigned.
function hasPhoneLength(url: URL) {
  const digits = telNumber(url)?.split(';')[0].replace(/\D/g, '').length ?? 0;

  return digits >= 7 && digits <= 15;
}

// Format checks on top of the sanitizer's, for each scheme normalizeHref
// accepts. Any other scheme is rejected, since nothing checks where it leads.
const linkChecks: Record<string, (url: URL) => boolean> = {
  'http:': hasDomain,
  'https:': hasDomain,
  'ftp:': hasDomain,
  'mailto:': (url) => mailtoRecipients(url).every((address) => TLD.test(address?.split('@').pop() ?? '')),
  'tel:': hasPhoneLength,
};

function withScheme(input: string) {
  if (input.startsWith('//')) {
    return `https:${input}`;
  }

  if (SCHEME.test(input)) {
    return input;
  }

  // A relative link (`/goals/123`, `#section`) is not something a user types
  // into a link field, and resolves against whatever page renders it.
  if (/^[/\\?#.]/.test(input)) {
    return undefined;
  }

  return EMAIL.test(input) ? `mailto:${input}` : `https://${input}`;
}

/**
 * Turn what a user typed into a link field into an href, or reject it.
 * A missing scheme is added: `https://` to `example.com` and `//host/path`,
 * `mailto:` to `me@example.com`. The result must be kept by `sanitizeHtml`
 * (see `isAllowedHref`), use `http`, `https`, `ftp`, `mailto`, or `tel`, and
 * lead somewhere: a web host or email domain with a top-level domain, or a
 * phone number with 7 to 15 digits.
 * @param input - The text the user entered.
 * @param options - The options passed to `sanitizeHtml`. Defaults to `sanitizeOptions`.
 * @returns The href to store, or `null` if the input is not a usable link.
 */
export function normalizeHref(input: string, options: SanitizeOptions = sanitizeOptions): string | null {
  const trimmed = input.trim();
  const href = trimmed === '' ? undefined : withScheme(trimmed);

  if (href === undefined || !isAllowedHref(href, options)) {
    return null;
  }

  // The format is checked directly as well, because options without the
  // default exclusiveFilter would let a malformed href through isAllowedHref.
  const url = parseValidHref(href);

  return url !== undefined && linkChecks[url.protocol]?.(url) ? href : null;
}
