import sanitize from 'sanitize-html';

import { hasValidHrefFormat } from './href';

export type SanitizeOptions = sanitize.IOptions;

// The policy below is shared by every caller in the process, so mutating it
// (e.g. pushing 'script' onto allowedTags) would widen it for all of them.
// Freezing makes that throw; extend by spreading into new arrays/objects.
function deepFreeze<T extends object>(value: T): T {
  Object.values(value).forEach((child) => {
    if (typeof child === 'object' && child !== null) {
      deepFreeze(child);
    }
  });

  Object.freeze(value);

  return value;
}

// allow all classes
export const allowedClasses: NonNullable<SanitizeOptions['allowedClasses']> = deepFreeze({
  '*': ['*'],
});

// Tags we currently allow that render on lines of their own
export const allowedBlockTags = deepFreeze([
  'aside',
  'footer',
  'header',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hgroup',
  'main',
  'nav',
  'section',
  'blockquote',
  'div',
  'hr',
  'li',
  'ol',
  'p',
  'ul',
] satisfies NonNullable<SanitizeOptions['allowedTags']>);

// Tags we currently allow that render within a line
export const allowedInlineTags = deepFreeze([
  'a',
  'abbr',
  'b',
  'br',
  'cite',
  'code',
  'data',
  'dfn',
  'em',
  'i',
  'kbd',
  'mark',
  'q',
  's',
  'samp',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'time',
  'u',
  'wbr',
] satisfies NonNullable<SanitizeOptions['allowedTags']>);

// Tags we currently allow
export const allowedTags = deepFreeze([...allowedBlockTags, ...allowedInlineTags]);

// These attributes are defined as needing more than a boolean
// It DOES NOT mean that they are allowed, just that if they are allowed, they need a value
export const nonBooleanAttributes: NonNullable<SanitizeOptions['nonBooleanAttributes']> = deepFreeze([
  'abbr',
  'accept',
  'accept-charset',
  'accesskey',
  'action',
  'allow',
  'alt',
  'as',
  'autocapitalize',
  'autocomplete',
  'blocking',
  'charset',
  'cite',
  'class',
  'color',
  'cols',
  'colspan',
  'content',
  'contenteditable',
  'coords',
  'crossorigin',
  'data',
  'datetime',
  'decoding',
  'dir',
  'dirname',
  'download',
  'draggable',
  'enctype',
  'enterkeyhint',
  'fetchpriority',
  'for',
  'form',
  'formaction',
  'formenctype',
  'formmethod',
  'formtarget',
  'headers',
  'height',
  'hidden',
  'high',
  'href',
  'hreflang',
  'http-equiv',
  'id',
  'inputmode',
  'integrity',
  'is',
  'itemid',
  'itemprop',
  'itemref',
  'itemtype',
  'kind',
  'label',
  'lang',
  'list',
  'loading',
  'low',
  'max',
  'maxlength',
  'media',
  'method',
  'min',
  'minlength',
  'name',
  'nonce',
  'optimum',
  'pattern',
  'ping',
  'placeholder',
  'popover',
  'popovertarget',
  'popovertargetaction',
  'poster',
  'preload',
  'referrerpolicy',
  'rel',
  'rows',
  'rowspan',
  'sandbox',
  'scope',
  'shape',
  'size',
  'sizes',
  'slot',
  'span',
  'spellcheck',
  'src',
  'srcdoc',
  'srclang',
  'srcset',
  'start',
  'step',
  'style',
  'tabindex',
  'target',
  'title',
  'translate',
  'type',
  'usemap',
  'value',
  'width',
  'wrap',
  // Event handlers
  'onauxclick',
  'onafterprint',
  'onbeforematch',
  'onbeforeprint',
  'onbeforeunload',
  'onbeforetoggle',
  'onblur',
  'oncancel',
  'oncanplay',
  'oncanplaythrough',
  'onchange',
  'onclick',
  'onclose',
  'oncontextlost',
  'oncontextmenu',
  'oncontextrestored',
  'oncopy',
  'oncuechange',
  'oncut',
  'ondblclick',
  'ondrag',
  'ondragend',
  'ondragenter',
  'ondragleave',
  'ondragover',
  'ondragstart',
  'ondrop',
  'ondurationchange',
  'onemptied',
  'onended',
  'onerror',
  'onfocus',
  'onformdata',
  'onhashchange',
  'oninput',
  'oninvalid',
  'onkeydown',
  'onkeypress',
  'onkeyup',
  'onlanguagechange',
  'onload',
  'onloadeddata',
  'onloadedmetadata',
  'onloadstart',
  'onmessage',
  'onmessageerror',
  'onmousedown',
  'onmouseenter',
  'onmouseleave',
  'onmousemove',
  'onmouseout',
  'onmouseover',
  'onmouseup',
  'onoffline',
  'ononline',
  'onpagehide',
  'onpageshow',
  'onpaste',
  'onpause',
  'onplay',
  'onplaying',
  'onpopstate',
  'onprogress',
  'onratechange',
  'onreset',
  'onresize',
  'onrejectionhandled',
  'onscroll',
  'onscrollend',
  'onsecuritypolicyviolation',
  'onseeked',
  'onseeking',
  'onselect',
  'onslotchange',
  'onstalled',
  'onstorage',
  'onsubmit',
  'onsuspend',
  'ontimeupdate',
  'ontoggle',
  'onunhandledrejection',
  'onunload',
  'onvolumechange',
  'onwaiting',
  'onwheel',
]);

