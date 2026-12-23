import ts from "typescript";

export function isExported(node) {
  if (ts.isExportAssignment(node)) return true;
  const statement = ts.isVariableDeclaration(node) ? node.parent.parent : node;
  return Boolean(ts.getCombinedModifierFlags(statement) & ts.ModifierFlags.Export);
}
