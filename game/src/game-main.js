// Moonvault — The Sunken Maze: game entry point and state machine.
// One state object holds the run: the maze, the explorer, the explored map, the
// clock, the step counter and the lantern fuel. Landing on a cell is the single
// place where steps cost fuel and treasure is gathered, and the ?shot= scenes at
// the bottom stage real runs through those same functions for the screenshots.

import { LEVEL_PLANS, generateMazeLevel } from './maze-generator.js';
import { createExplorer, queueExplorerStep, queueExplorerRoute, updateExplorerMovement, findPathThroughMaze } from './explorer-player.js';
import { markCellsSeenAround, hasCellBeenSeen } from './minimap-map.js';
import { computeMazeOrigin, drawGameScene } from './lantern-render.js';
import { attachKeyboardControls, attachMouseControls, pixelToMazeCell } from './input-controls.js';
import { unlockAudioOnFirstGesture, playStepTick, playShardChime, playKeyFanfare, playGateUnlockSound, playWinArpeggio, playWallBump } from './ember-audio.js';

export const FUEL_PER_STEP = 0.55;
export const FUEL_PER_SHARD = 30;
export const FUEL_MAX = 100;
export const LANTERN_SIGHT_RADIUS = 2;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const queryParams = new URLSearchParams(window.location.search);
const baseSeed = Number(queryParams.get('seed') || '1') || 1;
const shotName = queryParams.get('shot');

/** Build the fresh state for one level, lantern refilled, map blank but for home. */
export function createLevelState(levelIndex) {
  const plan = LEVEL_PLANS[levelIndex];
  const maze = generateMazeLevel(plan.cols, plan.rows, baseSeed * 1000 + levelIndex * 101 + 7, plan.shards, plan.gates);
  const explorer = createExplorer(0, 0);
  const exploredCells = new Set();
  markCellsSeenAround(exploredCells, maze, 0, 0, LANTERN_SIGHT_RADIUS);
  return {
    maze,
    explorer,
    exploredCells,
    levelIndex,
    levelName: plan.name,
    screen: 'playing',
    elapsedSeconds: 0,
    pulseSeconds: 0,
    shardsTaken: 0,
    fuel: FUEL_MAX,
    message: 'Find the brass key — the EXIT gate will not open without it.',
    totalSteps: 0,
    totalElapsedSeconds: 0,
    totalShards: 0,
    frozen: false,
    stagedGlowBoost: 0,
  };
}

let state = createLevelState(0);
state.screen = 'title';

/** Announce the run to the hidden status line (screen readers and self-tests). */
export function announceRunStatus() {
  statusLine.textContent =
    `Moonvault level ${state.levelIndex + 1} of 3, screen ${state.screen}, ` +
    `steps ${state.explorer.stepsTaken}, time ${Math.floor(state.elapsedSeconds)} seconds, ` +
    `shards ${state.shardsTaken} of ${state.maze.shards.length}, ` +
    `key ${state.maze.keyTaken ? 'held' : 'not found'}, fuel ${Math.ceil(state.fuel)}, ` +
    `explorer at cell ${state.explorer.cellX},${state.explorer.cellY}.`;
}

/**
 * Everything that happens when the explorer lands on a cell: the lantern burns a
 * little fuel, the map fills in, a shard refills the lantern, the key opens the
 * gate in advance, and stepping into the portal with the key ends the level.
 */
export function applyLandingEffects(landedCell, silent) {
  state.fuel = Math.max(0, state.fuel - FUEL_PER_STEP);
  markCellsSeenAround(state.exploredCells, state.maze, landedCell.x, landedCell.y, LANTERN_SIGHT_RADIUS);
  if (!silent) playStepTick();
  for (const shard of state.maze.shards) {
    if (!shard.taken && shard.x === landedCell.x && shard.y === landedCell.y) {
      shard.taken = true;
      state.shardsTaken += 1;
      state.fuel = Math.min(FUEL_MAX, state.fuel + FUEL_PER_SHARD);
      state.message = 'Ember shard gathered — the lantern flares brighter!';
      if (!silent) playShardChime();
    }
  }
  if (!state.maze.keyTaken && state.maze.key.x === landedCell.x && state.maze.key.y === landedCell.y) {
    state.maze.keyTaken = true;
    state.message = 'The brass key! Now make for the glowing EXIT portal.';
    if (!silent) playKeyFanfare();
  }
  if (state.maze.exit.x === landedCell.x && state.maze.exit.y === landedCell.y) {
    if (state.maze.keyTaken) {
      completeCurrentLevel(silent);
    } else {
      state.message = 'The EXIT gate is locked — find the brass key first!';
      if (!silent) playWallBump();
    }
  }
  if (state.fuel <= 0) {
    state.message = 'Your lantern is dry — gather an ember shard to relight it!';
  }
  announceRunStatus();
}

