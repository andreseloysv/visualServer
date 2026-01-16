import { getDependencyTree } from './dependencyTree';
import { generateHtml } from './generateHtml';

jest.mock('@shared/dependencyInjection/DependencyInjectionContainer', () => ({
  DependencyInjectionContainer: {
    asValue: jest.fn((val) => val),
  },
}));
jest.mock('./dependencyTree');
jest.mock('./generateHtml');

describe('visualServer', () => {
  let mockGetDependencyTree = getDependencyTree as jest.Mock;
  let mockGenerateHtml = generateHtml as jest.Mock;
  const mockRegister = jest.fn();
  const mockListModules = jest.fn();
  const mockContainer = {
    register: mockRegister,
    listModules: mockListModules,
    container: {},
  };

  let visualServer: any;

  beforeEach(async () => {
    jest.resetModules();
    jest.clearAllMocks();

    visualServer = (await import('./index')).visualServer;

    const dependencyTreeModule = await import('./dependencyTree');
    mockGetDependencyTree = dependencyTreeModule.getDependencyTree as jest.Mock;

    const generateHtmlModule = await import('./generateHtml');
    mockGenerateHtml = generateHtmlModule.generateHtml as jest.Mock;

    mockGetDependencyTree.mockReturnValue({ node: 'tree' });
  });

  it('should register entry point and generate graph when container is registered', () => {
    const entryPointMeta = { name: 'Entry', version: '1.0', containerName: 'ServiceA' };
    visualServer.registerEntryPoint(class Entry {}, entryPointMeta);

    visualServer.registerContainer('ServiceA', mockContainer);
    visualServer.generateGraphDependency();

    expect(mockRegister).toHaveBeenCalledWith({ serviceVersion: expect.anything() });
    expect(mockListModules).toHaveBeenCalled();
    expect(mockGetDependencyTree).toHaveBeenCalled();
    expect(mockGenerateHtml).toHaveBeenCalledWith(expect.arrayContaining([{ node: 'tree' }]), 'ServiceA');
  });

  it('should not generate graph for other containers', () => {
    const entryPointMeta = { name: 'Entry', version: '1.0', containerName: 'ServiceA' };
    visualServer.registerEntryPoint(class Entry {}, entryPointMeta);

    visualServer.registerContainer('ServiceB', mockContainer);
    visualServer.generateGraphDependency();

    expect(mockGetDependencyTree).not.toHaveBeenCalled();
  });
});
