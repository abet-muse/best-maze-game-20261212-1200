// Moonvault input: arrow keys and WASD walk the explorer, Enter confirms the
// title and summary screens, and a mouse click on a lit, already-seen tile asks
// the pathfinder to walk there. Every handler is a small named function so the
// wiring in game-main stays readable.

import { DIRECTIONS } from './maze-generator.js';

/** Keyboard map: arrows and WASD both steer, in screen direction order. */
export const KEY_TO_DIRECTION = {
  ArrowUp: DIRECTIONS[0],
  KeyW: DIRECTIONS[0],
  ArrowRight: DIRECTIONS[1],
  KeyD: DIRECTIONS[1],
  ArrowDown: DIRECTIONS[2],
  KeyS: DIRECTIONS[2],
  ArrowLeft: DIRECTIONS[3],
  KeyA: DIRECTIONS[3],
};

/** Attach keyboard steering and confirmation to the window. */
export function attachKeyboardControls(handlers) {
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      handlers.onConfirm();
      return;
    }
    const direction = KEY_TO_DIRECTION[event.code];
    if (direction) {
      event.preventDefault();
      handlers.onDirection(direction);
    }
  });
}

/** Attach mouse control: a click confirms menus, or names a tile to walk to. */
export function attachMouseControls(canvas, handlers) {
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const pixelX = (event.clientX - rect.left) * scaleX;
    const pixelY = (event.clientY - rect.top) * scaleY;
    handlers.onCanvasClick(pixelX, pixelY);
  });
}

/** Convert a canvas pixel into a maze cell, or null when the click misses the maze. */
export function pixelToMazeCell(pixelX, pixelY, maze, origin) {
  const x = Math.floor((pixelX - origin.x) / origin.tile);
  const y = Math.floor((pixelY - origin.y) / origin.tile);
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return null;
  return { x, y };
}
