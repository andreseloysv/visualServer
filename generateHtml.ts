import { DependencyGraphHelper } from '@shared/visualServer/DependencyGraphHelper';
import { GraphNormalizer, GraphTree } from '@shared/visualServer/GraphNormalizer';
import { HtmlGraphInjector } from '@shared/visualServer/HtmlGraphInjector';

export function generateHtml(dependencyGraph: GraphTree[], containerName: string): void {
  try {
    const graphHelper = new DependencyGraphHelper();
    const graphData = graphHelper.load();

    graphHelper.pruneOldServiceData(graphData, containerName);

    const normalizer = new GraphNormalizer(graphData.definitions);
    const normalizedNewGraph = normalizer.normalize(dependencyGraph);

    graphHelper.addTree(graphData, normalizedNewGraph);
    graphHelper.save(graphData);

    const htmlInjector = new HtmlGraphInjector();
    htmlInjector.generate(normalizedNewGraph, containerName, graphData.definitions);
  } catch (error) {
    console.error('Error generating HTML graph:', error);
  }
}