export const allowedAttributes: NonNullable<SanitizeOptions['allowedAttributes']> = deepFreeze({
  '*': ['dir', 'data-*'],
  a: ['href', 'name', 'target', 'rel'],
  // img is not in allowedTags; this vets its attributes for consumers who opt in.
  img: ['src', 'srcset', 'alt', 'title', 'width', 'height', 'loading'],
});

// Void elements among allowedTags; anything absent there would be dead config.
export const selfClosing: NonNullable<SanitizeOptions['selfClosing']>
 = deepFreeze(['br', 'hr', 'wbr']);

// URL schemes we permit
export const allowedSchemes = deepFreeze(['http', 'https', 'ftp', 'mailto', 'tel'] satisfies NonNullable<
  SanitizeOptions['allowedSchemes']
>);

// URL schemes we permit for specific tags
export const allowedSchemesAppliedToAttributes: NonNullable<SanitizeOptions['allowedSchemesAppliedToAttributes']>
= deepFreeze(['href', 'src', 'cite']);

// Links that arrived with an href. sanitize-html deletes an unsafe href in
// place from the attribs returned below, so this is how exclusiveFilter tells
// a stripped `javascript:` link apart from an anchor that never had an href.
const linksWithHref = new WeakSet<object>();

// Links always open in a new tab, and rel is mandatory there: without it the
// opened page can reach back through window.opener and navigate the original
// tab (reverse tabnabbing).
export const transformTags: NonNullable<SanitizeOptions['transformTags']> = deepFreeze({
  a: (tagName, attribs) => {
    const rel = new Set((attribs.rel ?? '').split(/\s+/).filter(Boolean));

    rel.add('noopener');
    rel.add('noreferrer');

    const transformed = { ...attribs, target: '_blank', rel: [...rel].join(' ') };

    if (attribs.href !== undefined) {
      linksWithHref.add(transformed);
    }

    return { tagName, attribs: transformed };
  },
});

// A link whose href was stripped as unsafe, or is malformed for its scheme
// (`tel:abc`), is unwrapped: its content is kept, the <a> is not.
export const exclusiveFilter: NonNullable<SanitizeOptions['exclusiveFilter']> = deepFreeze((frame) => {
  if (frame.tag !== 'a') {
    return false;
  }

  const { href } = frame.attribs;
  const unusable = href === undefined ? linksWithHref.has(frame.attribs) : !hasValidHrefFormat(href);

  return unusable ? 'excludeTag' : false;
});

// Configuration for options
export const sanitizeOptions: SanitizeOptions = deepFreeze({
  allowedClasses,
  allowedTags,
  nonBooleanAttributes,
  disallowedTagsMode: 'discard',
  allowedAttributes,
  selfClosing,
  allowedSchemes,
  allowedSchemesByTag: {},
  allowedSchemesAppliedToAttributes,
  allowProtocolRelative: false,
  enforceHtmlBoundary: false,
  parseStyleAttributes: true,
  transformTags,
  exclusiveFilter,
});

/**
 * Sanitize HTML input to prevent XSS attacks and other malicious content.
 * @param value - The HTML string to sanitize.
 * @param options - Optional configuration for sanitization. Defaults to `sanitizeOptions`.
 * @returns The sanitized HTML string.
 */
export function sanitizeHtml(value: string, options: SanitizeOptions = sanitizeOptions) {
  return sanitize(value, options);
}

