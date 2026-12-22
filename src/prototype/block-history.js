function createBlockHistory(blocksByDate, sampleProgress) {
  const storageKey = "dayblocks.prototype.history.v1";
  const blocksById = new Map([...blocksByDate.values()].flatMap(blocks => blocks.map(block => [block.id, block])));

  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  }

  function restoreOrder(order) {
    if (!Array.isArray(order) || order.length !== blocksByDate.size) return false;
    const restored = new Map();
    const remaining = new Set(blocksById.keys());
    for (const entry of order) {
      if (!Array.isArray(entry)) return false;
      const [date, ids] = entry;
      if (!blocksByDate.has(date) || restored.has(date) || !Array.isArray(ids)) return false;
      if (!ids.every(id => remaining.delete(id))) return false;
      restored.set(date, ids.map(id => blocksById.get(id)));
    }
    if (remaining.size) return false;
    for (const [date, blocks] of restored) blocksByDate.set(date, blocks);
    return true;
  }

  const saved = read(storageKey);
  const validHistory = Array.isArray(saved?.initialCompleted) && Array.isArray(saved.actions) &&
    Number.isInteger(saved.cursor) && saved.cursor >= 0 && saved.cursor <= saved.actions.length &&
    (saved.initialOrder === undefined || restoreOrder(saved.initialOrder));
  const previous = validHistory ? saved.initialCompleted : read("dayblocks.prototype.completed");
  const useSampleProgress = !validHistory && !Array.isArray(previous);
  const startingCompleted = useSampleProgress ? sampleProgress.completed : previous;
  let initialCompleted = startingCompleted.filter(id => blocksById.has(id));
  let initialOrder = validHistory ? saved.initialOrder : undefined;
  const completed = new Set(initialCompleted);
  const actions = validHistory ? saved.actions : [];
  let cursor = 0;

  function apply(action, forward) {
    if (!blocksById.has(action?.id)) return false;
    if (action.type === "completion") {
      if (typeof action.before !== "boolean" || typeof action.after !== "boolean") return false;
      const done = forward ? action.after : action.before;
      if (done) completed.add(action.id);
      else completed.delete(action.id);
      return true;
    }
    if (action.type !== "move") return false;

    const from = forward ? action.from : action.to;
    const to = forward ? action.to : action.from;
    const source = blocksByDate.get(from?.date);
    const target = blocksByDate.get(to?.date);
    if (!source || !target || !Number.isInteger(from.index) || !Number.isInteger(to.index) ||
        source[from.index]?.id !== action.id || to.index < 0 ||
        to.index > target.length - Number(source === target)) return false;

    const [block] = source.splice(from.index, 1);
    target.splice(to.index, 0, block);
    return true;
  }

  function snapshotOrder() {
    return [...blocksByDate].map(([date, blocks]) => [date, blocks.map(block => block.id)]);
  }

  if (useSampleProgress) {
    for (const { id, date, index } of sampleProgress.placements) {
      const fromDate = id.slice(0, 10);
      const source = blocksByDate.get(fromDate);
      const sourceIndex = source.findIndex(block => block.id === id);
      apply({ type: "move", id, from: { date: fromDate, index: sourceIndex }, to: { date, index } }, true);
    }
    initialOrder = snapshotOrder();
  } else if (validHistory) {
    while (cursor < saved.cursor && apply(actions[cursor], true)) cursor++;
    if (cursor < saved.cursor) actions.length = cursor;
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ initialCompleted, initialOrder, actions, cursor }));
    } catch {
      // History still works in memory if browser storage is unavailable.
    }
  }

  function record(action) {
    if (!apply(action, true)) return false;
    actions.length = cursor;
    actions.push(action);
    cursor++;
    save();
    return true;
  }

  return {
    isComplete: id => completed.has(id),
    canUndo: () => cursor > 0,
    canRedo: () => cursor < actions.length,
    clear() {
      initialCompleted = [...completed];
      initialOrder = snapshotOrder();
      actions.length = 0;
      cursor = 0;
      save();
    },
    toggle(id) {
      const before = completed.has(id);
      record({ type: "completion", id, before, after: !before });
    },
    move(id, fromDate, toDate, beforeId) {
      const source = blocksByDate.get(fromDate);
      const target = blocksByDate.get(toDate);
      if (!source || !target) return false;

      const fromIndex = source.findIndex(block => block.id === id);
      const insertion = beforeId ? target.findIndex(block => block.id === beforeId) : target.length;
      if (fromIndex < 0 || insertion < 0) return false;
      const sameDay = fromDate === toDate;
      const toIndex = sameDay && fromIndex < insertion ? insertion - 1 : insertion;
      if (sameDay && fromIndex === toIndex) return false;

      return record({
        type: "move", id,
        from: { date: fromDate, index: fromIndex },
        to: { date: toDate, index: toIndex },
      });
    },
    step(redo) {
      const index = redo ? cursor : cursor - 1;
      const action = actions[index];
      if (!apply(action, redo)) return null;
      cursor += redo ? 1 : -1;
      save();
      return action;
    },
  };
}
