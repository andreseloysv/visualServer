export class DestructuredParamParser {
  public parse(param: string): string[] {
    const trimmed = param.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      return trimmed
        .replace(/[{}]/g, '')
        .split(',')
        .map((s) => s.trim().split(':')[0].trim())
        .filter((s) => s.length > 0);
    }
    return [param];
  }
}
