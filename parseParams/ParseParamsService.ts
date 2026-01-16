import { extractConstructorParams } from '../extractConstructorParams';
import { Constructor } from 'awilix';
import { CommentRemover } from './CommentRemover';
import { ParamsSplitter } from './ParamsSplitter';
import { ParamCleaner } from './ParamCleaner';
import { DestructuredParamParser } from './DestructuredParamParser';

type GenericFunction = (...args: any[]) => any;

export class ParseParamsService {
  constructor(
    private commentRemover: CommentRemover = new CommentRemover(),
    private paramsSplitter: ParamsSplitter = new ParamsSplitter(),
    private paramCleaner: ParamCleaner = new ParamCleaner(),
    private destructuredParser: DestructuredParamParser = new DestructuredParamParser(),
  ) {}

  public parse(func: GenericFunction | Constructor<any>): string[] {
    const fnStr = func.toString();
    const cleanStr = this.commentRemover.remove(fnStr);

    let paramsString = '';

    if (cleanStr.trim().startsWith('class')) {
      paramsString = extractConstructorParams(cleanStr);
    } else {
      const argsMatch = cleanStr.match(/^[^(]*\(([^)]*)\)/);
      if (!argsMatch) return [];
      paramsString = argsMatch[1];
    }

    const rawParams = this.paramsSplitter.split(paramsString);

    if (rawParams.length === 0) return [];

    const cleanedParams = rawParams.map((p) => this.paramCleaner.clean(p));

    if (cleanedParams.length === 1 && cleanedParams[0].startsWith('{') && cleanedParams[0].endsWith('}')) {
      return this.destructuredParser.parse(cleanedParams[0]);
    }

    return cleanedParams.filter((p) => p.length > 0);
  }
}
