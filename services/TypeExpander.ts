import { PropertyNode, TypeNode } from '@shared/visualServer';
import { ClassDeclaration, InterfaceDeclaration, Node, SymbolFlags, SyntaxKind, Type } from 'ts-morph';

export class TypeExpander {
  private readonly MAX_RECURSION_DEPTH = 10;

  public expand(type: Type, depth: number = 0): TypeNode {
    if (depth > this.MAX_RECURSION_DEPTH) {
      return this.createPrimitive(type.getText());
    }

    if (type.isEnum()) return this.handleEnum(type);
    if (type.isUnion()) return this.handleUnion(type, depth);
    if (this.isPromise(type)) return this.handlePromise(type, depth);
    if (type.isArray()) return this.handleArray(type, depth);
    if (type.isObject() && !type.isTuple()) return this.handleObject(type, depth);

    return this.handleDefault(type);
  }

  private createPrimitive(type: string): TypeNode {
    return { kind: 'primitive', type };
  }

  private handleEnum(type: Type): TypeNode {
    const symbol = type.getSymbol() || type.getAliasSymbol();
    if (!symbol) return this.createPrimitive(type.getText());

    const declarations = symbol.getDeclarations();
    const enumDeclarationNode = declarations.find((d) => d.getKind() === SyntaxKind.EnumDeclaration);
    if (!enumDeclarationNode) return this.createPrimitive(type.getText());

    const enumDeclaration = enumDeclarationNode.asKind(SyntaxKind.EnumDeclaration);
    const enumMembers = enumDeclaration?.getMembers();

    const members: string[] =
      enumMembers?.map((enumMember: any) => {
        const val = enumMember.getValue();
        return typeof val === 'string' ? `'${val}'` : String(val);
      }) || [];

    return {
      kind: 'enum',
      type: symbol.getName(),
      members: members,
    };
  }

  private handleUnion(type: Type, depth: number): TypeNode {
    const unionTypes = type.getUnionTypes();
    const cleanTypes = unionTypes.filter((t) => !t.isUndefined() && !t.isNull());

    if (cleanTypes.length === 1) {
      return this.expand(cleanTypes[0], depth);
    } else if (cleanTypes.length > 1) {
      return {
        kind: 'union',
        types: cleanTypes.map((t) => this.expand(t, depth)),
      };
    }
    return this.createPrimitive(type.getText());
  }

  private isPromise(type: Type): boolean {
    const symbol = type.getSymbol();
    return symbol?.getName() === 'Promise';
  }

  private handlePromise(type: Type, depth: number): TypeNode {
    const typeArgs = type.getTypeArguments();
    if (typeArgs.length > 0) {
      return {
        kind: 'promise',
        type: this.expand(typeArgs[0], depth),
      };
    }
    return this.createPrimitive(type.getText());
  }

  private handleArray(type: Type, depth: number): TypeNode {
    const elemType = type.getArrayElementType();
    if (elemType) {
      return {
        kind: 'array',
        elementType: this.expand(elemType, depth),
      };
    }
    return this.createPrimitive(type.getText());
  }

  private handleObject(type: Type, depth: number): TypeNode {
    const symbol = type.getSymbol() || type.getAliasSymbol();
    if (symbol && symbol.getName() === 'IDateTime') {
      return this.createPrimitive('IDateTime');
    }

    const properties = type.getProperties();

    if (properties.length === 0) {
      return this.handleEmptyObject(type, depth);
    }

    const propNodes: PropertyNode[] = properties.map((prop) => {
      const name = prop.getName();
      const isOptional = prop.hasFlags(SymbolFlags.Optional) || prop.isOptional();
      const valDec = prop.getValueDeclaration() ?? prop.getDeclarations()[0];

      let propType: TypeNode = { kind: 'primitive', type: 'any' };
      if (valDec) {
        propType = this.expand(valDec.getType(), depth + 1);
      } else {
        const t = prop.getTypeAtLocation(prop.getDeclarations()[0]);
        propType = this.expand(t, depth + 1);
      }

      return {
        name,
        type: propType,
        optional: isOptional,
      };
    });

    let typeName = 'Object';
    if (symbol) typeName = symbol.getName();

    return {
      kind: 'object',
      type: typeName,
      properties: propNodes,
    };
  }

  private handleEmptyObject(type: Type, depth: number): TypeNode {
    const symbol = type.getSymbol() || type.getAliasSymbol();
    if (symbol) {
      const declarations = symbol.getDeclarations();
      for (const dec of declarations) {
        if (Node.isClassDeclaration(dec) || Node.isInterfaceDeclaration(dec)) {
          return this.expandTypeFromDeclaration(dec, depth);
        }
      }
    }
    return this.createPrimitive(type.getText());
  }

  private expandTypeFromDeclaration(dec: ClassDeclaration | InterfaceDeclaration, depth: number): TypeNode {
    const props = dec.getProperties();
    const propNodes: PropertyNode[] = props.map((prop) => {
      const name = prop.getName();
      const isOptional = prop.hasQuestionToken();
      const typeParams = prop.getType();

      return {
        name,
        type: this.expand(typeParams, depth + 1),
        optional: isOptional,
      };
    });

    return {
      kind: 'object',
      type: dec.getName() || 'Anonymous',
      properties: propNodes,
    };
  }

  private handleDefault(type: Type): TypeNode {
    const text = type.getText();
    if (text.includes('IDateTime')) return this.createPrimitive('IDateTime');
    return this.createPrimitive(text);
  }
}
