import { DestructuredParamParser } from '@shared/visualServer/parseParams/DestructuredParamParser';

describe('DestructuredParamParser', () => {
  let target: DestructuredParamParser;

  beforeEach(() => {
    target = new DestructuredParamParser();
  });

  it('should parse simple destructured object', () => {
    expect(target.parse('{ a, b }')).toEqual(['a', 'b']);
  });

  it('should parse destructured object with types', () => {
    expect(target.parse('{ a: string, b: number }')).toEqual(['a', 'b']);
  });

  it('should parse destructured object with renaming (takes property name)', () => {
    // In destructured args: function({a: b}) -> b is the local var, a is the prop.
    // The original code: .map((s) => s.trim().split(':')[0].trim())
    // If we have {a: b}, it splits by :, takes [0] which is "a".
    // Wait, if I have `function({a: b}) {}`, existing logic returns `a`.
    // Let's stick to existing logic for now.
    expect(target.parse('{ a: b }')).toEqual(['a']);
  });

  it('should return original param if not destructured', () => {
    expect(target.parse('a')).toEqual(['a']);
  });

  it('should handle whitespaces', () => {
    expect(target.parse(' {  a ,  b  } ')).toEqual(['a', 'b']);
  });

  it('should ignore empty splits if trailing comma', () => {
    expect(target.parse('{ a, b, }')).toEqual(['a', 'b']);
  });
});