/** Close out a level: fold its numbers into the run totals and show the summary. */
export function completeCurrentLevel(silent) {
  state.totalSteps += state.explorer.stepsTaken;
  state.totalElapsedSeconds += state.elapsedSeconds;
  state.totalShards += state.shardsTaken;
  if (!silent) {
    playGateUnlockSound();
    playWinArpeggio();
  }
  state.screen = state.levelIndex + 1 >= LEVEL_PLANS.length ? 'gameComplete' : 'levelComplete';
  announceRunStatus();
}

/** Move between screens and levels when the player confirms. */
export function confirmCurrentScreen() {
  unlockAudioOnFirstGesture();
  if (state.screen === 'title') {
    state.screen = 'playing';
    state.message = 'The lantern is lit. Find the brass key, mind your fuel.';
  } else if (state.screen === 'levelComplete') {
    const totals = {
      totalSteps: state.totalSteps,
      totalElapsedSeconds: state.totalElapsedSeconds,
      totalShards: state.totalShards,
    };
    state = createLevelState(state.levelIndex + 1);
    Object.assign(state, totals);
    state.message = 'A deeper dark. The lantern is refilled — for now.';
  } else if (state.screen === 'gameComplete') {
    state = createLevelState(0);
  }
  announceRunStatus();
}

/** Steer with the keyboard while playing; a blocked step bumps and clears clicks. */
export function steerExplorer(direction) {
  unlockAudioOnFirstGesture();
  if (state.screen !== 'playing' || state.frozen) return;
  if (!queueExplorerStep(state.explorer, state.maze, direction)) playWallBump();
}

/** Handle a canvas click: confirm menus, or walk to a seen tile in the maze. */
export function handleCanvasClick(pixelX, pixelY) {
  unlockAudioOnFirstGesture();
  if (state.screen !== 'playing') {
    confirmCurrentScreen();
    return;
  }
  if (state.frozen) return;
  const origin = computeMazeOrigin(state.maze);
  const cell = pixelToMazeCell(pixelX, pixelY, state.maze, origin);
  if (!cell) return;
  if (!hasCellBeenSeen(state.exploredCells, cell.x, cell.y)) {
    state.message = 'Too dark to path to — explore toward it first.';
    return;
  }
  if (queueExplorerRoute(state.explorer, state.maze, cell.x, cell.y)) {
    state.message = `Walking to the marked stone (${cell.x + 1}, ${cell.y + 1})…`;
  }
}

/** Walk the explorer instantly along a path, through the real landing effects. */
export function walkPathInstantly(path, suppressCompletion) {
  let x = state.explorer.cellX;
  let y = state.explorer.cellY;
  for (const direction of path) {
    x += direction.dx;
    y += direction.dy;
    state.explorer.cellX = x;
    state.explorer.cellY = y;
    state.explorer.renderX = x;
    state.explorer.renderY = y;
    state.explorer.facing = direction;
    state.explorer.stepsTaken += 1;
    const screenBefore = state.screen;
    applyLandingEffects({ x, y }, true);
    if (suppressCompletion && state.screen !== screenBefore) {
      state.screen = screenBefore;
      state.totalSteps -= state.explorer.stepsTaken;
      state.totalElapsedSeconds -= state.elapsedSeconds;
      state.totalShards -= state.shardsTaken;
    }
  }
}

/** The route a screenshot scene walks: entrance to the key, then on to the exit. */
export function computeShowcaseRoute() {
  const toKey = findPathThroughMaze(state.maze, 0, 0, state.maze.key.x, state.maze.key.y);
  const keyToExit = findPathThroughMaze(state.maze, state.maze.key.x, state.maze.key.y, state.maze.exit.x, state.maze.exit.y);
  return { toKey: toKey || [], keyToExit: keyToExit || [] };
}

/**
 * Stage the title scene as a run already under way, so the cover sells live
 * gameplay behind its compact banner: walk the real route to the nearest ember
 * shard (12 steps from the door), then six more steps toward the brass key —
 * 18 steps in all, one shard gathered, the lantern a little below full, the
 * minimap filled along the walked corridors and the explorer lit mid-maze.
 */
