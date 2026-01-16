export class ConstructorExtractor {
  private source: string;
  private cursor: number = 0;
  private parenthesesDepth: number = 0;
  private activeStringDelimiter: string | null = null;
  private parameterStartIndex: number = 0;

  constructor(source: string) {
    this.source = source;
  }

  public extract(): string {
    if (!this.locateConstructorStart()) {
      return '';
    }

    this.prepareForScanning();

    return this.scanForClosingParenthesis();
  }

  private locateConstructorStart(): boolean {
    const match = this.source.match(/constructor\s*\(/);
    if (!match) return false;

    this.cursor = (match.index || 0) + match[0].length;
    return true;
  }

  private prepareForScanning(): void {
    this.parenthesesDepth = 1;
    this.parameterStartIndex = this.cursor;
  }

  private scanForClosingParenthesis(): string {
    while (this.isNotAtEnd()) {
      const char = this.currentChar();

      if (this.isScanningString()) {
        this.advanceThoughString(char);
      } else {
        this.processStructureToken(char);
      }

      if (this.isBlockClosed()) {
        return this.getCurrentSelection();
      }

      this.advanceCursor();
    }

    return '';
  }

  private isScanningString(): boolean {
    return this.activeStringDelimiter !== null;
  }

  private advanceThoughString(char: string): void {
    if (char === this.activeStringDelimiter && !this.isPreviousCharEscape()) {
      this.activeStringDelimiter = null;
    }
  }

  private processStructureToken(char: string): void {
    if (this.isQuote(char)) {
      this.activeStringDelimiter = char;
    } else if (char === '(') {
      this.parenthesesDepth++;
    } else if (char === ')') {
      this.parenthesesDepth--;
    }
  }

  private isQuote(char: string): boolean {
    return char === "'" || char === '"' || char === '`';
  }

  private isPreviousCharEscape(): boolean {
    return this.cursor > 0 && this.source[this.cursor - 1] === '\\';
  }

  private isBlockClosed(): boolean {
    return this.parenthesesDepth === 0;
  }

  private getCurrentSelection(): string {
    return this.source.substring(this.parameterStartIndex, this.cursor);
  }

  private isNotAtEnd(): boolean {
    return this.cursor < this.source.length;
  }

  private currentChar(): string {
    return this.source[this.cursor];
  }

  private advanceCursor(): void {
    this.cursor++;
  }
}

export function extractConstructorParams(str: string): string {
  return new ConstructorExtractor(str).extract();
}
