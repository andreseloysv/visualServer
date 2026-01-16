import { Constructor } from 'awilix';
import { ParseParamsService } from './parseParams/ParseParamsService';

type GenericFunction = (...args: any[]) => any;

const service = new ParseParamsService();

export function parseParams(func: GenericFunction | Constructor<any>): string[] {
  return service.parse(func);
}
