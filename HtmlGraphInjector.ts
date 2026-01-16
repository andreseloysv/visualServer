import * as fs from 'fs';
import * as path from 'path';
import { GraphTree } from '@shared/visualServer/GraphNormalizer';

export class HtmlGraphInjector {
  private readonly templatePath: string;
  private readonly outputPath: string;

  constructor(templatePath?: string, outputPath?: string) {
    this.templatePath = templatePath || path.join(__dirname, 'graph.template.html');
    this.outputPath = outputPath || path.join(process.cwd(), 'dependency-graph.html');
  }

  public generate(normalizedNewGraph: GraphTree[], containerName: string, definitions: Record<string, any>): void {
    let htmlContent = this.getHtmlContent();

    htmlContent = this.injectServiceData(htmlContent, normalizedNewGraph, containerName);
    htmlContent = this.injectGlobalDefinitions(htmlContent, definitions);

    fs.writeFileSync(this.outputPath, htmlContent);
    console.log(`Dependency graph HTML updated at: ${this.outputPath}`);
  }

  public getHtmlContent(): string {
    if (fs.existsSync(this.outputPath)) {
      return fs.readFileSync(this.outputPath, 'utf-8');
    }
    return fs.readFileSync(this.templatePath, 'utf-8');
  }

  public injectServiceData(htmlContent: string, data: GraphTree[], containerName: string): string {
    const serviceDataJson = JSON.stringify(data);
    const safeContainerName = containerName.toUpperCase().replace(/[^A-Z0-9]/g, '_');
    const placeholder = `{{ ${safeContainerName}_GRAPH_DATA }}`;
    const regex = new RegExp(`(let\\s+${safeContainerName}_DATA\\s*=\\s*)([\\s\\S]*?)(;\\s*//\\s*${placeholder.replace(/[{}]/g, '\\$&')})`);

    if (regex.test(htmlContent)) {
      console.log(`Injected data for service: ${containerName}`);
      return htmlContent.replace(regex, `$1${serviceDataJson}$3`);
    }
    return htmlContent;
  }

  public injectGlobalDefinitions(htmlContent: string, definitions: Record<string, any>): string {
    const definitionsJson = JSON.stringify(definitions);
    const defPlaceholder = `{{ GLOBAL_DEFINITIONS_DATA }}`;
    const defRegex = new RegExp(`(let\\s+GLOBAL_DEFINITIONS\\s*=\\s*)([\\s\\S]*?)(;\\s*//\\s*${defPlaceholder.replace(/[{}]/g, '\\$&')})`);

    if (defRegex.test(htmlContent)) {
      console.log(`Injected global definitions.`);
      return htmlContent.replace(defRegex, `$1${definitionsJson}$3`);
    }
    return htmlContent;
  }
}
