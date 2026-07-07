/**
 * Main Application Orchestrator for Pathfinder X: Mission Nexus.
 * Houses Node, Grid, CA Terrain generator, Comparison controllers and Bootstrap.
 * Stored in script.js
 */

// ============================================================================
// NODE STATE REPRESENTATION
// ============================================================================

class Node {
  constructor(row, col, type = 'empty') {
    this.row = row;
    this.col = col;
    this.type = type; // 'empty', 'wall', 'weight-rock', 'weight-mountain', 'weight-lava', 'portal', 'blackhole', 'start', 'target'
    this.weight = 1;
    this.updateWeight();

    this.linkedPortal = null; // {row, col}
    this.reset();
  }

  reset() {
    this.g = Infinity;
    this.h = 0;
    this.f = Infinity;
    this.visited = false;
    this.parent = null;
    this.visitedBy = null; // 'start' or 'target'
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

  clone() {
    const cloneNode = new Node(this.row, this.col, this.type);
    cloneNode.weight = this.weight;
    if (this.linkedPortal) {
      cloneNode.linkedPortal = { ...this.linkedPortal };
    }
    return cloneNode;
  }
}

// ============================================================================
// GRID ENGINE & EVENT MOUSE/DRAG PAINTERS
// ============================================================================

class Grid {
  constructor(containerId, rows = 25, cols = 50, isMini = false, algoName = '') {
    this.container = document.getElementById(containerId);
    this.rows = rows;
    this.cols = cols;
    this.isMini = isMini;
    this.algoName = algoName;

    this.nodes = [];
    this.startRow = Math.floor(rows / 2);
    this.startCol = Math.floor(cols / 4);
    this.targetRow = Math.floor(rows / 2);
    this.targetCol = Math.floor(cols * 3 / 4);

    this.isMouseDown = false;
    this.draggedNodeType = null; // 'start' or 'target'
    this.currentPaintType = 'wall';
    
    this.unpairedPortal = null;

    this.undoStack = [];
    this.currentStrokeChanges = [];

    this.visitedOrder = [];
    this.shortestPath = [];

    this.initGrid();
  }

  initGrid() {
    this.container.innerHTML = '';
    this.container.style.gridTemplateRows = `repeat(${this.rows}, 1fr)`;
    this.container.style.gridTemplateColumns = `repeat(${this.cols}, 1fr)`;
    
    this.nodes = [];
    this.unpairedPortal = null;
    this.undoStack = [];

    for (let r = 0; r < this.rows; r++) {
      const rowArr = [];
      for (let c = 0; c < this.cols; c++) {
        let type = 'empty';
        if (r === this.startRow && c === this.startCol) type = 'start';
        else if (r === this.targetRow && c === this.targetCol) type = 'target';

        const node = new Node(r, c, type);
        const cellEl = this.createCellElement(node);
        node.element = cellEl;
        
        rowArr.push(node);
        this.container.appendChild(cellEl);
      }
      this.nodes.push(rowArr);
    }

    if (!this.isMini) {
      this.setupEventListeners();
    }
  }

  createCellElement(node) {
    const el = document.createElement('div');
    el.id = `${this.isMini ? 'mini-' + this.algoName + '-' : ''}cell-${node.row}-${node.col}`;
    el.className = `cell ${node.type}`;
    el.dataset.row = node.row;
    el.dataset.col = node.col;
    return el;
  }

  setupEventListeners() {
    this.container.addEventListener('dragstart', (e) => e.preventDefault());

    this.container.addEventListener('mousedown', (e) => {
      const cell = e.target.closest('.cell');
      if (!cell) return;

      this.isMouseDown = true;
      this.currentStrokeChanges = [];

      const r = parseInt(cell.dataset.row);
      const c = parseInt(cell.dataset.col);
      const node = this.nodes[r][c];

      if (node.type === 'start') {
        this.draggedNodeType = 'start';
      } else if (node.type === 'target') {
        this.draggedNodeType = 'target';
      } else {
        this.draggedNodeType = null;
        this.paintCell(node);
      }
    });

    this.container.addEventListener('mouseover', (e) => {
      if (!this.isMouseDown) return;
      const cell = e.target.closest('.cell');
      if (!cell) return;

      const r = parseInt(cell.dataset.row);
      const c = parseInt(cell.dataset.col);
      const node = this.nodes[r][c];

      if (this.draggedNodeType) {
        this.dragNodeTo(node);
      } else {
        this.paintCell(node);
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.isMouseDown) {
        this.isMouseDown = false;
        this.draggedNodeType = null;
        
        if (this.currentStrokeChanges.length > 0) {
          this.undoStack.push(this.currentStrokeChanges);
          this.currentStrokeChanges = [];
          this.notifyUndoStateChange();
        }
      }
    });
  }

  dragNodeTo(targetNode) {
    if (targetNode.type === 'start' || targetNode.type === 'target') return;
    if (targetNode.type === 'wall' || targetNode.type.startsWith('weight') || targetNode.type === 'portal' || targetNode.type === 'blackhole') {
      this.clearNodeObstacles(targetNode);
    }

    if (this.draggedNodeType === 'start') {
      const oldStart = this.nodes[this.startRow][this.startCol];
      oldStart.setType('empty');
      oldStart.element.className = 'cell empty';

      this.startRow = targetNode.row;
      this.startCol = targetNode.col;
      targetNode.setType('start');
      targetNode.element.className = 'cell start';

      document.dispatchEvent(new CustomEvent('start-moved', { detail: { row: targetNode.row, col: targetNode.col } }));
    } else if (this.draggedNodeType === 'target') {
      const oldTarget = this.nodes[this.targetRow][this.targetCol];
      oldTarget.setType('empty');
      oldTarget.element.className = 'cell empty';

      this.targetRow = targetNode.row;
      this.targetCol = targetNode.col;
      targetNode.setType('target');
      targetNode.element.className = 'cell target';

      document.dispatchEvent(new CustomEvent('target-moved', { detail: { row: targetNode.row, col: targetNode.col } }));
    }
  }

