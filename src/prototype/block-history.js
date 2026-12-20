function createBlockHistory(blocksByDate) {
  const storageKey = "dayblocks.prototype.history.v1";
  const blockIds = new Set([...blocksByDate.values()].flatMap(blocks => blocks.map(block => block.id)));

  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  }

  const saved = read(storageKey);
  const validHistory = Array.isArray(saved?.initialCompleted) && Array.isArray(saved.actions) &&
    Number.isInteger(saved.cursor) && saved.cursor >= 0 && saved.cursor <= saved.actions.length;
  const previous = validHistory ? saved.initialCompleted : read("dayblocks.prototype.completed");
  const initialCompleted = Array.isArray(previous) ? previous.filter(id => blockIds.has(id)) : [];
  const completed = new Set(initialCompleted);
  const actions = validHistory ? saved.actions : [];
  let cursor = 0;

  function apply(action, forward) {
    if (!blockIds.has(action?.id)) return false;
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

  if (validHistory) {
    while (cursor < saved.cursor && apply(actions[cursor], true)) cursor++;
    if (cursor < saved.cursor) actions.length = cursor;
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ initialCompleted, actions, cursor }));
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
