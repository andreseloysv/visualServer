import { ParamsSplitter } from '@shared/visualServer/parseParams/ParamsSplitter';

describe('ParamsSplitter', () => {
  let target: ParamsSplitter;

  beforeEach(() => {
    target = new ParamsSplitter();
  });

  it('should split simple parameters', () => {
    expect(target.split('a, b, c')).toEqual(['a', 'b', 'c']);
  });

  it('should handle nested parentheses', () => {
    expect(target.split('a, b(c, d), e')).toEqual(['a', 'b(c, d)', 'e']);
  });

  it('should handle nested braces', () => {
    expect(target.split('a, {b, c}, d')).toEqual(['a', '{b, c}', 'd']);
  });

  it('should handle nested brackets', () => {
    expect(target.split('a, [b, c], d')).toEqual(['a', '[b, c]', 'd']);
  });

  it('should handle strings with commas', () => {
    expect(target.split("a, 'b, c', d")).toEqual(['a', "'b, c'", 'd']);
    expect(target.split('a, "b, c", d')).toEqual(['a', '"b, c"', 'd']);
    expect(target.split('a, `b, c`, d')).toEqual(['a', '`b, c`', 'd']);
  });

  it('should handle complex nesting', () => {
    expect(target.split('a, b({c: [d, e]}), f')).toEqual(['a', 'b({c: [d, e]})', 'f']);
  });

  it('should ignore empty parameters from trailing comma', () => {
    expect(target.split('a, b,')).toEqual(['a', 'b']);
  });

  it('should return empty array for empty string', () => {
    expect(target.split('')).toEqual([]);
  });

  it('should handle escaped quotes within strings', () => {
    expect(target.split("'a\\'b, c', d")).toEqual(["'a\\'b, c'", 'd']);
  });
});
