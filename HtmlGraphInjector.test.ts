import { HtmlGraphInjector } from '@shared/visualServer/HtmlGraphInjector';
import * as fs from 'fs';
import { mocked } from 'jest-mock';

jest.mock('fs');

describe('HtmlGraphInjector', () => {
  const mockFsExistsSync = mocked(fs.existsSync);
  const mockFsReadFileSync = mocked(fs.readFileSync);
  const mockFsWriteFileSync = mocked(fs.writeFileSync);
  const mockTemplatePath = '/mock/template.html';
  const mockOutputPath = '/mock/output.html';
  let injector: HtmlGraphInjector;

  beforeEach(() => {
    jest.clearAllMocks();
    injector = new HtmlGraphInjector(mockTemplatePath, mockOutputPath);
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  describe('getHtmlContent', () => {
    it('should read from output path if it exists', () => {
      mockFsExistsSync.mockReturnValue(true);
      mockFsReadFileSync.mockReturnValue('output-content');

      const content = injector.getHtmlContent();

      expect(mockFsReadFileSync).toHaveBeenCalledWith(mockOutputPath, 'utf-8');
      expect(content).toBe('output-content');
    });

    it('should read from template path if output does not exist', () => {
      mockFsExistsSync.mockReturnValue(false);
      mockFsReadFileSync.mockReturnValue('template-content');

      const content = injector.getHtmlContent();

      expect(mockFsReadFileSync).toHaveBeenCalledWith(mockTemplatePath, 'utf-8');
      expect(content).toBe('template-content');
    });
  });

  describe('injectServiceData', () => {
    it('should inject service data into placeholder', () => {
      const html = 'let SERVICEA_DATA = []; // {{ SERVICEA_GRAPH_DATA }}';
      const data = [{ node: { containerName: 'ServiceA', val: 1 }, dependencies: [] }];

      const result = injector.injectServiceData(html, data, 'ServiceA');

      expect(result).toContain(JSON.stringify(data));
      expect(result).toContain('let SERVICEA_DATA =');
    });

    it('should not change html if placeholder is missing', () => {
      const html = '<div>No placeholder</div>';
      const data = [{ node: { containerName: 'ServiceA' }, dependencies: [] }];

      const result = injector.injectServiceData(html, data, 'ServiceA');

      expect(result).toBe(html);
    });
  });

  describe('injectGlobalDefinitions', () => {
    it('should inject global definitions into placeholder', () => {
      const html = 'let GLOBAL_DEFINITIONS = {}; // {{ GLOBAL_DEFINITIONS_DATA }}';
      const definitions = { 'REF:1': 'val' };

      const result = injector.injectGlobalDefinitions(html, definitions);

      expect(result).toContain(JSON.stringify(definitions));
      expect(result).toContain('let GLOBAL_DEFINITIONS =');
    });

    it('should not change html if placeholder is missing', () => {
      const html = '<div>No def placeholder</div>';
      const definitions = { 'REF:1': 'val' };

      const result = injector.injectGlobalDefinitions(html, definitions);

      expect(result).toBe(html);
    });
  });

  describe('generate', () => {
    it('should orchestrate reading, injecting, and writing', () => {
      mockFsExistsSync.mockReturnValue(false);
      mockFsReadFileSync.mockReturnValue(
        'let SERVICEA_DATA = []; // {{ SERVICEA_GRAPH_DATA }}\nlet GLOBAL_DEFINITIONS = {}; // {{ GLOBAL_DEFINITIONS_DATA }}',
      );

      const data = [{ node: { containerName: 'ServiceA' }, dependencies: [] }];
      const definitions = { test: 1 };

      injector.generate(data, 'ServiceA', definitions);

      expect(mockFsWriteFileSync).toHaveBeenCalledWith(mockOutputPath, expect.stringContaining(JSON.stringify(data)));
      expect(mockFsWriteFileSync).toHaveBeenCalledWith(mockOutputPath, expect.stringContaining(JSON.stringify(definitions)));
    });
  });
});
