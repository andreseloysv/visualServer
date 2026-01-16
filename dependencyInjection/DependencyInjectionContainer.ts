import {asClass, asFunction, asValue, AwilixContainer, createContainer, InjectionMode, listModules} from 'awilix';
import {BuildResolverOptions} from 'awilix/lib/resolvers';
import {
    ClassOrFunctionReturning, Constructor,
    ContainerRegisteredModuleDescriptor, FunctionReturning,
    NameAndRegistrationPair, RegistrationHash, Resolver
} from "./DependencyInjectionTypes";
import {decapitalizeAcronymPrefix} from "../koa/decapitalizeAcronymPrefix";

export class DependencyInjectionContainer<T extends object = any> {
    private awilixContainer: AwilixContainer<T>;

    constructor() {
        this.awilixContainer = createContainer({injectionMode: InjectionMode.CLASSIC});
    }

    /**
     * Registers dependencies within the container using a dictionary of name and registration pairs.
     * @param nameAndRegistrationPair A dictionary where keys are names and values are dependencies to register.
     * @returns The instance of DependencyInjectionContainer to allow method chaining.
     */
    register<T>(nameAndRegistrationPair: NameAndRegistrationPair<T>): DependencyInjectionContainer {
        this.awilixContainer.register(nameAndRegistrationPair as any);
        return this;
    }

    clearContainerCache(): void {
        this.awilixContainer.cache.clear();
    }

    /**
     * Resolves a dependency by its registration name.
     * @param name The name of the dependency to resolve.
     * @returns An instance of type T that has been resolved from the container.
     */
    resolve<T>(name: string | symbol): T {
        return this.awilixContainer.resolve<T>(name);
    }

    /**
     * Resolves a dependency of type class by its registration name.
     * @param classDependency The class of the dependency to resolve.
     * @returns An instance of type T that has been resolved from the container.
     */
    resolveClass<T>(classDependency: unknown | any): T {
        const className = decapitalizeAcronymPrefix(classDependency.name);
        return this.awilixContainer.resolve<T>(className);
    }

    /**
     * This method:
     * 1- registers the provided dependencies from a given MobClientApi controller instance
     * 2- updates existing object-type dependencies in the controller to reflect the current state of the container
     * @param controller A MobClientApi controller whose dependencies are to be registered and updated.
     * @param nameAndRegistrationPair A dictionary of dependencies keyed by their names. These are the new or existing dependencies that need registration or update.
     */
    registerParameterFromController<T>(controller: any, nameAndRegistrationPair: NameAndRegistrationPair<T>): void {
        this.register<T>(nameAndRegistrationPair);

        Object.keys(controller)
            .filter((constructorDependency) => typeof (controller as any)[constructorDependency] === 'object')
            .forEach((constructorDependency) => {
                this.updateControllerPropertyWithCurrentInstanceOfDependency(controller, constructorDependency);
            });
    }

    private updateControllerPropertyWithCurrentInstanceOfDependency(controller: any, constructorDependency: string) {
        (controller as any)[constructorDependency] = this.resolve(constructorDependency);
    }

    /**
     * Constructs an instance of the specified class or resolves using a function.
     * @param targetOrResolver The class or resolver function to instantiate or use.
     * @param opts Optional configuration options for building the resolver.
     * @returns An instance of type T created or resolved by the container.
     */
    build<T>(targetOrResolver: ClassOrFunctionReturning<T> | Resolver<T>, opts?: BuildResolverOptions<T>): T {
        return this.awilixContainer.build<T>(targetOrResolver as ClassOrFunctionReturning, opts);
    }

    /**
     * Creates a scoped container per HTTP request to manage dependencies uniquely per request.
     * @returns A Koa middleware function that sets up a scoped container per request.
     */
    scopePerRequest(): (ctx: any, next: any) => Promise<any> {
        // @ts-ignore
        return async (ctx, next) => {
            const scopedContainer = this.createScopeContainer();
            ctx.state.container = scopedContainer;
            scopedContainer.register({ctx: DependencyInjectionContainer.asValue(ctx)});
            // @ts-ignore
            await asyncLocalStorage.run({requestScopedContainer: scopedContainer}, async () => {
                await next();
            });
        };
    }

    listModules(): ContainerRegisteredModuleDescriptor[] {
        return listModules([
            'services/**/*.ts',
            'mapper/**/*.ts',
            'generated/**/*.ts',
            'shared/**/*.ts',
            '!**/*.d.ts',
            '!**/*.test.ts',
            '!**/*.spec.ts',
        ]);
    }

    registrations(): RegistrationHash {
        return this.awilixContainer.registrations as any as RegistrationHash;
    }

    private createScopeContainer(): DependencyInjectionContainer {
        const dependencyInjectionContainer = new DependencyInjectionContainer();
        dependencyInjectionContainer.awilixContainer = this.awilixContainer.createScope();
        dependencyInjectionContainer.register({requestScopedContainer: DependencyInjectionContainer.asValue(dependencyInjectionContainer)});
        return dependencyInjectionContainer;
    }

    /**
     * Wraps a value so it can be injected as a dependency.
     * @param value The value to wrap for dependency injection.
     * @returns The wrapped value as an injectable dependency.
     */
    static asValue<T>(value: T): any {
        return asValue<T>(value);
    }

    /**
     * Wraps a function so it can be injected as a dependency.
     * @param fn The function to wrap for dependency injection.
     * @param opts Optional configuration options for the function.
     * @returns The wrapped function as an injectable dependency.
     */
    static asFunction<T>(fn: FunctionReturning<T>, opts?: unknown): any {
        const resolver = asFunction<T>(fn, opts as BuildResolverOptions<T>);
        (resolver as any).useFunction = fn;
        return resolver;
    }

    /**
     * Wraps a class so it can be injected as a dependency.
     * @param Type The class to wrap for dependency injection.
     * @param opts Optional configuration options for the class.
     * @returns The class wrapped as an injectable dependency.
     */
    static asClass<T = object>(Type: Constructor<T>, opts?: unknown): any {
        const resolver = asClass(Type, opts as BuildResolverOptions<T>);
        (resolver as any).useClass = Type;
        return resolver;
    }
}
