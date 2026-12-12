// Moonvault rendering: a torch-lit stone labyrinth on the left of the stage and a
// brass-and-parchment side panel on the right carrying the HUD (time, steps,
// level, shards, key, lantern fuel) and the filling-in minimap. Walls are drawn
// as bevelled stone, the exit is a glowing teal portal behind a golden gate, and
// a darkness layer with a warm lantern glow keeps far corridors in shadow — the
// glow shrinks as the lantern fuel burns down.

import { drawExploredMinimap } from './minimap-map.js';

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;
export const MAZE_AREA = { x: 20, y: 20, width: 848, height: 680 };
export const PANEL_AREA = { x: 888, y: 20, width: 372, height: 680 };

/** Pixel size of one maze cell for this level, fitted inside the maze area. */
export function computeTileSize(maze) {
  return Math.floor(Math.min(MAZE_AREA.width / maze.cols, MAZE_AREA.height / maze.rows));
}

/** The pixel rectangle the maze actually occupies once centred in its area. */
export function computeMazeOrigin(maze) {
  const tile = computeTileSize(maze);
  return {
    tile,
    x: MAZE_AREA.x + Math.floor((MAZE_AREA.width - tile * maze.cols) / 2),
    y: MAZE_AREA.y + Math.floor((MAZE_AREA.height - tile * maze.rows) / 2),
  };
}

/** Format a run time as M:SS for the HUD and the summary screens. */
export function formatClockTime(totalSeconds) {
  const whole = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Checkerboard stone floor: two deep blue-greys alternating cell by cell. */
export function drawStoneFloorTiles(ctx, maze, origin) {
  const { tile } = origin;
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#232038' : '#272442';
      ctx.fillRect(origin.x + x * tile, origin.y + y * tile, tile, tile);
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(origin.x + x * tile, origin.y + y * tile, tile, 2);
    }
  }
}

