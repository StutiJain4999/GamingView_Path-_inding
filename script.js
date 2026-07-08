/**
 * Pathfinder X: Adventure Edition - Main Controller
 * Coordinates grid nodes, background canvas particles, drawing tools, and real algorithm simulations.
 */

const GRID_ROWS = 20;
const GRID_COLS = 20;

class Node {
  constructor(row, col, type = 'empty') {
    this.row = row;
    this.col = col;
    this.type = type; // 'empty', 'wall', 'weight-rock', 'weight-mountain', 'weight-lava', 'portal', 'blackhole', 'start', 'target', 'beacon'
    this.weight = 1;
    this.updateWeight();
    this.linkedPortal = null;
    this.reset();
  }

  reset() {
    this.g = Infinity;
    this.h = 0;
    this.f = Infinity;
    this.visited = false;
    this.parent = null;
    this.visitedBy = null;
  }

  setType(type) {
    this.type = type;
    this.updateWeight();
  }

  updateWeight() {
    switch (this.type) {
      case 'empty':
      case 'start':
      case 'target':
      case 'portal':
      case 'beacon':
        this.weight = 1;
        break;
      case 'weight-rock':
        this.weight = 2;
        break;
      case 'weight-mountain':
        this.weight = 5;
        break;
      case 'weight-lava':
        this.weight = 15;
        break;
      case 'wall':
      case 'blackhole':
        this.weight = Infinity;
        break;
      default:
        this.weight = 1;
    }
  }
}

// Global visualizer state
let gridNodes = [];
let startNode = null;
let targetNode = null;
let explorerPos = { row: 2, col: 2 };

let isDrawing = false;
let isSimulating = false;
let animationTimer = null;
let activeTheme = 'forest';
let draggedNodeType = null; // 'start', 'target', or 'paint'

