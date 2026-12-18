import { describe, expect, it } from "vitest";
import { compactTabPlacement } from "../compactWorkbench";

describe("compact workbench tab placement", () => {
  it.each(["left", "right", "top", "bottom"] as const)("uses one horizontal strip on phones without changing the saved %s preference", (saved) => {
    expect(compactTabPlacement(saved, true)).toBe("top");
    expect(compactTabPlacement(saved, false)).toBe(saved);
  });
});
