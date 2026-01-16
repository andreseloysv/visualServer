import * as fs from 'fs';

jest.mock('fs');
jest.mock('path', () => ({
  ...jest.requireActual('path'),
  join: (...args: string[]) => args.join('/'),
}));

describe('regenerateGraph', () => {
  let mockFsExistsSync = fs.existsSync as jest.Mock;
  let mockFsReadFileSync = fs.readFileSync as jest.Mock;
  let mockFsWriteFileSync = fs.writeFileSync as jest.Mock;
  let mockExit = jest.spyOn(process, 'exit').mockImplementation((() => {}) as any);

  beforeEach(async () => {
    jest.resetModules();
    jest.clearAllMocks();

    const fsModule = await import('fs');
    mockFsExistsSync = fsModule.existsSync as jest.Mock;
    mockFsReadFileSync = fsModule.readFileSync as jest.Mock;
    mockFsWriteFileSync = fsModule.writeFileSync as jest.Mock;

    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(process, 'cwd').mockReturnValue('/mock/cwd');
    mockExit = jest.spyOn(process, 'exit').mockImplementation((() => {}) as any);
  });

  it('should regenerate HTML and preserve existing data', async () => {
    mockFsExistsSync.mockReturnValue(true);
    mockFsReadFileSync.mockImplementation((filePath: string) => {
      if (filePath.includes('dependency-graph.html')) {
        return 'let BUCHUNG_DATA = [1, 2]; // {{ BUCHUNG_GRAPH_DATA }}';
      }
      if (filePath.includes('graph.template.html')) {
        return 'let BUCHUNG_DATA = []; // {{ BUCHUNG_GRAPH_DATA }}\nlet OTHER_DATA = []; // {{ OTHER_GRAPH_DATA }}';
      }
      return '';
    });

    await import('./regenerateGraph');

    expect(mockFsWriteFileSync).toHaveBeenCalledWith(
      expect.stringContaining('dependency-graph.html'),
      expect.stringContaining('let BUCHUNG_DATA = [1, 2]; // {{ BUCHUNG_GRAPH_DATA }}'),
    );
    expect(mockFsWriteFileSync).toHaveBeenCalledWith(
      expect.stringContaining('dependency-graph.html'),
      expect.stringContaining('let OTHER_DATA = []; // {{ OTHER_GRAPH_DATA }}'),
    );
  });

  it('should exit if template not found', async () => {
    mockFsExistsSync.mockImplementation((filePath: string) => {
      if (filePath.includes('graph.template.html')) return false; // template missing
      return true;
    });

    await import('./regenerateGraph');

    expect(mockExit).toHaveBeenCalledWith(1);
  });

  it('should handle extra whitespace around start pattern', async () => {
    mockFsExistsSync.mockReturnValue(true);
    mockFsReadFileSync.mockImplementation((filePath: string) => {
      if (filePath.includes('dependency-graph.html')) {
        return 'let BUCHUNG_DATA =    [1]; // {{ BUCHUNG_GRAPH_DATA }}';
      }
      return 'let BUCHUNG_DATA = []; // {{ BUCHUNG_GRAPH_DATA }}';
    });

    await import('./regenerateGraph');

    expect(mockFsWriteFileSync).toHaveBeenCalledWith(
      expect.stringContaining('dependency-graph.html'),
      expect.stringContaining('let BUCHUNG_DATA = [1]'),
    );
  });

  it('should handle nested arrays correctly', async () => {
    mockFsExistsSync.mockReturnValue(true);
    mockFsReadFileSync.mockImplementation((filePath: string) => {
      if (filePath.includes('dependency-graph.html')) {
        return 'let BUCHUNG_DATA = [[1, 2], [3]]; // {{ BUCHUNG_GRAPH_DATA }}';
      }
      return 'let BUCHUNG_DATA = []; // {{ BUCHUNG_GRAPH_DATA }}';
    });

    await import('./regenerateGraph');

    expect(mockFsWriteFileSync).toHaveBeenCalledWith(
      expect.stringContaining('dependency-graph.html'),
      expect.stringContaining('let BUCHUNG_DATA = [[1, 2], [3]]'),
    );
  });

  it('should return null for malformed/unbalanced data', async () => {
    mockFsExistsSync.mockReturnValue(true);
    mockFsReadFileSync.mockImplementation((filePath: string) => {
      if (filePath.includes('dependency-graph.html')) {
        return 'let BUCHUNG_DATA = [1, 2; // {{ BUCHUNG_GRAPH_DATA }}';
      }
      return 'let BUCHUNG_DATA = []; // {{ BUCHUNG_GRAPH_DATA }}';
    });

    await import('./regenerateGraph');

    expect(mockFsWriteFileSync).toHaveBeenCalledWith(
      expect.stringContaining('dependency-graph.html'),
      expect.stringContaining('let BUCHUNG_DATA = [];'),
    );
  });

  it('should handle general errors', async () => {
    mockFsExistsSync.mockReturnValue(true);
    mockFsReadFileSync.mockImplementation(() => {
      throw new Error('Disk failure');
    });

    await import('./regenerateGraph');

    expect(console.error).toHaveBeenCalled();
    expect(mockExit).toHaveBeenCalledWith(1);
  });
});
