import { asPartialMock } from '@shared/stub-utilities.factory';
import { AstService } from '@shared/visualServer/services/AstService';
import { ClassIntrospector } from '@shared/visualServer/services/ClassIntrospector';
import { TypeExpander } from '@shared/visualServer/services/TypeExpander';
import { mocked } from 'jest-mock';
import { ClassDeclaration, MethodSignature, ParameterDeclaration, SourceFile, Type } from 'ts-morph';

jest.mock('@shared/visualServer/services/AstService');
jest.mock('@shared/visualServer/services/TypeExpander');

describe('ClassIntrospector', () => {
  let mockAstService: AstService;
  let mockTypeExpander: TypeExpander;
  let target: ClassIntrospector;

  let mockSourceFile: SourceFile;
  let mockClassDec: ClassDeclaration;
  let mockMethod: MethodSignature;

  beforeEach(() => {
    mockAstService = asPartialMock<AstService>({
      getSourceFile: jest.fn(),
      getProject: jest.fn(),
    });

    mockTypeExpander = asPartialMock<TypeExpander>({
      expand: jest.fn(),
    });

    mockMethod = asPartialMock<MethodSignature>({
      getName: jest.fn().mockReturnValue('methodName'),
      getParameters: jest.fn().mockReturnValue([]),
      getReturnTypeNode: jest.fn().mockReturnValue({ getText: () => 'void' }),
      getReturnType: jest.fn().mockReturnValue({}),
    });

    mockClassDec = asPartialMock<ClassDeclaration>({
      getMethods: jest.fn().mockReturnValue([mockMethod]),
    });

    mockSourceFile = asPartialMock<SourceFile>({
      getClass: jest.fn().mockReturnValue(mockClassDec),
    });

    mocked(mockAstService.getSourceFile).mockReturnValue(mockSourceFile);
    mocked(mockTypeExpander.expand).mockReturnValue({ kind: 'primitive', type: 'void' });

    target = new ClassIntrospector(mockAstService, mockTypeExpander);
  });

  it('should find class and analyze methods', () => {
    const result = target.getReturns('test.ts', 'TestClass');

    expect(mockAstService.getSourceFile).toHaveBeenCalledWith('test.ts');
    expect(mockSourceFile.getClass).toHaveBeenCalledWith('TestClass');
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      name: 'methodName',
      definition: '(): void',
      returnStructure: { kind: 'primitive', type: 'void' },
    });
  });

  it('should throw error if class not found', () => {
    mocked(mockSourceFile.getClass).mockReturnValue(undefined);
    expect(() => target.getReturns('test.ts', 'MissingClass')).toThrow(/Class MissingClass not found/);
  });

  it('should generate correct signature with parameters', () => {
    const mockParam = asPartialMock<ParameterDeclaration>({ getText: () => 'a: number' });
    mocked(mockMethod.getParameters).mockReturnValue([mockParam]);

    const result = target.getReturns('test.ts', 'TestClass');
    expect(result[0].definition).toBe('(a: number): void');
  });

  it('should fallback to getType().getText() if returnTypeNode is missing', () => {
    mocked(mockMethod.getReturnTypeNode).mockReturnValue(undefined);
    mocked(mockMethod.getReturnType).mockReturnValue(asPartialMock<Type>({ getText: () => 'number' }));
    mocked(mockTypeExpander.expand).mockReturnValue({ kind: 'primitive', type: 'number' });

    const result = target.getReturns('test.ts', 'TestClass');
    expect(result[0].definition).toBe('(): number');
  });
});
