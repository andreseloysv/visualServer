export class CommentRemover {
  public remove(code: string): string {
    return code.replace(/\/\*[\s\S]*?\*\//g, '');
  }
}