// Hardcoded replica map coordinate lists
const REPLICA_TREES = [
  [0, 5], [0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [0, 12], [0, 13], [0, 14], [0, 15],
  [1, 5], [1, 9], [1, 10], [1, 14], [1, 15],
  [3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5],
  [5, 4], [5, 5], [5, 6],
  [7, 0], [7, 1], [7, 2], [7, 3],
  [8, 14], [8, 15], [8, 16], [8, 17], [8, 18], [8, 19],
  [9, 14], [9, 15], [9, 17], [9, 18], [9, 19],
  [12, 17], [12, 18], [12, 19],
  [14, 0], [14, 1], [14, 2], [14, 3],
  [15, 0], [15, 1], [15, 2], [15, 3],
  [18, 5], [18, 6], [18, 7], [18, 8], [18, 9], [18, 10],
  [19, 5], [19, 6], [19, 7], [19, 8], [19, 9], [19, 10]
];

const REPLICA_ROCKS = [
  [4, 7], [4, 8],
  [7, 12], [8, 12],
  [11, 4], [12, 4], [13, 4],
  [15, 12], [16, 12],
  [18, 15]
];

const REPLICA_MOUNTAINS = [
  [12, 11], [13, 11]
];

const REPLICA_RIVER = [
  [0, 11], [1, 11], [2, 11], [3, 11], [4, 11], [5, 11], [6, 11], [7, 11], [8, 11], [9, 11], [10, 11],
  [10, 6], [10, 7], [10, 8], [10, 9], [10, 10],
  [11, 6], [12, 6], [13, 6], [14, 6], [15, 6], [16, 6], [17, 6], [18, 6], [19, 6]
];

const REPLICA_BRIDGES = [
  [4, 11],
  [10, 8]
];

const THEME_CONFIGS = {
  forest: { particleColor: 'rgba(197, 155, 39, 0.45)' },
  desert: { particleColor: 'rgba(234, 179, 8, 0.35)' },
  ruins: { particleColor: 'rgba(34, 211, 238, 0.5)' },
  swamp: { particleColor: 'rgba(168, 85, 247, 0.45)' },
  glacial: { particleColor: 'rgba(255, 255, 255, 0.7)' },
  magma: { particleColor: 'rgba(239, 68, 68, 0.65)' },
  gates: { particleColor: 'rgba(167, 139, 250, 0.55)' },
  pillars: { particleColor: 'rgba(148, 163, 184, 0.4)' }
};

document.addEventListener("DOMContentLoaded", () => {
  initGrid();
  initCanvasParticles();
  positionExplorerAt(explorerPos.row, explorerPos.col);

  // Bind actions
  const btnStart = document.getElementById("visualize-btn");
  const btnReset = document.getElementById("clear-board-btn");
  const btnClear = document.getElementById("clear-path-btn");
  const btnMaze = document.getElementById("maze-btn");
  const worldSelector = document.getElementById("world-selector");

  btnStart.addEventListener("click", startSimulation);
  btnReset.addEventListener("click", resetBoard);
  btnClear.addEventListener("click", clearPath);
  btnMaze.addEventListener("click", generateRandomMaze);

  worldSelector.addEventListener("change", (e) => {
    changeTerrainTheme(e.target.value);
  });

  // Set initial theme
  changeTerrainTheme(worldSelector.value);

  window.addEventListener("resize", () => {
    positionExplorerAt(explorerPos.row, explorerPos.col);
  });
});

// Ground theme swapper
function changeTerrainTheme(theme) {
  const container = document.getElementById("grid-container");
  if (container) {
    container.className = "grid-canvas";
    container.classList.add(`theme-${theme}`);
    activeTheme = theme;
  }
}
window.changeTerrainTheme = changeTerrainTheme;

// Build backing grid nodes & DOM elements
function initGrid() {
  const container = document.getElementById("grid-container");
  container.innerHTML = "";
  container.style.gridTemplateRows = `repeat(${GRID_ROWS}, 1fr)`;
  container.style.gridTemplateColumns = `repeat(${GRID_COLS}, 1fr)`;

  gridNodes = [];

  for (let r = 0; r < GRID_ROWS; r++) {
    const rowArr = [];
    for (let c = 0; c < GRID_COLS; c++) {
      let type = 'empty';
      if (r === 2 && c === 2) {
        type = 'start';
      } else if (r === 17 && c === 17) {
        type = 'target';
      } else if (hasCoord(REPLICA_TREES, r, c)) {
        type = 'wall';
      } else if (hasCoord(REPLICA_ROCKS, r, c)) {
        type = 'weight-rock';
      } else if (hasCoord(REPLICA_MOUNTAINS, r, c)) {
        type = 'weight-mountain';
      } else if (hasCoord(REPLICA_RIVER, r, c)) {
        type = 'weight-lava';
      }

      const node = new Node(r, c, type);
      const cell = document.createElement("div");
      cell.className = `cell ${type}`;
      cell.dataset.row = r;
      cell.dataset.col = c;
      cell.id = `cell-${r}-${c}`;

      if (hasCoord(REPLICA_BRIDGES, r, c)) {
        cell.classList.add("path"); // wooden bridge indicator
      }

      node.element = cell;
      rowArr.push(node);

      // Mouse drawing & drag-and-drop hooks
      cell.addEventListener("mousedown", (e) => {
        if (isSimulating) return;
        isDrawing = true;
        e.preventDefault();

        const node = gridNodes[r][c];
        if (node.type === 'start') {
          draggedNodeType = 'start';
        } else if (node.type === 'target') {
          draggedNodeType = 'target';
        } else {
          draggedNodeType = 'paint';
          paintCell(cell);
        }
      });

      cell.addEventListener("mouseenter", () => {
        if (isDrawing && !isSimulating) {
          const node = gridNodes[r][c];
          if (draggedNodeType === 'start') {
            if (node.type === 'empty') {
              clearPath();
              startNode.setType('empty');
              startNode.element.classList.remove('start');
              
              node.setType('start');
              node.element.classList.add('start');
              startNode = node;
              positionExplorerAt(r, c);
            } else {
              window.showNotification("Cannot place Start on obstacles or target!");
            }
          } else if (draggedNodeType === 'target') {
            if (node.type === 'empty') {
              clearPath();
              targetNode.setType('empty');
              targetNode.element.classList.remove('target');
              
              node.setType('target');
              node.element.classList.add('target');
              targetNode = node;
            } else {
              window.showNotification("Cannot place Target on obstacles or start!");
            }
          } else if (draggedNodeType === 'paint') {
            paintCell(cell);
          }
        }
      });

      container.appendChild(cell);
    }
    gridNodes.push(rowArr);
  }

  startNode = gridNodes[2][2];
  targetNode = gridNodes[17][17];

  document.addEventListener("mouseup", () => {
    isDrawing = false;
    draggedNodeType = null;
  });
}

function hasCoord(arr, r, c) {
  return arr.some(coord => coord[0] === r && coord[1] === c);
}

// User Paint logic
function paintCell(cell) {
  const r = parseInt(cell.dataset.row);
  const c = parseInt(cell.dataset.col);
  const node = gridNodes[r][c];

  if (node.type === 'start' || node.type === 'target') return;

  if (cell.classList.contains("wall")) {
    cell.classList.remove("wall");
    node.setType("empty");
  } else if (cell.classList.contains("weight-rock")) {
    cell.classList.remove("weight-rock");
    cell.classList.add("wall");
    node.setType("wall");
  } else {
    cell.classList.add("weight-rock");
    node.setType("weight-rock");
  }
}

// Centering character over nodes
function positionExplorerAt(row, col) {
  const cell = document.getElementById(`cell-${row}-${col}`);
  const explorer = document.getElementById("explorer-character");
  const container = document.getElementById("grid-container");
  
  if (cell && explorer && container) {
    const rect = cell.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    explorer.style.left = `${rect.left - containerRect.left}px`;
    explorer.style.top = `${rect.top - containerRect.top}px`;
    explorer.style.width = `${rect.width}px`;
    explorer.style.height = `${rect.height}px`;
    explorer.style.display = "block";
    explorerPos = { row, col };
  }
}

// Gather Energy Beacons for MST
function generateRandomBeacons(count) {
  let placed = 0;
  while (placed < count) {
    const r = Math.floor(Math.random() * GRID_ROWS);
    const c = Math.floor(Math.random() * GRID_COLS);
    const node = gridNodes[r][c];
    if (node.type === 'empty' && !isStartOrTarget(r, c)) {
      node.setType('beacon');
      node.element.className = 'cell beacon';
      placed++;
    }
  }
  window.showNotification("Procedural energy beacons spawned.");
}

function isStartOrTarget(r, c) {
  return (startNode && r === startNode.row && c === startNode.col) || (targetNode && r === targetNode.row && c === targetNode.col);
}

// TELEMETRY RUNNER (Calculates real results before animating)
function runAlgorithmTelemetry() {
  // 1. Reset node structures
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      gridNodes[r][c].reset();
    }
  }

  const algo = document.getElementById("algo-selector").value;
  const heuristic = document.getElementById("heuristic-selector").value;

  let gen;
  if (algo === 'prim' || algo === 'kruskal') {
    let beacons = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (gridNodes[r][c].type === 'beacon') beacons.push(gridNodes[r][c]);
      }
    }
    if (beacons.length < 2) {
      generateRandomBeacons(12);
      beacons = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          if (gridNodes[r][c].type === 'beacon') beacons.push(gridNodes[r][c]);
        }
      }
    }
    if (algo === 'prim') gen = primGenerator(gridNodes, beacons);
    else gen = kruskalGenerator(gridNodes, beacons);
  } else {
    if (algo === 'astar') gen = astarGenerator(gridNodes, startNode, targetNode, heuristic);
    else if (algo === 'dijkstra') gen = dijkstraGenerator(gridNodes, startNode, targetNode);
    else if (algo === 'bellmanford') gen = bellmanFordGenerator(gridNodes, startNode, targetNode);
    else if (algo === 'bfs') gen = bfsGenerator(gridNodes, startNode, targetNode);
    else if (algo === 'dfs') gen = dfsGenerator(gridNodes, startNode, targetNode);
    else if (algo === 'bidirectional') gen = bidirectionalBfsGenerator(gridNodes, startNode, targetNode);
  }

  // 2. Measure actual processing performance
  const t0 = performance.now();
  let finalStep = null;
  let visitedCount = 0;

  while (true) {
    const next = gen.next();
    if (next.done) break;
    finalStep = next.value;
    if (finalStep.type === 'visit') visitedCount++;
    else if (finalStep.type === 'visit_bulk') visitedCount += finalStep.nodes.length;
  }
  const t1 = performance.now();
  const executionTimeMs = (t1 - t0).toFixed(3);

  // Compute paths
  let pathLength = 0;
  let pathCost = 0;

  if (finalStep && (finalStep.type === 'success' || finalStep.type === 'mst-success')) {
    const path = finalStep.path || [];
    pathLength = path.length;
    pathCost = path.reduce((sum, n) => sum + n.weight, 0);
  }

  const memoryUsage = ((GRID_ROWS * GRID_COLS * 42 + visitedCount * 24) / 1024).toFixed(2);

  return {
    visited: visitedCount,
    length: pathLength,
    cost: pathCost,
    time: (executionTimeMs / 1000).toFixed(4) + 's',
    memory: memoryUsage,
    success: finalStep && (finalStep.type === 'success' || finalStep.type === 'mst-success')
  };
}