  clearNodeObstacles(node) {
    if (node.type === 'portal') {
      this.removePortal(node);
    }
    node.setType('empty');
    node.element.className = 'cell empty';
  }

  paintCell(node) {
    if (node.type === 'start' || node.type === 'target') return;

    const oldState = {
      row: node.row,
      col: node.col,
      type: node.type,
      linkedPortal: node.linkedPortal ? { ...node.linkedPortal } : null
    };

    if (this.currentPaintType === 'erase') {
      if (node.type === 'empty') return;
      if (node.type === 'portal') this.removePortal(node);
      node.setType('empty');
      node.element.className = 'cell empty';
    } else if (this.currentPaintType === 'portal') {
      if (node.type === 'portal') return;
      node.setType('portal');
      node.element.className = 'cell portal';

      if (!this.unpairedPortal) {
        this.unpairedPortal = { row: node.row, col: node.col };
        this.showToast('Portal placed. Click elsewhere to place link exit.');
      } else {
        const portalA = this.nodes[this.unpairedPortal.row][this.unpairedPortal.col];
        portalA.linkedPortal = { row: node.row, col: node.col };
        node.linkedPortal = { row: portalA.row, col: portalA.col };
        
        this.currentStrokeChanges.push({
          row: portalA.row,
          col: portalA.col,
          type: 'empty',
          linkedPortal: null
        });

        this.unpairedPortal = null;
        this.showToast('Portal warp gate linked successfully.');
      }
    } else {
      if (node.type === this.currentPaintType) return;
      if (node.type === 'portal') this.removePortal(node);
      node.setType(this.currentPaintType);
      node.element.className = `cell ${this.currentPaintType}`;
    }

    this.currentStrokeChanges.push(oldState);
  }

  removePortal(node) {
    if (node.linkedPortal) {
      const linked = this.nodes[node.linkedPortal.row][node.linkedPortal.col];
      linked.setType('empty');
      linked.linkedPortal = null;
      linked.element.className = 'cell empty';
    } else if (this.unpairedPortal && this.unpairedPortal.row === node.row && this.unpairedPortal.col === node.col) {
      this.unpairedPortal = null;
    }
    node.linkedPortal = null;
  }

  undo() {
    if (this.undoStack.length === 0) return;
    const lastStroke = this.undoStack.pop();

    for (const change of lastStroke) {
      const node = this.nodes[change.row][change.col];
      node.setType(change.type);
      node.linkedPortal = change.linkedPortal;
      node.element.className = `cell ${change.type}`;
    }

    this.unpairedPortal = null;
    this.notifyUndoStateChange();
    this.showToast('Stroke operation undone.');
  }

  notifyUndoStateChange() {
    const btn = document.getElementById('undo-btn');
    if (btn) {
      btn.disabled = this.undoStack.length === 0;
    }
  }

  clearBoard() {
    this.unpairedPortal = null;
    this.undoStack = [];
    this.notifyUndoStateChange();

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const node = this.nodes[r][c];
        node.reset();
        if (node.type !== 'start' && node.type !== 'target') {
          node.setType('empty');
        }
        node.element.className = `cell ${node.type}`;
      }
    }
    this.showToast('Console board cleared.');
  }

  clearPath() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const node = this.nodes[r][c];
        node.reset();
        if (node.type !== 'start' && node.type !== 'target' && node.type !== 'wall' && !node.type.startsWith('weight') && node.type !== 'portal' && node.type !== 'blackhole') {
          node.setType('empty');
        }
        node.element.className = `cell ${node.type}`;
      }
    }
    this.visitedOrder = [];
    this.shortestPath = [];
  }

  cloneGridNodes() {
    const clonedGrid = [];
    for (let r = 0; r < this.rows; r++) {
      const rowArr = [];
      for (let c = 0; c < this.cols; c++) {
        rowArr.push(this.nodes[r][c].clone());
      }
      clonedGrid.push(rowArr);
    }
    return clonedGrid;
  }

  populateFromTemplate(nodesTemplate) {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const templateNode = nodesTemplate[r][c];
        const localNode = this.nodes[r][c];
        localNode.setType(templateNode.type);
        localNode.linkedPortal = templateNode.linkedPortal ? { ...templateNode.linkedPortal } : null;
        localNode.element.className = `cell ${localNode.type}`;
        if (localNode.type === 'start') {
          this.startRow = r;
          this.startCol = c;
        } else if (localNode.type === 'target') {
          this.targetRow = r;
          this.targetCol = c;
        }
      }
    }
  }

  showToast(message) {
    const toast = document.getElementById('notification-banner');
    if (toast) {
      toast.innerText = message;
      toast.classList.add('active');
      setTimeout(() => {
        toast.classList.remove('active');
      }, 3000);
    }
  }
}

// ============================================================================
// CELLULAR AUTOMATA & MAZE GENERATOR
// ============================================================================

