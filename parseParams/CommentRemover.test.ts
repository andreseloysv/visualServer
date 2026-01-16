import { CommentRemover } from '@shared/visualServer/parseParams/CommentRemover';

describe('CommentRemover', () => {
  let target: CommentRemover;

  beforeEach(() => {
    target = new CommentRemover();
  });

  it('should remove block comments', () => {
    const code = 'function test(/* comment */ a) {}';
    expect(target.remove(code)).toBe('function test( a) {}');
  });

  it('should remove multiple block comments', () => {
    const code = '/* start */ function /* middle */ test(a) /* end */ {}';
    expect(target.remove(code)).toBe(' function  test(a)  {}');
  });

  it('should handle multi-line block comments', () => {
    const code = `function test(/*
      multi-line
      comment
    */ a) {}`;
    expect(target.remove(code)).toBe('function test( a) {}');
  });

  it('should not change code without comments', () => {
    const code = 'function test(a) {}';
    expect(target.remove(code)).toBe(code);
  });
});
