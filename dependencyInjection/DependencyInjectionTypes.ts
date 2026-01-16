import {DependencyInjectionContainer} from "./DependencyInjectionContainer";

type LifetimeType = 'TRANSIENT' | 'SCOPED';

interface ResolverOptions<T> {
  name?: string;
  lifetime?: LifetimeType;
  register?: (...args: any[]) => Resolver<T>;
  isLeakSafe?: boolean;
}

export interface Resolver<T> extends ResolverOptions<T> {
  resolve<U extends object>(container: DependencyInjectionContainer<U>): T;
  injector?: (container: DependencyInjectionContainer) => any;
  injectors?: string[];
  useClass?: Constructor<T>;
  useFunction?: FunctionReturning<T>;
  lifetime?: LifetimeType;
}

export type NameAndRegistrationPair<T> = {
  [U in keyof T]?: any;
};

export type Constructor<T> = {
  new (...args: any[]): T;
};
export declare type ClassOrFunctionReturning<T = any> = FunctionReturning<T> | Constructor<T>;
export type FunctionReturning<T> = (...args: Array<any>) => T;
export interface ContainerRegisteredModuleDescriptor {
  name: string;
  path: string;
  opts: any;
}
export type RegistrationHash = Record<string | symbol | number, Resolver<any>>;
