import { Method } from '@shared/visualServer/index';
import { AstService } from '@shared/visualServer/services/AstService';
import { TypeExpander } from '@shared/visualServer/services/TypeExpander';

export class ClassIntrospector {
  constructor(
    private astService: AstService,
    private typeExpander: TypeExpander,
  ) {}

  public getReturns(filePath: string, className: string): Method[] {
    const sourceFile = this.astService.getSourceFile(filePath);
    const classDec = sourceFile.getClass(className);

    if (!classDec) {
      throw new Error(`Class ${className} not found in ${filePath}`);
    }

    const results: Method[] = [];

    for (const method of classDec.getMethods()) {
      const methodName = method.getName();
      const definition = this.getMethodSignature(method);

      const returnType = method.getReturnType();
      const returnStructure = this.typeExpander.expand(returnType);

      results.push({
        name: methodName,
        definition: definition,
        returnStructure: returnStructure,
      });
    }

    return results;
  }

  private getMethodSignature(method: any): string {
    const params = method
      .getParameters()
      .map((p: any) => p.getText())
      .join(', ');
    const returnTypeNode = method.getReturnTypeNode();
    const returnTypeString = returnTypeNode ? returnTypeNode.getText() : method.getReturnType().getText();

    return `(${params}): ${returnTypeString}`;
  }
}
