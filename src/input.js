export function bindFlipperInput(buttons, onPress) {
  const sides = Object.keys(buttons);
  const pointers = { left: new Set(), right: new Set() };
  const keys = new Map();

  function held(side) {
    return pointers[side].size > 0 || [...keys.values()].includes(side);
  }

  function syncButtons() {
    for (const side of sides) buttons[side].dataset.held = String(held(side));
  }

  for (const side of sides) {
    const button = buttons[side];
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || pointers[side].has(event.pointerId)) return;
      // Avoid touch/pen compatibility mouse actions without changing mouse focus.
      if (event.pointerType === 'touch' || event.pointerType === 'pen') {
        event.preventDefault();
      }
      pointers[side].add(event.pointerId);
      button.setPointerCapture(event.pointerId);
      syncButtons();
      onPress();
    });
    // A long press can still raise a context menu after a canceled pointerdown.
    button.addEventListener('contextmenu', event => event.preventDefault());
    button.addEventListener('click', event => {
      // A click from assistive technology may not have a preceding pointer event.
      if (event.detail === 0) onPress();
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(name, event => {
        pointers[side].delete(event.pointerId);
        syncButtons();
      });
    }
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
      for (const id of pointers[side]) {
        if (buttons[side].hasPointerCapture(id)) buttons[side].releasePointerCapture(id);
      }
      pointers[side].clear();
    }
    syncButtons();
  }

  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear();
  });
  syncButtons();
  return { held, clear };
}
