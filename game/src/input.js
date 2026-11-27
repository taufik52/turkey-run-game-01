// Keyboard + mouse input. One job: turn raw events into the handful of
// intents the game reads (left, right, jump, hide, pause, mute, restart,
// and menu clicks), and keep a live pointer position for buttons.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const pointer = { x: -1, y: -1, clicked: false, inside: false };

  function codeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(codeOf(event));
    keys.add(codeOf(event));
  });
  window.addEventListener('keyup', (event) => keys.delete(codeOf(event)));
  window.addEventListener('blur', () => keys.clear());

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }
  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });
  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.clicked = true;
  });

  function consumeClick() {
    const was = pointer.clicked;
    pointer.clicked = false;
    return was;
  }

  return {
    get left() { return keys.has('ArrowLeft') || keys.has('KeyA'); },
    get right() { return keys.has('ArrowRight') || keys.has('KeyD'); },
    get down() { return keys.has('ArrowDown') || keys.has('KeyS'); },
    get jumpHeld() { return keys.has('ArrowUp') || keys.has('Space') || keys.has('KeyW'); },
    get pointer() { return pointer; },

    // Edge-triggered actions: true once per physical press.
    jumpPressed() { return pressed.has('ArrowUp') || pressed.has('Space') || pressed.has('KeyW'); },
    restartPressed() { return pressed.has('KeyR') || pressed.has('Enter'); },
    pausePressed() { return pressed.has('KeyP') || pressed.has('Escape'); },
    mutePressed() { return pressed.has('KeyM'); },
    anyKeyPressed() { return pressed.size > 0; },

    clickIn(box) {
      if (!pointer.clicked) return false;
      const hit = pointer.x >= box.x && pointer.x <= box.x + box.w
        && pointer.y >= box.y && pointer.y <= box.y + box.h;
      if (hit) pointer.clicked = false;
      return hit;
    },
    consumeClick,

    // Call once per frame, after the game has read this frame's presses.
    endFrame() { pressed.clear(); },
  };
}