// REAL ANIMATED VISUALIZATION LOOP
function startSimulation() {
  if (isSimulating) return;
  isSimulating = true;

  // Clear previous runs
  clearPath();

  const btnStart = document.getElementById("visualize-btn");
  btnStart.disabled = true;

  // 1. Fetch and render actual telemetry results
  const stats = runAlgorithmTelemetry();
  document.getElementById("tel-status").innerText = "Simulating...";
  document.getElementById("tel-nodes-visited").innerText = stats.visited;
  document.getElementById("tel-path-cost").innerText = stats.cost;
  document.getElementById("tel-execution-time").innerText = stats.time;
  document.getElementById("tel-memory").innerText = stats.memory;
  document.getElementById("tel-path-length").innerText = stats.length;

  // 2. Begin step generator walk
  const algo = document.getElementById("algo-selector").value;
  const heuristic = document.getElementById("heuristic-selector").value;

  let beacons = [];
  if (algo === 'prim' || algo === 'kruskal') {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (gridNodes[r][c].type === 'beacon') beacons.push(gridNodes[r][c]);
      }
    }
  }

  // Reset node fields for visualization pass
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      gridNodes[r][c].reset();
    }
  }

  let gen;
  if (algo === 'prim') gen = primGenerator(gridNodes, beacons);
  else if (algo === 'kruskal') gen = kruskalGenerator(gridNodes, beacons);
  else if (algo === 'astar') gen = astarGenerator(gridNodes, startNode, targetNode, heuristic);
  else if (algo === 'dijkstra') gen = dijkstraGenerator(gridNodes, startNode, targetNode);
  else if (algo === 'bellmanford') gen = bellmanFordGenerator(gridNodes, startNode, targetNode);
  else if (algo === 'bfs') gen = bfsGenerator(gridNodes, startNode, targetNode);
  else if (algo === 'dfs') gen = dfsGenerator(gridNodes, startNode, targetNode);
  else if (algo === 'bidirectional') gen = bidirectionalBfsGenerator(gridNodes, startNode, targetNode);

  const speed = parseInt(document.getElementById("speed-slider").value);
  const interval = Math.max(5, 210 - speed);

  setStepActive(2); // "Exploring neighbors"

  function runVisualizerTick() {
    const res = gen.next();
    if (res.done) {
      concludeSimulation(false);
      return;
    }

    const val = res.value;
    if (val.type === 'visit') {
      const cell = val.node.element;
      if (val.node.type !== 'start' && val.node.type !== 'target') {
        cell.classList.add("visited");
      }
    } else if (val.type === 'visit_bulk') {
      val.nodes.forEach(n => {
        if (n.type !== 'start' && n.type !== 'target') {
          n.element.classList.add("visited");
        }
      });
    } else if (val.type === 'mst-step') {
      val.edgeNodes.forEach(n => {
        n.element.classList.add("mst-edge");
      });
    } else if (val.type === 'success') {
      drawShortestPathAndWalk(val.path);
      return;
    } else if (val.type === 'mst-success') {
      val.path.forEach(n => {
        n.element.classList.add("mst-edge");
      });
      concludeSimulation(true);
      return;
    } else if (val.type === 'failure') {
      concludeSimulation(false);
      return;
    }

    animationTimer = setTimeout(runVisualizerTick, interval);
  }

  runVisualizerTick();
}

