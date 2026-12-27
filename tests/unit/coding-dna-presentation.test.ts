import { describe, expect, it } from "vitest";
import { codingDnaValue } from "@/shared/coding-dna-presentation";

describe("Coding DNA presentation", () => {
  it("preserves observed values, including zero", () => {
    const dimensions = [{ id: "consistency", value: .42 }, { id: "repository-focus", value: 0 }];
    expect(codingDnaValue(dimensions, "consistency")).toBe(.42);
    expect(codingDnaValue(dimensions, "repository-focus")).toBe(0);
  });
  it("keeps missing and invalid values unavailable", () => {
    for (const value of [null, undefined, NaN, Infinity, -1, 2, "0.5"]) {
      expect(codingDnaValue([{ id: "consistency", value }], "consistency")).toBeNull();
    }
    expect(codingDnaValue(null, "consistency")).toBeNull();
    expect(codingDnaValue([null], "consistency")).toBeNull();
  });
});
