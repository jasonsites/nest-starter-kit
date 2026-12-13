// The HTML spec's "valid email address", the rule <input type="email"> enforces.
// https://html.spec.whatwg.org/multipage/input.html#valid-e-mail-address
export const EMAIL = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

// Looser than RFC 3966: spaces may separate digits, and the leading + is optional.
const TEL = /^\+?[\d\s().-]+(?:;ext=\d+)?$/i;

// Resolving against a base lets relative hrefs parse, while an absolute href
// the URL parser rejects (`https://exa mple.com`) still fails, as it would
// when a browser follows it.
const RELATIVE_BASE = 'relative-href://base/';

function decode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

/**
 * The recipients of a `mailto:` URL, decoded. A recipient that cannot be
 * decoded is `undefined`.
 */
export function mailtoRecipients(url: URL) {
  // RFC 6068 lets recipients appear in the path, in `to` fields, or both.
  const to = url.search.slice(1).split('&')
    .filter((field) => field.toLowerCase().startsWith('to='))
    .map((field) => field.slice('to='.length));

  return [url.pathname, ...to]
    .flatMap((list) => list.split(','))
    .filter(Boolean)
    .map(decode);
}

function isValidMailto(url: URL) {
  const addresses = mailtoRecipients(url);

  return addresses.length > 0 && addresses.every((address) => address !== undefined && EMAIL.test(address));
}

/**
 * The decoded number of a well-formed `tel:` URL, or `undefined`. Its length
 * is not checked, so saved links to numbers from any country are kept.
 */
export function telNumber(url: URL) {
  // RFC 3966 tel: URIs have no query or fragment.
  const number = url.search || url.hash ? undefined : decode(url.pathname);

  return number !== undefined && TEL.test(number) && /\d/.test(number) ? number : undefined;
}

// http, https, and ftp need no check of their own: the URL parser already
// rejects them without a valid host.
const formatValidators: Record<string, (url: URL) => boolean> = {
  'mailto:': isValidMailto,
  'tel:': (url) => telNumber(url) !== undefined,
};

/**
 * Parse an href that is well formed for its scheme, or return `undefined`.
 * Whether the scheme is allowed at all is left to the sanitizer's `allowedSchemes`.
 */
export function parseValidHref(href: string) {
  if (href.trim() === '') {
    return undefined;
  }

  let url: URL;

  try {
    url = new URL(href, RELATIVE_BASE);
  } catch {
    return undefined;
  }

  return formatValidators[url.protocol]?.(url) ?? true ? url : undefined;
}

export function hasValidHrefFormat(href: string) {
  return parseValidHref(href) !== undefined;
}
