import {
  SanitizeOptions, removeHtml, sanitizeHtml, sanitizeOptionsRemoveHtml,
} from './index';

// These deliberately opt into non-default policies to exercise the upstream
// advisories, rather than passing only because the default policy excludes the tags.
describe('sanitizer advisory regressions', () => {
  describe('GHSA-g8qq-57p8-ggw5: SVG URI policy', () => {
    const svgOptions: SanitizeOptions = {
      allowedTags: ['svg', 'a', 'text', 'animate', 'set'],
      allowedAttributes: {
        a: ['href', 'xlink:href'],
        text: ['y'],
        animate: ['attributename', 'values', 'from', 'to', 'by', 'dur', 'fill'],
        set: ['attributename', 'to', 'fill'],
      },
    };

    it.each(['href', 'xlink:href'])('strips unsafe static %s but retains HTTPS', (attribute) => {
      const options = { ...svgOptions, allowedSchemesAppliedToAttributes: [attribute] };
      expect(sanitizeHtml(`<svg><a ${attribute}="javascript:alert(1)"><text>x</text></a></svg>`, options))
        .toBe('<svg><a><text>x</text></a></svg>');
      expect(sanitizeHtml(`<svg><a ${attribute}="https://example.com/"><text>x</text></a></svg>`, options))
        .toBe(`<svg><a ${attribute}="https://example.com/"><text>x</text></a></svg>`);
    });

    it.each(['href', 'xlink:href', 'xlink:href:x', ' HREF '])(
      'drops URL-retargeting animations for %s even with narrowed URI attributes',
      (target) => {
        const input = `<svg><a href="#safe"><animate attributeName="${target}" `
          + 'values="#safe;javascript:alert(1)" dur=".01s"></animate>'
          + `<set attributeName="${target}" to="javascript:alert(1)" fill="freeze"></set>`
          + '<text>x</text></a></svg>';
        expect(sanitizeHtml(input, { ...svgOptions, allowedSchemesAppliedToAttributes: [] }))
          .toBe('<svg><a href="#safe"><text>x</text></a></svg>');
      },
    );

    it('retains non-URL animations', () => {
      expect(sanitizeHtml('<svg><a><animate attributeName="fill" values="red;blue" dur="1s">'
        + '</animate><text>x</text></a></svg>', svgOptions))
        .toBe('<svg><a><animate attributename="fill" values="red;blue" dur="1s">'
          + '</animate><text>x</text></a></svg>');
    });
  });

  describe('GHSA-jxwj-j7wr-gfrw: malformed/raw-text tags', () => {
    it.each(['textarea', 'xmp'])('recognizes malformed %s closing tags', (tag) => {
      for (const ending of ['/>', '/foo>']) {
        expect(sanitizeHtml(`<${tag}></${tag}${ending}<img src=x onerror=alert(1)>`, {
          allowedTags: [tag],
          allowedAttributes: {},
        })).toBe(`<${tag}></${tag}>`);
      }
    });

    it.each(['svg', 'math'])('does not emit forbidden textarea children in %s', (root) => {
      expect(sanitizeHtml(`<${root}><textarea><img src=x onerror=alert(1)></textarea></${root}>`, {
        allowedTags: [root, 'textarea'],
        allowedAttributes: {},
      })).toBe(`<${root}><textarea></textarea></${root}>`);
    });

    it('escapes textarea markup without double-encoding entities', () => {
      const options = { allowedTags: ['textarea'], allowedAttributes: {} };
      expect(sanitizeHtml('<textarea><b>x</b></textarea>', options))
        .toBe('<textarea>&lt;b&gt;x&lt;/b&gt;</textarea>');
      expect(sanitizeHtml('<textarea>a &lt; b &amp; c</textarea>', options))
        .toBe('<textarea>a &lt; b &amp; c</textarea>');
    });
  });

  describe('GHSA-x3q4-9hxx-gx8m: non-text discard boundaries', () => {
    const options: SanitizeOptions = {
      allowedTags: ['div', 'p', 'a', 'img'],
      allowedAttributes: { a: ['href'], img: ['src'] },
      nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript'],
    };

    it('discards through the explicit noscript close, not an implied ancestor close', () => {
      expect(sanitizeHtml('<div><noscript></div><img src="http://evil.test/t.gif"></noscript>'
        + '<img src="https://example.com/ok.gif">', options))
        .toBe('<div></div><img src="https://example.com/ok.gif" />');
    });

    it('does not hide a noscript start behind an HTML CDATA bogus comment', () => {
      expect(sanitizeHtml('<p>Hi</p><![CDATA[ x > <noscript>]]>'
        + '<a href="https://evil.test/">Reset your password</a>'
        + '<img src="https://evil.test/beacon.gif"></noscript><p>after</p>', options))
        .toBe('<p>Hi</p> <p>after</p>');
    });

    it('still ends ordinary option discard regions on implied closes', () => {
      expect(sanitizeHtml('<select><option>one<option>two</select><p>after</p>', options))
        .toBe('<p>after</p>');
    });
  });

  describe('GHSA-cv27-6wvh-8x7j: meta refresh schemes', () => {
    const options: SanitizeOptions = {
      allowedTags: ['meta'],
      allowedAttributes: { meta: ['http-equiv', 'content', 'name'] },
      allowedSchemesAppliedToAttributes: [],
    };

    it.each([
      '0;url=javascript:alert(1)',
      '0;url=data:text/html,aaa',
      '0; URL = \'javascript:alert(1)\'',
      '0,URL=javascript:alert(1)',
    ])('removes unsafe refresh content %s even with narrowed URI attributes', (content) => {
      expect(sanitizeHtml(`<meta http-equiv="ReFrEsH" content="${content}">`, options))
        .toBe('<meta http-equiv="ReFrEsH" />');
    });

    it('retains safe HTTPS refreshes and honors per-tag scheme restrictions', () => {
      const input = '<meta http-equiv="refresh" content="0;url=https://example.com/">';
      expect(sanitizeHtml(input, options)).toBe(input.slice(0, -1) + ' />');
      expect(sanitizeHtml(input, { ...options, allowedSchemesByTag: { meta: ['http'] } }))
        .toBe('<meta http-equiv="refresh" />');
    });

    it('does not treat non-refresh metadata as a navigation target', () => {
      expect(sanitizeHtml('<meta name="description" content="javascript: is text here">', options))
        .toBe('<meta name="description" content="javascript: is text here" />');
    });
  });

  describe('custom callbacks and formatting', () => {
    it('keeps open/close callbacks and textFilter when replacing removed blocks', () => {
      const onOpenTag = vi.fn();
      const onCloseTag = vi.fn();
      expect(removeHtml('<p>one</p><p>two<br>three</p>', {
        ...sanitizeOptionsRemoveHtml,
        onOpenTag,
        onCloseTag,
        textFilter: (text) => text.toUpperCase(),
      })).toBe('ONE\n\nTWO\nTHREE');
      expect(onOpenTag.mock.calls.map(([tag]) => tag)).toEqual(['p', 'p', 'br']);
      expect(onCloseTag.mock.calls.map(([tag]) => tag)).toEqual(['p', 'br', 'p']);
      expect(onCloseTag.mock.calls.every(([, implied]) => typeof implied === 'boolean')).toBe(true);
    });

    it('passes text injected into an empty tag through the caller textFilter', () => {
      expect(sanitizeHtml('<a></a>', {
        allowedTags: ['a'],
        transformTags: { a: (tagName, attribs) => ({ tagName, attribs, text: 'new text' }) },
        textFilter: (text) => text.toUpperCase(),
      })).toBe('<a>NEW TEXT</a>');
    });
  });
});
