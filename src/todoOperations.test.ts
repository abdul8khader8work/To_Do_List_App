import { describe, expect, it } from "vitest";
import { moveTodoBefore, reorderVisibleTodos } from "./todoOperations";

const todos = [
  { id: "a", text: "First" },
  { id: "b", text: "Second" },
  { id: "c", text: "Third" },
];

describe("moveTodoBefore", () => {
  it("moves an item before the target in either direction", () => {
    expect(moveTodoBefore(todos, "a", "c").map(({ id }) => id)).toEqual([
      "b",
      "a",
      "c",
    ]);
    expect(moveTodoBefore(todos, "c", "a").map(({ id }) => id)).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  it("leaves the list unchanged when either item is missing", () => {
    expect(moveTodoBefore(todos, "missing", "a")).toBe(todos);
    expect(moveTodoBefore(todos, "a", "missing")).toBe(todos);
  });
});

describe("reorderVisibleTodos", () => {
  it("reorders visible items while preserving hidden item positions", () => {
    const todosWithHidden = [
      { id: "a", text: "First" },
      { id: "hidden", text: "Hidden" },
      { id: "b", text: "Second" },
      { id: "c", text: "Third" },
    ];

    expect(
      reorderVisibleTodos(todosWithHidden, ["a", "b", "c"], "a", "c").map(
        ({ id }) => id,
      ),
    ).toEqual(["b", "hidden", "a", "c"]);
  });

  it("leaves the list unchanged when the visible IDs are stale", () => {
    expect(reorderVisibleTodos(todos, ["a", "missing"], "a", "missing")).toBe(
      todos,
    );
  });
});
