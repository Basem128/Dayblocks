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

function render(examsOnly, animateEntrance = false) {
  const weeks = [];
  let examOrder = 0;
  for (let week = start; week <= end; week += 7 * dayMs) {
    const lastDay = Math.min(end, week + 6 * dayMs);
    const days = [];
    for (let timestamp = week; timestamp <= lastDay; timestamp += dayMs) {
      const date = new Date(timestamp);
      const key = date.toISOString().slice(0, 10);
      const dayExams = exams[key] ?? [];
      if (examsOnly && !dayExams.length) continue;
      const dayStudy = study[key] ?? [];
      const studyBeforeExams = [];
      const studyAfterExams = [];
      dayStudy.forEach(({ subject, task, finalReview, afterExam }, index) => {
        const group = afterExam ? studyAfterExams : studyBeforeExams;
        group.push(blockButton(`${key}:study:${index}`, finalReview ? "study study--final" : "study", subject, task));
      });
      const examBlocks = dayExams.map(({ subject, time }, index) => {
        const className = animateEntrance ? "exam exam--enter" : "exam";
        const attributes = animateEntrance ? `style="--exam-order: ${examOrder++}"` : "";
        return blockButton(`${key}:exam:${index}`, className, subject, time, `lang="en" dir="ltr" ${attributes}`);
      }).join("");
      days.push(`
        <article class="day">
          <h3>${weekdayFormat.format(date)}</h3>
          <time class="date" datetime="${key}">${dateFormat.format(date)}</time>
              <div class="blocks">${studyBeforeExams.join("")}${examBlocks}${studyAfterExams.join("")}</div>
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

for (const filter of filters) {
  filter.addEventListener("click", () => {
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

render(false, true);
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
