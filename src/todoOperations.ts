export function moveTodoBefore<T extends { id: string }>(
  todos: T[],
  draggedId: string,
  targetId: string,
): T[] {
  const sourceIndex = todos.findIndex((todo) => todo.id === draggedId);
  const targetIndex = todos.findIndex((todo) => todo.id === targetId);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) {
    return todos;
  }

  const reordered = [...todos];
  const [dragged] = reordered.splice(sourceIndex, 1);
  const insertionIndex = sourceIndex < targetIndex ? targetIndex - 1 : targetIndex;
  reordered.splice(insertionIndex, 0, dragged);
  return reordered;
}

export function reorderVisibleTodos<T extends { id: string }>(
  todos: T[],
  visibleIds: string[],
  draggedId: string,
  targetId: string,
): T[] {
  const todosById = new Map(todos.map((todo) => [todo.id, todo]));
  const visibleTodos: T[] = [];
  for (const id of visibleIds) {
    const todo = todosById.get(id);
    if (!todo) return todos;
    visibleTodos.push(todo);
  }

  const reorderedVisible = moveTodoBefore(visibleTodos, draggedId, targetId);
  if (reorderedVisible === visibleTodos) return todos;

  const visibleIdSet = new Set(visibleIds);
  let visibleIndex = 0;
  return todos.map((todo) =>
    visibleIdSet.has(todo.id) ? reorderedVisible[visibleIndex++] : todo
  );
}
