import { describe, expect, it } from "vitest";
import { TODO_TEXT_CLASS } from "./todoText";

describe("todo text layout", () => {
  it("wraps long task text instead of truncating it", () => {
    expect(TODO_TEXT_CLASS).toContain("whitespace-normal");
    expect(TODO_TEXT_CLASS).toContain("break-words");
    expect(TODO_TEXT_CLASS).not.toContain("truncate");
  });
});