/** A glowing orange ember shard, drawn as a faceted diamond with a halo. */
export function drawEmberShard(ctx, cx, cy, tile, pulseSeconds) {
  const flicker = 1 + Math.sin(pulseSeconds * 3 + cx * 0.7 + cy) * 0.12;
  const r = tile * 0.26 * flicker;
  ctx.save();
  // A soft, small warm-amber halo — deliberately tighter and warmer than the
  // EXIT portal's broad teal glow, so a lit shard reads as treasure, not exit.
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, tile * 0.85);
  halo.addColorStop(0, 'rgba(255,150,50,0.55)');
  halo.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - tile * 0.85, cy - tile * 0.85, tile * 1.7, tile * 1.7);
  ctx.shadowColor = 'rgba(255,150,50,0.9)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.7, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.7, cy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.55);
  ctx.lineTo(cx + r * 0.36, cy);
  ctx.lineTo(cx, cy + r * 0.55);
  ctx.lineTo(cx - r * 0.36, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The brass key: a ring bow, a shaft and two teeth, in bright gold. */
export function drawBrassKey(ctx, cx, cy, tile, pulseSeconds) {
  const bob = Math.sin(pulseSeconds * 2.2 + cx) * tile * 0.04;
  const y = cy + bob;
  const s = tile / 34;
  ctx.save();
  const halo = ctx.createRadialGradient(cx, y, 0, cx, y, tile * 0.75);
  halo.addColorStop(0, 'rgba(255,215,80,0.45)');
  halo.addColorStop(1, 'rgba(255,215,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - tile * 0.75, y - tile * 0.75, tile * 1.5, tile * 1.5);
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3.4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx - 8 * s, y, 6.4 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 2 * s, y);
  ctx.lineTo(cx + 12 * s, y);
  ctx.moveTo(cx + 8 * s, y);
  ctx.lineTo(cx + 8 * s, y + 5.5 * s);
  ctx.moveTo(cx + 12 * s, y);
  ctx.lineTo(cx + 12 * s, y + 7 * s);
  ctx.stroke();
  ctx.restore();
}

/** The exit: a pulsing teal portal ring, an EXIT sign, and golden gate bars while locked. */
export function drawExitPortal(ctx, maze, origin, hasKey, pulseSeconds) {
  const { tile } = origin;
  const cx = origin.x + (maze.exit.x + 0.5) * tile;
  const cy = origin.y + (maze.exit.y + 0.5) * tile;
  const pulse = 1 + Math.sin(pulseSeconds * 2.6) * 0.1;
  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, tile * 1.15);
  halo.addColorStop(0, 'rgba(46,230,200,0.55)');
  halo.addColorStop(1, 'rgba(46,230,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - tile * 1.15, cy - tile * 1.15, tile * 2.3, tile * 2.3);
  ctx.strokeStyle = '#2ee6c8';
  ctx.lineWidth = Math.max(3, tile * 0.11);
  ctx.beginPath();
  ctx.arc(cx, cy, tile * 0.36 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(180,255,244,0.85)';
  ctx.lineWidth = Math.max(1.5, tile * 0.045);
  ctx.beginPath();
  ctx.arc(cx, cy, tile * 0.26 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0b3d36';
  ctx.beginPath();
  ctx.arc(cx, cy, tile * 0.2, 0, Math.PI * 2);
  ctx.fill();
  if (!hasKey) {
    ctx.strokeStyle = '#e8b93e';
    ctx.lineWidth = Math.max(2.5, tile * 0.08);
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * tile * 0.18, cy - tile * 0.34);
      ctx.lineTo(cx + i * tile * 0.18, cy + tile * 0.34);
      ctx.stroke();
    }
  }
  ctx.font = `bold ${Math.max(11, Math.floor(tile * 0.42))}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8ffce9';
  ctx.shadowColor = 'rgba(46,230,200,0.9)';
  ctx.shadowBlur = 8;
  // On the top row the sign hangs below the portal so the maze edge never clips it.
  const labelY = maze.exit.y === 0 ? cy + tile * 0.92 : cy - tile * 0.48;
  ctx.fillText('EXIT', cx, labelY);
  ctx.restore();
}

/** Arrow gates across one-way passages: a large bright brass arrow on a dark plaque, pointing the allowed way. */
export function drawOneWayGateArrows(ctx, maze, origin) {
  const { tile } = origin;
  ctx.save();
  for (const gate of maze.oneWayGates || []) {
    const dir = [{ dx: 0, dy: -1 }, { dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }][gate.directionIndex];
    const cx = origin.x + (gate.x + 0.5 + dir.dx * 0.5) * tile;
    const cy = origin.y + (gate.y + 0.5 + dir.dy * 0.5) * tile;
    const angle = Math.atan2(dir.dy, dir.dx);
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(16,12,6,0.88)';
    ctx.fillRect(-tile * 0.37, -tile * 0.37, tile * 0.74, tile * 0.74);
    ctx.strokeStyle = '#ffcf5e';
    ctx.lineWidth = Math.max(1.6, tile * 0.05);
    ctx.strokeRect(-tile * 0.37, -tile * 0.37, tile * 0.74, tile * 0.74);
    ctx.shadowColor = 'rgba(255,180,60,0.95)';
    ctx.shadowBlur = 7;
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(tile * 0.27, 0);
    ctx.lineTo(-tile * 0.16, -tile * 0.24);
    ctx.lineTo(-tile * 0.16, tile * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(40,24,4,0.9)';
    ctx.lineWidth = Math.max(1.2, tile * 0.035);
    ctx.stroke();
    ctx.rotate(-angle);
    ctx.translate(-cx, -cy);
  }
  ctx.restore();
}

/** Bevelled stone walls: a dark base, a slate body and a pale top edge. */
export function drawStoneWalls(ctx, maze, origin) {
  const { tile } = origin;
  const half = Math.max(2.5, tile * 0.11);
  function wallSegment(x1, y1, x2, y2) {
    ctx.strokeStyle = '#17142a';
    ctx.lineWidth = half * 2 + 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const gradient = ctx.createLinearGradient(x1, y1 - half, x1, y1 + half);
    gradient.addColorStop(0, '#8d84b8');
    gradient.addColorStop(0.45, '#5b5484');
    gradient.addColorStop(1, '#37325a');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = half * 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230,225,255,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - half + 1);
    ctx.lineTo(x2, y2 - half + 1);
    ctx.stroke();
  }
  ctx.lineCap = 'square';
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const cell = maze.cells[y * maze.cols + x];
      const px = origin.x + x * tile;
      const py = origin.y + y * tile;
      if (cell.walls[0]) wallSegment(px, py, px + tile, py);
      if (cell.walls[3]) wallSegment(px, py, px, py + tile);
      if (y === maze.rows - 1 && cell.walls[2]) wallSegment(px, py + tile, px + tile, py + tile);
      if (x === maze.cols - 1 && cell.walls[1]) wallSegment(px + tile, py, px + tile, py + tile);
    }
  }
}

/** The explorer: an amber-cloaked figure carrying a bright lantern. */
export function drawExplorerWithLantern(ctx, explorer, origin) {
  const { tile } = origin;
  const cx = origin.x + (explorer.renderX + 0.5) * tile;
  const cy = origin.y + (explorer.renderY + 0.5) * tile;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + tile * 0.3, tile * 0.26, tile * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c96a1e';
  ctx.beginPath();
  ctx.moveTo(cx, cy - tile * 0.34);
  ctx.lineTo(cx + tile * 0.26, cy + tile * 0.3);
  ctx.lineTo(cx - tile * 0.26, cy + tile * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4c88a';
  ctx.beginPath();
  ctx.arc(cx, cy - tile * 0.18, tile * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a3f10';
  ctx.beginPath();
  ctx.arc(cx, cy - tile * 0.26, tile * 0.16, Math.PI, Math.PI * 2);
  ctx.fill();
  // The lantern itself, swung toward the facing direction.
  const lx = cx + explorer.facing.dx * tile * 0.3;
  const ly = cy + tile * 0.08 + explorer.facing.dy * tile * 0.3;
  ctx.fillStyle = '#ffe9a3';
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(lx, ly, tile * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

let darknessCanvas = null;

/**
 * Lay darkness over the maze and cut the lantern's warm glow out of it. The glow
 * radius follows the fuel gauge: a full lantern lights five tiles across, a dry
 * one barely two, so wrong turns visibly cost light. The exit portal and unclaimed
 * shards glimmer faintly through the dark so they stay worth hunting for.
 */
export function applyLanternDarkness(ctx, state, origin) {
  const { tile } = origin;
  const maze = state.maze;
  if (!darknessCanvas) darknessCanvas = document.createElement('canvas');
  darknessCanvas.width = STAGE_WIDTH;
  darknessCanvas.height = STAGE_HEIGHT;
  const dark = darknessCanvas.getContext('2d');
  dark.clearRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  dark.fillStyle = 'rgba(4,4,14,0.88)';
  dark.fillRect(origin.x - 4, origin.y - 4, maze.cols * tile + 8, maze.rows * tile + 8);
  dark.globalCompositeOperation = 'destination-out';
  const fuelFraction = Math.max(0, Math.min(1, state.fuel / 100));
  const glowTiles = 1.6 + 2.5 * fuelFraction + (state.stagedGlowBoost || 0);
  const px = origin.x + (state.explorer.renderX + 0.5) * tile;
  const py = origin.y + (state.explorer.renderY + 0.5) * tile;
  const glow = dark.createRadialGradient(px, py, tile * 0.3, px, py, tile * glowTiles);
  glow.addColorStop(0, 'rgba(0,0,0,1)');
  glow.addColorStop(0.65, 'rgba(0,0,0,0.92)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  dark.fillStyle = glow;
  dark.beginPath();
  dark.arc(px, py, tile * glowTiles, 0, Math.PI * 2);
  dark.fill();
  const exitX = origin.x + (maze.exit.x + 0.5) * tile;
  const exitY = origin.y + (maze.exit.y + 0.5) * tile;
  const exitGlow = dark.createRadialGradient(exitX, exitY, 0, exitX, exitY, tile * 1.1);
  exitGlow.addColorStop(0, 'rgba(0,0,0,0.75)');
  exitGlow.addColorStop(1, 'rgba(0,0,0,0)');
  dark.fillStyle = exitGlow;
  dark.beginPath();
  dark.arc(exitX, exitY, tile * 1.1, 0, Math.PI * 2);
  dark.fill();
  dark.globalCompositeOperation = 'source-over';
  ctx.drawImage(darknessCanvas, 0, 0);
  // Warm light pooled over the explorer, above the darkness.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const warm = ctx.createRadialGradient(px, py, 0, px, py, tile * glowTiles * 0.8);
  warm.addColorStop(0, 'rgba(255,170,60,0.20)');
  warm.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = warm;
  ctx.beginPath();
  ctx.arc(px, py, tile * glowTiles * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Wrap the one-line game message into at most two lines that fit the panel. */
export function wrapHudMessage(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line !== '') lines.push(line);
  lines.slice(0, 2).forEach((row, index) => {
    ctx.fillText(row, x, y + index * lineHeight);
  });
}

/** One labelled HUD row: a small brass caption over a large bright value. */
export function drawHudRow(ctx, x, y, label, value, valueColor) {
  ctx.fillStyle = '#9a8c66';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.fillStyle = valueColor || '#f5ead2';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(value, x, y + 32);
}

/** The side panel: title, timed and counted run stats, fuel bar, minimap, legend. */
export function drawHudPanel(ctx, state) {
  const panel = PANEL_AREA;
  ctx.save();
  ctx.fillStyle = '#141222';
  ctx.fillRect(panel.x, panel.y, panel.width, panel.height);
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  ctx.strokeRect(panel.x, panel.y, panel.width, panel.height);
  const x = panel.x + 20;
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('MOONVAULT', x, panel.y + 38);
  ctx.fillStyle = '#b8a888';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('The Sunken Maze', x + 2, panel.y + 60);

  drawHudRow(ctx, x, panel.y + 92, 'TIME', formatClockTime(state.elapsedSeconds), '#ffffff');
  drawHudRow(ctx, x + 168, panel.y + 92, 'STEPS', String(state.explorer.stepsTaken), '#ffffff');
  drawHudRow(ctx, x, panel.y + 152, 'LEVEL', `${state.levelIndex + 1} / 3`, '#8ffce9');
  drawHudRow(ctx, x + 168, panel.y + 152, 'SHARDS ◆', `${state.shardsTaken} / ${state.maze.shards.length}`, '#ffb347');
  ctx.fillStyle = '#b8a888';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText(state.levelName, x, panel.y + 196);

  // Key state with a small drawn key, found or still lost.
  ctx.fillStyle = '#9a8c66';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('BRASS KEY', x, panel.y + 222);
  drawBrassKey(ctx, x + 14, panel.y + 244, 30, state.pulseSeconds);
  ctx.fillStyle = state.maze.keyTaken ? '#ffd94d' : '#6f6a86';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(state.maze.keyTaken ? 'IN HAND — gate open' : 'still lost in the dark', x + 34, panel.y + 251);

  // Lantern fuel: drains per step, refilled by ember shards.
  ctx.fillStyle = '#9a8c66';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('LANTERN FUEL', x, panel.y + 272);
  const barX = x;
  const barY = panel.y + 282;
  const barWidth = panel.width - 40;
  ctx.fillStyle = '#241f38';
  ctx.fillRect(barX, barY, barWidth, 18);
  const fuelFraction = Math.max(0, Math.min(1, state.fuel / 100));
  const fuelGradient = ctx.createLinearGradient(barX, 0, barX + barWidth, 0);
  fuelGradient.addColorStop(0, '#ff5a3c');
  fuelGradient.addColorStop(0.45, '#ffb347');
  fuelGradient.addColorStop(1, '#ffe9a3');
  ctx.fillStyle = fuelGradient;
  ctx.fillRect(barX, barY, barWidth * fuelFraction, 18);
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(barX, barY, barWidth, 18);
  ctx.fillStyle = '#f5ead2';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(`${Math.ceil(state.fuel)} — shards refill the lantern`, barX + 6, barY + 33);

  drawExploredMinimap(ctx, state.maze, state.exploredCells, state.explorer, panel.x + 16, panel.y + 336, panel.width - 32, 218);

  ctx.fillStyle = '#b8a888';
  ctx.font = '13.5px Georgia, serif';
  const legendY = panel.y + 578;
  ctx.fillText('Arrows / WASD — walk      Click a lit tile — walk there', x, legendY);
  ctx.fillText('◆ ember shard — +fuel     brass key opens the EXIT gate', x, legendY + 20);
  ctx.fillText('► one-way gate — cross only with the arrow', x, legendY + 40);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 14.5px Georgia, serif';
  wrapHudMessage(ctx, state.message || '', x, legendY + 64, panel.width - 44, 17);
  ctx.restore();
}

/** A centred parchment panel used by the title and summary overlays. */
export function drawOverlayPanel(ctx, title, lines, accentColor) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,5,16,0.62)';
  ctx.fillRect(MAZE_AREA.x, MAZE_AREA.y, MAZE_AREA.width, MAZE_AREA.height);
  const width = 620;
  const height = 120 + lines.length * 34;
  const x = MAZE_AREA.x + (MAZE_AREA.width - width) / 2;
  const y = MAZE_AREA.y + (MAZE_AREA.height - height) / 2;
  ctx.fillStyle = 'rgba(16,13,30,0.96)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = accentColor || '#e8b93e';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = accentColor || '#ffd98a';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(title, x + width / 2, y + 74);
  ctx.fillStyle = '#f5ead2';
  ctx.font = '19px Georgia, serif';
  lines.forEach((line, index) => {
    ctx.fillText(line, x + width / 2, y + 122 + index * 34);
  });
  ctx.restore();
}

/**
 * The title as a compact banner along the bottom of the maze area, not a
 * full-screen card: the staged run stays live and lit above it — explorer,
 * lantern glow and revealed corridors all clear of the band — while the name
 * stays large and crisp enough to read at a glance.
 */
export function drawTitleBanner(ctx) {
  ctx.save();
  const width = 668;
  const height = 108;
  const x = MAZE_AREA.x + (MAZE_AREA.width - width) / 2;
  const y = MAZE_AREA.y + MAZE_AREA.height - height - 16;
  ctx.fillStyle = 'rgba(16,13,30,0.96)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = '#e8b93e';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('MOONVAULT — The Sunken Maze', x + width / 2, y + 46);
  ctx.fillStyle = '#f5ead2';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Find the brass key · Keep the lantern lit · Reach the glowing EXIT', x + width / 2, y + 70);
  ctx.fillStyle = '#8ffce9';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Press ENTER or click to descend', x + width / 2, y + 93);
  ctx.restore();
}

/** Draw the whole stage for one frame of the given game state. */
export function drawGameScene(ctx, state) {
  ctx.fillStyle = '#07070f';
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  const origin = computeMazeOrigin(state.maze);
  drawStoneFloorTiles(ctx, state.maze, origin);
  for (const shard of state.maze.shards) {
    if (!shard.taken) {
      drawEmberShard(ctx, origin.x + (shard.x + 0.5) * origin.tile, origin.y + (shard.y + 0.5) * origin.tile, origin.tile, state.pulseSeconds);
    }
  }
  if (!state.maze.keyTaken) {
    drawBrassKey(ctx, origin.x + (state.maze.key.x + 0.5) * origin.tile, origin.y + (state.maze.key.y + 0.5) * origin.tile, origin.tile, state.pulseSeconds);
  }
  drawStoneWalls(ctx, state.maze, origin);
  // Portal and gate arrows draw after the walls so the EXIT sign and the brass
  // arrow plaques sit on top of the wall line they straddle, never clipped by it.
  drawExitPortal(ctx, state.maze, origin, state.maze.keyTaken, state.pulseSeconds);
  drawOneWayGateArrows(ctx, state.maze, origin);
  drawExplorerWithLantern(ctx, state.explorer, origin);
  applyLanternDarkness(ctx, state, origin);
  drawHudPanel(ctx, state);
  if (state.screen === 'title') {
    drawTitleBanner(ctx);
  } else if (state.screen === 'levelComplete') {
    drawOverlayPanel(ctx, 'LEVEL COMPLETE', [
      `${state.levelName} — escaped!`,
      `Time ${formatClockTime(state.elapsedSeconds)}   •   Steps ${state.explorer.stepsTaken}`,
      `Ember shards ${state.shardsTaken} / ${state.maze.shards.length}   •   Lantern fuel ${Math.ceil(state.fuel)}`,
      state.levelIndex + 1 >= 3 ? 'Press ENTER to claim the Moonvault' : 'Press ENTER to descend deeper',
    ], '#2ee6c8');
  } else if (state.screen === 'gameComplete') {
    drawOverlayPanel(ctx, 'VAULT CLAIMED!', [
      'You carried the lantern through all three depths.',
      `Total time ${formatClockTime(state.totalElapsedSeconds)}   •   Total steps ${state.totalSteps}`,
      `Ember shards gathered ${state.totalShards}   •   Fuel to spare ${Math.ceil(state.fuel)}`,
      'Press ENTER to play again',
    ], '#ffd94d');
  }
}
