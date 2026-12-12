// Moonvault maze generation: a seeded mulberry32 random source, an iterative
// recursive-backtracker carve, a sprinkle of loop openings so most dead ends offer a
// second way through, and breadth-first distances used to place the exit, the brass
// key and the ember shards in cells that are genuinely worth the walk.

/** Direction table shared by the carver, the pathfinder and the renderer. */
export const DIRECTIONS = [
  { name: 'north', dx: 0, dy: -1, wall: 0, oppositeWall: 2 },
  { name: 'east', dx: 1, dy: 0, wall: 1, oppositeWall: 3 },
  { name: 'south', dx: 0, dy: 1, wall: 2, oppositeWall: 0 },
  { name: 'west', dx: -1, dy: 0, wall: 3, oppositeWall: 1 },
];

/** Deterministic random source: the same seed always carves the same labyrinth. */
export function createSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A blank grid of walled cells: walls are [north, east, south, west] per cell. */
export function createWalledGrid(cols, rows) {
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      cells.push({ x, y, walls: [true, true, true, true], visitedByCarver: false });
    }
  }
  return cells;
}

/** The cell at (x, y), or null when the point lies outside the labyrinth. */
export function cellAt(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return null;
  return maze.cells[y * maze.cols + x];
}

/** True when no wall stands between two neighbouring cells in the given direction. */
export function isPassageOpen(maze, x, y, direction) {
  const cell = cellAt(maze, x, y);
  return cell !== null && !cell.walls[direction.wall];
}

/**
 * Canonical key for the edge crossed when leaving (x, y) in `direction`: the same
 * edge gets the same key from either side, so a one-way gate stored on it is found
 * whichever way the explorer approaches.
 */
export function oneWayEdgeKey(x, y, direction) {
  if (direction.name === 'east') return `${x},${y},H`;
  if (direction.name === 'west') return `${x - 1},${y},H`;
  if (direction.name === 'south') return `${x},${y},V`;
  return `${x},${y - 1},V`;
}

/**
 * True when the explorer may actually travel from (x, y) in `direction`: the
 * passage must be open, and if a one-way gate guards that edge it must be crossed
 * in the arrow's direction, never against it.
 */
export function canTraverseCell(maze, x, y, direction) {
  if (!isPassageOpen(maze, x, y, direction)) return false;
  const gates = maze.oneWayGates || [];
  const edge = oneWayEdgeKey(x, y, direction);
  for (const gate of gates) {
    if (gate.edge === edge && gate.allowedDirectionName !== direction.name) return false;
  }
  return true;
}

/**
 * Mark a few open passages as one-way gates (levels 2 and 3): each gate sits on an
 * edge away from the entrance, the exit and the key, and may only be crossed in its
 * arrow direction, which quietly reroutes any run that leans on it backwards.
 */
export function generateOneWayGates(maze, random, gateCount) {
  const gates = [];
  const usedEdges = new Set();
  let guard = 0;
  while (gates.length < gateCount && guard < 400) {
    guard += 1;
    const x = Math.floor(random() * maze.cols);
    const y = Math.floor(random() * maze.rows);
    const direction = DIRECTIONS[Math.floor(random() * DIRECTIONS.length)];
    if (!isPassageOpen(maze, x, y, direction)) continue;
    const nx = x + direction.dx;
    const ny = y + direction.dy;
    const nearSpecial = (cx, cy) =>
      Math.abs(cx) + Math.abs(cy) <= 2 ||
      (Math.abs(cx - maze.exit.x) + Math.abs(cy - maze.exit.y) <= 1) ||
      (Math.abs(cx - maze.key.x) + Math.abs(cy - maze.key.y) <= 1);
    if (nearSpecial(x, y) || nearSpecial(nx, ny)) continue;
    const edge = oneWayEdgeKey(x, y, direction);
    if (usedEdges.has(edge)) continue;
    usedEdges.add(edge);
    gates.push({ x, y, directionIndex: DIRECTIONS.indexOf(direction), allowedDirectionName: direction.name, edge });
  }
  return gates;
}

/** Carve a perfect maze with an iterative recursive backtracker, then open loops. */
export function carveLabyrinth(maze, random) {
  const start = cellAt(maze, 0, 0);
  start.visitedByCarver = true;
  const stack = [start];
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = [];
    for (const direction of DIRECTIONS) {
      const next = cellAt(maze, current.x + direction.dx, current.y + direction.dy);
      if (next && !next.visitedByCarver) options.push({ direction, next });
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[Math.floor(random() * options.length)];
    current.walls[pick.direction.wall] = false;
    pick.next.walls[pick.direction.oppositeWall] = false;
    pick.next.visitedByCarver = true;
    stack.push(pick.next);
  }
  // Knock a few extra walls down so the maze has loops: a wrong turn then costs a
  // detour rather than a full backtrack, and two routes race to the key.
  const loopCount = Math.floor(maze.cols * maze.rows * 0.07);
  for (let i = 0; i < loopCount; i += 1) {
    const x = Math.floor(random() * maze.cols);
    const y = Math.floor(random() * maze.rows);
    const direction = DIRECTIONS[Math.floor(random() * DIRECTIONS.length)];
    const next = cellAt(maze, x + direction.dx, y + direction.dy);
    const cell = cellAt(maze, x, y);
    if (cell && next) {
      cell.walls[direction.wall] = false;
      next.walls[direction.oppositeWall] = false;
    }
  }
}

