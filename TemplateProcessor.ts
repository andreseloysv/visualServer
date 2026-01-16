export class TemplateProcessor {
  public injectServiceData(html: string, key: string, data: string): string {
    const regex = new RegExp(`let ${key}_DATA = \\[\\]; // {{ ${key}_GRAPH_DATA }}`, 'g');
    const replacement = `let ${key}_DATA = ${data}; // {{ ${key}_GRAPH_DATA }}`;
    return html.replace(regex, () => replacement);
  }

  public injectGlobalDefinitions(html: string, data: string): string {
    const regex = /(?:let|const) GLOBAL_DEFINITIONS = \{\};(?: \/\/ \{\{ GLOBAL_DEFINITIONS_DATA \}\})?/;
    return html.replace(regex, `let GLOBAL_DEFINITIONS = ${data}; // {{ GLOBAL_DEFINITIONS_DATA }}`);
  }
}
