import {
  allowedSchemes, isAllowedHref, normalizeHref, sanitizeOptions,
} from './index';

describe('normalizeHref', () => {
  it.each([
    ['https://example.com', 'https://example.com'],
    ['http://example.com', 'http://example.com'],
    ['ftp://example.com/f.txt', 'ftp://example.com/f.txt'],
    ['HTTPS://Example.com/a?b=c#d', 'HTTPS://Example.com/a?b=c#d'],
    ['https://例子.中国', 'https://例子.中国'],
    ['mailto:me@example.com', 'mailto:me@example.com'],
    ['mailto:me@example.com?subject=Hi', 'mailto:me@example.com?subject=Hi'],
    ['tel:+1 (201) 555-0123', 'tel:+1 (201) 555-0123'],
    ['  https://example.com  ', 'https://example.com'],
  ])('should keep %p as %p', (input, expected) => {
    expect(normalizeHref(input)).toBe(expected);
  });

  it.each([
    ['example.com', 'https://example.com'],
    ['www.example.com/a?b=c', 'https://www.example.com/a?b=c'],
    ['example.com:8080/x', 'https://example.com:8080/x'],
    ['//cdn.example.com/x', 'https://cdn.example.com/x'],
    ['me@example.com', 'mailto:me@example.com'],
  ])('should add the missing scheme to %p', (input, expected) => {
    expect(normalizeHref(input)).toBe(expected);
  });

  it.each([
    'tel:+44 20 7946 0958',
    'tel:020 7946 0958',
    'tel:2015550123',
    'tel:1-800-356-9377',
    'tel:+15551234',
    'tel:555-1234',
    'tel:+441234567890123',
    'tel:+441234567890123;ext=99',
  ])('should keep the phone number %p, which has 7 to 15 digits', (href) => {
    expect(normalizeHref(href)).toBe(href);
  });

  it.each([
    'tel:12',
    'tel:123456',
    'tel:+4412345678901234',
  ])('should reject the phone number %p, which has fewer than 7 or more than 15 digits', (href) => {
    expect(normalizeHref(href)).toBeNull();
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html,hi',
    'https://exa mple.com',
    'not a url',
    'mailto:',
    'mailto:bob',
    'tel:',
    'tel:abc',
    '',
    '   ',
  ])('should reject %p', (input) => {
    expect(normalizeHref(input)).toBeNull();
  });

  it.each([
    'https://sdf',
    'sdf',
    'http://localhost:3000',
    'https://127.0.0.1',
    'mailto:me@intranet',
    'me@intranet',
    'mailto:me@example.com,bob@intranet',
  ])('should reject %p, which has no top-level domain', (input) => {
    expect(normalizeHref(input)).toBeNull();
  });

  it('should read a host and port with no dot as a scheme, and reject it', () => {
    expect(normalizeHref('localhost:3000')).toBeNull();
  });

  it.each([
    '/goals/123',
    '/example.com/x',
    '#section',
    '?q=1',
  ])('should reject the relative link %p', (input) => {
    expect(normalizeHref(input)).toBeNull();
  });

  it('should reject a scheme it has no format check for, even when it is allowed', () => {
    const withSms = { ...sanitizeOptions, allowedSchemes: [...allowedSchemes, 'sms'] };

    expect(isAllowedHref('sms:+12015550123', withSms)).toBe(true);
    expect(normalizeHref('sms:+12015550123', withSms)).toBeNull();
  });

  it('should reject a scheme the options do not allow', () => {
    const httpsOnly = { ...sanitizeOptions, allowedSchemes: allowedSchemes.filter((scheme) => scheme !== 'http') };

    expect(normalizeHref('http://example.com', httpsOnly)).toBeNull();
    expect(normalizeHref('example.com', httpsOnly)).toBe('https://example.com');
  });

  it('should check the format even when the options do not unwrap invalid links', () => {
    const withoutUnwrapping = { ...sanitizeOptions, exclusiveFilter: undefined };

    expect(isAllowedHref('https://exa mple.com', withoutUnwrapping)).toBe(true);
    expect(normalizeHref('https://exa mple.com', withoutUnwrapping)).toBeNull();
  });
});
