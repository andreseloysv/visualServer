import { extractConstructorParams, ConstructorExtractor } from './extractConstructorParams';

describe('extractConstructorParams', () => {
  it('should extract simple params', () => {
    const input = `class Foo { constructor(a, b) {} }`;
    expect(extractConstructorParams(input)).toBe('a, b');
  });

  it('should extract typed params', () => {
    const input = `class Foo { constructor(private a: string, public b: number) {} }`;
    expect(extractConstructorParams(input)).toBe('private a: string, public b: number');
  });

  it('should handle params with default values containing parentheses', () => {
    const input = `class Foo { constructor(a = new Bar(), b = new Baz(')')) {} }`;
    expect(extractConstructorParams(input)).toBe("a = new Bar(), b = new Baz(')')");
  });

  it('should handle params with default string values containing parentheses', () => {
    const input = `class Foo { constructor(a = "heap ( )", b) {} }`;
    expect(extractConstructorParams(input)).toBe('a = "heap ( )", b');
  });

  it('should handle multiline constructor', () => {
    const input = `
            class Foo {
                constructor(
                    a,
                    b
                ) {}
            }
        `;
    const result = extractConstructorParams(input);
    expect(result.replace(/\s/g, '')).toBe('a,b');
  });

  it('should return empty string if no constructor', () => {
    const input = `class Foo { method() {} }`;
    expect(extractConstructorParams(input)).toBe('');
  });

  it('should handle nested objects in default values', () => {
    const input = `class Foo { constructor(options = { a: 1, b: 2 }) {} }`;
    expect(extractConstructorParams(input)).toBe('options = { a: 1, b: 2 }');
  });

  it('should handle params with default values containing escaped quotes', () => {
    const input = `class Foo { constructor(a = "foo \\" bar") {} }`;
    expect(extractConstructorParams(input)).toBe('a = "foo \\" bar"');
  });
});

describe('ConstructorExtractor', () => {
  it('should work when instantiated directly', () => {
    const input = `class Direct { constructor(param) {} }`;
    const target = new ConstructorExtractor(input);
    expect(target.extract()).toBe('param');
  });

  it('should handle complex string inputs', () => {
    const input = `class Complex { constructor(a = "str(", b = \`templ\${c}()\`, c = 'normal)') {} }`;
    const target = new ConstructorExtractor(input);
    expect(target.extract()).toBe(`a = "str(", b = \`templ\${c}()\`, c = 'normal)'`);
  });

  it('should return empty string when source is empty', () => {
    const target = new ConstructorExtractor('');
    expect(target.extract()).toBe('');
  });

  it('should handle missing constructors gracefully', () => {
    const input = `class NoConstr {}`;
    const target = new ConstructorExtractor(input);
    expect(target.extract()).toBe('');
  });
});
