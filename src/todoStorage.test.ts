import { afterEach, describe, expect, it, vi } from "vitest";
import {
  parseTodos,
  readStoredTodos,
  validateTodos,
  type Todo,
} from "./todoStorage";

const validTodo: Todo = {
  id: "task-1",
  text: "Finish report",
  completed: false,
  createdAt: 1_700_000_000_000,
  priority: "high",
  dueDate: "2026-12-19",
  category: "Work",
  order: 0,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("validateTodos", () => {
  it("accepts a valid todo list", () => {
    expect(validateTodos([validTodo])).toBe(true);
  });

  it("accepts an empty todo list", () => {
    expect(validateTodos([])).toBe(true);
  });

  it("rejects malformed todo data", () => {
    const invalidValues: unknown[] = [
    [1, 2, 3],
    [{ ...validTodo, priority: "urgent" }],
    [{ ...validTodo, priority: undefined }],
    [{ ...validTodo, text: "x".repeat(501) }],
    [{ ...validTodo, dueDate: "2026-02-30" }],
    [{ ...validTodo, completed: "false" }],
    [{ ...validTodo }, { ...validTodo }],
    ];

    invalidValues.forEach((value) => {
      expect(validateTodos(value)).toBe(false);
    });
  });
});

describe("parseTodos", () => {
  it("parses a valid backup", () => {
    expect(parseTodos(JSON.stringify([validTodo]))).toEqual([validTodo]);
  });

  it("rejects invalid JSON and invalid todo shapes", () => {
    expect(parseTodos("{")).toBeNull();
    expect(parseTodos(JSON.stringify([{ id: "incomplete" }]))).toBeNull();
  });
});

describe("readStoredTodos", () => {
  it("marks malformed saved data invalid without replacing it", () => {
    const raw = JSON.stringify([{ id: "incomplete" }]);
    const getItem = vi.fn(() => raw);
    const setItem = vi.fn();
    vi.stubGlobal("localStorage", { getItem, setItem });

    expect(readStoredTodos()).toEqual({ status: "invalid", reason: "schema" });
    expect(getItem).toHaveBeenCalledOnce();
    expect(setItem).not.toHaveBeenCalled();
  });

  it("reports invalid JSON while leaving the stored value untouched", () => {
    const raw = "{";
    const getItem = vi.fn(() => raw);
    const setItem = vi.fn();
    vi.stubGlobal("localStorage", { getItem, setItem });

    expect(readStoredTodos()).toEqual({ status: "invalid", reason: "json" });
    expect(setItem).not.toHaveBeenCalled();
  });

  it("reports unavailable storage rather than treating it as an empty list", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("Storage is blocked");
      },
    });

    expect(readStoredTodos()).toEqual({ status: "unavailable" });
  });
});