/** Breadth-first distances from (startX, startY) through open passages. */
export function computeCellDistances(maze, startX, startY) {
  const distances = new Array(maze.cols * maze.rows).fill(-1);
  const queue = [{ x: startX, y: startY }];
  distances[startY * maze.cols + startX] = 0;
  let head = 0;
  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    const base = distances[current.y * maze.cols + current.x];
    for (const direction of DIRECTIONS) {
      if (!isPassageOpen(maze, current.x, current.y, direction)) continue;
      const nx = current.x + direction.dx;
      const ny = current.y + direction.dy;
      if (distances[ny * maze.cols + nx] === -1) {
        distances[ny * maze.cols + nx] = base + 1;
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return distances;
}

/** The reachable cell with the greatest distance from the start. */
export function findFarthestCell(maze, distances) {
  let best = { x: 0, y: 0 };
  let bestDistance = -1;
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const d = distances[y * maze.cols + x];
      if (d > bestDistance) {
        bestDistance = d;
        best = { x, y };
      }
    }
  }
  return best;
}

/**
 * Choose where the treasures sit: the exit is the farthest cell from the entrance,
 * the brass key hides in a far cell far from the exit too, and ember shards scatter
 * over the remaining deep cells, spread apart so collecting them tours the maze.
 */
export function placeTreasures(maze, random, shardCount) {
  const fromStart = computeCellDistances(maze, 0, 0);
  const exit = findFarthestCell(maze, fromStart);
  const fromExit = computeCellDistances(maze, exit.x, exit.y);
  let key = { x: maze.cols - 1, y: 0 };
  let keyScore = -1;
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const score = fromStart[y * maze.cols + x] + fromExit[y * maze.cols + x];
      if (score > keyScore && !(x === exit.x && y === exit.y) && !(x === 0 && y === 0)) {
        keyScore = score;
        key = { x, y };
      }
    }
  }
  const deepCells = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const d = fromStart[y * maze.cols + x];
      if (d >= 6 && !(x === exit.x && y === exit.y) && !(x === key.x && y === key.y)) {
        deepCells.push({ x, y, d });
      }
    }
  }
  // Shuffle deterministically, then greedily keep shards that sit apart.
  for (let i = deepCells.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const swap = deepCells[i];
    deepCells[i] = deepCells[j];
    deepCells[j] = swap;
  }
  const shards = [];
  for (const candidate of deepCells) {
    if (shards.length >= shardCount) break;
    const apart = shards.every((s) => Math.abs(s.x - candidate.x) + Math.abs(s.y - candidate.y) >= 5);
    if (apart) shards.push({ x: candidate.x, y: candidate.y, taken: false });
  }
  for (const candidate of deepCells) {
    if (shards.length >= shardCount) break;
    if (!shards.some((s) => s.x === candidate.x && s.y === candidate.y)) {
      shards.push({ x: candidate.x, y: candidate.y, taken: false });
    }
  }
  return { exit, key, shards };
}

/** Breadth-first reachability that honours walls and the current one-way gates. */
export function findGateAwareReachableCells(maze, startX, startY) {
  const reached = new Set([`${startX},${startY}`]);
  const queue = [{ x: startX, y: startY }];
  let head = 0;
  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    for (const direction of DIRECTIONS) {
      if (!canTraverseCell(maze, current.x, current.y, direction)) continue;
      const nx = current.x + direction.dx;
      const ny = current.y + direction.dy;
      if (!reached.has(`${nx},${ny}`)) {
        reached.add(`${nx},${ny}`);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return reached;
}

/**
 * Keep the level provably finishable: with the gates in place, the entrance must
 * reach the key and the exit, and the key must reach the exit. Gates that break
 * that promise are removed, last placed first, until the promise holds again.
 */
export function filterOneWayGatesForSolvability(maze, gates) {
  const kept = [...gates];
  const isSolvable = () => {
    maze.oneWayGates = kept;
    const fromStart = findGateAwareReachableCells(maze, 0, 0);
    if (!fromStart.has(`${maze.key.x},${maze.key.y}`)) return false;
    if (!fromStart.has(`${maze.exit.x},${maze.exit.y}`)) return false;
    const fromKey = findGateAwareReachableCells(maze, maze.key.x, maze.key.y);
    return fromKey.has(`${maze.exit.x},${maze.exit.y}`);
  };
  while (kept.length > 0 && !isSolvable()) kept.pop();
  maze.oneWayGates = kept;
  return kept;
}

/** Build one complete level: carve the maze, place treasures, then set its gates. */
export function generateMazeLevel(cols, rows, seed, shardCount, gateCount) {
  const random = createSeededRandom(seed);
  const maze = { cols, rows, cells: createWalledGrid(cols, rows) };
  carveLabyrinth(maze, random);
  const treasures = placeTreasures(maze, random, shardCount);
  maze.exit = treasures.exit;
  maze.key = treasures.key;
  maze.shards = treasures.shards;
  maze.keyTaken = false;
  maze.oneWayGates = filterOneWayGatesForSolvability(maze, generateOneWayGates(maze, random, gateCount || 0));
  return maze;
}

/** The three Moonvault depths: each is wider, taller and richer than the last. */
export const LEVEL_PLANS = [
  { cols: 15, rows: 11, shards: 4, gates: 0, name: 'The Drowned Threshold' },
  { cols: 21, rows: 15, shards: 6, gates: 4, name: 'The Sunken Galleries' },
  { cols: 27, rows: 19, shards: 8, gates: 7, name: 'The Heart of the Moonvault' },
];
