import ts from "typescript";
import { findNodes } from "./find-nodes.mjs";
import { isExported } from "./is-exported.mjs";
import { isNamedFunction } from "./is-named-function.mjs";
import { isTypeDeclaration } from "./is-type-declaration.mjs";

// Next.js route files may export several things (component, metadata, handlers).
const ROUTE_FILE =
  /(^|\/)app\/(.*\/)?(page|layout|route|template|default|loading|error|global-error|not-found)\.(tsx?|jsx?)$/;
const TYPES_FILE = /\.types\.ts$/;

/** Returns the rule violations in one source file. */
export function checkFile(path, text) {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const violations = [];

  // A function written inside another function is part of it.
  const functions = findNodes(source, isNamedFunction).filter(
    (node) => !ts.findAncestor(node.parent, ts.isFunctionLike),
  );
  const allowed = ROUTE_FILE.test(path) && functions.every(isExported);
  if (functions.length > 1 && !allowed)
    violations.push(`${path}: ${functions.length} functions, one is allowed`);

  if (!TYPES_FILE.test(path) && findNodes(source, isTypeDeclaration).length > 0)
    violations.push(`${path}: declares a type, move it to a .types.ts file`);

  return violations;
}
