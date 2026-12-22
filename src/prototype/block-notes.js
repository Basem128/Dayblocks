function createBlockNotes() {
  const key = "dayblocks.prototype.notes.v1";
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {
    // Entries still work in memory when browser storage is unavailable.
  }
  const entriesByBlock = new Map(Object.entries(saved ?? {}));

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(Object.fromEntries(entriesByBlock)));
    } catch {
      // Keep the current entries available for this page.
    }
  }

  return function mountNotes(section, blockId) {
    const entries = entriesByBlock.get(blockId) ?? [];
    const list = section.querySelector(".block-note-list");
    const edit = section.querySelector(".edit-block-notes");
    let editing = false;

    function updateEditMode() {
      if (!entries.length) editing = false;
      edit.disabled = !entries.length;
      edit.setAttribute("aria-hidden", String(edit.disabled));
      edit.setAttribute("aria-pressed", String(editing));
      section.classList.toggle("is-editing", editing);
      for (const button of list.querySelectorAll(".delete-block-entry")) button.disabled = !editing;
    }

    edit.addEventListener("click", () => {
      editing = !editing;
      updateEditMode();
    });

    function addRow(entry) {
      const row = document.createElement("div");
      row.className = "block-note-row";
      const field = document.createElement("textarea");
      field.value = entry.text;
      if (entry.type === "todo") {
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = entry.done;
        checkbox.setAttribute("aria-label", "Mark to-do complete");
        checkbox.addEventListener("change", () => { entry.done = checkbox.checked; save(); });
        field.rows = 1;
        field.placeholder = "Write a to-do";
        row.append(checkbox);
      } else {
        field.rows = 2;
        field.placeholder = "Write a note";
      }
      field.setAttribute("aria-label", field.placeholder);
      field.addEventListener("input", () => { entry.text = field.value; save(); });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-block-entry";
      remove.setAttribute("aria-label", entry.type === "todo" ? "Delete to-do" : "Delete note");
      remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16m-14 0 1 13h10l1-13M9 7V4h6v3m-5 4v5m4-5v5"/></svg>';
      remove.addEventListener("click", () => {
        entries.splice(entries.indexOf(entry), 1);
        if (!entries.length) entriesByBlock.delete(blockId);
        row.remove();
        save();
        updateEditMode();
        (edit.disabled ? section.querySelector("[data-add-entry=note]") : edit).focus();
      });
      row.append(field, remove);
      list.append(row);
      return field;
    }

    for (const entry of entries) addRow(entry);
    updateEditMode();
    for (const button of section.querySelectorAll("[data-add-entry]")) {
      button.addEventListener("click", () => {
        const entry = { type: button.dataset.addEntry, text: "", done: false };
        entries.push(entry);
        entriesByBlock.set(blockId, entries);
        save();
        addRow(entry).focus();
        updateEditMode();
      });
    }
  };
}
