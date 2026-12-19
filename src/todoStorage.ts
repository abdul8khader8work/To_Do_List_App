export type Priority = "low" | "medium" | "high";

export interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  priority: Priority;
  dueDate: string | null;
  category: string;
  order: number;
}

export const TODO_STORAGE_KEY = "todos-v2";
export const MAX_TODO_TEXT_LENGTH = 500;

export type TodoStorageRead =
  | { status: "ready"; todos: Todo[] }
  | { status: "invalid"; reason: "json" | "schema" }
  | { status: "unavailable" };

const isValidDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
};

const isTodo = (value: unknown): value is Todo => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const todo = value as Record<string, unknown>;
  return (
    typeof todo.id === "string" &&
    todo.id.length > 0 &&
    typeof todo.text === "string" &&
    todo.text.trim().length > 0 &&
    todo.text.length <= MAX_TODO_TEXT_LENGTH &&
    typeof todo.completed === "boolean" &&
    typeof todo.createdAt === "number" &&
    Number.isFinite(todo.createdAt) &&
    (todo.priority === "low" ||
      todo.priority === "medium" ||
      todo.priority === "high") &&
    (todo.dueDate === null ||
      (typeof todo.dueDate === "string" && isValidDate(todo.dueDate))) &&
    typeof todo.category === "string" &&
    todo.category.length > 0 &&
    todo.category.length <= 100 &&
    typeof todo.order === "number" &&
    Number.isFinite(todo.order)
  );
};

export const validateTodos = (value: unknown): value is Todo[] => {
  if (!Array.isArray(value) || !value.every(isTodo)) return false;
  const ids = new Set(value.map((todo) => todo.id));
  return ids.size === value.length;
};

export const parseTodos = (raw: string): Todo[] | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    return validateTodos(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const readStoredTodos = (): TodoStorageRead => {
  let raw: string | null;
  try {
    raw = localStorage.getItem(TODO_STORAGE_KEY);
  } catch {
    return { status: "unavailable" };
  }

  if (raw === null) return { status: "ready", todos: [] };

  try {
    const parsed: unknown = JSON.parse(raw);
    return validateTodos(parsed)
      ? { status: "ready", todos: parsed }
      : { status: "invalid", reason: "schema" };
  } catch {
    return { status: "invalid", reason: "json" };
  }
};

export const writeStoredTodos = (todos: Todo[]): void => {
  localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(todos));
};

export const clearStoredTodos = (): void => {
  localStorage.removeItem(TODO_STORAGE_KEY);
};
