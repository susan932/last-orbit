// LAST ORBIT — input.js
// Keyboard + mouse, with edge-triggered presses: a key that was just pressed
// down this frame reports true once, then clears at the end of the frame, so
// orbit switches, pause and restart never double-fire.

export function createInput(canvas) {
  const held = new Set(); // codes held down right now
  const pressed = new Set(); // codes pressed down since the last endFrame()
  let mouse = { x: 0, y: 0, inside: false, movedAt: 0 };
  let mouseDown = false; // held mouse button fires, like holding Space
  let mouseClicked = false; // edge: a click this frame (start / restart / fire)

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'fire',
    Enter: 'start',
    KeyP: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
  };

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    // Arrows and Space would scroll the page; the game owns them.
    event.preventDefault();
    if (!held.has(event.code)) pressed.add(event.code);
    held.add(event.code);
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      inside: true,
      movedAt: performance.now(),
    };
  }
  function onMouseDown(event) {
    if (event.button !== 0) return;
    mouseDown = true;
    mouseClicked = true;
    onMouseMove(event);
  }
  function onMouseUp(event) {
    if (event.button !== 0) return;
    mouseDown = false;
  }
  function onBlur() {
    held.clear();
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    // Held-state queries (same-frame response, no lag).
    left: () => held.has('ArrowLeft') || held.has('KeyA'),
    right: () => held.has('ArrowRight') || held.has('KeyD'),
    firing: () => held.has('Space') || mouseDown,

    // Edge-triggered queries: true only on the frame the key went down.
    pressed(action) {
      for (const code of pressed) {
        if (KEYMAP[code] === action) return true;
      }
      return false;
    },
    clicked() {
      return mouseClicked;
    },
    mouse() {
      return mouse;
    },
    // Call once at the end of every frame: clears the edge-triggered sets.
    endFrame() {
      pressed.clear();
      mouseClicked = false;
    },
  };
}