/**
 * Check whether `sanitizeHtml` would keep a link to `href`. With the default
 * `exclusiveFilter`, an `http`, `https`, `ftp`, `mailto`, or `tel` href must
 * also be well formed. An href with no scheme is a relative link, so any word,
 * including `example.com`, is allowed. To validate what a user typed, use `normalizeHref`.
 * @param href - The href to check.
 * @param options - The options passed to `sanitizeHtml`. Defaults to `sanitizeOptions`.
 * @returns `true` if `sanitizeHtml` would keep a link to `href`.
 */
export function isAllowedHref(href: string, options: SanitizeOptions = sanitizeOptions) {
  // Asking the sanitizer, rather than repeating its checks, keeps the two in
  // agreement for any options, including ones a caller has extended.
  const escaped = href.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

  return /^<a\s[^>]*\bhref="/.test(sanitize(`<a href="${escaped}">x</a>`, options));
}

// Table cells the policy does not allow. Unlike other blocks, a cell sits beside the
// next one in its row rather than on a line of its own.
const disallowedCellTags = ['td', 'th'];

// Block and table tags, other than cells, that the policy does not allow. Each still
// ends a line, so stripping one must not run the words on either side together.
const disallowedBlockTags = [
  'address',
  'article',
  'caption',
  'dd',
  'details',
  'dialog',
  'dl',
  'dt',
  'fieldset',
  'figcaption',
  'figure',
  'form',
  'legend',
  'menu',
  'pre',
  'search',
  'summary',
  'table',
  'tbody',
  'tfoot',
  'thead',
  'tr',
];

// What `removeHtml` and `sanitizePlainText` write where they remove a tag. A replacement
// is inserted as-is, so it is not escaped.
export interface TextReplacementOptions {
  /** Replaces a removed table cell (`td`, `th`). Defaults to `' '`. */
  cellReplacement?: string;
  /** Replaces a removed block (`div`, `li`, `h1`, `tr`, …) or `br`. Defaults to `'\n'`. */
  blockReplacement?: string;
  /** Replaces a removed paragraph (`p`). Defaults to `'\n\n'`. */
  paragraphReplacement?: string;
}

export type PlainTextOptions = SanitizeOptions & TextReplacementOptions;

export const textReplacements: Required<TextReplacementOptions> = deepFreeze({
  cellReplacement: ' ',
  blockReplacement: '\n',
  paragraphReplacement: '\n\n',
});

// A run of removed tags is replaced once, by its strongest tag's replacement. Any other
// removed tag, such as `b` or `span`, leaves nothing.
const NONE = 0;
const CELL = 1;
const BLOCK = 2;
const PARAGRAPH = 3;

const separatorLevels = new Map<string, number>([
  ...[...allowedBlockTags, ...disallowedBlockTags, 'br'].map((tag) => [tag, BLOCK] as const),
  ...disallowedCellTags.map((tag) => [tag, CELL] as const),
  // Overrides the `BLOCK` entry `allowedBlockTags` gave it.
  ['p', PARAGRAPH],
]);

// HTML's collapsible whitespace; unlike `\s`, it leaves `&nbsp;` alone.
const whitespace = ' \\t\\n\\f\\r';
const leadingWhitespace = new RegExp(`^[${whitespace}]+`);
const visible = new RegExp(`[^${whitespace}]`);

// Stands in for a replacement until the output is complete, so the whitespace written
// before it can be absorbed too. Text reaches `textFilter` escaped, so it never holds `<`.
const marker = (level: number) => `<\0${level}>`;
// A match starts only where a whitespace run does, so a long run with no marker after it
// is scanned once rather than once per character.
const markers = new RegExp(`(?<![${whitespace}])[${whitespace}]*<\\0([123])>`, 'g');

/**
 * Returns `sanitize` bound to `options`, except that where it discards a tag, the text on
 * either side is joined by that tag's replacement, so `<p>one</p><p>two</p>` reads `one\n\ntwo`.
 */
