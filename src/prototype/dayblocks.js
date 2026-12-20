const start = Date.UTC(2026, 11, 18);
const end = Date.UTC(2027, 0, 2);
const dayMs = 86_400_000;
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "long", numberingSystem: "latn", timeZone: "UTC",
});
const weekdayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });
const timeline = document.querySelector("#timeline");
const filters = document.querySelectorAll("[data-exams-only]");
const completionKey = "dayblocks.prototype.completed";
const completedBlocks = new Set();
const blocksByDate = new Map();

for (const date of new Set([...Object.keys(study), ...Object.keys(exams)])) {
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

try {
  const saved = JSON.parse(localStorage.getItem(completionKey));
  if (Array.isArray(saved)) {
    for (const id of saved) completedBlocks.add(id);
  }
} catch {
  // Keep completion available for this page when storage is unavailable.
}

function blockButton(id, className, subject, detail, attributes = "") {
  return `<button type="button" class="${className}" data-block-id="${id}"
    aria-pressed="${completedBlocks.has(id)}" ${attributes}>
    <strong>${subject}</strong>
    <span>${detail}</span>
  </button>`;
}

function render(examsOnly) {
  const weeks = [];
  for (let week = start; week <= end; week += 7 * dayMs) {
    const lastDay = Math.min(end, week + 6 * dayMs);
    const days = [];
    for (let timestamp = week; timestamp <= lastDay; timestamp += dayMs) {
      const date = new Date(timestamp);
      const key = date.toISOString().slice(0, 10);
      const dayBlocks = blocksByDate.get(key) ?? [];
      if (examsOnly && !dayBlocks.some(block => block.exam)) continue;
      const buttons = dayBlocks.map(({ id, subject, task, time, finalReview, exam }) => {
        if (!exam) {
          return blockButton(id, finalReview ? "study study--final" : "study", subject, task);
        }
        return blockButton(id, "exam", subject, time, 'lang="en" dir="ltr"');
      }).join("");
      days.push(`
        <article class="day">
          <h3>${weekdayFormat.format(date)}</h3>
          <time class="date" datetime="${key}">${dateFormat.format(date)}</time>
          <div class="blocks" data-date="${key}">${buttons}</div>
        </article>`);
    }
    if (days.length) {
      const [firstEnd, secondEnd] = days.length > 3 ? [3, 5] : [1, 2];
      const dayColumns = examsOnly ? days.join("") : [
        days.slice(0, firstEnd),
        days.slice(firstEnd, secondEnd),
        days.slice(secondEnd),
      ].filter(column => column.length)
        .map(column => `<div class="day-stack">${column.join("")}</div>`).join("");
      weeks.push(`
        <section class="week">
          <h2>${dateFormat.format(week)} – ${dateFormat.format(lastDay)}</h2>
          <div class="days">${dayColumns}</div>
        </section>`);
    }
  }
  timeline.dataset.view = examsOnly ? "exams" : "all";
  timeline.innerHTML = weeks.join("");
}

const cancelBlockDrag = enableBlockDragging(timeline, (id, fromDate, toDate, beforeId) => {
  const from = blocksByDate.get(fromDate);
  const to = blocksByDate.get(toDate) ?? [];
  const [block] = from.splice(from.findIndex(item => item.id === id), 1);
  const index = beforeId ? to.findIndex(item => item.id === beforeId) : to.length;
  to.splice(index, 0, block);
  blocksByDate.set(toDate, to);
  render(timeline.dataset.view === "exams");
});

for (const filter of filters) {
  filter.addEventListener("click", () => {
    cancelBlockDrag();
    for (const button of filters) button.setAttribute("aria-pressed", String(button === filter));
    render(filter.dataset.examsOnly === "true");
  });
}
timeline.addEventListener("click", (event) => {
  const block = event.target.closest("[data-block-id]");
  if (!block) return;

  const id = block.dataset.blockId;
  const done = !completedBlocks.has(id);
  if (done) completedBlocks.add(id);
  else completedBlocks.delete(id);

  block.setAttribute("aria-pressed", String(done));
  try {
    localStorage.setItem(completionKey, JSON.stringify([...completedBlocks]));
  } catch {
    // The current page still reflects the change.
  }
});

render(false);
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
