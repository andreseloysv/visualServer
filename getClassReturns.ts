import { Method } from '@shared/visualServer/index';
import { AstService } from './services/AstService';
import { TypeExpander } from './services/TypeExpander';
import { ClassIntrospector } from './services/ClassIntrospector';

export function getClassReturns(filePath: string, className: string): Method[] {
  const astService = AstService.getInstance();
  const typeExpander = new TypeExpander();
  const introspector = new ClassIntrospector(astService, typeExpander);

  return introspector.getReturns(filePath, className);
}