function createBlockSeparatingSanitizer(options: PlainTextOptions): (value: string) => string {
  const {
    cellReplacement = textReplacements.cellReplacement,
    blockReplacement = textReplacements.blockReplacement,
    paragraphReplacement = textReplacements.paragraphReplacement,
    ...rest
  } = options;
  const replacements = ['', cellReplacement, blockReplacement, paragraphReplacement];
  // Resolved as sanitize-html resolves them, so an option set to `undefined` overrides its default.
  const { allowedTags, disallowedTagsMode } = { ...sanitize.defaults, ...rest };
  const transforms = rest.transformTags ?? {};

  // Nothing is removed when every tag is allowed, and a wildcard transform could rename any tag.
  if (
    allowedTags === false
    || transforms['*']
    || !['discard', 'completelyDiscard'].includes(disallowedTagsMode ?? '')
    || replacements.every((replacement) => !replacement)
  ) {
    return (value) => sanitize(value, rest);
  }

  // As in sanitize-html, only `false` allows every tag; `undefined` or `null` allows none.
  const kept = allowedTags || [];
  // sanitize-html reports the source tag to `onOpenTag`, so a tag a transform renames
  // (`p` -> `span`) is not a removed tag.
  const renamed = (tag: string) => {
    const transform = transforms[tag];
    const name = typeof transform === 'function' ? transform(tag, {}).tagName : transform;

    return typeof name === 'string' && name !== tag;
  };
  const removedLevels = new Map(
    [...separatorLevels].filter(([tag]) => !kept.includes(tag) && !renamed(tag)),
  );

  return (value) => {
    let pending = NONE;
    let wroteText = false;

    const markRemoved = (tag: string) => {
      pending = Math.max(pending, removedLevels.get(tag) ?? NONE);
    };

    const textFilter = (raw: string, tag: string) => {
      let text = rest.textFilter ? rest.textFilter(raw, tag) : raw;

      if (pending !== NONE) {
        if (!replacements[pending]) {
          // An empty replacement leaves the text on either side exactly as it was.
          pending = NONE;
        } else {
          // Whitespace on either side of a removed tag collapses into its replacement.
          text = text.replace(leadingWhitespace, '');

          if (!text) {
            return '';
          }

          // No replacement is added at either end of the result.
          if (wroteText) {
            text = marker(pending) + text;
          }

          pending = NONE;
        }
      }

      wroteText ||= visible.test(text);

      return text;
    };

    const result = sanitize(value, {
      ...rest,
      onOpenTag: (tag, attribs) => {
        markRemoved(tag);
        rest.onOpenTag?.(tag, attribs);
      },
      onCloseTag: (tag, isImplied) => {
        markRemoved(tag);
        rest.onCloseTag?.(tag, isImplied);
      },
      textFilter,
    });

    return result.replace(markers, (_, level: string) => replacements[Number(level)]);
  };
}

function decodeSpecialCharacters(value: string) {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
}

// Each extra level of entity encoding (`&amp;lt;`) costs one more pass; real
// content needs at most a few, so anything deeper is treated as hostile.
const MAX_PLAIN_TEXT_PASSES = 10;

/**
 * Sanitize plain text input by removing harmful HTML tags and formatting special characters.
 * Entity-encoded markup is sanitized the same as raw markup, so decoding can never
 * produce tags or attributes the sanitizer would have removed. A removed tag is replaced
 * as `removeHtml` replaces it.
 * @param value - The plain text string to sanitize.
 * @param options - Optional configuration for sanitization, plus `TextReplacementOptions`.
 * Defaults to `sanitizeOptions`.
 * @returns The sanitized plain text string with special characters preserved.
 */
export function sanitizePlainText(value: string, options: PlainTextOptions = sanitizeOptions) {
  const sanitizeSeparatingBlocks = createBlockSeparatingSanitizer(options);
  let current = value;

  for (let pass = 0; pass < MAX_PLAIN_TEXT_PASSES; pass += 1) {
    const next = decodeSpecialCharacters(sanitizeSeparatingBlocks(current));

    if (next === current) {
      return current;
    }

    current = next;
  }

  // Never converged: return sanitized output with entities left encoded.
  return sanitizeSeparatingBlocks(current);
}

// Nothing survives, so the tag/attribute policy above has nothing to act on.
export const sanitizeOptionsRemoveHtml: SanitizeOptions = deepFreeze({
  allowedTags: [],
  allowedAttributes: {},
  disallowedTagsMode: 'discard',
});

/**
 * Remove all HTML tags from the input string, leaving only plain text. Each run of
 * removed tags becomes its strongest tag's replacement (see `TextReplacementOptions`):
 * by default a paragraph leaves a blank line, any other block or a `br` a line break,
 * a table cell a space, and an inline tag nothing, so `<p>one</p><p>two<br>three</p>`
 * reads `one\n\ntwo\nthree`.
 * @param value - The string from which to remove HTML tags.
 * @param options - Optional configuration for sanitization, plus `TextReplacementOptions`.
 * Defaults to `sanitizeOptionsRemoveHtml`.
 * @returns The input string with all HTML tags removed.
 */
export function removeHtml(value: string, options: PlainTextOptions = sanitizeOptionsRemoveHtml) {
  return createBlockSeparatingSanitizer(options)(value);
}
