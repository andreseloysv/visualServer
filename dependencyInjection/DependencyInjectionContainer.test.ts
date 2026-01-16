import { mocked } from 'jest-mock';
import { DependencyInjectionContainer } from './DependencyInjectionContainer';
import { MobClientApi } from '@shared/classes/MobClientApi';
import { asValue, listModules } from 'awilix';

jest.mock('awilix', () => ({
  ...jest.requireActual('awilix'),
  listModules: jest.fn(),
}));
import { FunctionReturning } from '@shared/dependencyInjection/DependencyInjectionTypes';

class TestClass {
  testMethod() {
    return 'Hello, World!';
  }
}

describe('DependencyInjectionContainer', () => {
  let target: DependencyInjectionContainer;
  let testFunction: jest.Mock<ReturnType<FunctionReturning<string>>>;

  beforeEach(() => {
    target = new DependencyInjectionContainer();
    jest.spyOn(target['awilixContainer'], 'createScope');
    testFunction = jest.fn(() => 'Test Function');
  });

  it('should register and resolve a value', () => {
    target.register({ myValue: DependencyInjectionContainer.asValue(42) });
    const resolvedValue = target.resolve<number>('myValue');
    expect(resolvedValue).toBe(42);
  });

  it('should register and resolve a class', () => {
    target.register({ testClass: DependencyInjectionContainer.asClass(TestClass) });
    const resolvedValue = target.resolveClass<TestClass>(TestClass);
    expect(resolvedValue.testMethod()).toBe('Hello, World!');
  });

  it('should register and resolve a function and check if it was called', () => {
    target.register({
      myFunction: DependencyInjectionContainer.asFunction(testFunction),
    });
    const resolvedFunction = target.resolve<FunctionReturning<string>>('myFunction');

    expect(testFunction).toHaveBeenCalledTimes(1);
    expect(testFunction).toHaveBeenCalledWith();
    expect(resolvedFunction).toBe('Test Function');
  });

  it('should register and resolve a class with registration name as string', () => {
    target.register({ myClass: DependencyInjectionContainer.asClass(TestClass) });
    const resolvedClass = target.resolve<TestClass>('myClass');
    expect(resolvedClass.testMethod()).toBe('Hello, World!');
  });

  it('scopePerRequest should create a scoped container and assign it to ctx.state.container', async () => {
    const registerFunction = { register: jest.fn() };
    target['awilixContainer'] = { createScope: jest.fn().mockReturnValue(registerFunction) } as any;

    const middleware = target.scopePerRequest();
    const ctx: any = { state: { container: undefined } };

    await middleware(ctx, async () => Promise.resolve());

    expect(target['awilixContainer'].createScope).toHaveBeenCalledTimes(1);
    expect(ctx.state.container.awilixContainer).toEqual(registerFunction);
  });

  describe('registerParameterFromController', () => {
    const parameterA = 'A';
    const parameterB = 'B';

    class MockController extends MobClientApi {
      constructor(readonly mockUseCase: MockUseCase) {
        super();
      }
    }

    class MockUseCase {
      constructor(readonly injectedParameter: string) {}
    }

    beforeEach(() => {
      target = new DependencyInjectionContainer();
      target.register({
        mockController: DependencyInjectionContainer.asClass(MockController),
        mockUseCase: DependencyInjectionContainer.asClass(MockUseCase),
        injectedParameter: asValue(parameterA),
      });
    });

    it('should update the value of the injectedParameter dependency', () => {
      const mockController = target.resolve<MockController>('mockController');

      expect(mockController.mockUseCase.injectedParameter).toEqual(parameterA);

      target.registerParameterFromController(mockController, {
        injectedParameter: asValue(parameterB),
      });

      expect(mockController.mockUseCase.injectedParameter).toEqual(parameterB);
    });
  });

  it('should call listModules with specific glob patterns', () => {
    const listModulesMock = mocked(listModules);
    listModulesMock.mockReturnValue([]);

    target.listModules();

    expect(listModulesMock).toHaveBeenCalledWith([
      'services/**/*.ts',
      'mapper/**/*.ts',
      'generated/**/*.ts',
      'shared/**/*.ts',
      '!**/*.d.ts',
      '!**/*.test.ts',
      '!**/*.spec.ts',
    ]);
  });

  it('registrations() should return registrations from the awilix container', () => {
    target.register({ myValue: DependencyInjectionContainer.asValue(42) });

    const registrations = target.registrations();

    expect(registrations).toHaveProperty('myValue');
  });
});
