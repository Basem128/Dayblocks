function enableBlockDragging(timeline, moveBlock) {
  const holdDelay = 180;
  let press = null;
  let suppressClick = false;

  function updatePreview(drag) {
    const day = document.elementFromPoint(drag.x, drag.y)?.closest(".day");
    const list = day?.querySelector(".blocks");
    if (!list || !timeline.contains(list)) {
      drag.preview.remove();
      return;
    }

    const previewBounds = drag.preview.getBoundingClientRect();
    if (drag.preview.parentElement === list &&
        drag.y >= previewBounds.top && drag.y <= previewBounds.bottom) return;

    const before = [...list.querySelectorAll("[data-block-id]:not(.drag-source)")].find(block => {
      const bounds = block.getBoundingClientRect();
      return drag.y < bounds.top + bounds.height / 2;
    });
    if (drag.preview.parentElement !== list || drag.preview.nextElementSibling !== (before ?? null)) {
      list.insertBefore(drag.preview, before ?? null);
    }
  }

  function followPointer(drag) {
    drag.ghost.style.left = `${drag.x - drag.offsetX}px`;
    drag.ghost.style.top = `${drag.y - drag.offsetY}px`;
    updatePreview(drag);
  }

  function scrollAtEdge(drag) {
    const edge = 64;
    const distance = Math.max(0, drag.y - window.innerHeight + edge) - Math.max(0, edge - drag.y);
    if (distance) {
      const before = window.scrollY;
      window.scrollBy(0, Math.sign(distance) * Math.min(16, Math.ceil(Math.abs(distance) / 4)));
      if (window.scrollY !== before) updatePreview(drag);
    }
    drag.scrollFrame = requestAnimationFrame(() => scrollAtEdge(drag));
  }

  function lift(drag) {
    const { block } = drag;
    if (!block.isConnected) return;

    clearTimeout(drag.timer);
    const bounds = block.getBoundingClientRect();
    const styles = getComputedStyle(block);
    drag.ghost = document.createElement("div");
    drag.ghost.className = "blocks drag-ghost";
    drag.ghost.inert = true;
    drag.ghost.setAttribute("aria-hidden", "true");
    drag.ghost.style.width = `${bounds.width}px`;
    const copy = block.cloneNode(true);
    copy.removeAttribute("data-block-id");
    drag.ghost.append(copy);

    drag.preview = document.createElement("div");
    drag.preview.className = "drop-preview";
    drag.preview.setAttribute("aria-hidden", "true");
    drag.preview.style.height = `${bounds.height}px`;
    const completed = block.getAttribute("aria-pressed") === "true";
    drag.preview.style.backgroundColor = completed ? "#30333a" : styles.backgroundColor;
    drag.preview.style.borderColor = styles.borderColor;
    drag.preview.style.setProperty(
      "--preview-shine",
      completed ? "#ccd0d742" : styles.getPropertyValue("--block-accent"),
    );

    block.before(drag.preview);
    block.classList.add("drag-source");
    document.body.append(drag.ghost);
    document.body.classList.add("is-dragging-block");
    followPointer(drag);
    scrollAtEdge(drag);
  }

  function finish(drop = false) {
    if (!press) return;
    const drag = press;
    press = null;
    clearTimeout(drag.timer);
    if (!drag.ghost) return;

    suppressClick = true;
    cancelAnimationFrame(drag.scrollFrame);
    const target = drag.preview.parentElement;
    const sibling = drag.preview.nextElementSibling;
    const beforeId = (sibling === drag.block ? sibling.nextElementSibling : sibling)?.dataset.blockId;
    drag.preview.remove();
    drag.ghost.remove();
    drag.block.classList.remove("drag-source");
    document.body.classList.remove("is-dragging-block");

    if (drop && target) {
      moveBlock(drag.block.dataset.blockId, drag.fromDate, target.dataset.date, beforeId);
    }
  }

  window.addEventListener("pointerdown", () => { suppressClick = false; }, true);
  window.addEventListener("click", event => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  timeline.addEventListener("pointerdown", event => {
    const block = event.target.closest("[data-block-id]");
    if (timeline.hasAttribute("data-blocks-locked") || !block || press || !event.isPrimary || event.button !== 0) return;
    const { clientX: x, clientY: y, pointerId } = event;
    const bounds = block.getBoundingClientRect();
    press = {
      block, fromDate: block.parentElement.dataset.date, bounds, x, y, pointerId,
      offsetX: x - bounds.left, offsetY: y - bounds.top,
    };
    const drag = press;
    drag.timer = setTimeout(() => lift(drag), holdDelay);
  });

  window.addEventListener("pointermove", event => {
    if (!press || event.pointerId !== press.pointerId) return;
    if (event.buttons === 0) {
      finish();
      return;
    }
    press.x = event.clientX;
    press.y = event.clientY;
    if (press.ghost) {
      followPointer(press);
    } else {
      const { left, right, top, bottom } = press.bounds;
      const stillOverBlock = press.x >= left && press.x <= right && press.y >= top && press.y <= bottom;
      if (!stillOverBlock) lift(press);
    }
  });

  window.addEventListener("pointerup", event => {
    if (!press || event.pointerId !== press.pointerId) return;
    if (press.ghost) {
      press.x = event.clientX;
      press.y = event.clientY;
      updatePreview(press);
    }
    finish(true);
  });
  window.addEventListener("pointercancel", event => {
    if (event.pointerId === press?.pointerId) finish();
  });
  window.addEventListener("pointerout", event => {
    if (event.pointerType === "mouse" && !event.relatedTarget && event.pointerId === press?.pointerId) finish();
  });
  timeline.addEventListener("contextmenu", event => {
    if (press && event.target.closest("[data-block-id]")) event.preventDefault();
  });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && press) {
      suppressClick = true;
      finish();
    }
  });
  window.addEventListener("blur", () => finish());
  return () => finish();
}
