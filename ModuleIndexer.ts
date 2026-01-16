import { ContainerRegisteredModuleDescriptor } from '@shared/dependencyInjection/DependencyInjectionTypes';
import * as fs from 'fs';

export class ModuleIndexer {
  index(
    moduleCache: Map<string, ContainerRegisteredModuleDescriptor>,
    containerRegisteredModuleDescriptors: ContainerRegisteredModuleDescriptor[],
  ): void {
    for (const module of containerRegisteredModuleDescriptors) {
      if (!module.path.includes('/shared/')) {
        continue;
      }

      this.indexModule(module, moduleCache);
    }
  }

  private indexModule(module: ContainerRegisteredModuleDescriptor, moduleCache: Map<string, ContainerRegisteredModuleDescriptor>): void {
    const content = fs.readFileSync(module.path, 'utf-8');
    const matches = content.matchAll(/export\s+(?:abstract\s+)?class\s+([a-zA-Z0-9_]+)/g);
    for (const match of matches) {
      const exportedClassName = match[1];
      if (!moduleCache.has(exportedClassName)) {
        moduleCache.set(exportedClassName, module);
      }
    }
  }
}
