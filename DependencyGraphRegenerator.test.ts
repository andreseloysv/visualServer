import { asPartialMock } from '@shared/stub-utilities.factory';
import { mocked } from 'jest-mock';
import { DependencyGraphRegenerator } from './DependencyGraphRegenerator';
import { HtmlDataExtractor } from './HtmlDataExtractor';
import { TemplateProcessor } from './TemplateProcessor';
import * as fs from 'fs';

jest.mock('fs');
jest.mock('path', () => ({
  ...jest.requireActual('path'),
  join: (...args: string[]) => args.join('/'),
}));

describe('DependencyGraphRegenerator', () => {
  let target: DependencyGraphRegenerator;
  let mockExtractor: HtmlDataExtractor;
  let mockProcessor: TemplateProcessor;

  const mockFsExistsSync = mocked(fs.existsSync);
  const mockFsReadFileSync = mocked(fs.readFileSync);
  const mockFsWriteFileSync = mocked(fs.writeFileSync);

  let mockExit: jest.SpyInstance;
  let mockConsoleError: jest.SpyInstance;
  let mockConsoleLog: jest.SpyInstance;
  let mockConsoleWarn: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();

    mockExtractor = asPartialMock<HtmlDataExtractor>({
      extractArray: jest.fn(),
      extractGlobalDefinitions: jest.fn(),
    });

    mockProcessor = asPartialMock<TemplateProcessor>({
      injectServiceData: jest.fn(),
      injectGlobalDefinitions: jest.fn(),
    });

    target = new DependencyGraphRegenerator(mockExtractor, mockProcessor);

    mockExit = jest.spyOn(process, 'exit').mockImplementation((() => {}) as any);
    mockConsoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockConsoleLog = jest.spyOn(console, 'log').mockImplementation(() => {});
    mockConsoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    jest.spyOn(process, 'cwd').mockReturnValue('/mock/cwd');
  });

  it('should exit if template is missing', () => {
    mockFsExistsSync.mockImplementation(((path: any) => !path.includes('template')) as any);
    target.execute();
    expect(mockConsoleError).toHaveBeenCalledWith(expect.stringContaining('Template not found'));
    expect(mockExit).toHaveBeenCalledWith(1);
  });

  it('should extract existing data if output file exists', () => {
    mockFsExistsSync.mockReturnValue(true);
    mockFsReadFileSync.mockImplementation(((path: any) => {
      if (path.includes('template')) return 'template';
      return 'existing-content';
    }) as any);

    mocked(mockExtractor.extractArray).mockImplementation((_, key) => {
      if (key === 'BUCHUNG_DATA') return '[1]';
      return null;
    });
    mocked(mockExtractor.extractGlobalDefinitions).mockReturnValue('{def:1}');

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    mocked(mockProcessor.injectServiceData).mockImplementation((html, key, data) => html);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    mocked(mockProcessor.injectGlobalDefinitions).mockImplementation((html, data) => html);

    target.execute();

    expect(mockExtractor.extractArray).toHaveBeenCalledWith('existing-content', 'BUCHUNG_DATA');
    expect(mockExtractor.extractGlobalDefinitions).toHaveBeenCalledWith('existing-content');
    expect(mockConsoleLog).toHaveBeenCalledWith('Preserved GLOBAL_DEFINITIONS.');
  });

  it('should inject preserved data into template', () => {
    mockFsExistsSync.mockReturnValue(true);
    mockFsReadFileSync.mockImplementation(((path: any) => {
      if (path.includes('template')) return 'template-content';
      return 'existing-content';
    }) as any);

    mocked(mockExtractor.extractArray).mockImplementation((_, key) => {
      if (key === 'BUCHUNG_DATA') return '[1]';
      return null;
    });

    mocked(mockProcessor.injectServiceData).mockReturnValue('template-with-buchung');
    mocked(mockProcessor.injectGlobalDefinitions).mockReturnValue('final-html');

    target.execute();

    expect(mockProcessor.injectServiceData).toHaveBeenCalledWith('template-content', 'BUCHUNG', '[1]');
    expect(mockProcessor.injectGlobalDefinitions).toHaveBeenCalledWith('template-with-buchung', '{}');
    expect(mockFsWriteFileSync).toHaveBeenCalledWith(expect.stringContaining('dependency-graph.html'), 'final-html');
  });

  it('should warn if GLOBAL_DEFINITIONS placeholder missing', () => {
    mockFsExistsSync.mockReturnValue(true);
    mockFsReadFileSync.mockImplementation(((path: any) => {
      if (path.includes('template')) return ''; // empty template
      return '';
    }) as any);

    mocked(mockExtractor.extractArray).mockReturnValue(null);
    mocked(mockExtractor.extractGlobalDefinitions).mockReturnValue(null);

    mocked(mockProcessor.injectServiceData).mockImplementation((h) => h);
    mocked(mockProcessor.injectGlobalDefinitions).mockImplementation((h) => h);

    target.execute();

    expect(mockConsoleWarn).toHaveBeenCalledWith('Could not find placeholder for GLOBAL_DEFINITIONS in template.');
  });

  it('should not warn if template has placeholder', () => {
    mockFsExistsSync.mockReturnValue(true);
    mockFsReadFileSync.mockImplementation(((path: any) => {
      if (path.includes('template')) return 'let GLOBAL_DEFINITIONS = {};';
      return '';
    }) as any);

    mocked(mockExtractor.extractArray).mockReturnValue(null);
    mocked(mockExtractor.extractGlobalDefinitions).mockReturnValue(null);

    mocked(mockProcessor.injectServiceData).mockImplementation((h) => h);
    mocked(mockProcessor.injectGlobalDefinitions).mockImplementation((h) => h);

    target.execute();

    expect(mockConsoleWarn).not.toHaveBeenCalled();
  });

  it('should catch errors and exit', () => {
    mockFsExistsSync.mockImplementation(() => {
      throw new Error('FAIL');
    });
    target.execute();
    expect(mockConsoleError).toHaveBeenCalledWith('Error regenerating HTML graph:', expect.any(Error));
    expect(mockExit).toHaveBeenCalledWith(1);
  });

  it('should count preserved services correctly', () => {
    mockFsExistsSync.mockReturnValue(true);
    mockFsReadFileSync.mockReturnValue('');

    const keysFound = ['BUCHUNG_DATA', 'REISEN_DATA'];
    mocked(mockExtractor.extractArray).mockImplementation((_, key) => {
      if (keysFound.includes(key)) return '[]';
      return null;
    });

    target.execute();

    expect(mockConsoleLog).toHaveBeenCalledWith(expect.stringContaining('Preserved data for 2 services.'));
  });
});
