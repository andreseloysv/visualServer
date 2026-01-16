import {
  asyncLocalStorage,
  resolveClassAsyncLocalStorage,
  resolveValueAsyncLocalStorage,
} from '@shared/AsyncLocalStorage/AsyncLocalStorage';
import { DependencyInjectionContainer } from '@shared/dependencyInjection/DependencyInjectionContainer';
import { asPartialMock } from '@shared/stub-utilities.factory';

describe('resolveClassAsyncLocalStorage', () => {
  const resolveClassMock = jest.fn();
  const mockContainer: DependencyInjectionContainer = asPartialMock<DependencyInjectionContainer>({
    resolveClass: resolveClassMock,
  });

  class FakeClass {}

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should resolve class from async local storage container', () => {
    const mockStore = { requestScopedContainer: mockContainer };
    asyncLocalStorage.enterWith(mockStore);

    resolveClassMock.mockReturnValue('resolved-instance');

    const result = resolveClassAsyncLocalStorage(FakeClass);

    expect(resolveClassMock).toHaveBeenCalledWith(FakeClass);
    expect(result).toBe('resolved-instance');
  });

  it('should throw error if requestScopedContainer is missing', () => {
    asyncLocalStorage.enterWith({} as any);

    expect(() => resolveClassAsyncLocalStorage(FakeClass)).toThrow(
      'ERROR with code UNBEKANNT at domain MOB - store?.requestScopedContainer is undefined',
    );
  });

  it('should throw error if store is null', () => {
    const getStoreSpy = jest.spyOn(asyncLocalStorage, 'getStore').mockReturnValue(undefined);

    expect(() => resolveClassAsyncLocalStorage(FakeClass)).toThrow(
      'ERROR with code UNBEKANNT at domain MOB - store?.requestScopedContainer is undefined',
    );

    getStoreSpy.mockRestore();
  });
});

describe('resolveValueAsyncLocalStorage', () => {
  const resolveMock = jest.fn();
  const mockContainer: DependencyInjectionContainer = asPartialMock<DependencyInjectionContainer>({
    resolve: resolveMock,
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should resolve value from async local storage container', () => {
    const mockStore = { requestScopedContainer: mockContainer };
    asyncLocalStorage.enterWith(mockStore);

    resolveMock.mockReturnValue('container-value');

    const result = resolveValueAsyncLocalStorage<string>('wertName');

    expect(resolveMock).toHaveBeenCalledWith('wertName');
    expect(result).toBe('container-value');
  });

  it('should throw error if requestScopedContainer is missing', () => {
    asyncLocalStorage.enterWith({} as any);

    expect(() => resolveValueAsyncLocalStorage('wertName')).toThrow(
      'ERROR with code UNBEKANNT at domain MOB - store?.requestScopedContainer is undefined',
    );
  });

  it('should throw error if store is null', () => {
    const getStoreSpy = jest.spyOn(asyncLocalStorage, 'getStore').mockReturnValue(undefined);

    expect(() => resolveValueAsyncLocalStorage('wertName')).toThrow(
      'ERROR with code UNBEKANNT at domain MOB - store?.requestScopedContainer is undefined',
    );

    getStoreSpy.mockRestore();
  });
});
