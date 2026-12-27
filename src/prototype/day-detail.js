function enableDayDetail(timeline, dialog, saveBlockText) {
  const stage = dialog.querySelector(".day-detail-stage");
  const source = dialog.querySelector(".day-detail-source");
  const panels = dialog.querySelector(".day-detail-panels");
  const threads = dialog.querySelector(".day-detail-threads");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const narrow = matchMedia("(max-width: 800px)");
  const mountNotes = createBlockNotes();
  const details = new Map();
  let frame;
  let originalDay;
  let lastBackdropTap;
  const chevronIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';

  function capacity() {
    return narrow.matches ? 1 : Math.max(1, Math.floor((dialog.clientHeight - 34) / 136));
  }

  function drawThreads() {
    const origin = stage.getBoundingClientRect();
    for (const { trigger, card, thread, dot } of details.values()) {
      const completed = trigger.previousElementSibling.getAttribute("aria-pressed") === "true";
      for (const element of [card, thread, dot]) element.classList.toggle("is-complete", completed);
      const from = trigger.getBoundingClientRect();
      const to = card.getBoundingClientRect();
      const x = from.right - origin.left;
      const y = from.top + from.height / 2 - origin.top;
      const endX = (narrow.matches ? to.left + to.width / 2 : to.left) - origin.left;
      const endY = (narrow.matches ? to.top : to.top + 34) - origin.top;
      const bend = (x + endX) / 2;
      const midY = (y + endY) / 2;
      thread.setAttribute("d", narrow.matches
        ? `M${x} ${y}C${x + 22} ${midY} ${endX} ${midY} ${endX} ${endY}`
        : `M${x} ${y}C${bend} ${y} ${bend} ${endY} ${endX} ${endY}`);
      dot.setAttribute("cx", endX);
      dot.setAttribute("cy", endY);
    }
    frame = motion.matches && dialog.open && details.size ? requestAnimationFrame(drawThreads) : undefined;
  }

  function updateLayout() {
    stage.classList.toggle("has-details", details.size > 0);
    if (!frame && details.size) drawThreads();
  }

  function removeDetail(id) {
    const { card, thread, dot, trigger } = details.get(id);
    details.delete(id);
    trigger.setAttribute("aria-expanded", "false");
    if (motion.matches && dialog.open) {
      const bounds = card.getBoundingClientRect();
      const origin = stage.getBoundingClientRect();
      const leaving = card.cloneNode(true);
      leaving.inert = true;
      Object.assign(leaving.style, {
        position: "absolute", top: `${bounds.top - origin.top}px`,
        left: `${bounds.left - origin.left}px`, width: `${bounds.width}px`,
        pointerEvents: "none", animation: "none",
      });
      stage.append(leaving);
      leaving.animate([{ opacity: 1 }, { opacity: 0, translate: "-44px 0" }], {
        duration: 210, easing: "ease-in",
      })
        .finished.then(() => leaving.remove(), () => leaving.remove());
      thread.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }], 210)
        .finished.then(() => thread.remove(), () => thread.remove());
      dot.animate([{ opacity: 1 }, { opacity: 0 }], 160)
        .finished.then(() => dot.remove(), () => dot.remove());
    } else {
      thread.remove();
      dot.remove();
    }
    card.remove();
  }

  function trimDetails() {
    while (details.size > capacity()) removeDetail(details.keys().next().value);
    updateLayout();
  }

  function sizeExpandedCard(card) {
    card.style.setProperty("--expanded-day-height", `${source.firstElementChild.offsetHeight}px`);
  }

  function showBlock(trigger) {
    const id = trigger.dataset.detailFor;
    if (details.has(id)) {
      removeDetail(id);
      updateLayout();
      return;
    }
    const positions = new Map([...details.values()].map(({ card }) => [card, card.getBoundingClientRect().top]));
    const block = trigger.previousElementSibling;
    const card = document.createElement("section");
    card.className = "day-block-detail";
    card.style.setProperty("--drift-time", `${6.5 + Math.random() * 2.5}s`);
    const x = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 3);
    const y = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 3);
    card.style.setProperty("--drift-first", `${x * .6}px ${y * .2}px`);
    card.style.setProperty("--drift-second", `${x}px ${y}px`);
    card.style.setProperty("--drift-third", `${x * .2}px ${y * .65}px`);
    card.innerHTML = `<div class="day-block-summary">
        <h3></h3><p></p>
        <div class="block-summary-editor" hidden>
          <input type="text" aria-label="Block title" placeholder="Title" maxlength="${blockTextLimits.title}">
          <textarea aria-label="Block description" placeholder="Description" rows="2" maxlength="${blockTextLimits.description}"></textarea>
        </div>
      </div>
      <button type="button" class="day-detail-chevron expand-block" aria-label="Expand details" aria-expanded="false">${chevronIcon}</button>
      <div class="day-block-notes" hidden>
        <div class="block-note-actions">
          <button type="button" data-add-entry="note">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8l-6 6H6a2 2 0 0 1-2-2zM14 20v-6h6M8 8h8m-8 4h4"/></svg>
            <span>Add<br> a note</span>
          </button>
          <button type="button" data-add-entry="todo">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/></svg>
            <span>Add<br> a to-do</span>
          </button>
          <button type="button" class="edit-block-notes" aria-pressed="false">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16m-14 0 1 13h10l1-13M9 7V4h6v3m-5 4v5m4-5v5"/></svg>
            <span>Edit<br>mode</span>
          </button>
        </div>
        <div class="block-note-list"></div>
      </div>`;
    const title = card.querySelector("h3");
    const description = card.querySelector("p");
    title.textContent = block.querySelector("strong").textContent;
    description.textContent = block.querySelector("span").textContent;
    const expand = card.querySelector(".expand-block");
    const summary = card.querySelector(".day-block-summary");
    const notes = card.querySelector(".day-block-notes");
    const editor = summary.querySelector(".block-summary-editor");
    const titleField = editor.querySelector("input");
    const descriptionField = editor.querySelector("textarea");
    let titleBeforeEditing;
    const stopEditing = mountNotes(notes, id, editing => {
      if (editing) {
        titleField.value = titleBeforeEditing = title.textContent;
        descriptionField.value = description.textContent;
      }
      title.hidden = description.hidden = editing;
      editor.hidden = !editing;
    });
    editor.addEventListener("input", () => {
      const text = {
        title: limitBlockText(titleField.value, "title").trim() || titleBeforeEditing,
        description: limitBlockText(descriptionField.value, "description"),
      };
      title.textContent = block.querySelector("strong").textContent = text.title;
      description.textContent = block.querySelector("span").textContent = text.description;
      trigger.setAttribute("aria-label", `Details for ${text.title}`);
      saveBlockText(id, text);
    });
    let expansion;
    let textMotion;
    expand.addEventListener("click", () => {
      const before = card.getBoundingClientRect();
      const textTop = summary.getBoundingClientRect().top - before.top;
      expansion?.cancel();
      textMotion?.cancel();
      const expanded = expand.getAttribute("aria-expanded") === "true";
      if (expanded) stopEditing();
      for (const other of details.keys()) {
        if (other !== id) removeDetail(other);
      }
      expand.setAttribute("aria-expanded", String(!expanded));
      expand.setAttribute("aria-label", expanded ? "Expand details" : "Collapse details");
      if (!expanded) sizeExpandedCard(card);
      notes.hidden = expanded;
      if (motion.matches) {
        const height = card.offsetHeight;
        card.style.height = `${before.height}px`;
        const afterReflow = card.getBoundingClientRect();
        const textShift = textTop - (summary.getBoundingClientRect().top - afterReflow.top);
        card.style.removeProperty("height");
        const shift = before.top - afterReflow.top;
        expansion = card.animate([
          { height: `${before.height}px`, transform: `translateY(${shift}px)` },
          { height: `${height}px`, transform: "none" },
        ], { duration: 340, easing: "cubic-bezier(.2,.75,.3,1)" });
        textMotion = summary.animate([
          { transform: `translateY(${textShift}px)` }, { transform: "none" },
        ], { duration: 340, easing: "cubic-bezier(.2,.75,.3,1)" });
        if (!expanded) notes.animate([
          { opacity: 0, translate: "0 -8px" }, { opacity: 1, translate: "0 0" },
        ], {
          duration: 270, easing: "ease-out",
        });
      }
      if (!frame) drawThreads();
    });
    for (const { card: existing } of details.values()) {
      existing.querySelector(".expand-block").setAttribute("aria-expanded", "false");
      existing.querySelector(".expand-block").setAttribute("aria-label", "Expand details");
      existing.querySelector(".day-block-notes").hidden = true;
    }

    const thread = document.createElementNS(threads.namespaceURI, "path");
    const dot = document.createElementNS(threads.namespaceURI, "circle");
    if (block.matches(".exam, .study--final")) {
      const tone = block.matches(".exam") ? "exam-tone" : "review-tone";
      for (const element of [card, thread, dot]) element.classList.add(tone);
    }
    thread.setAttribute("pathLength", "1");
    dot.setAttribute("r", "3");
    threads.append(thread, dot);
    const next = [...panels.children].find(panel => {
      const entry = [...details.values()].find(detail => detail.card === panel);
      return trigger.compareDocumentPosition(entry.trigger) & Node.DOCUMENT_POSITION_FOLLOWING;
    });
    panels.insertBefore(card, next ?? null);
    trigger.setAttribute("aria-expanded", "true");
    details.set(id, { trigger, card, thread, dot });
    trimDetails();
    if (motion.matches) {
      for (const [existing, top] of positions) {
        if (!existing.isConnected) continue;
        const shift = top - existing.getBoundingClientRect().top;
        existing.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], {
          duration: 260, easing: "ease-out",
        });
      }
    }
    if (narrow.matches) card.scrollIntoView({ block: "nearest" });
  }

  function openDay(day) {
    originalDay = day;
    const from = day.getBoundingClientRect();
    const copy = day.cloneNode(true);
    const title = copy.querySelector("h3");
    title.textContent = title.textContent;
    title.id = "focused-day-title";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "day-detail-chevron close-day";
    close.setAttribute("aria-label", "Close day");
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    close.addEventListener("click", closeDay);
    copy.prepend(close);
    for (const block of copy.querySelectorAll("[data-block-id]")) {
      const row = document.createElement("div");
      row.className = "day-detail-row";
      block.before(row);
      row.append(block);
      const chevron = document.createElement("button");
      chevron.type = "button";
      chevron.className = "day-detail-chevron";
      chevron.dataset.detailFor = block.dataset.blockId;
      chevron.innerHTML = chevronIcon;
      chevron.setAttribute("aria-expanded", "false");
      chevron.setAttribute("aria-label", `Details for ${block.querySelector("strong").textContent}`);
      row.append(chevron);
      chevron.addEventListener("click", () => showBlock(chevron));
      block.addEventListener("click", () => {
        const original = day.querySelector(`[data-block-id="${CSS.escape(block.dataset.blockId)}"]`);
        original.click();
        block.setAttribute("aria-pressed", original.getAttribute("aria-pressed"));
      });
    }
    source.replaceChildren(copy);
    dialog.showModal();
    dialog.scrollTop = 0;
    close.focus({ preventScroll: true });
    if (motion.matches) {
      const to = copy.getBoundingClientRect();
      copy.animate([
        { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})` },
        { transform: "none" },
      ], { duration: 370, easing: "cubic-bezier(.2,.75,.3,1)" });
    }
  }

  async function closeDay() {
    if (!dialog.open || dialog.classList.contains("is-closing")) return;
    if (!motion.matches) {
      dialog.close();
      return;
    }
    dialog.classList.add("is-closing");
    stage.inert = true;
    const returningDay = originalDay;
    for (const id of details.keys()) removeDetail(id);
    if (!dialog.open || originalDay !== returningDay || !returningDay?.isConnected) return;
    const card = source.firstElementChild;
    for (const animation of card.getAnimations()) animation.cancel();
    const from = card.getBoundingClientRect();
    const to = originalDay.getBoundingClientRect();
    dialog.classList.add("is-returning");
    await card.animate([
      { transform: "none" },
      { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})` },
    ], { duration: 230, easing: "cubic-bezier(.4,0,.7,.6)", fill: "forwards" }).finished.catch(() => {});
    if (dialog.open && card.isConnected) dialog.close();
  }

  timeline.addEventListener("click", event => {
    const day = event.target.closest(".day");
    if (day && !event.target.closest("[data-block-id]")) openDay(day);
  });
  dialog.addEventListener("dblclick", event => {
    if (!event.target.closest(".day, .day-block-detail")) closeDay();
  });
  dialog.addEventListener("click", event => {
    if (event.target.closest(".day, .day-block-detail")) {
      lastBackdropTap = undefined;
      return;
    }
    if (event.pointerType !== "touch" && !event.sourceCapabilities?.firesTouchEvents) return;

    const { clientX: x, clientY: y, timeStamp } = event;
    if (lastBackdropTap && timeStamp - lastBackdropTap.timeStamp <= 400 &&
        Math.hypot(x - lastBackdropTap.x, y - lastBackdropTap.y) <= 32) {
      lastBackdropTap = undefined;
      closeDay();
    } else {
      lastBackdropTap = { x, y, timeStamp };
    }
  }, true);
  new MutationObserver(() => { if (!frame && details.size) drawThreads(); })
    .observe(source, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
  dialog.addEventListener("close", () => {
    lastBackdropTap = undefined;
    dialog.classList.remove("is-closing", "is-returning");
    stage.inert = false;
    cancelAnimationFrame(frame);
    frame = undefined;
    for (const id of details.keys()) removeDetail(id);
    source.replaceChildren();
    updateLayout();
  });
  new ResizeObserver(() => {
    const expanded = panels.querySelector('.expand-block[aria-expanded="true"]')?.parentElement;
    if (dialog.open && expanded) sizeExpandedCard(expanded);
  }).observe(source);
  window.addEventListener("resize", () => { if (dialog.open) trimDetails(); });
  dialog.addEventListener("scroll", () => { if (!frame && details.size) drawThreads(); }, { passive: true });
}
