import { DependencyGraphHelper } from '@shared/visualServer/DependencyGraphHelper';
import * as fs from 'fs';
import { mocked } from 'jest-mock';

jest.mock('fs');

describe('DependencyGraphHelper', () => {
  const mockFsExistsSync = mocked(fs.existsSync);
  const mockFsReadFileSync = mocked(fs.readFileSync);
  const mockFsWriteFileSync = mocked(fs.writeFileSync);
  const mockJsonPath = '/mock/path/dependency-graph.json';
  let helper: DependencyGraphHelper;

  beforeEach(() => {
    jest.clearAllMocks();
    helper = new DependencyGraphHelper(mockJsonPath);
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('should use default path if no path provided', () => {
    const defaultHelper = new DependencyGraphHelper();
    expect(defaultHelper).toBeDefined();
  });

  describe('load', () => {
    it('should return empty graph if file does not exist', () => {
      mockFsExistsSync.mockReturnValue(false);
      const result = helper.load();
      expect(result).toEqual({ definitions: {}, trees: [] });
    });

    it('should load legacy array format', () => {
      mockFsExistsSync.mockReturnValue(true);
      const legacyData = [[{ node: { containerName: 'ServiceA' }, dependencies: [] }]];
      mockFsReadFileSync.mockReturnValue(JSON.stringify(legacyData));

      const result = helper.load();
      expect(result.trees).toEqual(legacyData);
      expect(result.definitions).toEqual({});
    });

    it('should load normalized graph format', () => {
      mockFsExistsSync.mockReturnValue(true);
      const normalizedData = {
        definitions: { 'REF:123': 'def' },
        trees: [[{ node: { containerName: 'ServiceB' }, dependencies: [] }]],
      };
      mockFsReadFileSync.mockReturnValue(JSON.stringify(normalizedData));

      const result = helper.load();
      expect(result).toEqual(normalizedData);
    });

    it('should return empty graph if json is object but missing required properties', () => {
      mockFsExistsSync.mockReturnValue(true);
      mockFsReadFileSync.mockReturnValue(JSON.stringify({ trees: [] }));
      const result1 = helper.load();
      expect(result1).toEqual({ definitions: {}, trees: [] });

      mockFsReadFileSync.mockReturnValue(JSON.stringify({ definitions: {} }));
      const result2 = helper.load();
      expect(result2).toEqual({ definitions: {}, trees: [] });
    });

    it('should return empty graph on parse error', () => {
      mockFsExistsSync.mockReturnValue(true);
      mockFsReadFileSync.mockReturnValue('invalid json');

      const result = helper.load();
      expect(result).toEqual({ definitions: {}, trees: [] });
      expect(console.warn).toHaveBeenCalled();
    });
  });

  describe('save', () => {
    it('should write graph data to file', () => {
      const graphData = {
        definitions: {},
        trees: [[{ node: { containerName: 'NewService' }, dependencies: [] }]],
      };

      helper.save(graphData);

      expect(mockFsWriteFileSync).toHaveBeenCalledWith(mockJsonPath, JSON.stringify(graphData));
    });
  });

  describe('pruneOldServiceData', () => {
    it('should remove trees with matching containerName', () => {
      const graphData = {
        definitions: {},
        trees: [[{ node: { containerName: 'ServiceA' }, dependencies: [] }], [{ node: { containerName: 'ServiceB' }, dependencies: [] }]],
      };

      helper.pruneOldServiceData(graphData, 'ServiceA');

      expect(graphData.trees).toHaveLength(1);
      expect(graphData.trees[0][0].node.containerName).toBe('ServiceB');
    });

    it('should keep other service trees', () => {
      const graphData = {
        definitions: {},
        trees: [[{ node: { containerName: 'ServiceA' }, dependencies: [] }]],
      };

      helper.pruneOldServiceData(graphData, 'ServiceB');

      expect(graphData.trees).toHaveLength(1);
      expect(graphData.trees[0][0].node.containerName).toBe('ServiceA');
    });

    it('should keep trees that do not match expected structure', () => {
      const graphData = {
        definitions: {},
        trees: [[{ node: { containerName: 'ServiceA' }, dependencies: [] }], [] as any, [{}] as any],
      };

      helper.pruneOldServiceData(graphData, 'ServiceA');

      expect(graphData.trees).toHaveLength(2);
      expect(graphData.trees[0]).toEqual([]);
      expect(graphData.trees[1]).toEqual([{}]);
    });
  });

  describe('addTree', () => {
    it('should add a tree to the graph data', () => {
      const graphData = { definitions: {}, trees: [] };
      const newTree = [{ node: { containerName: 'New' }, dependencies: [] }];

      helper.addTree(graphData, newTree);

      expect(graphData.trees).toHaveLength(1);
      expect(graphData.trees[0]).toBe(newTree);
    });
  });
});
