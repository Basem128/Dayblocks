const start = Date.UTC(2026, 11, 18);
const end = Date.UTC(2027, 0, 2);
const dayMs = 86_400_000;
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "long", numberingSystem: "latn", timeZone: "UTC",
});
const weekdayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });
const timeline = document.querySelector("#timeline");
const filters = document.querySelectorAll("[data-exams-only]");

function studyBlock({ subject, task, finalReview }) {
  return `<div class="study${finalReview ? " study--final" : ""}">
    <strong>${subject}</strong>
    <span>${task}</span>
  </div>`;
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
      const studyBeforeExams = dayStudy.filter(block => !block.afterExam).map(studyBlock).join("");
      const studyAfterExams = dayStudy.filter(block => block.afterExam).map(studyBlock).join("");
      const examBlocks = dayExams.map(({ subject, time }) => {
        const entrance = animateEntrance
          ? `class="exam exam--enter" style="--exam-order: ${examOrder++}"`
          : 'class="exam"';
        return `
        <div ${entrance} lang="en" dir="ltr">
          <strong>${subject}</strong>
          <span>${time}</span>
        </div>`;
      }).join("");
      days.push(`
        <article class="day">
          <h3>${weekdayFormat.format(date)}</h3>
          <time class="date" datetime="${key}">${dateFormat.format(date)}</time>
          <div class="blocks">${studyBeforeExams}${examBlocks}${studyAfterExams}</div>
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
