export class ParamCleaner {
  public clean(param: string): string {
    const withoutModifiers = param.replace(/^(public|private|protected|readonly|\s)+/g, '');

    const colonIndex = withoutModifiers.indexOf(':');
    const equalsIndex = withoutModifiers.indexOf('=');

    let end = withoutModifiers.length;
    if (colonIndex !== -1) end = Math.min(end, colonIndex);
    if (equalsIndex !== -1) end = Math.min(end, equalsIndex);

    return withoutModifiers.substring(0, end).trim();
  }
}
