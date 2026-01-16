import { DependencyInjectionContainer } from '@shared/dependencyInjection/DependencyInjectionContainer';
import { asPartialMock } from '@shared/stub-utilities.factory';
import { ModuleCatalog } from '@omniweb/talo-logging';

export const DefaultDependencies = {
  taloLogger: DependencyInjectionContainer.asValue(asPartialMock()),
  accessTokenProvider: DependencyInjectionContainer.asValue(asPartialMock()),
  acceptedLanguageProvider: DependencyInjectionContainer.asValue(asPartialMock()),
  orgContextProvider: DependencyInjectionContainer.asValue(asPartialMock()),
  passthroughHeaders: DependencyInjectionContainer.asValue(asPartialMock()),
  xForwardedForHeader: DependencyInjectionContainer.asValue(asPartialMock()),
  requiredServiceCatalog: DependencyInjectionContainer.asValue(asPartialMock()),
  httpAgents: DependencyInjectionContainer.asValue(asPartialMock()),
  httpClient: DependencyInjectionContainer.asValue(asPartialMock()),
  retryDataProvider: DependencyInjectionContainer.asValue(asPartialMock()),
  xCorrelationId: DependencyInjectionContainer.asValue(asPartialMock()),

  moduleCatalog: DependencyInjectionContainer.asValue(
    asPartialMock<ModuleCatalog>({
      signalInvalidState: jest.fn(),
    }),
  ),
  tokenPayloadService: DependencyInjectionContainer.asValue(asPartialMock()),
};
