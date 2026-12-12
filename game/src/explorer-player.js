// Moonvault explorer movement: the explorer glides smoothly from cell to cell along
// a queue of steps. Keyboard turns append single steps; a mouse click asks the
// breadth-first pathfinder for a route through open passages and one-way gates,
// and the explorer walks it tile by tile, counting every step it lands.

import { DIRECTIONS, canTraverseCell, cellAt } from './maze-generator.js';

/** Create the explorer at the maze entrance with a smooth render position. */
export function createExplorer(startX, startY) {
  return {
    cellX: startX,
    cellY: startY,
    renderX: startX,
    renderY: startY,
    facing: DIRECTIONS[2],
    stepQueue: [],
    stepsTaken: 0,
    moving: false,
  };
}

/** Breadth-first route from (fromX, fromY) to (toX, toY) honouring one-way gates. */
export function findPathThroughMaze(maze, fromX, fromY, toX, toY) {
  if (fromX === toX && fromY === toY) return [];
  const key = (x, y) => y * maze.cols + x;
  const cameFrom = new Map();
  const seen = new Set([key(fromX, fromY)]);
  const queue = [{ x: fromX, y: fromY }];
  let head = 0;
  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    for (const direction of DIRECTIONS) {
      if (!canTraverseCell(maze, current.x, current.y, direction)) continue;
      const nx = current.x + direction.dx;
      const ny = current.y + direction.dy;
      if (seen.has(key(nx, ny))) continue;
      seen.add(key(nx, ny));
      cameFrom.set(key(nx, ny), { x: current.x, y: current.y, direction });
      if (nx === toX && ny === toY) {
        const path = [];
        let node = { x: nx, y: ny };
        while (!(node.x === fromX && node.y === fromY)) {
          const step = cameFrom.get(key(node.x, node.y));
          path.unshift(step.direction);
          node = { x: step.x, y: step.y };
        }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

/** Queue a single keyboard step when the passage (and any gate) allows it. */
export function queueExplorerStep(explorer, maze, direction) {
  const anchorX = explorer.stepQueue.length > 0
    ? explorer.stepQueue[explorer.stepQueue.length - 1].toX
    : explorer.cellX;
  const anchorY = explorer.stepQueue.length > 0
    ? explorer.stepQueue[explorer.stepQueue.length - 1].toY
    : explorer.cellY;
  if (!canTraverseCell(maze, anchorX, anchorY, direction)) return false;
  explorer.stepQueue.push({
    toX: anchorX + direction.dx,
    toY: anchorY + direction.dy,
    direction,
  });
  if (explorer.stepQueue.length > 6) explorer.stepQueue.shift();
  return true;
}

/** Replace the queue with a clicked route: walk to the clicked visible tile. */
export function queueExplorerRoute(explorer, maze, targetX, targetY) {
  const anchorX = explorer.stepQueue.length > 0
    ? explorer.stepQueue[explorer.stepQueue.length - 1].toX
    : explorer.cellX;
  const anchorY = explorer.stepQueue.length > 0
    ? explorer.stepQueue[explorer.stepQueue.length - 1].toY
    : explorer.cellY;
  const path = findPathThroughMaze(maze, anchorX, anchorY, targetX, targetY);
  if (!path || path.length === 0) return false;
  explorer.stepQueue = [];
  let x = anchorX;
  let y = anchorY;
  for (const direction of path) {
    x += direction.dx;
    y += direction.dy;
    explorer.stepQueue.push({ toX: x, toY: y, direction });
  }
  return true;
}

const EXPLORER_SPEED_TILES_PER_SECOND = 6.5;

/**
 * Advance the glide. Returns the cell the explorer just landed on when a step
 * completes (so the game can count it, drain fuel and test for treasure), or null.
 */
export function updateExplorerMovement(explorer, deltaSeconds) {
  let landedCell = null;
  if (explorer.stepQueue.length === 0) {
    explorer.moving = false;
    return null;
  }
  explorer.moving = true;
  let travel = EXPLORER_SPEED_TILES_PER_SECOND * deltaSeconds;
  while (travel > 0 && explorer.stepQueue.length > 0) {
    const target = explorer.stepQueue[0];
    explorer.facing = target.direction;
    const dx = target.toX - explorer.renderX;
    const dy = target.toY - explorer.renderY;
    const distance = Math.hypot(dx, dy);
    if (distance <= travel) {
      explorer.renderX = target.toX;
      explorer.renderY = target.toY;
      explorer.cellX = target.toX;
      explorer.cellY = target.toY;
      explorer.stepsTaken += 1;
      landedCell = { x: target.toX, y: target.toY };
      explorer.stepQueue.shift();
      travel -= distance;
    } else {
      explorer.renderX += (dx / distance) * travel;
      explorer.renderY += (dy / distance) * travel;
      travel = 0;
    }
  }
  return landedCell;
}

/** True when (x, y) names a real cell of this maze. */
export function isCellInsideMaze(maze, x, y) {
  return cellAt(maze, x, y) !== null;
}
