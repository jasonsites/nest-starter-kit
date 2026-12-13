import {
  allowedAttributes, allowedBlockTags, allowedClasses, allowedInlineTags, allowedSchemes,
  allowedSchemesAppliedToAttributes, allowedTags,
  exclusiveFilter, isAllowedHref, nonBooleanAttributes, removeHtml, sanitizeHtml, sanitizeOptions,
  sanitizeOptionsRemoveHtml, sanitizePlainText, selfClosing, textReplacements, transformTags,
} from './index';

const mention = '<span class="mention" data-denotation-char="@" data-id="2" '
  + 'data-value="Josh"><span class="marker">@</span>Josh</span>';

describe('sanitize', () => {
  describe('sanitizeHtml', () => {
    it('should sanitize harmful HTML tags', () => {
      expect(sanitizeHtml('<script>alert("XSS")</script><p>Valid text</p>'))
                    .toBe('<p>Valid text</p>');
    });

    it('should allow safe HTML tags', () => {
      expect(sanitizeHtml('<b>Bold Text</b><i>Italic Text</i>'))
                    .toBe('<b>Bold Text</b><i>Italic Text</i>');
    });

    it('should not allow unknown HTML tags', () => {
      expect(sanitizeHtml('<foobar>??</foobar>'))
                    .toBe('??');
    });

    it('should format HTML special characters', () => {
      expect(sanitizeHtml('<>&"'))
                    .toBe('&lt;&gt;&amp;"');
    });

    it('should allow css classes', () => {
      expect(sanitizeHtml('<p class="my-class"><b class="highlight">Hello</b></p>'))
                    .toBe('<p class="my-class"><b class="highlight">Hello</b></p>');
    });

    it('should allow emoji and user tagging', () => {
      expect(sanitizeHtml('<p>[@Emerson:645807] 😀😅</p>'))
                    .toBe('<p>[@Emerson:645807] 😀😅</p>');
    });

    // I don't know that we need this, I'm just documenting the current behavior
    it('closes unclosed element', () => {
      expect(sanitizeHtml('<p>Hello World'))
                    .toBe('<p>Hello World</p>');
    });

    it('preserves template placeholders', () => {
      expect(sanitizeHtml('My ${ TITLE }')).toBe('My ${ TITLE }');
    });

    it('preserves data-* attributes on mentions', () => {
      expect(sanitizeHtml(mention)).toBe(mention);
    });

    it('should preserve dir for RTL content', () => {
      expect(sanitizeHtml('<p dir="rtl">x</p>'))
                    .toBe('<p dir="rtl">x</p>');
    });

    it('should strip event handler attributes', () => {
      expect(sanitizeHtml('<p onclick="alert(1)">x</p>'))
                    .toBe('<p>x</p>');
      expect(sanitizeHtml('<span onerror="alert(1)">x</span>'))
                    .toBe('<span>x</span>');
    });

    it('should unwrap links to javascript: urls', () => {
      expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>'))
                    .toBe('x');
    });

    // //evil.com looks relative in stored content but resolves to an attacker origin
    it('should unwrap protocol-relative links', () => {
      expect(sanitizeHtml('<a href="//evil.com/phish">x</a>'))
                    .toBe('x');
    });

    it.each([
      'tel:abc',
      'tel:call me +12015550123',
      'mailto:not-an-email',
      'mailto:a@b.com,not-an-email',
      'https://exa mple.com',
      '',
    ])('should unwrap links whose href %p is malformed', (href) => {
      expect(sanitizeHtml(`<p>Call <a href="${href}">me</a></p>`))
                    .toBe('<p>Call me</p>');
    });

    it('should keep the markup inside an unwrapped link', () => {
      expect(sanitizeHtml('<a href="tel:abc"><b>bold</b> text</a>'))
                    .toBe('<b>bold</b> text');
    });

    it.each([
      'tel:+1-201-555-0123',
      'tel:2015550123',
      'mailto:a@b.com',
      'https://x.com/a?b=c#d',
      '/goals/123',
    ])('should keep links whose href %p is well formed', (href) => {
      expect(sanitizeHtml(`<a href="${href}">x</a>`))
                    .toBe(`<a href="${href}" target="_blank" rel="noopener noreferrer">x</a>`);
    });

    it.each([
      'tel:+15551234',
      'tel:020 7946 0958',
      'tel:555-1234',
      'tel:12',
    ])('should keep a saved phone link to %p without checking its length', (href) => {
      expect(sanitizeHtml(`<a href="${href}">call</a>`))
                    .toBe(`<a href="${href}" target="_blank" rel="noopener noreferrer">call</a>`);
    });

    it('should keep anchors that never had an href', () => {
      expect(sanitizeHtml('<a name="top">x</a>'))
                    .toBe('<a name="top" target="_blank" rel="noopener noreferrer">x</a>');
    });

    // target="_blank" without rel exposes window.opener to the linked page
    it('should preserve rel so target="_blank" links stay safe', () => {
      expect(sanitizeHtml('<a href="https://x.com" target="_blank" rel="noopener noreferrer">x</a>'))
                    .toBe('<a href="https://x.com" target="_blank" rel="noopener noreferrer">x</a>');
    });

    it('should add target and rel to links that lack them', () => {
      expect(sanitizeHtml('<a href="https://x.com">x</a>'))
                    .toBe('<a href="https://x.com" target="_blank" rel="noopener noreferrer">x</a>');
    });

    it('should keep existing rel tokens when adding noopener noreferrer', () => {
      expect(sanitizeHtml('<a href="https://x.com" target="_blank" rel="nofollow">x</a>'))
                    .toBe('<a href="https://x.com" target="_blank" rel="nofollow noopener noreferrer">x</a>');
    });

    it('should override a target that is not _blank', () => {
      expect(sanitizeHtml('<a href="https://x.com" target="_self">x</a>'))
                    .toBe('<a href="https://x.com" target="_blank" rel="noopener noreferrer">x</a>');
    });

    it('should self-close void elements rather than emit a closing tag', () => {
      expect(sanitizeHtml('<p>a<br>b</p>'))
                    .toBe('<p>a<br />b</p>');
      expect(sanitizeHtml('<p>a<wbr>b</p>'))
                    .toBe('<p>a<wbr />b</p>');
    });

    it('should discard table markup but keep the cell text', () => {
      expect(sanitizeHtml('<table><caption>c</caption><colgroup span="2"><col span="2"></colgroup>'
        + '<thead><tr><th scope="col">h</th></tr></thead>'
        + '<tbody><tr><td colspan="2">a</td></tr></tbody>'
        + '<tfoot><tr><td>f</td></tr></tfoot></table>'))
                    .toBe('chaf');
    });

    it('should discard img tags', () => {
      expect(sanitizeHtml('<p>a<img src="https://x.com/a.png" alt="a" />b</p>'))
                    .toBe('<p>ab</p>');
    });
  });

  describe('isAllowedHref', () => {
    it.each([
      'https://x.com',
      'HTTPS://x.com/a?b=c#d',
      'http://localhost:3000',
      'ftp://x.com/f.txt',
      'https://x.com/?a=1&b=2',
      'mailto:a@b.com',
      'mailto:a@b.com,c@d.com?subject=Hi%20there',
      'mailto:?to=a%2Btag@b.com',
      'mailto:a%40b.com',
      'tel:+1-201-555-0123',
      'tel:+1 (201) 555-0123',
      'tel:+44 20 7946 0958',
      'tel:+12015550123;ext=12',
      'tel:%2B12015550123',
      'tel:(201) 555-0123',
      '/goals/123',
      'goals/123',
      '#section',
    ])('should accept %p', (href) => {
      expect(isAllowedHref(href)).toBe(true);
    });

    it.each([
      'tel:020 7946 0958',
      'tel:+15551234',
      'tel:12',
    ])('should accept the phone number %p without checking its length', (href) => {
      expect(isAllowedHref(href)).toBe(true);
    });

    it.each([
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'java\tscript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      '//evil.com',
      'sms:+12015550123',
      'https://',
      'https://exa mple.com',
      'https:exa mple.com',
      'mailto:',
      'mailto:not-an-email',
      'mailto:a@b.com,not-an-email',
      'mailto:a@b..com',
      'mailto:%zz',
      'tel:',
      'tel:abc',
      'tel:(-)',
      'tel:call me +12015550123',
      'tel:+12015550123abc',
      'tel:+12015550123?x=1',
      '',
      '   ',
    ])('should reject %p', (href) => {
      expect(isAllowedHref(href)).toBe(false);
    });

    it.each([
      'tel:+12015550123" x="',
      'tel:+1201555&#48;123',
    ])('should reject %p, reading its quote or entity as part of the href', (href) => {
      expect(isAllowedHref(href)).toBe(false);
    });

    it('should reject a scheme a caller removes from allowedSchemesByTag for links', () => {
      expect(isAllowedHref('http://x.com', { ...sanitizeOptions, allowedSchemesByTag: { a: ['https'] } }))
                    .toBe(false);
    });
  });

  describe('selfClosing', () => {
    it('should only list tags that can actually be emitted', () => {
      const tags: string[] = [...allowedTags];
      selfClosing.forEach((tag) => {
        expect(tags).toContain(tag);
      });
    });
  });

  describe('frozen policy', () => {
    const expectDeepFrozen = (value: unknown) => {
      expect(Object.isFrozen(value)).toBe(true);
      Object.values(value as object).forEach((child) => {
        if (typeof child === 'object' && child !== null) {
          expectDeepFrozen(child);
        }
      });
    };

    it.each(Object.entries({
      allowedClasses,
      allowedBlockTags,
      allowedInlineTags,
      allowedTags,
      nonBooleanAttributes,
      allowedAttributes,
      selfClosing,
      allowedSchemes,
      allowedSchemesAppliedToAttributes,
      transformTags,
      exclusiveFilter,
      sanitizeOptions,
      sanitizeOptionsRemoveHtml,
      textReplacements,
    }))('should deeply freeze %s', (_, value) => {
      expectDeepFrozen(value);
    });

    it('should throw rather than let a caller allow script tags', () => {
      expect(() => allowedTags.push('script')).toThrow(TypeError);
      expect(() => (sanitizeOptionsRemoveHtml.allowedTags as string[]).push('script')).toThrow(TypeError);
      expect(() => {
        sanitizeOptions.allowedTags = [...allowedTags, 'script'];
      }).toThrow(TypeError);

      expect(sanitizeHtml('<script>alert(1)</script>')).toBe('');
      expect(removeHtml('<script>alert(1)</script>')).toBe('');
    });

    it('should throw rather than let a caller allow event handlers or javascript: urls', () => {
      expect(() => (allowedAttributes as Record<string, string[]>)['*'].push('on*')).toThrow(TypeError);
      expect(() => allowedSchemes.push('javascript')).toThrow(TypeError);

      expect(sanitizeHtml('<p onclick="alert(1)">x</p>')).toBe('<p>x</p>');
      expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>')).toBe('x');
    });

    it('should throw rather than let a caller drop the rel transform from links', () => {
      expect(() => {
        delete transformTags.a;
      }).toThrow(TypeError);
    });
  });

  describe('overriding the defaults', () => {
    const withImages = {
      ...sanitizeOptions,
      allowedTags: [...allowedTags, 'img'],
      selfClosing: [...selfClosing, 'img'],
    };

    it('should allow img tags and their attributes when img is added to allowedTags', () => {
      expect(sanitizeHtml('<img src="https://x.com/a.png" alt="a" title="t" '
        + 'width="100" height="50" loading="lazy" />', withImages))
                    .toBe('<img src="https://x.com/a.png" alt="a" title="t" '
        + 'width="100" height="50" loading="lazy" />');
    });

    it('should strip javascript: urls from img src when img is added to allowedTags', () => {
      expect(sanitizeHtml('<img src="javascript:alert(1)" alt="a" />', withImages))
                    .toBe('<img alt="a" />');
    });

    it('should strip event handlers from encoded img tags in plain text when img is added to allowedTags', () => {
      expect(sanitizePlainText('&lt;img src=x onerror=alert(1)&gt;', withImages))
                         .toBe('<img src="x" />');
    });

    it('should keep links with a scheme a caller adds to allowedSchemes', () => {
      const withSms = { ...sanitizeOptions, allowedSchemes: [...allowedSchemes, 'sms'] };

      expect(sanitizeHtml('<a href="sms:+12015550123">x</a>', withSms))
                    .toBe('<a href="sms:+12015550123" target="_blank" rel="noopener noreferrer">x</a>');
    });

    it('should unwrap links with a scheme a caller removes from allowedSchemes', () => {
      const httpsOnly = { ...sanitizeOptions, allowedSchemes: ['https'] };

      expect(sanitizeHtml('<a href="http://x.com">x</a>', httpsOnly))
                    .toBe('x');
    });
  });

  describe('sanitizePlainText', () => {
    it('should sanitize harmful HTML tags', () => {
      expect(sanitizePlainText('<script>alert("XSS")</script><p>Valid text</p>'))
                         .toBe('<p>Valid text</p>');
    });

    it('should allow safe HTML tags', () => {
      expect(sanitizePlainText('<b>Bold Text</b><i>Italic Text</i>'))
                         .toBe('<b>Bold Text</b><i>Italic Text</i>');
    });

    it('strips unknown tags without losing text', () => {
      expect(sanitizePlainText('<foobar>??</foobar>')).toBe('??');
    });

    it('should NOT format HTML special characters (simple)', () => {
      expect(sanitizePlainText('<>&"'))
                         .toBe('<>&"');
    });

    it('should NOT format HTML special characters (duplicates)', () => {
      expect(sanitizePlainText('<<>>&&""<&">'))
                         .toBe('<<>>&&""<&">');
    });

    it('should NOT format HTML special characters (pre-formatted)', () => {
      expect(sanitizePlainText('&lt;&gt;&amp;&quot;'))
                         .toBe('<>&"');
    });

    it('should allow emoji and user tagging', () => {
      expect(sanitizePlainText('<p>[@Emerson:645807] 😀😅</p>'))
                         .toBe('<p>[@Emerson:645807] 😀😅</p>');
    });

    it('balances unclosed allowed elements', () => {
      expect(sanitizePlainText('<p>Hello World')).toBe('<p>Hello World</p>');
    });

    it('preserves template placeholders', () => {
      expect(sanitizePlainText('My ${ TITLE }')).toBe('My ${ TITLE }');
    });

    it('should replace the tags it removes as removeHtml does', () => {
      expect(sanitizePlainText('<p>ab</p>\n<p>cd</p>', sanitizeOptionsRemoveHtml))
                         .toBe('ab\n\ncd');
      expect(sanitizePlainText('<p>ab</p><table><tr><td>cd</td><td>ef</td></tr></table>'))
                         .toBe('<p>ab</p>\ncd ef');
      expect(sanitizePlainText('<p>ab</p><p>cd</p>', { ...sanitizeOptionsRemoveHtml, paragraphReplacement: ' ' }))
                         .toBe('ab cd');
    });

    it('should leave the blocks it keeps as they are', () => {
      expect(sanitizePlainText('<p>ab</p><p>cd</p>'))
                         .toBe('<p>ab</p><p>cd</p>');
    });

    // Encoded markup must get the same treatment as raw markup, rather than
    // being decoded into tags after the sanitizer has already run.
    it.each([
      ['&lt;script&gt;alert(1)&lt;/script&gt;', ''],
      ['&lt;img src=x onerror=alert(1)&gt;', ''],
      ['&amp;lt;script&amp;gt;alert(1)&amp;lt;/script&amp;gt;', ''],
      ['&#60;script&#62;alert(1)&#60;/script&#62;', ''],
      ['<span data-x="&quot; onmouseover=&quot;alert(1)">x</span>', '<span data-x>x</span>'],
    ])('should NOT decode %s into executable markup', (input, expected) => {
      expect(sanitizePlainText(input)).toBe(expected);
    });

    it.each(Array.from({ length: 16 }, (_, depth) => depth))(
      'should NOT emit markup from entities encoded %i extra levels deep',
      (depth) => {
        const amp = 'amp;'.repeat(depth);
        const payload = `&${amp}lt;script&${amp}gt;alert(1)&${amp}lt;/script&${amp}gt;`;

        expect(sanitizePlainText(payload)).not.toContain('<');
      },
    );
  });

  describe('removeHtml', () => {
    it('does not add a space for a block that a transform renames', () => {
      expect(removeHtml('a<p>b</p>c', {
        ...sanitizeOptionsRemoveHtml, allowedTags: ['span'], transformTags: { p: 'span' },
      })).toBe('a<span>b</span>c');
    });

    it('should strip tags but keep their text', () => {
      expect(removeHtml('<p>Hello <b>World</b></p>'))
                         .toBe('Hello World');
      expect(removeHtml('<div><ul><li>one</li><li>two</li></ul></div>'))
                         .toBe('one\ntwo');
    });

    // Blocks and line breaks render on lines of their own, and paragraphs are set apart further.
    it.each([
      ['<p>ab</p><p>cd</p>', 'ab\n\ncd'],
      ['<p>ab</p>\n<p>cd</p>', 'ab\n\ncd'],
      ['<h1>Title</h1><p>a<br>b</p><p><br></p><blockquote>c</blockquote><hr><p>d</p>', 'Title\n\na\nb\n\nc\n\nd'],
      ['<p>ab </p><p> cd</p>', 'ab\n\ncd'],
      ['<div><ul><li>one</li><li>two</li></ul></div><p>after</p>', 'one\ntwo\n\nafter'],
      ['<table><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></table>', 'a b\nc d'],
      ['<table><caption>Cap</caption><thead><tr><th>Name</th><th>Age</th></tr></thead><tbody><tr><td>Bob</td><td>3</td></tr></tbody></table>', 'Cap\nName Age\nBob 3'],
      ['<table>\n  <tr>\n    <td>a</td>\n    <td>b</td>\n  </tr>\n  <tr>\n    <td>c</td>\n  </tr>\n</table>', 'a b\nc'],
      ['<dl><dt>term</dt><dd>def</dd></dl><pre>code</pre><figure>img<figcaption>cap</figcaption></figure>', 'term\ndef\ncode\nimg\ncap'],
      [' <p>ab</p>\n', ' ab'],
    ])('should replace the blocks and line breaks in %s', (input, expected) => {
      expect(removeHtml(input)).toBe(expected);
    });

    it('should use the replacements passed in the options', () => {
      const html = '<p>Hello <b>World</b>!</p><ul><li>a</li><li>b<br>c</li></ul><table><tr><td>d</td><td>e</td></tr></table>';

      expect(removeHtml(html, {
        ...sanitizeOptionsRemoveHtml, cellReplacement: '\t', blockReplacement: ' | ', paragraphReplacement: '$&',
      })).toBe('Hello World!$&a | b | c | d\te');
      expect(removeHtml(html, { ...sanitizeOptionsRemoveHtml, blockReplacement: ' ', paragraphReplacement: ' ' }))
                         .toBe('Hello World! a b c d e');
    });

    // As in sanitize-html, an undefined allowedTags allows no tags, rather than every tag.
    it('should replace the blocks when allowedTags is undefined', () => {
      expect(removeHtml('<p>one</p><p>two</p>', { allowedTags: undefined, disallowedTagsMode: 'discard' }))
                         .toBe('one\n\ntwo');
    });

    it('should handle a long run of whitespace in linear time', () => {
      const spaces = ' '.repeat(200_000);
      const start = Date.now();

      expect(removeHtml(`a${spaces}b`)).toBe(`a${spaces}b`);
      expect(Date.now() - start).toBeLessThan(1000);
    });

    it('should leave the text around a tag whose replacement is empty as it is', () => {
      expect(removeHtml('<p>ab</p>\n<p>cd</p>', { ...sanitizeOptionsRemoveHtml, paragraphReplacement: '' }))
                         .toBe('ab\ncd');
    });

    it('should still apply a textFilter passed in the options', () => {
      expect(removeHtml('<p>ab</p><p>cd</p>', { ...sanitizeOptionsRemoveHtml, textFilter: (text) => text.toUpperCase() }))
                         .toBe('AB\n\nCD');
    });

    it('should keep inline tags and the whitespace within a line as they are', () => {
      expect(removeHtml('<p>a<b>b</b>c  <i>d</i>&nbsp;</p>'))
                         .toBe('abc  d\u00a0');
    });

    it('should discard script and style content entirely', () => {
      expect(removeHtml('<script>alert("XSS")</script><p>ok</p>'))
                         .toBe('ok');
      expect(removeHtml('<style>p{color:red}</style><p>ok</p>'))
                         .toBe('ok');
    });

    it('should keep special characters encoded', () => {
      expect(removeHtml('<p>5 > 3 & 2 < 4</p>'))
                         .toBe('5 &gt; 3 &amp; 2 &lt; 4');
    });

    // unlike sanitizePlainText, entities are never decoded back into markup
    it('should NOT decode entities into tags', () => {
      expect(removeHtml('&lt;script&gt;alert(1)&lt;/script&gt;'))
                         .toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    });

    it('should leave plain text untouched', () => {
      expect(removeHtml('My ${ TITLE }')).toBe('My ${ TITLE }');
    });

    it('should NOT add link attributes when tags are removed', () => {
      expect(removeHtml('<a href="https://x.com">click</a>'))
                         .toBe('click');
    });
  });
});
