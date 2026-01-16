import { asPartialMock } from '@shared/stub-utilities.factory';
import { TypeExpander } from '@shared/visualServer/services/TypeExpander';
import { TypeNode } from '@shared/visualServer';
import { Project, Type } from 'ts-morph';

function assertKind<K extends TypeNode['kind']>(node: TypeNode, kind: K): asserts node is Extract<TypeNode, { kind: K }> {
  expect(node.kind).toBe(kind);
}

describe('TypeExpander', () => {
  let project: Project;
  let target: TypeExpander;

  beforeAll(() => {
    project = new Project({ useInMemoryFileSystem: true });
  });

  beforeEach(() => {
    target = new TypeExpander();
  });

  function getTypeFromSource(code: string, typeName = 'Target'): Type {
    const sourceFile = project.createSourceFile('test.ts', code, { overwrite: true });
    const typeAlias = sourceFile.getTypeAlias(typeName);
    if (typeAlias) return typeAlias.getType();

    const classDec = sourceFile.getClass(typeName);
    if (classDec) return classDec.getType();

    const interfaceDec = sourceFile.getInterface(typeName);
    if (interfaceDec) return interfaceDec.getType();

    const enumDec = sourceFile.getEnum(typeName);
    if (enumDec) return enumDec.getType();

    throw new Error(`Could not find type ${typeName} in source`);
  }

  it('should expand primitive types', () => {
    const type = getTypeFromSource('type Target = string;');
    const result = target.expand(type);
    expect(result).toEqual({ kind: 'primitive', type: 'string' });
  });

  it('should expand Enums', () => {
    const code = `
      enum Target { A = 'a', B = 'b' }
    `;
    const type = getTypeFromSource(code);
    const result = target.expand(type);
    expect(result).toEqual({
      kind: 'enum',
      type: 'Target',
      members: ["'a'", "'b'"],
    });
  });

  it('should expand Enums with numeric values', () => {
    const code = `
      enum Target { A = 0, B = 1 }
    `;
    const type = getTypeFromSource(code);
    const result = target.expand(type);
    expect(result).toEqual({
      kind: 'enum',
      type: 'Target',
      members: ['0', '1'],
    });
  });

  it('should handle Enums without declaration (fallback)', () => {
    const mockType = asPartialMock<Type>({
      isEnum: () => true,
      getSymbol: () => undefined,
      getAliasSymbol: () => undefined,
      getText: () => 'target',
    });

    const result = target.expand(mockType);
    expect(result).toEqual({ kind: 'primitive', type: 'target' });
  });

  it('should expand Union types', () => {
    const code = 'type Target = string | number | null;';
    const type = getTypeFromSource(code);
    const result = target.expand(type);
    assertKind(result, 'union');
    expect(result.types).toHaveLength(2);
    expect(result.types).toContainEqual({ kind: 'primitive', type: 'string' });
    expect(result.types).toContainEqual({ kind: 'primitive', type: 'number' });
  });

  it('should flatten single type Union', () => {
    const code = 'type Target = string | null;';
    const type = getTypeFromSource(code);
    const result = target.expand(type);
    expect(result).toEqual({ kind: 'primitive', type: 'string' });
  });

  it('should expand Promise types', () => {
    const code = 'type Target = Promise<string>;';
    const type = getTypeFromSource(code);
    const result = target.expand(type);
    assertKind(result, 'promise');
    expect(result.type).toEqual({ kind: 'primitive', type: 'string' });
  });

  it('should expand Array types', () => {
    const code = 'type Target = string[];';
    const type = getTypeFromSource(code);
    const result = target.expand(type);
    assertKind(result, 'array');
    expect(result.elementType).toEqual({ kind: 'primitive', type: 'string' });
  });

  it('should expand Objects', () => {
    const code = 'type Target = { x: number; y: number; };';
    const type = getTypeFromSource(code);
    const result = target.expand(type);
    assertKind(result, 'object');
    expect(result.properties).toHaveLength(2);
    expect(result.properties).toContainEqual({ name: 'x', type: { kind: 'primitive', type: 'number' }, optional: false });
  });

  it('should expand Class Objects', () => {
    const code = 'class Target { x: number; }';
    const type = getTypeFromSource(code);
    const result = target.expand(type);
    assertKind(result, 'object');
    expect(result.type).toBe('Target');
    expect(result.properties).toContainEqual({ name: 'x', type: { kind: 'primitive', type: 'number' }, optional: false });
  });

  it('should handle optional properties', () => {
    const code = 'type Target = { x?: number; };';
    const type = getTypeFromSource(code);
    const result = target.expand(type);
    assertKind(result, 'object');
    expect(result.properties[0].optional).toBe(true);
  });

  it('should handle IDateTime special case', () => {
    const code = 'interface IDateTime { iso: string } type Target = IDateTime;';
    const type = getTypeFromSource(code);
    const result = target.expand(type);
    expect(result).toEqual({ kind: 'primitive', type: 'IDateTime' });
  });

  it('should handle empty objects with declaration fallback', () => {
    const code = `
      interface EmptyInterface { prop: string; }
      type Target = EmptyInterface;
      `;

    const type = getTypeFromSource(code);
    const result = target.expand(type);
    assertKind(result, 'object');
    expect(result.properties.length).toBeGreaterThan(0);
  });

  it('should limit recursion depth', () => {
    const code = `
        interface Recursive { child: Recursive }
        type Target = Recursive;
      `;
    const type = getTypeFromSource(code);

    const deepCheck = (node: any, depth: number): number => {
      if (node.kind === 'primitive') return depth;
      if (node.kind === 'object' && node.properties) {
        return deepCheck(node.properties[0].type, depth + 1);
      }
      return depth;
    };

    const result = target.expand(type);
    const depth = deepCheck(result, 0);
    expect(depth).toBeLessThanOrEqual(12);
  });
});
