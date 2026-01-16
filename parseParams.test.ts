import { parseParams } from './parseParams';

describe('parseParams', () => {
  it('should extract constructor params for a class', () => {
    const input = class TestClass {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      constructor(a: string, b: number) {}
    };
    expect(parseParams(input)).toEqual(['a', 'b']);
  });

  it('should extract params for a plain function', () => {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const input = function (a, b) {};
    expect(parseParams(input)).toEqual(['a', 'b']);
  });

  it('should extract class constructor params with access modifiers', () => {
    const input = class TestClass {
      constructor(
        private a: string,
        public readonly b: number,
      ) {}
    };
    expect(parseParams(input)).toEqual(['a', 'b']);
  });

  it('should handle default values correctly', () => {
    const input = class TestClass {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      constructor(a = 'default', b: number = 10) {}
    };
    expect(parseParams(input)).toEqual(['a', 'b']);
  });

  it('should handle complex default values with commas', () => {
    const input = class TestClass {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      constructor(a = new Map([['x', 'y']]), b = { p1: 1, p2: 2 }) {}
    };
    expect(parseParams(input)).toEqual(['a', 'b']);
  });

  it('should handle nested parentheses in default values', () => {
    const input = class TestClass {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      constructor(a = new Foo('('), b) {}
    };
    expect(parseParams(input)).toEqual(['a', 'b']);
  });

  it('should handle destructuring (special case legacy logic)', () => {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const input = function ({ a, b }) {};
    expect(parseParams(input)).toEqual(['a', 'b']);
  });

  it('should return empty array for class with no constructor', () => {
    const input = class TestClass {
      method() {}
    };
    expect(parseParams(input)).toEqual([]);
  });
});
