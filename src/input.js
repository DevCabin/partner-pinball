export function bindFlipperInput(buttons, onPress) {
  const sides = Object.keys(buttons);
  const pointers = { left: new Map(), right: new Map() };
  const keys = new Map();

  function held(side) {
    return pointers[side].size > 0 || [...keys.values()].includes(side);
  }

  function syncButtons() {
    for (const side of sides) buttons[side].dataset.held = String(held(side));
  }

  function releasePointer({ pointerId }) {
    let released = false;
    for (const side of sides) {
      if (pointers[side].delete(pointerId)) released = true;
    }
    if (released) syncButtons();
  }

  function clearTouches(sidesToClear) {
    let released = false;
    for (const side of sidesToClear) {
      for (const [id, type] of pointers[side]) {
        if (type !== 'touch') continue;
        pointers[side].delete(id);
        released = true;
      }
    }
    if (released) syncButtons();
  }

  function ifPointerIsActive(action) {
    try {
      action();
    } catch (error) {
      // A browser can end a pointer before applying a capture request.
      if (error.name !== 'NotFoundError') throw error;
    }
  }

  for (const side of sides) {
    const button = buttons[side];
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      // Avoid touch/pen compatibility mouse actions without changing mouse focus.
      if (event.pointerType === 'touch' || event.pointerType === 'pen') {
        event.preventDefault();
      }
      // A new press can reuse a pointer ID from a lost release.
      for (const map of Object.values(pointers)) map.delete(event.pointerId);
      pointers[side].set(event.pointerId, event.pointerType);
      ifPointerIsActive(() => button.setPointerCapture?.(event.pointerId));
      syncButtons();
      onPress();
    });
    // A long press can still raise a context menu after a canceled pointerdown.
    button.addEventListener('contextmenu', event => event.preventDefault());
    button.addEventListener('click', event => {
      // A click from assistive technology may not have a preceding pointer event.
      if (event.detail === 0) onPress();
    });
    button.addEventListener('lostpointercapture', event => {
      // A capture lost by the old button must not release a new hold elsewhere.
      if (pointers[side].delete(event.pointerId)) syncButtons();
    });
    for (const name of ['touchend', 'touchcancel']) {
      button.addEventListener(name, event => {
        // Only release touch holds here, and never release the other thumb.
        if (event.targetTouches.length === 0) clearTouches([side]);
      }, { passive: true });
    }
  }

  // Release by ID even if the pointer finishes outside the original button.
  for (const name of ['pointerup', 'pointercancel']) {
    window.addEventListener(name, releasePointer, { capture: true });
  }
  window.addEventListener('pointermove', event => {
    if ((event.pointerType === 'mouse' || event.pointerType === 'pen') &&
        (event.buttons & 1) === 0) releasePointer(event);
  }, { capture: true });
  for (const name of ['touchend', 'touchcancel']) {
    window.addEventListener(name, event => {
      if (event.touches.length === 0) clearTouches(sides);
    }, { capture: true, passive: true });
  }

  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target?.matches?.('input, textarea, select, [contenteditable]')) return;
    let side = event.code === 'ArrowLeft' ? 'left' : event.code === 'ArrowRight' ? 'right' : null;
    if (event.code === 'Space' || event.code === 'Enter') {
      side = sides.find(candidate => buttons[candidate] === event.target);
    }
    if (!side) return;
    event.preventDefault();
    if (event.repeat || keys.has(event.code)) return;
    keys.set(event.code, side);
    syncButtons();
    onPress();
  });

  window.addEventListener('keyup', event => {
    if (!keys.delete(event.code)) return;
    event.preventDefault();
    syncButtons();
  });

  function clear() {
    keys.clear();
    for (const side of sides) {
      const ids = [...pointers[side].keys()];
      pointers[side].clear();
      const button = buttons[side];
      for (const id of ids) {
        if (button.hasPointerCapture?.(id)) ifPointerIsActive(() => button.releasePointerCapture(id));
      }
    }
    syncButtons();
  }

  window.addEventListener('blur', clear);
  window.addEventListener('pagehide', clear);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear();
  });
  syncButtons();
  return { held, clear };
}
