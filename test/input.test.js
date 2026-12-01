import assert from 'node:assert/strict';
import test from 'node:test';
import { bindFlipperInput } from '../src/input.js';

class Button extends EventTarget {
  dataset = {};
  captures = new Set();

  setPointerCapture(id) { this.captures.add(id); }
  hasPointerCapture(id) { return this.captures.has(id); }
  releasePointerCapture(id) { this.captures.delete(id); }
}

function fire(target, name, props = {}) {
  const event = Object.assign(new Event(name, { cancelable: true }), props);
  return target.dispatchEvent(event);
}

test('flipper defaults and hold tracking are scoped by input type', () => {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  try {
    const left = new Button();
    const right = new Button();
    let presses = 0;
    const input = bindFlipperInput({ left, right }, () => { presses += 1; });
    const touch = (pointerId) => ({ button: 0, pointerId, pointerType: 'touch' });

    assert.equal(fire(left, 'pointerdown', touch(1)), false);
    assert.equal(fire(right, 'pointerdown', touch(2)), false);
    assert.equal(left.hasPointerCapture(1), true);
    assert.equal(right.hasPointerCapture(2), true);
    assert.equal(fire(left, 'contextmenu'), false);
    assert.equal(input.held('left'), true);
    assert.equal(input.held('right'), true);

    fire(left, 'pointercancel', touch(1));
    assert.equal(left.dataset.held, 'false');
    assert.equal(right.dataset.held, 'true');
    fire(right, 'pointerup', touch(2));
    assert.equal(right.dataset.held, 'false');

    assert.equal(fire(left, 'pointerdown', { ...touch(3), pointerType: 'mouse' }), true);
    fire(left, 'pointerup', { pointerId: 3 });
    assert.equal(fire(left, 'click', { detail: 1 }), true);
    assert.equal(presses, 3);
    assert.equal(fire(left, 'click', { detail: 0 }), true);
    assert.equal(presses, 4);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});
