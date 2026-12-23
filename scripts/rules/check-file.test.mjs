import { describe, expect, it } from "vitest";
import { checkFile } from "./check-file.mjs";

const two = "export function a() {}\nexport const b = () => 1;";

describe("checkFile", () => {
  it("allows one function with inline callbacks", () => {
    expect(checkFile("a.ts", "export function a() { return [1].map((n) => n); }")).toEqual([]);
  });

  it("rejects a second function, including a nested one", () => {
    expect(checkFile("a.ts", two)).toHaveLength(1);
    expect(checkFile("a.ts", "function a() { const b = () => 1; return b; }")).toHaveLength(1);
  });

  it("allows several exports in a Next.js route file, but no private helper", () => {
    expect(checkFile("apps/web/app/x/route.ts", two)).toEqual([]);
    expect(
      checkFile("apps/web/app/x/page.tsx", "function h() {}\nexport default function P() {}"),
    ).toHaveLength(1);
    expect(checkFile("apps/web/lib/page.ts", two)).toHaveLength(1);
  });

  it("allows types only in .types.ts files", () => {
    for (const text of ["type A = string;", "interface A {}", "let a: { b: string };"]) {
      expect(checkFile("a.ts", text)).toHaveLength(1);
      expect(checkFile("a.types.ts", text)).toEqual([]);
    }
  });
});
