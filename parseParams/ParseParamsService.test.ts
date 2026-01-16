import { CommentRemover } from '@shared/visualServer/parseParams/CommentRemover';
import { DestructuredParamParser } from '@shared/visualServer/parseParams/DestructuredParamParser';
import { ParamCleaner } from '@shared/visualServer/parseParams/ParamCleaner';
import { ParamsSplitter } from '@shared/visualServer/parseParams/ParamsSplitter';
import { ParseParamsService } from '@shared/visualServer/parseParams/ParseParamsService';

class MockCommentRemover extends CommentRemover {
  remove(code: string): string {
    return code;
  }
}

class MockParamsSplitter extends ParamsSplitter {
  split(str: string): string[] {
    return str.split(',');
  }
}

class MockParamCleaner extends ParamCleaner {
  clean(str: string): string {
    return str.trim();
  }
}

class MockDestructuredParamParser extends DestructuredParamParser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  parse(_: string): string[] {
    return ['mocked'];
  }
}

describe('ParseParamsService', () => {
  let target: ParseParamsService;

  beforeEach(() => {
    target = new ParseParamsService();
  });

  it('should be defined', () => {
    expect(target).toBeDefined();
  });

  it('should parse function parameters', () => {
    const func = function (a: any, b: any) {
      return [a, b];
    };
    expect(target.parse(func)).toEqual(['a', 'b']);
  });

  it('should parse class constructor parameters', () => {
    class TestClass {
      constructor(a: any, b: any) {
        return [a, b];
      }
    }
    expect(target.parse(TestClass)).toEqual(['a', 'b']);
  });

  it('should handle no parameters', () => {
    const func = function () {};
    expect(target.parse(func)).toEqual([]);
  });

  it('should handle destructured params via parser (integration check)', () => {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    const func = function ({ a, b }) {
      return [a, b];
    };
    expect(target.parse(func)).toEqual(['a', 'b']);
  });

  it('should use injected dependencies', () => {
    const mockSplitter = new MockParamsSplitter();
    const mockCleaner = new MockParamCleaner();

    const spySplit = jest.spyOn(mockSplitter, 'split');
    const spyClean = jest.spyOn(mockCleaner, 'clean');

    const target = new ParseParamsService(new MockCommentRemover(), mockSplitter, mockCleaner, new MockDestructuredParamParser());

    const func = function (a: any, b: any) {
      return [a, b];
    };
    target.parse(func);

    expect(spySplit).toHaveBeenCalled();
    expect(spyClean).toHaveBeenCalled();
  });
});