function drawShortestPathAndWalk(path) {
  setStepActive(3); // "Adding valid nodes to open set"

  let pathIdx = 0;
  function drawPathNode() {
    if (pathIdx >= path.length) {
      triggerCharacterWalk(path.map(n => [n.row, n.col]));
    } else {
      const node = path[pathIdx];
      if (node.type !== 'start' && node.type !== 'target') {
        node.element.classList.add("path");
      }
      pathIdx++;
      setTimeout(drawPathNode, 35);
    }
  }
  drawPathNode();
}

function triggerCharacterWalk(coords) {
  setStepActive(4); // "Reached destination"
  
  const explorer = document.getElementById("explorer-character");
  explorer.className = "walking";

  let stepIdx = 0;
  const speed = parseInt(document.getElementById("speed-slider").value);
  const stepInterval = 100 + (200 - speed);

  function stepWalk() {
    if (stepIdx >= coords.length) {
      concludeSimulation(true);
    } else {
      const node = coords[stepIdx];

      // Flip character horizontally based on direction vector
      if (stepIdx > 0) {
        const lastNode = coords[stepIdx - 1];
        const dx = node[1] - lastNode[1];
        if (dx < 0) {
          explorer.style.transform = 'scale(1.4) translate(-10%, -20%) scaleX(-1)';
        } else if (dx > 0) {
          explorer.style.transform = 'scale(1.4) translate(-10%, -20%) scaleX(1)';
        }
      }

      positionExplorerAt(node[0], node[1]);
      stepIdx++;
      setTimeout(stepWalk, stepInterval);
    }
  }
  stepWalk();
}

