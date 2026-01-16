import { GraphNormalizer, GraphTree } from '@shared/visualServer/GraphNormalizer';

describe('GraphNormalizer', () => {
  let definitions: Record<string, any>;
  let normalizer: GraphNormalizer;

  beforeEach(() => {
    definitions = {};
    normalizer = new GraphNormalizer(definitions);
  });

  it('should not modify short return structures', () => {
    const tree: GraphTree[] = [
      {
        node: { containerName: 'TestContainer', returnStructure: 'short' },
        dependencies: [],
      },
    ];

    const result = normalizer.normalize(tree);

    expect(result[0].node.returnStructure).toBe('short');
    expect(Object.keys(definitions)).toHaveLength(0);
  });

  it('should extract long return structures into definitions', () => {
    const longStructure = 'x'.repeat(51);
    const tree: GraphTree[] = [
      {
        node: { containerName: 'TestContainer', returnStructure: longStructure },
        dependencies: [],
      },
    ];

    const result = normalizer.normalize(tree);

    expect(result[0].node.returnStructure).toMatch(/^REF:/);
    const refId = result[0].node.returnStructure;
    expect(definitions[refId]).toBe(longStructure);
  });

  it('should handle return structures that are objects', () => {
    const longObject = { data: 'x'.repeat(50) }; // JSON string will be > 50 chars
    const tree: GraphTree[] = [
      {
        node: { containerName: 'TestContainer', returnStructure: longObject },
        dependencies: [],
      },
    ];

    const result = normalizer.normalize(tree);

    expect(result[0].node.returnStructure).toMatch(/^REF:/);
    const refId = result[0].node.returnStructure;
    expect(definitions[refId]).toEqual(longObject);
  });

  it('should reuse existing definitions for identical structures', () => {
    const longStructure = 'y'.repeat(60);
    const tree1: GraphTree[] = [
      {
        node: { containerName: 'C1', returnStructure: longStructure },
        dependencies: [],
      },
    ];
    const tree2: GraphTree[] = [
      {
        node: { containerName: 'C2', returnStructure: longStructure },
        dependencies: [],
      },
    ];

    const result1 = normalizer.normalize(tree1);
    const result2 = normalizer.normalize(tree2);

    expect(result1[0].node.returnStructure).toBe(result2[0].node.returnStructure);
    expect(Object.keys(definitions)).toHaveLength(1);
    const refId = result1[0].node.returnStructure;
    expect(definitions[refId]).toBe(longStructure);
  });

  it('should traverse nested dependencies', () => {
    const longStructure = 'z'.repeat(55);
    const tree: GraphTree[] = [
      {
        node: { containerName: 'Root' },
        dependencies: [
          {
            node: { containerName: 'Child', returnStructure: longStructure },
            dependencies: [],
          },
        ],
      },
    ];

    const result = normalizer.normalize(tree);
    const childNode = result[0].dependencies[0].node;

    expect(childNode.returnStructure).toMatch(/^REF:/);
    expect(definitions[childNode.returnStructure]).toBe(longStructure);
  });

  it('should traverse methods', () => {
    const longStructure = 'm'.repeat(55);
    const tree: GraphTree[] = [
      {
        node: {
          containerName: 'Root',
          methods: [{ name: 'method1', returnStructure: longStructure }],
        },
        dependencies: [],
      },
    ];

    const result = normalizer.normalize(tree);
    const method = result[0].node.methods[0];

    expect(method.returnStructure).toMatch(/^REF:/);
    expect(definitions[method.returnStructure]).toBe(longStructure);
  });
});
