import { DependencyInjectionContainer } from '@shared/dependencyInjection/DependencyInjectionContainer';
import { ContainerRegisteredModuleDescriptor, RegistrationHash, Resolver } from '@shared/dependencyInjection/DependencyInjectionTypes';
import { getClassReturns } from '@shared/visualServer/getClassReturns';
import { EntryPointMetaData } from '@shared/visualServer/index';
import { ModuleIndexer } from '@shared/visualServer/ModuleIndexer';
import { parseParams } from '@shared/visualServer/parseParams';

export function getDependencyTree(
  container: DependencyInjectionContainer,
  rootEntryPoint: EntryPointMetaData,
  containerRegisteredModuleDescriptors: ContainerRegisteredModuleDescriptor[],
): { node: EntryPointMetaData; dependencies: EntryPointMetaData[] }[] {
  const registrations = container.registrations();
  const builder = new DependencyTreeBuilder(registrations, containerRegisteredModuleDescriptors);
  return builder.build(rootEntryPoint);
}

class DependencyTreeBuilder {
  private visited = new Set<string>();
  private graph = new Map<EntryPointMetaData, EntryPointMetaData[]>();
  private moduleCache = new Map<string, ContainerRegisteredModuleDescriptor>();
  private areSharedModulesIndexed = { status: false };
  private moduleIndexer = new ModuleIndexer();

  constructor(
    private registrations: RegistrationHash,
    private containerRegisteredModuleDescriptors: ContainerRegisteredModuleDescriptor[],
  ) {
    this.initializeModuleCache();
  }

  private initializeModuleCache() {
    for (const containerRegisteredModuleDescriptor of this.containerRegisteredModuleDescriptors) {
      if (containerRegisteredModuleDescriptor.name) {
        this.moduleCache.set(containerRegisteredModuleDescriptor.name, containerRegisteredModuleDescriptor);
      }
    }
  }

  public build(rootEntryPoint: EntryPointMetaData): { node: EntryPointMetaData; dependencies: EntryPointMetaData[] }[] {
    this.traverse(rootEntryPoint);

    return Array.from(this.graph.entries()).map(([node, dependencies]) => ({
      node,
      dependencies,
    }));
  }

  private traverse(token: EntryPointMetaData) {
    if (this.visited.has(token.name)) return;
    this.visited.add(token.name);

    const registrationDependencies = this.registrations[token.name];

    if (!registrationDependencies) {
      this.graph.set(token, []);
      return;
    }

    const dependenciesStrings: string[] =
      this.getDependenciesFromInjectors(registrationDependencies) ||
      this.getDependenciesFromClassesOrFunctions(registrationDependencies, token) ||
      [];

    const dependenciesWithMetaData = dependenciesStrings.map((name) => {
      return {
        name,
        containerName: token.containerName,
        version: token.version,
      };
    });

    this.graph.set(token, dependenciesWithMetaData);

    dependenciesWithMetaData.forEach((dependencyWithMetaData) => this.traverse(dependencyWithMetaData));
  }

  private getDependenciesFromInjectors(registration: Resolver<any>): string[] | undefined {
    if (registration.injectors && registration.injectors.length > 0) {
      return registration.injectors;
    }
  }

  private getDependenciesFromClassesOrFunctions(registration: Resolver<any>, classMetadata: EntryPointMetaData): string[] | undefined {
    const classOrFunction = registration.useClass || registration.useFunction;
    if (!classOrFunction) {
      return;
    }
    const classOrFunctionName = classOrFunction.name;
    const module = this.getModuleFromCache(classOrFunctionName);

    if (classOrFunctionName && module) {
      classMetadata.methods = getClassReturns(module.path, classOrFunctionName);
    }
    return parseParams(classOrFunction);
  }

  private getModuleFromCache(className: string): ContainerRegisteredModuleDescriptor | undefined {
    if (this.moduleCache.has(className)) {
      return this.moduleCache.get(className);
    }

    if (!this.areSharedModulesIndexed.status) {
      this.moduleIndexer.index(this.moduleCache, this.containerRegisteredModuleDescriptors);
      this.areSharedModulesIndexed.status = true;
      return this.moduleCache.get(className);
    }

    return undefined;
  }
}