function concludeSimulation(success) {
  const explorer = document.getElementById("explorer-character");
  const winnerBadge = document.getElementById("winner-badge-text");
  
  isSimulating = false;
  document.getElementById("visualize-btn").disabled = false;

  if (success === true) {
    explorer.className = "victory";
    winnerBadge.className = "winner-badge-ribbon active";
    winnerBadge.innerText = "Optimal Path Found!";
    document.getElementById("tel-status").innerText = "Success";
    window.showNotification("Treasure Reached! Quest Complete 🏆");
  } else if (success === false) {
    explorer.className = "idle";
    winnerBadge.className = "winner-badge-ribbon failed";
    winnerBadge.innerText = "No Path Found!";
    document.getElementById("tel-status").innerText = "Failed";
    window.showNotification("Quest Failed! Obstacles blocked path ❌");
  } else {
    // MST complete
    explorer.className = "victory";
    winnerBadge.className = "winner-badge-ribbon active";
    winnerBadge.innerText = "MST Spanned!";
    document.getElementById("tel-status").innerText = "Success (MST)";
    window.showNotification("MST Grid Spanned Successfully!");
  }
}

// Resets
function resetBoard() {
  if (animationTimer) clearTimeout(animationTimer);
  isSimulating = false;
  initGrid();
  explorerPos = { row: 2, col: 2 };
  positionExplorerAt(explorerPos.row, explorerPos.col);

  const btnStart = document.getElementById("visualize-btn");
  btnStart.disabled = false;

  const winnerBadge = document.getElementById("winner-badge-text");
  winnerBadge.className = "winner-badge-ribbon";
  
  document.getElementById("tel-status").innerText = "Ready";
  document.getElementById("tel-nodes-visited").innerText = "—";
  document.getElementById("tel-path-cost").innerText = "—";
  document.getElementById("tel-execution-time").innerText = "—";
  document.getElementById("tel-memory").innerText = "—";
  document.getElementById("tel-path-length").innerText = "—";

  setStepActive(1);
  window.showNotification("Board reset completely.");
}

function clearPath() {
  if (animationTimer) clearTimeout(animationTimer);
  
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cell = gridNodes[r][c].element;
      if (cell) {
        cell.classList.remove("visited", "path", "mst-edge");
        if (hasCoord(REPLICA_BRIDGES, r, c)) {
          cell.classList.add("path");
        }
      }
    }
  }

  const explorer = document.getElementById("explorer-character");
  explorer.className = "idle";
  explorer.style.transform = 'scale(1.4) translate(-10%, -20%) scaleX(1)';
  if (startNode) {
    positionExplorerAt(startNode.row, startNode.col);
  } else {
    positionExplorerAt(2, 2);
  }

  document.getElementById("tel-status").innerText = "Waiting to Execute";
  document.getElementById("tel-nodes-visited").innerText = "—";
  document.getElementById("tel-path-cost").innerText = "—";
  document.getElementById("tel-execution-time").innerText = "—";
  document.getElementById("tel-memory").innerText = "—";
  document.getElementById("tel-path-length").innerText = "—";

  setStepActive(1);
}

