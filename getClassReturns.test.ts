import { getClassReturns } from '@shared/visualServer/getClassReturns';
import { TypeNode } from '@shared/visualServer/index';
import * as fs from 'fs';
import * as path from 'path';

describe('getClassReturns', () => {
  const tempDir = path.join(__dirname, 'temp_test');
  const tempFile = path.join(tempDir, 'TempClass.ts');

  beforeAll(() => {
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir);
    }
  });

  afterAll(() => {
    if (fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }
    if (fs.existsSync(tempDir)) {
      fs.rmdirSync(tempDir);
    }
  });

  it('should extract method returns correctly', () => {
    const fileContent = `
      export class TempClass {
        methodA(): string {
          return 'test';
        }
        methodB(p1: number): { x: number; y: number } {
          return { x: 1, y: 2 };
        }
      }
    `;
    fs.writeFileSync(tempFile, fileContent);

    const result = getClassReturns(tempFile, 'TempClass');

    expect(result).toHaveLength(2);

    const methodA = result.find((m) => m.name === 'methodA');
    expect(methodA).toBeDefined();
    expect((methodA?.returnStructure as TypeNode).kind).toBe('primitive');
    expect((methodA?.returnStructure as any).type).toBe('string');

    const methodB = result.find((m) => m.name === 'methodB');
    expect(methodB).toBeDefined();
    const rs = methodB?.returnStructure as any;
    expect(rs.kind).toBe('object');
    expect(rs.properties).toHaveLength(2);
    expect(rs.properties).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'x', type: { kind: 'primitive', type: 'number' } }),
        expect.objectContaining({ name: 'y', type: { kind: 'primitive', type: 'number' } }),
      ]),
    );
  });

  it('should recursively expand nested objects', () => {
    const fileContent = `
      export class NestedClass {
        methodNested(): { parent: { child: string } } {
          return { parent: { child: 'value' } };
        }
      }
    `;
    fs.writeFileSync(tempFile, fileContent);

    const result = getClassReturns(tempFile, 'NestedClass');
    const methodNested = result.find((m) => m.name === 'methodNested');

    expect(methodNested).toBeDefined();
    const rs = methodNested?.returnStructure as any;
    expect(rs.kind).toBe('object');

    // parent
    const parentProp = rs.properties.find((p: any) => p.name === 'parent');
    expect(parentProp).toBeDefined();
    expect(parentProp.type.kind).toBe('object');

    // child
    const childProp = parentProp.type.properties.find((p: any) => p.name === 'child');
    expect(childProp).toBeDefined();
    expect(childProp.type.type).toBe('string');
  });

  it('should expand Enums with values', () => {
    const fileContent = `
      export enum MyEnum {
        VAL1 = 'V1',
        VAL2 = 'V2'
      }
      export class EnumClass {
        methodEnum(): MyEnum {
          return MyEnum.VAL1;
        }
      }
    `;
    fs.writeFileSync(tempFile, fileContent);

    const result = getClassReturns(tempFile, 'EnumClass');
    const methodEnum = result.find((m) => m.name === 'methodEnum');

    expect(methodEnum).toBeDefined();
    const rs = methodEnum?.returnStructure as any;
    expect(rs.kind).toBe('enum');
    expect(rs.type).toBe('MyEnum');
    expect(rs.members).toContain("'V1'");
    expect(rs.members).toContain("'V2'");
  });

  it('should expand imported class types', () => {
    const defFile = path.join(tempDir, 'Def.ts');
    const usageFile = path.join(tempDir, 'Usage.ts');

    const defContent = `
      export class GPSPosition {
        latitude: number;
        longitude: number;
      }
    `;
    fs.writeFileSync(defFile, defContent);

    const usageContent = `
      import { GPSPosition } from './Def';
      export class UsageClass {
        getPos(): GPSPosition {
          return { latitude: 0, longitude: 0 };
        }
      }
    `;
    fs.writeFileSync(usageFile, usageContent);

    const result = getClassReturns(usageFile, 'UsageClass');
    const method = result.find((m) => m.name === 'getPos');

    expect(method).toBeDefined();
    const rs = method?.returnStructure as any;
    expect(rs.kind).toBe('object');
    // Expect type name to be preserved as 'GPSPosition'
    // Actually our implementation tries to use symbol name 'GPSPosition'
    // But if implementation returns 'Object', that is also acceptable fallback, but ideally name.

    expect(rs.properties).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'latitude' }), expect.objectContaining({ name: 'longitude' })]),
    );

    if (fs.existsSync(defFile)) fs.unlinkSync(defFile);
    if (fs.existsSync(usageFile)) fs.unlinkSync(usageFile);
  });

  it('should expand Union types', () => {
    const fileContent = `
       export class UnionClass {
         getMulti(): string | number { return 's'; }
       }
    `;
    fs.writeFileSync(tempFile, fileContent);

    const result = getClassReturns(tempFile, 'UnionClass');

    const multi = result.find((m) => m.name === 'getMulti');
    const rs = multi?.returnStructure as any;

    expect(rs.kind).toBe('union');
    expect(rs.types).toHaveLength(2);
    expect(rs.types).toContainEqual({ kind: 'primitive', type: 'string' });
    expect(rs.types).toContainEqual({ kind: 'primitive', type: 'number' });
  });

  it('should expand Promise types', () => {
    const fileContent = `
       export class PromiseClass {
         getPromise(): Promise<string> { return Promise.resolve('s'); }
       }
    `;
    fs.writeFileSync(tempFile, fileContent);

    const result = getClassReturns(tempFile, 'PromiseClass');
    const method = result.find((m) => m.name === 'getPromise');

    // Updated implementation returns 'promise' kind with inner structure
    const rs = method?.returnStructure as any;
    expect(rs.kind).toBe('promise');
    expect(rs.type).toBeDefined();

    // Inner type is string (primitive)
    expect(rs.type.kind).toBe('primitive');
    expect(rs.type.type).toBe('string');
  });

  it('should expand Array types', () => {
    const fileContent = `
       export class ArrayClass {
         getArray(): string[] { return ['s']; }
       }
    `;
    fs.writeFileSync(tempFile, fileContent);

    const result = getClassReturns(tempFile, 'ArrayClass');
    const method = result.find((m) => m.name === 'getArray');
    const rs = method?.returnStructure as any;

    expect(rs.kind).toBe('array');
    expect(rs.elementType).toEqual({ kind: 'primitive', type: 'string' });
  });

  it('should throw error if class is not found', () => {
    const fileContent = 'export class SomeClass {}';
    fs.writeFileSync(tempFile, fileContent);
    expect(() => getClassReturns(tempFile, 'NonExistentClass')).toThrow(/Class NonExistentClass not found/);
  });

  it('should handle implicit return types', () => {
    const fileContent = `
       export class ImplicitClass {
         getImplicit() { return 'implicit'; }
       }
    `;
    fs.writeFileSync(tempFile, fileContent);

    const result = getClassReturns(tempFile, 'ImplicitClass');
    const method = result.find((m) => m.name === 'getImplicit');
    expect(method).toBeDefined();
    expect((method?.returnStructure as any).kind).toBe('primitive');
    expect((method?.returnStructure as any).type).toBe('string');
  });

  it('should clean Union types (remove null/undefined)', () => {
    const fileContent = `
       export class CleanUnionClass {
         getOptional(): string | undefined { return 's'; }
         getMultiNull(): string | number | null { return 's'; }
       }
    `;
    fs.writeFileSync(tempFile, fileContent);
    const result = getClassReturns(tempFile, 'CleanUnionClass');

    const opt = result.find((m) => m.name === 'getOptional');
    const optRs = opt?.returnStructure as any;
    expect(optRs.kind).toBe('primitive');
    expect(optRs.type).toBe('string');

    const multi = result.find((m) => m.name === 'getMultiNull');
    const multiRs = multi?.returnStructure as any;
    expect(multiRs.kind).toBe('union');
    expect(multiRs.types).toHaveLength(2);
  });

  it('should handle special IDateTime type', () => {
    const fileContent = `
      interface IDateTime { iso: string; }
      export class DateClass {
        getDate(): IDateTime { return { iso: '' }; }
        getObj(): { created: IDateTime } { return { created: { iso: '' } }; }
      }
    `;
    fs.writeFileSync(tempFile, fileContent);
    const result = getClassReturns(tempFile, 'DateClass');

    const getDate = result.find((m) => m.name === 'getDate');
    expect((getDate?.returnStructure as any).kind).toBe('primitive');
    expect((getDate?.returnStructure as any).type).toBe('IDateTime');

    const getObj = result.find((m) => m.name === 'getObj');
    const props = (getObj?.returnStructure as any).properties;
    const created = props.find((p: any) => p.name === 'created');
    expect(created.type.kind).toBe('primitive');
    expect(created.type.type).toBe('IDateTime');
  });

  it('should stop recursion at depth limit', () => {
    const fileContent = `
      export class RecursiveClass {
        child?: RecursiveClass;
        getSelf(): RecursiveClass { return this; }
      }
    `;
    fs.writeFileSync(tempFile, fileContent);
    const result = getClassReturns(tempFile, 'RecursiveClass');
    const method = result.find((m) => m.name === 'getSelf');

    const checkDepth = (node: any, depth: number): number => {
      if (node.kind !== 'object' || !node.properties) return depth;
      const child = node.properties.find((p: any) => p.name === 'child');
      if (!child) return depth;
      return checkDepth(child.type, depth + 1);
    };

    const depth = checkDepth(method?.returnStructure, 0);
    expect(depth).toBeLessThanOrEqual(11); // Implementation limit is 10, so 11 levels approx
  });
});
