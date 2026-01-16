import { AstService } from '@shared/visualServer/services/AstService';
import * as path from 'path';
import * as fs from 'fs';

describe('AstService', () => {
  const tempDir = path.join(__dirname, 'ast_service_test_temp');
  const tempFile = path.join(tempDir, 'TestFile.ts');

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

  beforeEach(() => {
    AstService.resetInstance();
  });

  it('should be a singleton', () => {
    const instance1 = AstService.getInstance();
    const instance2 = AstService.getInstance();
    expect(instance1).toBe(instance2);
  });

  it('should return a Project instance', () => {
    const service = AstService.getInstance();
    const project = service.getProject();
    expect(project).toBeDefined();
    expect(project).toHaveProperty('addSourceFileAtPath');
  });

  it('should get an existing source file or add it if missing', () => {
    const fileContent = 'export class Test {}';
    fs.writeFileSync(tempFile, fileContent);

    const service = AstService.getInstance();

    const sourceFile1 = service.getSourceFile(tempFile);
    expect(sourceFile1).toBeDefined();
    expect(sourceFile1.getText()).toContain('export class Test {}');

    const sourceFile2 = service.getSourceFile(tempFile);
    expect(sourceFile2).toBe(sourceFile1);
  });

  it('should refresh source file from file system', () => {
    const fileContent = 'export class Test {}';
    fs.writeFileSync(tempFile, fileContent);

    const service = AstService.getInstance();
    const sourceFile = service.getSourceFile(tempFile);
    expect(sourceFile.getText()).toContain('export class Test {}');

    const newContent = 'export class Modified {}';
    fs.writeFileSync(tempFile, newContent);

    service.getSourceFile(tempFile);

    expect(sourceFile.getText()).toContain('export class Modified {}');
  });
});