export function stageStartScene() {
  state = createLevelState(0);
  state.frozen = true;
  let shardRoute = null;
  for (const shard of state.maze.shards) {
    const path = findPathThroughMaze(state.maze, 0, 0, shard.x, shard.y);
    if (path && (!shardRoute || path.length < shardRoute.length)) shardRoute = path;
  }
  if (shardRoute) walkPathInstantly(shardRoute, true);
  const toKeyFromHere = findPathThroughMaze(state.maze, state.explorer.cellX, state.explorer.cellY, state.maze.key.x, state.maze.key.y) || [];
  walkPathInstantly(toKeyFromHere.slice(0, Math.max(0, 18 - state.explorer.stepsTaken)), true);
  state.elapsedSeconds = 37;
  state.pulseSeconds = 2.2;
  state.screen = 'title';
  state.message = 'Ember shard gathered — the brass key lies deeper in the dark.';
}

/** Stage mid-exploration: a real wander toward the key and a shard, map half filled. */
export function stageExploreScene() {
  state = createLevelState(0);
  state.screen = 'playing';
  state.frozen = true;
  const { toKey } = computeShowcaseRoute();
  const halfway = Math.max(4, Math.floor(toKey.length * 0.6));
  walkPathInstantly(toKey.slice(0, halfway), true);
  // Detour toward the farthest ember shard, the way a real explorer tours a maze:
  // the extra walked stones are what fill the minimap to about half.
  let detour = null;
  for (const shard of state.maze.shards) {
    if (shard.taken) continue;
    const path = findPathThroughMaze(state.maze, state.explorer.cellX, state.explorer.cellY, shard.x, shard.y);
    if (path && (!detour || path.length > detour.length)) detour = path;
  }
  if (detour) walkPathInstantly(detour.slice(0, Math.min(detour.length, 16)), true);
  state.elapsedSeconds = 74;
  state.pulseSeconds = 2.4;
  state.message = 'Halfway mapped — the key lies deeper in the dark.';
}

/**
 * Stage the exit scene on LEVEL 2, where the one-way gates live: key in hand,
 * one stone from the glowing EXIT portal (exit at 6,12), with the north-pointing
 * one-way gate on the 2,12–2,13 edge about three tiles west of the explorer's
 * staged lantern light. The staged glow boost widens this scene's lantern
 * radius through the renderer's own parameter so both the portal and the gate
 * arrow read at a glance, without lighting the whole map.
 */
export function stageGateScene() {
  state = createLevelState(1);
  state.screen = 'playing';
  state.frozen = true;
  const { toKey, keyToExit } = computeShowcaseRoute();
  walkPathInstantly(toKey, true);
  walkPathInstantly(keyToExit.slice(0, Math.max(0, keyToExit.length - 1)), true);
  state.elapsedSeconds = 226;
  state.pulseSeconds = 3.1;
  state.fuel = 88;
  state.stagedGlowBoost = 1.5;
  state.message = 'Key in hand at the EXIT portal — mind the ► one-way gate behind you!';
}

/** Stage the summary scene: the full run walked, level complete panel showing. */
export function stageWinScene() {
  state = createLevelState(0);
  state.frozen = true;
  const { toKey, keyToExit } = computeShowcaseRoute();
  walkPathInstantly(toKey, true);
  walkPathInstantly(keyToExit, false);
  state.elapsedSeconds = 171;
  state.pulseSeconds = 0.8;
  state.screen = 'levelComplete';
  state.message = 'Escaped! The vault door sighs shut behind you.';
}

/** Pick and stage the screenshot scene named by ?shot=, if any. */
export function stageRequestedShotScene() {
  if (shotName === 'explore') stageExploreScene();
  else if (shotName === 'gate') stageGateScene();
  else if (shotName === 'win') stageWinScene();
  else if (shotName === 'start') stageStartScene();
  announceRunStatus();
}

attachKeyboardControls({
  onDirection: steerExplorer,
  onConfirm: confirmCurrentScreen,
});
attachMouseControls(canvas, { onCanvasClick: handleCanvasClick });

stageRequestedShotScene();
window.__moonvault = state;
Object.defineProperty(window, '__moonvaultLive', { get: () => state });

let lastTimestamp = null;

/** The render loop: advance the clock and the glide, then draw one frame. */
export function runAnimationFrame(timestamp) {
  if (lastTimestamp === null) lastTimestamp = timestamp;
  const deltaSeconds = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  if (!state.frozen) {
    state.pulseSeconds += deltaSeconds;
    if (state.screen === 'playing') {
      state.elapsedSeconds += deltaSeconds;
      const landedCell = updateExplorerMovement(state.explorer, deltaSeconds);
      if (landedCell) applyLandingEffects(landedCell, false);
    }
  }
  drawGameScene(ctx, state);
  window.__moonvault = state;
  requestAnimationFrame(runAnimationFrame);
}

announceRunStatus();
requestAnimationFrame(runAnimationFrame);
