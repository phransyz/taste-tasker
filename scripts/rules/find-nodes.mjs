import ts from "typescript";

export function findNodes(node, matches) {
  const found = matches(node) ? [node] : [];
  ts.forEachChild(node, (child) => {
    found.push(...findNodes(child, matches));
  });
  return found;
}
