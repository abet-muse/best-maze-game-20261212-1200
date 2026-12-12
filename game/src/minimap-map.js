// Moonvault minimap: a parchment panel in the side column that fills in as the
// explorer walks. Seen cells are drawn with their open passages, unseen cells stay
// dark stone, and the explorer, the key and the exit appear only once discovered.

/** Mark every cell within lantern sight of (cx, cy) as seen on the explored map. */
export function markCellsSeenAround(exploredCells, maze, cx, cy, sightRadius) {
  for (let y = cy - sightRadius; y <= cy + sightRadius; y += 1) {
    for (let x = cx - sightRadius; x <= cx + sightRadius; x += 1) {
      if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) continue;
      if (Math.abs(x - cx) + Math.abs(y - cy) <= sightRadius + 1) {
        exploredCells.add(`${x},${y}`);
      }
    }
  }
}

/** True when the explored map already holds this cell. */
export function hasCellBeenSeen(exploredCells, x, y) {
  return exploredCells.has(`${x},${y}`);
}

/** Draw the filling-in minimap into the panel rectangle the renderer gives it. */
export function drawExploredMinimap(ctx, maze, exploredCells, explorer, panelX, panelY, panelWidth, panelHeight) {
  ctx.save();
  ctx.fillStyle = '#12101f';
  ctx.fillRect(panelX, panelY, panelWidth, panelHeight);
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);
  ctx.fillStyle = '#e8c97a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAP — fills as you explore', panelX + 12, panelY + 22);

  const gridX = panelX + 12;
  const gridY = panelY + 32;
  const gridWidth = panelWidth - 24;
  const gridHeight = panelHeight - 44;
  const cellW = gridWidth / maze.cols;
  const cellH = gridHeight / maze.rows;

  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const px = gridX + x * cellW;
      const py = gridY + y * cellH;
      if (!hasCellBeenSeen(exploredCells, x, y)) {
        ctx.fillStyle = '#1c1a2e';
        ctx.fillRect(px, py, cellW, cellH);
        continue;
      }
      ctx.fillStyle = '#3d3654';
      ctx.fillRect(px, py, cellW, cellH);
      const cell = maze.cells[y * maze.cols + x];
      ctx.fillStyle = '#574e78';
      if (!cell.walls[0]) ctx.fillRect(px, py, cellW, cellH * 0.4);
      if (!cell.walls[2]) ctx.fillRect(px, py + cellH * 0.6, cellW, cellH * 0.4);
      if (!cell.walls[3]) ctx.fillRect(px, py, cellW * 0.4, cellH);
      if (!cell.walls[1]) ctx.fillRect(px + cellW * 0.6, py, cellW * 0.4, cellH);
    }
  }

  // The exit shows on the map only once its cell has been seen.
  if (hasCellBeenSeen(exploredCells, maze.exit.x, maze.exit.y)) {
    ctx.fillStyle = '#2ee6c8';
    ctx.beginPath();
    ctx.arc(gridX + (maze.exit.x + 0.5) * cellW, gridY + (maze.exit.y + 0.5) * cellH, Math.max(3, cellW * 0.32), 0, Math.PI * 2);
    ctx.fill();
  }
  // The key likewise, while it still waits in the dark.
  if (!maze.keyTaken && hasCellBeenSeen(exploredCells, maze.key.x, maze.key.y)) {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(gridX + (maze.key.x + 0.5) * cellW, gridY + (maze.key.y + 0.5) * cellH, Math.max(2.5, cellW * 0.26), 0, Math.PI * 2);
    ctx.fill();
  }
  // The explorer is a warm amber dot with a white rim.
  ctx.fillStyle = '#ffb347';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(gridX + (explorer.renderX + 0.5) * cellW, gridY + (explorer.renderY + 0.5) * cellH, Math.max(3.5, cellW * 0.34), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
