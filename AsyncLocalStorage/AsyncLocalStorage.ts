import {AsyncLocalStorage} from 'async_hooks';
import {LocalStorageValidationError} from "./LocalStorageValidationError";
import {AsyncLocalStorageContainer} from "./types/AsyncLocalStorageContainer.type";

export const asyncLocalStorage = new AsyncLocalStorage<AsyncLocalStorageContainer>();

export function resolveClassAsyncLocalStorage<T>(classDependency: unknown | any): T {
    const store = asyncLocalStorage.getStore();
    if (store?.requestScopedContainer === undefined) {
        throw new LocalStorageValidationError('store?.requestScopedContainer');
    }
    const requestScopedContainer = store?.requestScopedContainer;
    return requestScopedContainer.resolveClass<T>(classDependency);
}

export function resolveValueAsyncLocalStorage<T>(valueName: string): T {
    const store = asyncLocalStorage.getStore();
    if (store?.requestScopedContainer === undefined) {
        throw new LocalStorageValidationError('store?.requestScopedContainer');
    }
    const requestScopedContainer = store?.requestScopedContainer;
    return requestScopedContainer.resolve<T>(valueName);
}
