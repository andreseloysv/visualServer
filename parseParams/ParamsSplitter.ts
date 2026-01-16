export class ParamsSplitter {
  private currentParam = '';
  private nestingDepth = 0;
  private inString: string | null = null;
  private params: string[] = [];

  public split(paramsString: string): string[] {
    this.resetState();

    for (let i = 0; i < paramsString.length; i++) {
      const char = paramsString[i];
      const prevChar = i > 0 ? paramsString[i - 1] : '';
      this.processChar(char, prevChar);
    }

    this.pushCurrentParam();

    return this.params;
  }

  private resetState(): void {
    this.params = [];
    this.currentParam = '';
    this.nestingDepth = 0;
    this.inString = null;
  }

  private processChar(char: string, prevChar: string): void {
    if (this.inString) {
      this.handleStringContent(char, prevChar);
      return;
    }

    if (this.isQuote(char)) {
      this.startString(char);
      return;
    }

    if (this.isStructureChar(char)) {
      this.updateBalance(char);
    }

    if (this.shouldSplit(char)) {
      this.pushCurrentParam();
    } else {
      this.currentParam += char;
    }
  }

  private handleStringContent(char: string, prevChar: string): void {
    if (char === this.inString && prevChar !== '\\') {
      this.inString = null;
    }
    this.currentParam += char;
  }

  private isQuote(char: string): boolean {
    return char === "'" || char === '"' || char === '`';
  }

  private startString(char: string): void {
    this.inString = char;
    this.currentParam += char;
  }

  private isStructureChar(char: string): boolean {
    return ['(', ')', '{', '}', '[', ']'].includes(char);
  }

  private updateBalance(char: string): void {
    if (['(', '{', '['].includes(char)) {
      this.nestingDepth++;
    } else if ([')', '}', ']'].includes(char)) {
      this.nestingDepth--;
    }
  }

  private shouldSplit(char: string): boolean {
    return char === ',' && this.nestingDepth === 0;
  }

  private pushCurrentParam(): void {
    const trimmed = this.currentParam.trim();
    if (trimmed) {
      this.params.push(trimmed);
    }
    this.currentParam = '';
  }
}
