import ts from "typescript";

// Inline callbacks have no name of their own, so they do not count.
export function isNamedFunction(node) {
  if (ts.isFunctionDeclaration(node)) return Boolean(node.body);
  if (ts.isMethodDeclaration(node)) return ts.isClassLike(node.parent);
  if (ts.isExportAssignment(node)) return ts.isFunctionLike(node.expression);
  return (
    ts.isVariableDeclaration(node) &&
    Boolean(node.initializer) &&
    ts.isFunctionLike(node.initializer)
  );
}