const MazeGenerator = {
  generate: function(grid, worldType) {
    grid.clearBoard();
    const rows = grid.rows;
    const cols = grid.cols;

    switch (worldType) {
      case 'mars':
        this.generateCellularTerrain(grid, {
          wallProb: 0.38,
          iterations: 3,
          wallType: 'wall',
          fillType: 'weight-rock',
          fillProb: 0.25
        });
        break;
      case 'moon':
        this.generateMoonCraters(grid);
        break;
      case 'alien':
        this.generateCellularTerrain(grid, {
          wallProb: 0.35,
          iterations: 3,
          wallType: 'wall',
          fillType: 'weight-mountain',
          fillProb: 0.15
        });
        this.scatterPortalsAndBlackholes(grid, 3, 1);
        break;
      case 'frozen':
        this.generateCellularTerrain(grid, {
          wallProb: 0.36,
          iterations: 4,
          wallType: 'wall',
          fillType: 'weight-rock',
          fillProb: 0.2
        });
        break;
      case 'volcanic':
        this.generateVolcanicLavaLakes(grid);
        break;
      case 'cyber':
        this.generateRecursiveDivision(grid, 0, rows - 1, 0, cols - 1, 'horizontal', 'wall');
        this.scatterPortalsAndBlackholes(grid, 4, 0);
        break;
      case 'space':
        this.generateRecursiveDivision(grid, 0, rows - 1, 0, cols - 1, 'vertical', 'wall');
        this.scatterPortalsAndBlackholes(grid, 1, 3);
        break;
      case 'forest':
        this.generateCellularTerrain(grid, {
          wallProb: 0.4,
          iterations: 3,
          wallType: 'weight-mountain',
          fillType: 'weight-lava',
          fillProb: 0.15
        });
        break;
      default:
        this.generateCellularTerrain(grid, { wallProb: 0.3, iterations: 2, wallType: 'wall' });
    }

    grid.showToast(`Procedural world loaded: Profile ${worldType.toUpperCase()}`);
  },

  generateCellularTerrain: function(grid, config) {
    const { rows, cols } = grid;
    let tempMap = Array.from({ length: rows }, () => Array(cols).fill('empty'));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (this.isStartOrTarget(grid, r, c)) continue;
        if (Math.random() < config.wallProb) {
          tempMap[r][c] = config.wallType;
        }
      }
    }

    for (let step = 0; step < config.iterations; step++) {
      const nextMap = Array.from({ length: rows }, () => Array(cols).fill('empty'));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (this.isStartOrTarget(grid, r, c)) continue;

          let wallCount = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
                if (tempMap[nr][nc] === config.wallType) wallCount++;
              } else {
                wallCount++;
              }
            }
          }

          if (wallCount >= 5) {
            nextMap[r][c] = config.wallType;
          } else {
            nextMap[r][c] = 'empty';
          }
        }
      }
      tempMap = nextMap;
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (this.isStartOrTarget(grid, r, c)) continue;

        if (tempMap[r][c] !== 'empty') {
          grid.nodes[r][c].setType(tempMap[r][c]);
          grid.nodes[r][c].element.className = `cell ${tempMap[r][c]}`;
        } else if (config.fillType && Math.random() < config.fillProb) {
          grid.nodes[r][c].setType(config.fillType);
          grid.nodes[r][c].element.className = `cell ${config.fillType}`;
        }
      }
    }
  },

  generateMoonCraters: function(grid) {
    const { rows, cols } = grid;
    const numCraters = 6 + Math.floor(Math.random() * 5);

    for (let k = 0; k < numCraters; k++) {
      const centerY = Math.floor(Math.random() * rows);
      const centerX = Math.floor(Math.random() * cols);
      const radius = 2 + Math.floor(Math.random() * 4);

      for (let r = centerY - radius; r <= centerY + radius; r++) {
        for (let c = centerX - radius; c <= centerX + radius; c++) {
          if (r >= 0 && r < rows && c >= 0 && c < cols) {
            if (this.isStartOrTarget(grid, r, c)) continue;

            const dist = Math.sqrt((r - centerY) ** 2 + (c - centerX) ** 2);
            if (Math.abs(dist - radius) < 0.8) {
              grid.nodes[r][c].setType('wall');
              grid.nodes[r][c].element.className = 'cell wall';
            } else if (dist < radius) {
              grid.nodes[r][c].setType('weight-rock');
              grid.nodes[r][c].element.className = 'cell weight-rock';
            }
          }
        }
      }
    }
  },

  generateVolcanicLavaLakes: function(grid) {
    const { rows, cols } = grid;
    this.generateCellularTerrain(grid, {
      wallProb: 0.38,
      iterations: 3,
      wallType: 'weight-mountain',
      fillType: 'weight-rock',
      fillProb: 0.1
    });

    const numStreams = 2 + Math.floor(Math.random() * 2);
    for (let s = 0; s < numStreams; s++) {
      const isHorizontal = Math.random() > 0.5;
      if (isHorizontal) {
        const streamRow = 4 + Math.floor(Math.random() * (rows - 8));
        for (let c = 0; c < cols; c++) {
          const rOffset = Math.sin(c / 2) > 0 ? 1 : 0;
          const targetRow = Math.min(rows - 1, Math.max(0, streamRow + rOffset));
          if (this.isStartOrTarget(grid, targetRow, c)) continue;

          grid.nodes[targetRow][c].setType('weight-lava');
          grid.nodes[targetRow][c].element.className = 'cell weight-lava';
        }
      } else {
        const streamCol = 8 + Math.floor(Math.random() * (cols - 16));
        for (let r = 0; r < rows; r++) {
          const cOffset = Math.cos(r / 2) > 0 ? 1 : 0;
          const targetCol = Math.min(cols - 1, Math.max(0, streamCol + cOffset));
          if (this.isStartOrTarget(grid, r, targetCol)) continue;

          grid.nodes[r][targetCol].setType('weight-lava');
          grid.nodes[r][targetCol].element.className = 'cell weight-lava';
        }
      }
    }
  },

  generateRecursiveDivision: function(grid, rStart, rEnd, cStart, cEnd, orientation, type) {
    if (rEnd - rStart < 2 || cEnd - cStart < 2) return;

    const horizontal = orientation === 'horizontal';

    let divide;
    if (horizontal) {
      const options = [];
      for (let r = rStart + 1; r < rEnd; r += 2) options.push(r);
      if (options.length === 0) return;
      divide = options[Math.floor(Math.random() * options.length)];
    } else {
      const options = [];
      for (let c = cStart + 1; c < cEnd; c += 2) options.push(c);
      if (options.length === 0) return;
      divide = options[Math.floor(Math.random() * options.length)];
    }

    let passage;
    if (horizontal) {
      const options = [];
      for (let c = cStart; c <= cEnd; c += 2) options.push(c);
      passage = options[Math.floor(Math.random() * options.length)];
    } else {
      const options = [];
      for (let r = rStart; r <= rEnd; r += 2) options.push(r);
      passage = options[Math.floor(Math.random() * options.length)];
    }

    if (horizontal) {
      for (let c = cStart; c <= cEnd; c++) {
        if (c === passage) continue;
        if (this.isStartOrTarget(grid, divide, c)) continue;
        grid.nodes[divide][c].setType(type);
        grid.nodes[divide][c].element.className = `cell ${type}`;
      }
    } else {
      for (let r = rStart; r <= rEnd; r++) {
        if (r === passage) continue;
        if (this.isStartOrTarget(grid, r, divide)) continue;
        grid.nodes[r][divide].setType(type);
        grid.nodes[r][divide].element.className = `cell ${type}`;
      }
    }

    let nextDirH = (divide - rStart) > (cEnd - cStart) ? 'horizontal' : 'vertical';
    let nextDirL = (rEnd - divide) > (cEnd - cStart) ? 'horizontal' : 'vertical';
    let nextDirW_H = (rEnd - rStart) > (divide - cStart) ? 'horizontal' : 'vertical';
    let nextDirW_L = (rEnd - rStart) > (cEnd - divide) ? 'horizontal' : 'vertical';

    if (horizontal) {
      this.generateRecursiveDivision(grid, rStart, divide - 1, cStart, cEnd, nextDirH, type);
      this.generateRecursiveDivision(grid, divide + 1, rEnd, cStart, cEnd, nextDirL, type);
    } else {
      this.generateRecursiveDivision(grid, rStart, rEnd, cStart, divide - 1, nextDirW_H, type);
      this.generateRecursiveDivision(grid, rStart, rEnd, divide + 1, cEnd, nextDirW_L, type);
    }
  },

  scatterPortalsAndBlackholes: function(grid, portalPairsCount, blackholesCount) {
    const { rows, cols } = grid;
    const findEmptySpots = () => {
      const spots = [];
      for (let r = 2; r < rows - 2; r++) {
        for (let c = 2; c < cols - 2; c++) {
          if (grid.nodes[r][c].type === 'empty' && !this.isStartOrTarget(grid, r, c)) {
            spots.push({ r, c });
          }
        }
      }
      return spots;
    };

    for (let p = 0; p < portalPairsCount; p++) {
      const spots = findEmptySpots();
      if (spots.length < 2) break;

      const idxA = Math.floor(Math.random() * spots.length);
      const spotA = spots.splice(idxA, 1)[0];
      const idxB = Math.floor(Math.random() * spots.length);
      const spotB = spots.splice(idxB, 1)[0];

      const nodeA = grid.nodes[spotA.r][spotA.c];
      const nodeB = grid.nodes[spotB.r][spotB.c];

      nodeA.setType('portal');
      nodeA.linkedPortal = { row: nodeB.row, col: nodeB.col };
      nodeA.element.className = 'cell portal';

      nodeB.setType('portal');
      nodeB.linkedPortal = { row: nodeA.row, col: nodeA.col };
      nodeB.element.className = 'cell portal';
    }

    for (let b = 0; b < blackholesCount; b++) {
      const spots = findEmptySpots();
      if (spots.length === 0) break;
      const idx = Math.floor(Math.random() * spots.length);
      const spot = spots[idx];

      const node = grid.nodes[spot.r][spot.c];
      node.setType('blackhole');
      node.element.className = 'cell blackhole';
    }
  },

  isStartOrTarget: function(grid, r, c) {
    return (r === grid.startRow && c === grid.startCol) || (r === grid.targetRow && c === grid.targetCol);
  }
};

