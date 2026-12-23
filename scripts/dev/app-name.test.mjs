import { describe, expect, it } from "vitest";
import { appName } from "./app-name.mjs";

const main = { gitDir: "/r/.git", commonDir: "/r/.git", root: "/r" };
const worktree = (root) => ({ gitDir: "/r/.git/worktrees/x", commonDir: "/r/.git", root });

describe("appName", () => {
  it("uses the bare name in the main checkout", () => {
    expect(appName(main)).toBe("feast-planner");
  });

  it("prefixes a linked worktree with its folder name", () => {
    expect(appName(worktree("/w/meal-crud"))).toBe("meal-crud.feast-planner");
  });

  it("cleans the folder name into a DNS label", () => {
    expect(appName(worktree("/w/Fix_UI.v2--"))).toBe("fix-ui-v2.feast-planner");
  });

  it("caps the label at 63 characters without a trailing dash", () => {
    const [label] = appName(worktree(`/w/${"a".repeat(62)}-bc`)).split(".");
    expect(label).toBe("a".repeat(62));
  });

  it("fails rather than fall back to the main hostname", () => {
    expect(() => appName(worktree("/w/___"))).toThrow(/folder/);
  });
});
