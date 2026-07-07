/**
 * Consolidated Utilities Engine for Pathfinder X: Mission Nexus.
 * Manages Hotkeys, LocalStorage cache, and PNG Raster Screenshot Exporter.
 * Stored in utils.js
 */

const Utils = {
  init: function(appInstance) {
    this.app = appInstance;
    this.setupKeyboardShortcuts();
    this.bindUtilityUI();
  },

  setupKeyboardShortcuts: function() {
    document.addEventListener('keydown', (e) => {
      if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'SELECT') {
        return;
      }

      const key = e.key.toLowerCase();

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          this.app.togglePlayPause();
          break;
        case 'KeyS':
          this.app.stepSingleTick();
          break;
        case 'Escape':
          this.app.grid.clearPath();
          this.app.grid.showToast('Path cleared.');
          break;
        case 'KeyC':
          this.app.grid.clearBoard();
          break;
        case 'KeyG':
          const world = document.getElementById('world-selector').value;
          MazeGenerator.generate(this.app.grid, world);
          break;
        case 'KeyU':
          this.app.grid.undo();
          break;
        case 'KeyV':
          this.exportScreenshot();
          break;
        case 'KeyK':
          this.saveGrid();
          break;
        case 'KeyL':
          this.loadGrid();
          break;
      }
    });
  },

  bindUtilityUI: function() {
    document.getElementById('save-grid-btn').addEventListener('click', () => this.saveGrid());
    document.getElementById('load-grid-btn').addEventListener('click', () => this.loadGrid());
    document.getElementById('export-img-btn').addEventListener('click', () => this.exportScreenshot());
  },

  saveGrid: function() {
    const grid = this.app.grid;
    const state = {
      rows: grid.rows,
      cols: grid.cols,
      startRow: grid.startRow,
      startCol: grid.startCol,
      targetRow: grid.targetRow,
      targetCol: grid.targetCol,
      nodes: []
    };

    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) {
        const node = grid.nodes[r][c];
        if (node.type !== 'empty' && node.type !== 'start' && node.type !== 'target') {
          state.nodes.push({
            r: node.row,
            c: node.col,
            type: node.type,
            linkedPortal: node.linkedPortal ? { row: node.linkedPortal.row, col: node.linkedPortal.col } : null
          });
        }
      }
    }

    localStorage.setItem('pathfinder_nexus_grid', JSON.stringify(state));
    grid.showToast('Grid layout saved in local storage memory (Key: K).');
  },

  loadGrid: function() {
    const grid = this.app.grid;
    const dataStr = localStorage.getItem('pathfinder_nexus_grid');
    if (!dataStr) {
      grid.showToast('No saved grid layout found in memory.');
      return;
    }

    try {
      const state = JSON.parse(dataStr);
      grid.clearBoard();

      const oldStart = grid.nodes[grid.startRow][grid.startCol];
      oldStart.setType('empty');
      oldStart.element.className = 'cell empty';
      grid.startRow = state.startRow;
      grid.startCol = state.startCol;
      grid.nodes[grid.startRow][grid.startCol].setType('start');
      grid.nodes[grid.startRow][grid.startCol].element.className = 'cell start';

      const oldTarget = grid.nodes[grid.targetRow][grid.targetCol];
      oldTarget.setType('empty');
      oldTarget.element.className = 'cell empty';
      grid.targetRow = state.targetRow;
      grid.targetCol = state.targetCol;
      grid.nodes[grid.targetRow][grid.targetCol].setType('target');
      grid.nodes[grid.targetRow][grid.targetCol].element.className = 'cell target';

      state.nodes.forEach(saved => {
        const node = grid.nodes[saved.r][saved.c];
        node.setType(saved.type);
        node.linkedPortal = saved.linkedPortal;
        node.element.className = `cell ${saved.type}`;
      });

      UI.updateCoordinates(grid.startRow, grid.startCol, grid.targetRow, grid.targetCol);
      grid.showToast('Grid layout loaded from memory.');
    } catch (e) {
      grid.showToast('Failed to parse saved grid layout data.');
    }
  },

  exportScreenshot: function() {
    const grid = this.app.grid;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const cellSize = 16;
    canvas.width = grid.cols * cellSize;
    canvas.height = grid.rows * cellSize;

    const bodyStyles = getComputedStyle(document.body);
    const bgSpace = bodyStyles.getPropertyValue('--bg-space').trim() || '#0a1128';
    const gridColor = 'rgba(255, 255, 255, 0.05)';

    ctx.fillStyle = bgSpace;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const colorMap = {
      empty: '#060b19',
      wall: bodyStyles.getPropertyValue('--planet-cell-wall').trim() || '#3a1c15',
      'weight-rock': bodyStyles.getPropertyValue('--planet-cell-rock').trim() || '#803d29',
      'weight-mountain': bodyStyles.getPropertyValue('--planet-cell-mountain').trim() || '#542214',
      'weight-lava': bodyStyles.getPropertyValue('--planet-cell-lava').trim() || '#ff3300',
      portal: bodyStyles.getPropertyValue('--planet-cell-portal').trim() || '#8b5cf6',
      blackhole: bodyStyles.getPropertyValue('--planet-cell-blackhole').trim() || '#0b0214',
      start: '#00f2fe',
      target: '#ff007f',
      visited: 'rgba(0, 242, 254, 0.22)',
      path: '#f59e0b'
    };

    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) {
        const node = grid.nodes[r][c];
        const x = c * cellSize;
        const y = r * cellSize;

        let color = colorMap.empty;
        const classes = node.element.className.split(' ');
        
        if (classes.includes('start')) color = colorMap.start;
        else if (classes.includes('target')) color = colorMap.target;
        else if (classes.includes('path')) color = colorMap.path;
        else if (classes.some(cls => cls.startsWith('visited'))) {
          if (classes.includes('visited-astar')) color = 'rgba(0, 242, 254, 0.35)';
          else if (classes.includes('visited-dijkstra')) color = 'rgba(127, 0, 255, 0.35)';
          else if (classes.includes('visited-bfs')) color = 'rgba(255, 0, 127, 0.35)';
          else if (classes.includes('visited-dfs')) color = 'rgba(0, 255, 135, 0.35)';
          else color = colorMap.visited;
        }
        else if (classes.includes('wall')) color = colorMap.wall;
        else if (classes.includes('weight-rock')) color = colorMap['weight-rock'];
        else if (classes.includes('weight-mountain')) color = colorMap['weight-mountain'];
        else if (classes.includes('weight-lava')) color = colorMap['weight-lava'];
        else if (classes.includes('portal')) color = colorMap.portal;
        else if (classes.includes('blackhole')) color = colorMap.blackhole;

        ctx.fillStyle = color;
        ctx.fillRect(x, y, cellSize, cellSize);

        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x, y, cellSize, cellSize);

        if (node.type === 'start') {
          ctx.fillStyle = '#060b19';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('S', x + cellSize/2, y + cellSize/2);
        } else if (node.type === 'target') {
          ctx.fillStyle = '#060b19';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('T', x + cellSize/2, y + cellSize/2);
        }
      }
    }

    const link = document.createElement('a');
    link.download = `pathfinder_mission_nexus_${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    grid.showToast('PNG screenshot exported (Key: V).');
  }
};