// ============================================================================
// COMPARISON MODULE CONTROLLER
// ============================================================================

class ComparisonManager {
  constructor(appInstance) {
    this.app = appInstance;
    this.grids = {};
    this.generators = {};
    this.running = false;
    this.intervalId = null;
    this.results = {};
    this.completedCount = 0;
    this.initMiniGrids();
  }

  initMiniGrids() {
    const rows = this.app.grid.rows;
    const cols = this.app.grid.cols;

    this.grids.astar = new Grid('comp-grid-astar', rows, cols, true, 'astar');
    this.grids.dijkstra = new Grid('comp-grid-dijkstra', rows, cols, true, 'dijkstra');
    this.grids.bfs = new Grid('comp-grid-bfs', rows, cols, true, 'bfs');
    this.grids.dfs = new Grid('comp-grid-dfs', rows, cols, true, 'dfs');
  }

  syncWithSandbox() {
    const sandboxTemplate = this.app.grid.cloneGridNodes();
    
    for (const key in this.grids) {
      const grid = this.grids[key];
      grid.clearBoard();
      grid.populateFromTemplate(sandboxTemplate);
      
      document.getElementById(`${key}-comp-status`).innerText = 'Idle';
      document.getElementById(`${key}-comp-status`).className = 'mini-grid-status';
      document.getElementById(`${key}-comp-time`).innerText = '0 ms';
      document.getElementById(`${key}-comp-visited`).innerText = '0';
      document.getElementById(`${key}-comp-cost`).innerText = '0';
    }

    const tableBody = document.getElementById('report-table-body');
    tableBody.innerHTML = `<tr><td colspan="6" class="text-center">Run the comparison simulation to analyze metrics.</td></tr>`;
  }

