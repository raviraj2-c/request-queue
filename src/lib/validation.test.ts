import { describe, expect, test } from "vitest";
import { validateNewRequest } from "./validation";

const valid = { title: "Fix login", priority: 1, skill: "api", effortPoints: 3 };

describe("validateNewRequest", () => {
  test("accepts valid input and trims the title", () => {
    expect(validateNewRequest({ ...valid, title: "  Fix login  " })).toEqual({
      ok: true,
      data: valid,
    });
  });

  test.each([
    ["title", "ab"],
    ["title", "   "],
    ["title", "x".repeat(121)],
    ["priority", 4],
    ["priority", "1"],
    ["skill", "design"],
    ["effortPoints", 0],
    ["effortPoints", 2.5],
  ])("rejects %s = %j", (field, value) => {
    const result = validateNewRequest({ ...valid, [field]: value });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.fields)).toEqual([field]);
  });
});