// Keyboard and mouse state for Senja Kickoff.
//
// The player moves with WASD or the arrow keys, holds Shift to sprint,
// clicks the mouse to pass toward the aim point, and presses Space (or
// right-clicks) to shoot at the goal. The module keeps the raw state and
// offers small questions the match logic asks every frame.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: canvas.width / 2, y: canvas.height / 2, inside: false };
  const pressed = { pass: false, shoot: false };

  const KEY_ALIASES = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    KeyW: 'up',
    KeyS: 'down',
    KeyA: 'left',
    KeyD: 'right',
    ShiftLeft: 'sprint',
    ShiftRight: 'sprint',
    Space: 'shoot',
    KeyR: 'restart',
    KeyP: 'pause',
    Enter: 'start',
  };

  function onKeyDown(event) {
    const action = KEY_ALIASES[event.code];
    if (!action) return;
    if (action === 'shoot' && !event.repeat) pressed.shoot = true;
    if (action === 'restart' && !event.repeat) pressed.restart = true;
    if (action === 'start' && !event.repeat) pressed.start = true;
    if (action === 'pause' && !event.repeat) pressed.pause = true;
    keys.add(action);
    if (['up', 'down', 'left', 'right', 'shoot'].includes(action)) event.preventDefault();
  }

  function onKeyUp(event) {
    const action = KEY_ALIASES[event.code];
    if (action) keys.delete(action);
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onMouseMove(event) {
    const point = canvasPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  }

  function onMouseDown(event) {
    const point = canvasPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
    if (event.button === 0) pressed.pass = true;
    if (event.button === 2) pressed.shoot = true;
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('contextmenu', onContextMenu);

  return {
    // A unit move vector from the held movement keys, or zero.
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('left')) x -= 1;
      if (keys.has('right')) x += 1;
      if (keys.has('up')) y -= 1;
      if (keys.has('down')) y += 1;
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const length = Math.hypot(x, y);
      return { x: x / length, y: y / length };
    },

    sprinting() {
      return keys.has('sprint');
    },

    aim() {
      return { x: mouse.x, y: mouse.y };
    },

    // True once the mouse has moved over the canvas; the aim marker
    // stays hidden until then so staged screenshots stay clean.
    aimActive() {
      return mouse.inside;
    },

    // One-shot actions: each is true once after the press, then clears.
    takePass() {
      const value = pressed.pass;
      pressed.pass = false;
      return value;
    },

    takeShoot() {
      const value = pressed.shoot;
      pressed.shoot = false;
      return value;
    },

    takeRestart() {
      const value = pressed.restart;
      pressed.restart = false;
      return value;
    },

    takeStart() {
      const value = pressed.start;
      pressed.start = false;
      return value;
    },

    takePause() {
      const value = pressed.pause;
      pressed.pause = false;
      return value;
    },
  };
}