  run() {
    if (this.running) return;
    this.syncWithSandbox();

    this.running = true;
    this.completedCount = 0;
    this.results = {
      astar: { name: 'A* Search', startTime: performance.now(), duration: 0, visited: 0, cost: 0, length: 0, status: 'searching' },
      dijkstra: { name: 'Dijkstra', startTime: performance.now(), duration: 0, visited: 0, cost: 0, length: 0, status: 'searching' },
      bfs: { name: 'Breadth-First Search', startTime: performance.now(), duration: 0, visited: 0, cost: 0, length: 0, status: 'searching' },
      dfs: { name: 'Depth-First Search', startTime: performance.now(), duration: 0, visited: 0, cost: 0, length: 0, status: 'searching' }
    };

    const makeGen = (key, algoFunc, extra = null) => {
      const grid = this.grids[key];
      const start = grid.nodes[grid.startRow][grid.startCol];
      const target = grid.nodes[grid.targetRow][grid.targetCol];
      grid.clearPath();
      if (extra) {
        return algoFunc(grid.nodes, start, target, extra);
      }
      return algoFunc(grid.nodes, start, target);
    };

    this.generators.astar = makeGen('astar', astarGenerator, 'manhattan');
    this.generators.dijkstra = makeGen('dijkstra', dijkstraGenerator);
    this.generators.bfs = makeGen('bfs', bfsGenerator);
    this.generators.dfs = makeGen('dfs', dfsGenerator);

    for (const key in this.grids) {
      const statusEl = document.getElementById(`${key}-comp-status`);
      statusEl.innerText = 'Searching...';
      statusEl.className = 'mini-grid-status searching';
    }

    this.intervalId = setInterval(() => this.tick(), 5);
  }

  tick() {
    let allFinished = true;

    for (const key in this.generators) {
      const res = this.results[key];
      if (res.status !== 'searching') continue;

      allFinished = false;
      const gen = this.generators[key];
      const step = gen.next();

      if (step.done) {
        res.status = 'failed';
        this.markFinished(key, 'failed');
        continue;
      }

      const val = step.value;
      
      if (val.type === 'visit') {
        const node = val.node;
        node.element.className = `cell visited-${key}`;
        res.visited = val.visitedOrder.length;
        res.duration = performance.now() - res.startTime;
        document.getElementById(`${key}-comp-time`).innerText = `${res.duration.toFixed(1)} ms`;
        document.getElementById(`${key}-comp-visited`).innerText = res.visited;
      } 
      else if (val.type === 'success') {
        res.status = 'finished';
        res.duration = performance.now() - res.startTime;
        res.length = val.path.length;
        res.cost = val.path.reduce((acc, n) => acc + n.weight, 0);

        for (const node of val.path) {
          if (node.type !== 'start' && node.type !== 'target') {
            node.element.className = 'cell path';
          }
        }

        document.getElementById(`${key}-comp-time`).innerText = `${res.duration.toFixed(1)} ms`;
        document.getElementById(`${key}-comp-visited`).innerText = res.visited;
        document.getElementById(`${key}-comp-cost`).innerText = res.cost;

        this.markFinished(key, 'finished');
      } 
      else if (val.type === 'failure') {
        res.status = 'failed';
        res.duration = performance.now() - res.startTime;
        this.markFinished(key, 'failed');
      }
    }

    if (allFinished) {
      this.stop();
    }
  }

  markFinished(key, status) {
    this.completedCount++;
    const statusEl = document.getElementById(`${key}-comp-status`);
    
    if (status === 'finished') {
      statusEl.innerText = 'Finished';
      statusEl.className = 'mini-grid-status finished';
    } else {
      statusEl.innerText = 'No Path';
      statusEl.className = 'mini-grid-status failed';
    }

    if (this.completedCount === 4) {
      this.stop();
      this.generateReport();
    }
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.running = false;
  }

  generateReport() {
    const list = Object.keys(this.results).map(key => ({
      key,
      ...this.results[key]
    }));

    list.sort((a, b) => {
      if (a.status !== 'finished' && b.status === 'finished') return 1;
      if (a.status === 'finished' && b.status !== 'finished') return -1;
      if (a.status !== 'finished' && b.status !== 'finished') return 0;

      if (a.cost !== b.cost) return a.cost - b.cost;
      return a.duration - b.duration;
    });

    const tableBody = document.getElementById('report-table-body');
    tableBody.innerHTML = '';

    list.forEach((item, index) => {
      const row = document.createElement('tr');
      const isWinner = index === 0 && item.status === 'finished';
      const rankBadge = isWinner 
        ? '<span class="winner-badge">WINNER (1st)</span>' 
        : `<span class="sub-badge">${item.status === 'finished' ? (index + 1) + 'th' : 'DNF'}</span>`;

      row.innerHTML = `
        <td><strong>${item.name}</strong></td>
        <td>${item.status === 'finished' ? item.duration.toFixed(1) + ' ms' : '--'}</td>
        <td>${item.visited}</td>
        <td>${item.status === 'finished' ? item.cost : '--'}</td>
        <td>${item.status === 'finished' ? item.length : '--'}</td>
        <td>${rankBadge}</td>
      `;
      tableBody.appendChild(row);
    });

    this.app.grid.showToast('Comparison report generated.');
  }
}

// ============================================================================
// CENTRAL APPLICATION COORDINATOR
// ============================================================================

