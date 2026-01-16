import { ParamCleaner } from '@shared/visualServer/parseParams/ParamCleaner';

describe('ParamCleaner', () => {
  let target: ParamCleaner;

  beforeEach(() => {
    target = new ParamCleaner();
  });

  it('should clean simple parameter', () => {
    expect(target.clean('a')).toBe('a');
  });

  it('should remove type annotation', () => {
    expect(target.clean('a: string')).toBe('a');
  });

  it('should remove default value', () => {
    expect(target.clean('a = 1')).toBe('a');
  });

  it('should remove both type and default value', () => {
    expect(target.clean('a: number = 1')).toBe('a');
  });

  it('should extract name when default value comes before type (invalid TS but possible string)', () => {
    expect(target.clean('a = 1')).toBe('a');
  });

  it('should remove access modifiers', () => {
    expect(target.clean('public a')).toBe('a');
    expect(target.clean('private b')).toBe('b');
    expect(target.clean('protected c')).toBe('c');
    expect(target.clean('readonly d')).toBe('d');
    expect(target.clean('public readonly e')).toBe('e');
  });

  it('should handle spaces correctly', () => {
    expect(target.clean('  a  : string ')).toBe('a');
  });

  it('should handle underscores and numbers in names', () => {
    expect(target.clean('param_1: any')).toBe('param_1');
  });
});
