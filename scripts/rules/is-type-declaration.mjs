import ts from "typescript";

export function isTypeDeclaration(node) {
  return (
    ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isTypeLiteralNode(node)
  );
}