class PathfinderApp {
  constructor() {
    this.grid = null;
    this.activeAlgorithm = 'astar';
    this.activeHeuristic = 'manhattan';
    
    this.speed = 30;
    this.isPlaying = false;
    this.isPaused = false;
    this.timerId = null;
    
    this.currentGenerator = null;
    this.startTime = null;
    this.activeMode = 'sandbox';
    
    this.comparisonManager = null;
    
    this.nodesVisitedCount = 0;
    this.pathLength = 0;
    this.pathCost = 0;
    
    this.init();
  }

  init() {
    this.grid = new Grid('grid-container', 25, 50, false, '');

    UI.init(this);
    Utils.init(this);
    this.comparisonManager = new ComparisonManager(this);

    MazeGenerator.generate(this.grid, 'mars');

    this.bindControls();
  }

  bindControls() {
    const playBtn = document.getElementById('visualize-btn');
    const pauseBtn = document.getElementById('pause-resume-btn');
    const stepBtn = document.getElementById('step-btn');
    const replayBtn = document.getElementById('replay-btn');
    const clearBoardBtn = document.getElementById('clear-board-btn');
    const clearPathBtn = document.getElementById('clear-path-btn');
    const mazeBtn = document.getElementById('maze-btn');
    const algoSelector = document.getElementById('algo-selector');
    const speedSlider = document.getElementById('speed-slider');
    const speedVal = document.getElementById('speed-value');
    
    const paintBtns = document.querySelectorAll('.paint-btn');
    paintBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        paintBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.grid.currentPaintType = btn.dataset.paint;
        this.grid.showToast(`Console painter set to: ${btn.innerText.trim()}`);
      });
    });

    playBtn.addEventListener('click', () => {
      if (this.activeMode === 'sandbox') {
        this.runSandboxAlgorithm();
      } else {
        this.comparisonManager.run();
      }
    });

    pauseBtn.addEventListener('click', () => this.togglePlayPause());
    stepBtn.addEventListener('click', () => this.stepSingleTick());
    replayBtn.addEventListener('click', () => this.replaySandboxAnimation());

    clearBoardBtn.addEventListener('click', () => {
      this.resetSimulationState();
      this.grid.clearBoard();
    });

    clearPathBtn.addEventListener('click', () => {
      this.resetSimulationState();
      this.grid.clearPath();
      this.updateTelemetryHUD(0, 0, 0, 0, 0);
    });

    mazeBtn.addEventListener('click', () => {
      this.resetSimulationState();
      const world = document.getElementById('world-selector').value;
      MazeGenerator.generate(this.grid, world);
    });

    algoSelector.addEventListener('change', (e) => {
      this.activeAlgorithm = e.target.value;
      this.resetSimulationState();
    });

    document.getElementById('heuristic-selector').addEventListener('change', (e) => {
      this.activeHeuristic = e.target.value;
    });

    speedSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value);
      this.speed = val;
      speedVal.innerText = `${val}ms`;
      if (this.isPlaying && !this.isPaused) {
        clearInterval(this.timerId);
        this.timerId = setInterval(() => this.tick(), this.speed);
      }
    });

    const sandboxToggle = document.getElementById('mode-sandbox');
    const compToggle = document.getElementById('mode-comparison');
    const sandboxStage = document.getElementById('sandbox-stage');
    const compStage = document.getElementById('comparison-stage');

    sandboxToggle.addEventListener('click', () => {
      if (this.activeMode === 'sandbox') return;
      this.resetSimulationState();
      this.activeMode = 'sandbox';
      sandboxToggle.classList.add('active');
      compToggle.classList.remove('active');
      sandboxStage.classList.add('active');
      compStage.classList.remove('active');
      
      document.getElementById('visualize-btn').innerHTML = `<svg class="btn-icon-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg> RUN SIMULATION`;
    });

    compToggle.addEventListener('click', () => {
      if (this.activeMode === 'comparison') return;
      this.resetSimulationState();
      this.activeMode = 'comparison';
      compToggle.classList.add('active');
      sandboxToggle.classList.remove('active');
      compStage.classList.add('active');
      sandboxStage.classList.remove('active');
      
      document.getElementById('visualize-btn').innerHTML = `<svg class="btn-icon-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg> RUN COMPARATORS`;
      this.comparisonManager.syncWithSandbox();
    });

    document.getElementById('run-comparison-btn').addEventListener('click', () => {
      this.comparisonManager.run();
    });

    document.getElementById('fullscreen-toggle').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen();
      }
    });
  }

  resetSimulationState() {
    this.isPlaying = false;
    this.isPaused = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.currentGenerator = null;
    this.grid.clearPath();

    document.getElementById('pause-resume-btn').disabled = true;
    document.getElementById('pause-resume-btn').innerText = 'PAUSE';
    document.getElementById('step-btn').disabled = true;
    document.getElementById('replay-btn').disabled = true;
    document.getElementById('visualize-btn').disabled = false;
    document.getElementById('clear-board-btn').disabled = false;
    document.getElementById('clear-path-btn').disabled = false;
    document.getElementById('maze-btn').disabled = false;
  }

  runSandboxAlgorithm() {
    this.resetSimulationState();
    this.grid.clearPath();

    const startNode = this.grid.nodes[this.grid.startRow][this.grid.startCol];
    const targetNode = this.grid.nodes[this.grid.targetRow][this.grid.targetCol];

    if (this.activeAlgorithm === 'prim' || this.activeAlgorithm === 'kruskal') {
      let beacons = [];
      for (let r = 0; r < this.grid.rows; r++) {
        for (let c = 0; c < this.grid.cols; c++) {
          if (this.grid.nodes[r][c].type === 'beacon') {
            beacons.push(this.grid.nodes[r][c]);
          }
        }
      }

      if (beacons.length < 2) {
        this.generateRandomBeacons(12);
        beacons = [];
        for (let r = 0; r < this.grid.rows; r++) {
          for (let c = 0; c < this.grid.cols; c++) {
            if (this.grid.nodes[r][c].type === 'beacon') beacons.push(this.grid.nodes[r][c]);
          }
        }
      }

      if (this.activeAlgorithm === 'prim') {
        this.currentGenerator = primGenerator(this.grid.nodes, beacons);
      } else {
        this.currentGenerator = kruskalGenerator(this.grid.nodes, beacons);
      }
    } else {
      switch (this.activeAlgorithm) {
        case 'bfs':
          this.currentGenerator = bfsGenerator(this.grid.nodes, startNode, targetNode);
          break;
        case 'dfs':
          this.currentGenerator = dfsGenerator(this.grid.nodes, startNode, targetNode);
          break;
        case 'dijkstra':
          this.currentGenerator = dijkstraGenerator(this.grid.nodes, startNode, targetNode);
          break;
        case 'astar':
          this.currentGenerator = astarGenerator(this.grid.nodes, startNode, targetNode, this.activeHeuristic);
          break;
        case 'bellmanford':
          this.currentGenerator = bellmanFordGenerator(this.grid.nodes, startNode, targetNode);
          break;
        case 'bidirectional':
          this.currentGenerator = bidirectionalBfsGenerator(this.grid.nodes, startNode, targetNode);
          break;
      }
    }

    this.isPlaying = true;
    this.isPaused = false;
    this.startTime = performance.now();

    document.getElementById('pause-resume-btn').disabled = false;
    document.getElementById('step-btn').disabled = true;
    document.getElementById('replay-btn').disabled = true;
    document.getElementById('visualize-btn').disabled = true;
    document.getElementById('clear-board-btn').disabled = true;
    document.getElementById('clear-path-btn').disabled = true;
    document.getElementById('maze-btn').disabled = true;

    this.timerId = setInterval(() => this.tick(), this.speed);
  }

  tick() {
    if (this.isPaused || !this.isPlaying) return;

    const step = this.currentGenerator.next();
    const currentTime = performance.now();
    const elapsed = currentTime - this.startTime;

    if (step.done) {
      this.handleSimulationFailure();
      return;
    }

    const val = step.value;

    if (val.type === 'visit') {
      const node = val.node;
      node.element.className = `cell visited visited-${this.activeAlgorithm}`;
      this.grid.visitedOrder = val.visitedOrder;
      
      const estMem = this.estimateMemoryUsage(val.visitedOrder.length);
      this.updateTelemetryHUD(val.visitedOrder.length, 0, 0, elapsed, estMem);
      
      document.getElementById('tel-bot-pos').innerText = `${String(node.row).padStart(2, '0')} : ${String(node.col).padStart(2, '0')}`;
    }
    else if (val.type === 'visit_bulk') {
      for (const node of val.nodes) {
        if (node.type !== 'start' && node.type !== 'target') {
          node.element.className = `cell visited visited-${this.activeAlgorithm}`;
        }
      }
      this.grid.visitedOrder = val.visitedOrder;
      const estMem = this.estimateMemoryUsage(val.visitedOrder.length);
      this.updateTelemetryHUD(val.visitedOrder.length, 0, 0, elapsed, estMem);
      this.grid.showToast(`Relaxing grid edges: Pass ${val.pass}`);
    }
    else if (val.type === 'mst-step') {
      for (const edgeNode of val.edgeNodes) {
        edgeNode.element.className = 'cell mst-edge';
      }
      val.newBeacon.element.className = 'cell beacon';
      const estMem = this.estimateMemoryUsage(val.visitedOrder.length);
      this.updateTelemetryHUD(val.visitedOrder.length, 0, 0, elapsed, estMem);
    }
    else if (val.type === 'success') {
      this.isPlaying = false;
      clearInterval(this.timerId);
      
      this.grid.visitedOrder = val.visitedOrder;
      this.grid.shortestPath = val.path;

      this.nodesVisitedCount = val.visitedOrder.length;
      this.pathLength = val.path.length;
      this.pathCost = val.path.reduce((acc, n) => acc + n.weight, 0);

      const estMem = this.estimateMemoryUsage(this.nodesVisitedCount);
      this.updateTelemetryHUD(this.nodesVisitedCount, this.pathLength, this.pathCost, elapsed, estMem);

      this.animateShortestPath(val.path, () => {
        this.grid.showToast(`Target acquired! Path found. Cost: ${this.pathCost}`);
        document.getElementById('replay-btn').disabled = false;
        document.getElementById('visualize-btn').disabled = false;
        document.getElementById('clear-board-btn').disabled = false;
        document.getElementById('clear-path-btn').disabled = false;
        document.getElementById('maze-btn').disabled = false;
        document.getElementById('pause-resume-btn').disabled = true;
      });
    }
    else if (val.type === 'mst-success') {
      this.isPlaying = false;
      clearInterval(this.timerId);

      this.grid.shortestPath = val.path;
      this.pathLength = val.path.length;
      this.pathCost = 0;

      const estMem = this.estimateMemoryUsage(val.visitedOrder.length);
      this.updateTelemetryHUD(val.visitedOrder.length, val.path.length, 0, elapsed, estMem);

      for (const node of val.path) {
        node.element.className = 'cell mst-edge';
      }

      this.grid.showToast(`MST Grid connected! Energy network optimal.`);
      document.getElementById('replay-btn').disabled = false;
      document.getElementById('visualize-btn').disabled = false;
      document.getElementById('clear-board-btn').disabled = false;
      document.getElementById('clear-path-btn').disabled = false;
      document.getElementById('maze-btn').disabled = false;
      document.getElementById('pause-resume-btn').disabled = true;
    }
    else if (val.type === 'failure') {
      this.handleSimulationFailure();
    }
  }

  animateShortestPath(path, onComplete) {
    let index = 0;
    
    // Clear any existing heroes
    document.querySelectorAll('.cell.hero').forEach(el => el.classList.remove('hero'));

    const pathTimer = setInterval(() => {
      if (index >= path.length) {
        clearInterval(pathTimer);
        // Clear hero class from the final node after a short delay
        setTimeout(() => {
          if (path.length > 0) {
            path[path.length - 1].element.classList.remove('hero');
          }
          if (onComplete) onComplete();
        }, 300);
        return;
      }
      const node = path[index];
      if (node.type !== 'start' && node.type !== 'target') {
        node.element.className = 'cell path';
      }
      
      // Move hero along
      if (index > 0) {
        path[index - 1].element.classList.remove('hero');
      }
      node.element.classList.add('hero');
      
      index++;
    }, 50); // 50ms per step is perfect for character movement
  }

  handleSimulationFailure() {
    this.isPlaying = false;
    clearInterval(this.timerId);
    this.grid.showToast('MISSION FAILED: Target node isolated.');
    
    document.getElementById('visualize-btn').disabled = false;
    document.getElementById('clear-board-btn').disabled = false;
    document.getElementById('clear-path-btn').disabled = false;
    document.getElementById('maze-btn').disabled = false;
    document.getElementById('pause-resume-btn').disabled = true;
  }

  togglePlayPause() {
    if (!this.isPlaying) return;
    this.isPaused = !this.isPaused;
    const btn = document.getElementById('pause-resume-btn');
    const stepBtn = document.getElementById('step-btn');

    if (this.isPaused) {
      btn.innerText = 'RESUME';
      stepBtn.disabled = false;
      this.grid.showToast('Simulation paused.');
    } else {
      btn.innerText = 'PAUSE';
      stepBtn.disabled = true;
      this.grid.showToast('Simulation resumed.');
    }
  }

  stepSingleTick() {
    if (this.isPlaying && this.isPaused) {
      this.isPaused = false;
      this.tick();
      this.isPaused = true;
    }
  }

  replaySandboxAnimation() {
    if (this.grid.visitedOrder.length === 0) return;
    
    const savedVisited = [...this.grid.visitedOrder];
    const savedPath = [...this.grid.shortestPath];
    const isMst = this.activeAlgorithm === 'prim' || this.activeAlgorithm === 'kruskal';

    this.grid.clearPath();

    this.isPlaying = true;
    this.isPaused = false;
    this.startTime = performance.now();

    document.getElementById('visualize-btn').disabled = true;
    document.getElementById('clear-board-btn').disabled = true;
    document.getElementById('clear-path-btn').disabled = true;
    document.getElementById('maze-btn').disabled = true;
    document.getElementById('replay-btn').disabled = true;

    let index = 0;
    
    const replayTimer = setInterval(() => {
      if (index >= savedVisited.length) {
        clearInterval(replayTimer);
        this.isPlaying = false;
        
        if (isMst) {
          for (const node of savedPath) {
            node.element.className = 'cell mst-edge';
          }
          this.grid.showToast('Replay finished.');
          document.getElementById('visualize-btn').disabled = false;
          document.getElementById('clear-board-btn').disabled = false;
          document.getElementById('clear-path-btn').disabled = false;
          document.getElementById('maze-btn').disabled = false;
          document.getElementById('replay-btn').disabled = false;
        } else {
          this.animateShortestPath(savedPath, () => {
            this.grid.showToast('Replay finished.');
            document.getElementById('visualize-btn').disabled = false;
            document.getElementById('clear-board-btn').disabled = false;
            document.getElementById('clear-path-btn').disabled = false;
            document.getElementById('maze-btn').disabled = false;
            document.getElementById('replay-btn').disabled = false;
          });
        }
        return;
      }

      const node = savedVisited[index];
      if (node.type !== 'start' && node.type !== 'target' && node.type !== 'beacon') {
        node.element.className = `cell visited visited-${this.activeAlgorithm}`;
      }
      index++;
      this.updateTelemetryHUD(index, 0, 0, performance.now() - this.startTime, this.estimateMemoryUsage(index));
    }, Math.max(1, this.speed / 2));
  }

  generateRandomBeacons(count) {
    const { rows, cols } = this.grid;
    let placed = 0;
    while (placed < count) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);
      if (this.grid.nodes[r][c].type === 'empty' && !MazeGenerator.isStartOrTarget(this.grid, r, c)) {
        this.grid.nodes[r][c].setType('beacon');
        this.grid.nodes[r][c].element.className = 'cell beacon';
        placed++;
      }
    }
  }

  estimateMemoryUsage(visitedCount) {
    const totalCells = this.grid.rows * this.grid.cols;
    const baseBytes = totalCells * 42;
    const searchBytes = visitedCount * 24;
    return (baseBytes + searchBytes) / 1024;
  }

  updateTelemetryHUD(visited, pathLen, pathCost, time, memory) {
    document.getElementById('tel-nodes-visited').innerText = visited;
    document.getElementById('tel-path-length').innerText = pathLen;
    document.getElementById('tel-path-cost').innerText = pathCost;
    document.getElementById('tel-execution-time').innerText = `${time.toFixed(1)} ms`;
    document.getElementById('tel-memory').innerText = `${memory.toFixed(2)} KB`;
  }
}

// ============================================================================
// BOOTSTRAP INITIALIZATION
// ============================================================================

window.addEventListener('DOMContentLoaded', () => {
  window.app = new PathfinderApp();
});
