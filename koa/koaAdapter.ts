import {decapitalizeAcronymPrefix} from "./decapitalizeAcronymPrefix";
import {visualServer} from "../index";
import {DependencyInjectionContainer} from "../dependencyInjection/DependencyInjectionContainer";

type EntrypointApi = any;

export function registerEntryPoints(container: DependencyInjectionContainer, containerName: string, moduleApis: EntrypointApi[]): void {
    container.register({containerName: DependencyInjectionContainer.asValue(containerName)});
    moduleApis.forEach((module: any) => {
        const className = decapitalizeAcronymPrefix(module.name);
        const version: string = module.operationDefinitons[0].produces;
        visualServer.registerEntryPoint(module, {name: className, containerName, version});
    });
}
