const start = Date.UTC(2026, 11, 18);
const end = Date.UTC(2027, 0, 2);
const dayMs = 86_400_000;
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "long", numberingSystem: "latn", timeZone: "UTC",
});
const weekdayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });
const timeline = document.querySelector("#timeline");
const undoButton = document.querySelector('[data-history="undo"]');
const redoButton = document.querySelector('[data-history="redo"]');
const clearHistoryButton = document.querySelector('[data-history="clear"]');
const clearHistoryDialog = document.querySelector(".history-dialog");
const blocksByDate = new Map();
let todayTimer;

for (let timestamp = start; timestamp <= end; timestamp += dayMs) {
  const date = new Date(timestamp).toISOString().slice(0, 10);
  const studyBlocks = (study[date] ?? []).map((block, index) => ({
    ...block, id: `${date}:study:${index}`,
  }));
  const examBlocks = (exams[date] ?? []).map((block, index) => ({
    ...block, id: `${date}:exam:${index}`, exam: true,
  }));
  blocksByDate.set(date, [
    ...studyBlocks.filter(block => !block.afterExam),
    ...examBlocks,
    ...studyBlocks.filter(block => block.afterExam),
  ]);
}

const blockHistory = createBlockHistory(blocksByDate, sampleProgress);

function refreshTodayHighlight() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const tomorrow = new Date(year, month, day + 1);
  clearTimeout(todayTimer);
  todayTimer = setTimeout(refreshTodayHighlight, tomorrow - now);

  const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  for (const date of document.querySelectorAll(".day > time")) {
    const isToday = date.dateTime === key;
    if (isToday) date.setAttribute("aria-current", "date");
    else date.removeAttribute("aria-current");

    const card = date.parentElement;
    const existing = card.querySelector(".today-beams");
    if (!isToday) {
      existing?.remove();
    } else if (!existing) {
      const beams = document.createElement("span");
      beams.className = "today-beams";
      beams.setAttribute("aria-hidden", "true");
      card.append(beams);
    }
  }
}

function blockButton(id, className, subject, detail, attributes = "") {
  return `<button type="button" class="${className}" data-block-id="${id}"
    aria-pressed="${blockHistory.isComplete(id)}" ${attributes}>
    <strong>${subject}</strong>
    <span>${detail}</span>
  </button>`;
}

function render() {
  const weeks = [];
  for (let week = start; week <= end; week += 7 * dayMs) {
    const lastDay = Math.min(end, week + 6 * dayMs);
    const days = [];
    for (let timestamp = week; timestamp <= lastDay; timestamp += dayMs) {
      const date = new Date(timestamp);
      const key = date.toISOString().slice(0, 10);
      const dayBlocks = blocksByDate.get(key) ?? [];
      const buttons = dayBlocks.map(({ id, subject, task, time, finalReview, exam }) => {
        if (!exam) {
          return blockButton(id, finalReview ? "study study--final" : "study", subject, task);
        }
        return blockButton(id, "exam", subject, time, 'lang="en" dir="ltr"');
      }).join("");
      days.push(`
        <article class="day">
          <h3><button type="button" class="open-day" aria-haspopup="dialog">${weekdayFormat.format(date)}</button></h3>
          <time class="date" datetime="${key}">${dateFormat.format(date)}</time>
          <div class="blocks" data-date="${key}">${buttons}</div>
        </article>`);
    }
    weeks.push(`
      <section class="week">
        <h2>${dateFormat.format(week)} – ${dateFormat.format(lastDay)}</h2>
        <div class="days">${days.join("")}</div>
      </section>`);
  }
  document.querySelector("#day-detail").close();
  timeline.innerHTML = weeks.join("");
  refreshTodayHighlight();
}

function updateHistoryButtons() {
  undoButton.disabled = !blockHistory.canUndo();
  redoButton.disabled = !blockHistory.canRedo();
  clearHistoryButton.disabled = undoButton.disabled && redoButton.disabled;
}

const cancelBlockDrag = enableBlockDragging(timeline, (id, fromDate, toDate, beforeId) => {
  if (!blockHistory.move(id, fromDate, toDate, beforeId)) return;
  render();
  updateHistoryButtons();
});

const lockBlocksButton = document.querySelector("#lock-blocks");
lockBlocksButton.addEventListener("click", () => {
  const locked = timeline.toggleAttribute("data-blocks-locked");
  if (locked) cancelBlockDrag();
  lockBlocksButton.toggleAttribute("data-locked", locked);
  const label = locked ? "Locked Blocks" : "Unlocked Blocks";
  lockBlocksButton.querySelector(".action-label").textContent = label;
  lockBlocksButton.title = label;
});

timeline.addEventListener("click", (event) => {
  const block = event.target.closest("[data-block-id]");
  if (!block) return;

  const id = block.dataset.blockId;
  blockHistory.toggle(id);
  block.setAttribute("aria-pressed", String(blockHistory.isComplete(id)));
  updateHistoryButtons();
});

function stepHistory(redo) {
  const action = blockHistory.step(redo);
  if (!action) return false;
  cancelBlockDrag();
  if (action.type === "move") {
    const focusedId = document.activeElement.dataset.blockId;
    render();
    if (focusedId) timeline.querySelector(`[data-block-id="${CSS.escape(focusedId)}"]`)?.focus({ preventScroll: true });
  } else {
    for (const block of document.querySelectorAll(`[data-block-id="${CSS.escape(action.id)}"]`)) {
      block.setAttribute("aria-pressed", String(blockHistory.isComplete(action.id)));
    }
  }
  updateHistoryButtons();
  return true;
}

undoButton.addEventListener("click", () => stepHistory(false));
redoButton.addEventListener("click", () => stepHistory(true));
enableActionsToolbox(document.querySelector(".toolbar"), clearHistoryDialog);
clearHistoryDialog.querySelector('[value="clear"]').addEventListener("click", () => {
  clearHistoryDialog.hidePopover();
  cancelBlockDrag();
  blockHistory.clear();
  updateHistoryButtons();
  document.querySelector(".export").focus();
});
window.addEventListener("keydown", event => {
  const isUndoKey = event.code === "KeyZ" || event.key.toLowerCase() === "z";
  if (event.defaultPrevented || event.isComposing || event.repeat || !event.ctrlKey ||
      event.altKey || event.metaKey || !isUndoKey || clearHistoryDialog.matches(":popover-open")) return;
  if (event.target.isContentEditable || event.target.closest?.("input, textarea, select")) return;

  if (stepHistory(event.shiftKey)) event.preventDefault();
});

render();
enableDayDetail(timeline, document.querySelector("#day-detail"));
window.addEventListener("focus", refreshTodayHighlight);
updateHistoryButtons();
document.querySelector(".export").addEventListener("click", async () => {
  await document.fonts.ready;
  window.print();
});

const page = document.body;
const interactiveBackground = window.matchMedia(
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
);
page.addEventListener("pointermove", (event) => {
  if (!interactiveBackground.matches || event.pointerType === "touch") return;
  page.style.setProperty("--pointer-x", `${event.clientX}px`);
  page.style.setProperty("--pointer-y", `${event.clientY}px`);
  page.setAttribute("data-pointer-active", "");
});
page.addEventListener("pointerleave", () => page.removeAttribute("data-pointer-active"));
