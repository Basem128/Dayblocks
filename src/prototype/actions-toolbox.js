function enableActionsToolbox(toolbar, confirmation) {
  const trigger = toolbar.querySelector(".actions-trigger");
  const panel = toolbar.querySelector(".actions-panel");
  const branches = panel.querySelector(".actions-branches");
  const paths = [...branches.querySelectorAll("path")];
  const slots = [...panel.querySelectorAll(".action-slot")];
  const buttons = slots.map(slot => slot.querySelector("button"));
  const confirmationSurface = confirmation.querySelector(".history-dialog-surface");
  const confirmationLine = confirmation.querySelector(".history-dialog-connection path");
  const confirmationDot = confirmation.querySelector(".history-dialog-connection circle");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const compact = matchMedia("(max-width: 1680px)");
  let frame = 0;
  let dismissingFromPage = false;
  let confirmationMotion = null;

  function drawConnections() {
    frame = 0;
    const origin = branches.getBoundingClientRect();
    const [lock, pdf, undo, redo, clear] = buttons.map(button => button.getBoundingClientRect());
    const start = trigger.getBoundingClientRect();
    if (compact.matches) {
      const center = bounds => bounds.left + bounds.width / 2 - origin.left;
      const x = center(start);
      const y = start.bottom - origin.top;
      [undo, redo, clear, lock, pdf].forEach((button, index) => {
        const endX = center(button);
        const endY = button.top - origin.top;
        const bend = (y + endY) / 2;
        paths[index].setAttribute("d", `M${x} ${y}C${x} ${bend} ${endX} ${bend} ${endX} ${endY}`);
      });
    } else {
      const links = [[start, lock], [start, pdf], [start, undo], [undo, redo], [start, clear]];

      links.forEach(([from, to], index) => {
        const x1 = from.right - origin.left - 1;
        const x2 = to.left - origin.left + 1;
        const y1 = from.top + from.height / 2 - origin.top;
        const y2 = to.top + to.height / 2 - origin.top;
        const middle = x1 + (x2 - x1) * 0.55;
        paths[index].setAttribute("d", `M${x1} ${y1}C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`);
      });
    }
    const confirmationVisible = confirmationMotion && getComputedStyle(confirmation).display !== "none";
    if (confirmationVisible) positionConfirmation(clear);

    const panelMoving = getComputedStyle(panel).visibility === "visible";
    if (motion.matches && (confirmationVisible || panelMoving)) {
      frame = requestAnimationFrame(drawConnections);
    }
  }

  function positionConfirmation(anchor) {
    const viewport = document.documentElement;
    const inset = 12;
    const gap = 22;
    const { offsetWidth: width, offsetHeight: height } = confirmation;
    if ((anchor.bottom < 0 || anchor.top >= viewport.clientHeight) && confirmation.matches(":popover-open")) {
      confirmation.hidePopover();
      return;
    }

    const slot = slots.at(-1);
    const panelRect = panel.getBoundingClientRect();
    const restX = panelRect.left + panel.clientLeft + slot.offsetLeft;
    const restY = panelRect.top + panel.clientTop + slot.offsetTop - panel.scrollTop;
    const center = restX + anchor.width / 2;
    const roomBelow = viewport.clientHeight - inset - restY - anchor.height;
    const roomAbove = restY - inset;
    const above = roomBelow < height + gap && roomAbove > roomBelow;
    const maxLeft = viewport.clientWidth - inset - width;
    const driftRoom = motion.matches ? Math.min(8, Math.max(0, (maxLeft - inset) / 2)) : 0;
    const baseLeft = Math.max(inset + driftRoom, Math.min(center - width / 2, maxLeft - driftRoom));
    const desiredTop = above ? restY - height - gap : restY + anchor.height + gap;
    const t = motion.matches ? Math.max(0, (performance.now() - confirmationMotion.start - 455) / 1000) : 0;
    const offsetX = Math.sin(t * confirmationMotion.speed) * confirmationMotion.x;
    const offsetY = Math.sin(t * confirmationMotion.speed * 1.27) * confirmationMotion.y;
    const left = Math.max(inset, Math.min(baseLeft + offsetX, maxLeft));
    const top = Math.max(inset, Math.min(desiredTop + offsetY, viewport.clientHeight - inset - height));
    const jointX = Math.max(10, Math.min(center - baseLeft, width - 10));
    const surfaceOffset = confirmationSurface.getBoundingClientRect().top - confirmation.getBoundingClientRect().top;
    const jointY = surfaceOffset + (above ? height : 0);
    const startX = anchor.left + anchor.width / 2 - left;
    const startY = (above ? anchor.top : anchor.bottom) - top;
    const midY = (startY + jointY) / 2;

    confirmation.dataset.side = above ? "above" : "below";
    confirmation.style.setProperty("--confirm-left", `${left}px`);
    confirmation.style.setProperty("--confirm-top", `${top}px`);
    confirmationLine.setAttribute("d", `M${startX} ${startY}C${startX} ${midY} ${jointX} ${midY} ${jointX} ${jointY}`);
    confirmationDot.setAttribute("cx", jointX);
    confirmationDot.setAttribute("cy", jointY);
  }

  function refreshConnections() {
    if (!panel.inert && !frame) drawConnections();
  }

  function centerActions() {
    if (compact.matches) return;
    const available = document.documentElement.clientWidth - trigger.getBoundingClientRect().right;
    panel.style.setProperty("--actions-gap", `${Math.max(22, (available - panel.offsetWidth) / 2)}px`);
  }

  toolbar.addEventListener("pointerdown", event => {
    const button = event.target.closest("button:enabled");
    if (!button || event.button !== 0 || !event.isPrimary) return;
    const bounds = button.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    button.style.setProperty("--press-yaw", `${x * 6}deg`);
    button.style.setProperty("--press-pitch", `${-y * 6}deg`);
  });
  toolbar.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const button = event.target.closest("button");
    button?.style.removeProperty("--press-yaw");
    button?.style.removeProperty("--press-pitch");
  });

  trigger.addEventListener("click", () => {
    const open = panel.inert;
    if (open) centerActions();
    if (open && motion.matches) {
      const amplitude = compact.matches ? 1.5 : 2;
      const spread = compact.matches ? 0.5 : 2;
      for (const slot of slots) {
        const direction = Math.random() < 0.5 ? -1 : 1;
        const driftX = compact.matches ? 0 : direction * (amplitude + Math.random() * spread);
        slot.style.setProperty("--drift-x", `${driftX}px`);
        slot.style.setProperty("--drift-y", `${amplitude + Math.random() * spread}px`);
        slot.style.setProperty("--drift-time", `${3 + Math.random() * 1.5}s`);
      }
    }
    trigger.setAttribute("aria-expanded", String(open));
    panel.inert = !open;
    if (!open && confirmation.matches(":popover-open")) confirmation.hidePopover();
    if (!frame) drawConnections();
  });
  confirmation.addEventListener("beforetoggle", event => {
    if (event.newState !== "open") return;
    confirmationMotion = {
      start: performance.now(),
      x: (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 3),
      y: 3 + Math.random() * 2,
      speed: 1.3 + Math.random() * 0.5,
    };
    requestAnimationFrame(() => {
      if (confirmation.matches(":popover-open")) refreshConnections();
    });
  });
  window.addEventListener("pointerdown", event => {
    dismissingFromPage = confirmation.matches(":popover-open") &&
      !toolbar.contains(event.target) && !confirmation.contains(event.target);
    if (dismissingFromPage) event.stopPropagation();
  }, true);
  window.addEventListener("click", event => {
    if (!dismissingFromPage || event.detail === 0) return;
    dismissingFromPage = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  window.addEventListener("scroll", refreshConnections, { passive: true });
  panel.addEventListener("scroll", refreshConnections, { passive: true });

  window.addEventListener("resize", () => {
    if (!panel.inert) centerActions();
    refreshConnections();
  });
  motion.addEventListener("change", refreshConnections);
}
