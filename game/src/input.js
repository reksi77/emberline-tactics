// Input: mouse clicks/hovers and keyboard, translated into game intents.
// Coordinates are converted into the fixed 1280x720 logical space so the
// game logic never cares how big the window is.

import { LAYOUT, tileAtPixel } from './render-board.js';

export function attachInput(canvas, handlers) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * LAYOUT.width,
      y: (event.clientY - rect.top) / rect.height * LAYOUT.height,
    };
  }
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    handlers.onHover(p, tileAtPixel(p.x, p.y));
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    if (event.button === 2) { handlers.onCancel(); return; }
    handlers.onClick(p, tileAtPixel(p.x, p.y));
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    handlers.onKey(key);
  });
}
