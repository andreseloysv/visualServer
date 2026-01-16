import { Project, SourceFile } from 'ts-morph';
import * as path from 'path';

export class AstService {
  private static instance: AstService;
  private project: Project | undefined;

  private constructor() {}

  public static getInstance(): AstService {
    if (!AstService.instance) {
      AstService.instance = new AstService();
    }
    return AstService.instance;
  }

  public static resetInstance(): void {
    (AstService.instance as any) = undefined;
  }

  public getProject(): Project {
    if (!this.project) {
      const projectRoot = path.resolve(__dirname, '../../..');
      const tsConfigFilePath = path.join(projectRoot, 'tsconfig.json');

      this.project = new Project({
        tsConfigFilePath,
        skipAddingFilesFromTsConfig: true,
      });
    }
    return this.project;
  }

  public getSourceFile(filePath: string): SourceFile {
    const project = this.getProject();
    let sourceFile = project.getSourceFile(filePath);
    if (!sourceFile) {
      sourceFile = project.addSourceFileAtPath(filePath);
    } else {
      sourceFile.refreshFromFileSystemSync();
    }
    return sourceFile;
  }
}
