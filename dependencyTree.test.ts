import { DependencyInjectionContainer } from '@shared/dependencyInjection/DependencyInjectionContainer';
import { ContainerRegisteredModuleDescriptor } from '@shared/dependencyInjection/DependencyInjectionTypes';
import { asPartialMock } from '@shared/stub-utilities.factory';
import { getDependencyTree } from '@shared/visualServer/dependencyTree';
import { getClassReturns } from '@shared/visualServer/getClassReturns';
import { EntryPointMetaData } from '@shared/visualServer/index';
import { parseParams } from '@shared/visualServer/parseParams';
import * as fs from 'fs';
import { mocked } from 'jest-mock';

jest.mock('./getClassReturns');
jest.mock('./parseParams');
jest.mock('fs');

describe('getDependencyTree', () => {
  const mockGetClassReturns = mocked(getClassReturns);
  const mockParseParams = mocked(parseParams);
  const mockFsReadFileSync = mocked(fs.readFileSync);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should build a dependency tree correctly', () => {
    const container = asPartialMock<DependencyInjectionContainer>({
      registrations: jest.fn().mockReturnValue({
        TargetService: { useClass: class TargetService {} },
        DependencyA: { useClass: class DependencyA {} },
      }),
    });
    const targetToken = asPartialMock<EntryPointMetaData>({ name: 'TargetService', version: '1.0.0', containerName: 'TestContainer' });
    const listModules = [asPartialMock<ContainerRegisteredModuleDescriptor>({ name: 'TargetService', path: '/path/to/TargetService.ts' })];

    mockGetClassReturns.mockReturnValue([]);
    mockParseParams.mockReturnValue(['DependencyA']);

    const result = getDependencyTree(container, targetToken, listModules);

    expect(result).toHaveLength(2);
    expect(result[0].node.name).toBe('TargetService');
    expect(result[0].dependencies[0].name).toBe('DependencyA');
  });

  it('should handle shared modules indexing', () => {
    const container = asPartialMock<DependencyInjectionContainer>({
      registrations: jest.fn().mockReturnValue({
        SharedService: { useClass: class SharedService {} },
      }),
    });
    const targetToken = asPartialMock<EntryPointMetaData>({ name: 'SharedService', version: '1.0.0', containerName: 'TestContainer' });
    const listModules = [asPartialMock<ContainerRegisteredModuleDescriptor>({ path: '/project/shared/SharedService.ts' })];

    mockFsReadFileSync.mockReturnValue('export class SharedService {}');
    mockGetClassReturns.mockReturnValue([]);
    mockParseParams.mockReturnValue([]);

    const result = getDependencyTree(container, targetToken, listModules);

    expect(fs.readFileSync).toHaveBeenCalledWith('/project/shared/SharedService.ts', 'utf-8');
    expect(result[0].node.name).toBe('SharedService');
  });

  it('should handle circular dependencies gracefully', () => {
    const container = asPartialMock<DependencyInjectionContainer>({
      registrations: jest.fn().mockReturnValue({
        ServiceA: { useClass: class ServiceA {} },
        ServiceB: { useClass: class ServiceB {} },
      }),
    });
    const targetToken = asPartialMock<EntryPointMetaData>({ name: 'ServiceA', version: '1.0.0', containerName: 'TestContainer' });
    const listModules = [
      asPartialMock<ContainerRegisteredModuleDescriptor>({ name: 'ServiceA', path: '/path/to/ServiceA.ts' }),
      asPartialMock<ContainerRegisteredModuleDescriptor>({ name: 'ServiceB', path: '/path/to/ServiceB.ts' }),
    ];

    mockGetClassReturns.mockReturnValue([]);

    mockParseParams.mockImplementation((provider) => {
      if (provider.name === 'ServiceA') return ['ServiceB'];
      if (provider.name === 'ServiceB') return ['ServiceA'];
      return [];
    });

    const result = getDependencyTree(container, targetToken, listModules);

    expect(result.find((r) => r.node.name === 'ServiceA')).toBeDefined();
    expect(result.find((r) => r.node.name === 'ServiceB')).toBeDefined();
  });
});