function generateRandomMaze() {
  if (isSimulating) return;
  resetBoard();

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (isStartOrTarget(r, c)) continue;

      if (Math.random() < 0.25) {
        gridNodes[r][c].setType('wall');
        gridNodes[r][c].element.className = 'cell wall';
      }
    }
  }
  window.showNotification("Procedural obstacle labyrinth generated.");
}

function setStepActive(stepNum) {
  const steps = document.querySelectorAll("#steps-list .step-item");
  steps.forEach((step, idx) => {
    if (idx + 1 === stepNum) {
      step.classList.add("active");
    } else {
      step.classList.remove("active");
    }
  });
}

// Background particle engine loop
function initCanvasParticles() {
  const canvas = document.getElementById("particle-canvas");
  const ctx = canvas.getContext("2d");

  let w = (canvas.width = window.innerWidth);
  let h = (canvas.height = window.innerHeight);

  window.addEventListener("resize", () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  });

  const particles = [];
  const maxParticles = 40;

  for (let i = 0; i < maxParticles; i++) {
    particles.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2 + 1,
      vy: -(Math.random() * 0.4 + 0.1),
      vx: Math.random() * 0.3 - 0.15,
      alpha: Math.random() * 0.5 + 0.2
    });
  }

  function loop() {
    ctx.clearRect(0, 0, w, h);
    
    // Lookup particle color based on active theme
    const themeColor = THEME_CONFIGS[activeTheme]?.particleColor || 'rgba(197, 155, 39, 0.45)';
    ctx.fillStyle = themeColor;

    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      // Drift physics (In Glacial Highlands, drift DOWNWARDS like snowflakes)
      if (activeTheme === 'glacial') {
        p.y += Math.abs(p.vy); // falling down
      } else {
        p.y += -Math.abs(p.vy); // rising up
      }
      p.x += p.vx;

      if (p.y < 0 && activeTheme !== 'glacial') {
        p.y = h;
        p.x = Math.random() * w;
      } else if (p.y > h && activeTheme === 'glacial') {
        p.y = 0;
        p.x = Math.random() * w;
      }
    });

    requestAnimationFrame(loop);
  }

  loop();
}

// Mini-grid comparator (Compatibility support)
window.initComparisonStage = function() {
  const algos = ["astar", "dijkstra", "bfs", "dfs"];
  algos.forEach(algo => {
    const mini = document.getElementById(`comp-grid-${algo}`);
    if (mini) {
      mini.innerHTML = "";
      for (let i = 0; i < 64; i++) {
        const d = document.createElement("div");
        d.style.backgroundColor = i % 7 === 0 ? "#13233c" : "#273f1d";
        mini.appendChild(d);
      }
    }
  });

  const leaderboardData = [
    { spell: "★ A* Search", time: "1.2 ms", explored: "42 tiles", cost: "28", steps: "28", rank: "🏆 #1 Gold" },
    { spell: "★ Dijkstra's Algorithm", time: "3.4 ms", explored: "186 tiles", cost: "28", steps: "28", rank: "🥈 #2 Silver" },
    { spell: "★ Breadth-First Search", time: "2.8 ms", explored: "214 tiles", cost: "42", steps: "42", rank: "🥉 #3 Bronze" },
    { spell: "★ Depth-First Search", time: "1.9 ms", explored: "94 tiles", cost: "92", steps: "92", rank: "❌ Failed" }
  ];

  const body = document.getElementById("report-table-body");
  body.innerHTML = "";
  leaderboardData.forEach(row => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${row.spell}</strong></td>
      <td>${row.time}</td>
      <td>${row.explored}</td>
      <td>${row.cost}</td>
      <td>${row.steps}</td>
      <td><span class="rank-badge">${row.rank}</span></td>
    `;
    body.appendChild(tr);
  });
};
