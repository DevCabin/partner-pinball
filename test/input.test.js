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

    fire(window, 'pointercancel', touch(1));
    assert.equal(left.dataset.held, 'false');
    assert.equal(right.dataset.held, 'true');
    fire(window, 'pointerup', touch(2));
    assert.equal(right.dataset.held, 'false');

    assert.equal(fire(left, 'pointerdown', { ...touch(3), pointerType: 'mouse' }), true);
    fire(window, 'pointerup', { pointerId: 3 });
    assert.equal(fire(left, 'click', { detail: 1 }), true);
    assert.equal(presses, 3);
    assert.equal(fire(left, 'click', { detail: 0 }), true);
    assert.equal(presses, 4);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test('a release observed outside the button clears only its pointer', () => {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  try {
    const left = new Button(), right = new Button();
    const input = bindFlipperInput({ left, right }, () => {});
    fire(left, 'pointerdown', { button: 0, pointerId: 11, pointerType: 'touch' });
    fire(right, 'pointerdown', { button: 0, pointerId: 12, pointerType: 'touch' });
    fire(window, 'pointerup', { pointerId: 11 });
    assert.equal(input.held('left'), false);
    assert.equal(input.held('right'), true);
    fire(window, 'pointercancel', { pointerId: 12 });
    assert.equal(input.held('right'), false);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test('touch endings recover missing pointer releases without clearing a held mouse or other thumb', () => {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  try {
    const left = new Button(), right = new Button();
    const input = bindFlipperInput({ left, right }, () => {});
    fire(left, 'pointerdown', { button: 0, pointerId: 11, pointerType: 'touch' });
    fire(right, 'pointerdown', { button: 0, pointerId: 12, pointerType: 'touch' });
    fire(left, 'touchend', { touches: [{}], targetTouches: [] });
    assert.equal(input.held('left'), false);
    assert.equal(input.held('right'), true);

    fire(left, 'pointerdown', { button: 0, pointerId: 1, pointerType: 'mouse' });
    fire(window, 'touchcancel', { touches: [], targetTouches: [] });
    assert.equal(input.held('right'), false);
    assert.equal(input.held('left'), true);
    fire(window, 'pointermove', { pointerId: 1, pointerType: 'mouse', buttons: 0 });
    assert.equal(input.held('left'), false);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test('lost capture or page exit cannot leave stale input behind', () => {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  try {
    const left = new Button(), right = new Button();
    const input = bindFlipperInput({ left, right }, () => {});
    left.setPointerCapture = () => { throw new DOMException('Inactive pointer', 'NotFoundError'); };
    fire(left, 'pointerdown', { button: 0, pointerId: 11, pointerType: 'touch' });
    assert.equal(input.held('left'), true);
    fire(window, 'pointercancel', { pointerId: 11 });
    assert.equal(input.held('left'), false);

    fire(right, 'pointerdown', { button: 0, pointerId: 12, pointerType: 'touch' });
    fire(right, 'lostpointercapture', { pointerId: 12 });
    assert.equal(input.held('right'), false);

    fire(right, 'pointerdown', { button: 0, pointerId: 13, pointerType: 'touch' });
    fire(window, 'keydown', { code: 'ArrowLeft' });
    assert.equal(input.held('left'), true);
    assert.equal(input.held('right'), true);
    fire(window, 'pagehide');
    assert.equal(input.held('left'), false);
    assert.equal(input.held('right'), false);
    assert.equal(right.hasPointerCapture(13), false);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});
