/**
 * Consolidated UI Engine for Pathfinder X: Mission Nexus.
 * Manages Dashboard HUD telemetries, modals, themes, and canvas particle background.
 * Stored in ui.js
 */

const AlgorithmDatabase = {
  astar: {
    name: "A* Search Algorithm",
    desc: "A* is an informed search algorithm that solves the shortest path problem on weighted graphs. Guided by a heuristic (estimating remaining distance to goal), it balances path cost from start g(n) with estimated cost h(n) to target to expand optimal paths first.",
    time: "O((V + E) log V)",
    space: "O(V)",
    system: "Autonomous Mars Rover, GPS Routing Networks"
  },
  dijkstra: {
    name: "Dijkstra's Algorithm",
    desc: "Dijkstra's is a classic greedy graph algorithm that calculates the shortest path from a single source to all other nodes on weighted graphs. It systematically expands radial cost-sensitive waves, guaranteeing the shortest path when all edge weights are positive.",
    time: "O((V + E) log V)",
    space: "O(V)",
    system: "Network Routing Protocols (OSPF), flight planning grids"
  },
  bellmanford: {
    name: "Bellman-Ford Algorithm",
    desc: "Bellman-Ford computes shortest paths by repeatedly relaxing all graph edges V - 1 times. While slower than Dijkstra's, it is more versatile as it accommodates negative edge weights and can detect negative cycles.",
    time: "O(V * E)",
    space: "O(V)",
    system: "Distance-Vector Routing Protocols (RIP), currency arbitrage"
  },
  bfs: {
    name: "Breadth-First Search (BFS)",
    desc: "BFS is an unweighted search algorithm that traverses graphs level by level. Expanding like concentric ripples, it explores all neighbors at depth d before moving to depth d+1. It guarantees the shortest path on unweighted grids.",
    time: "O(V + E)",
    space: "O(V)",
    system: "Social Connection Graphs (6 Degrees), BitTorrent peer networks"
  },
  dfs: {
    name: "Depth-First Search (DFS)",
    desc: "DFS explores graphs by plunging down a single path as deeply as possible before backtracking. Using a stack, it probes paths to completion. It does NOT guarantee the shortest path, but is useful for structural graph traversals.",
    time: "O(V + E)",
    space: "O(V)",
    system: "Solve Cavern Mazes, Topological sorting, cycle detection"
  },
  bidirectional: {
    name: "Bidirectional BFS Search",
    desc: "Bidirectional BFS executes two concurrent BFS waves: one radiating forward from the start station and one radiating backward from the target station. Meeting in the middle, it reduces search space dramatically (exponential speedup).",
    time: "O(V^(d/2))",
    space: "O(V^(d/2))",
    system: "Rubik's Cube solvers, relational social networks search"
  },
  prim: {
    name: "Prim's MST Algorithm",
    desc: "Prim's is a greedy algorithm that finds a Minimum Spanning Tree (MST) on weighted graphs. It starts at a seed node and expands the tree step-by-step, selecting the lowest cost cut edge connecting visited nodes to unvisited nodes.",
    time: "O((V + E) log V)",
    space: "O(V)",
    system: "Laying telecommunications fiber networks, electrical grids"
  },
  kruskal: {
    name: "Kruskal's MST Algorithm",
    desc: "Kruskal's builds a Minimum Spanning Tree by sorting all graph edges by weight and adding them one by one. It uses the Union-Find (Disjoint Set) structure to skip edges that create cycles, joining disconnected forest hubs.",
    time: "O(E log E)",
    space: "O(V)",
    system: "Gas/water distribution pipe networks, computer LAN topologies"
  }
};

const UI = {
  particleCanvas: null,
  ctx: null,
  particles: [],
  particleAnimationId: null,

  init: function(appInstance) {
    this.app = appInstance;
    this.bindEvents();
    this.initParticles();
    this.updateCoordinates();
    this.updateAlgoBio('astar');
  },

  bindEvents: function() {
    const selector = document.getElementById('algo-selector');
    selector.addEventListener('change', (e) => {
      const val = e.target.value;
      this.updateAlgoBio(val);

      const hContainer = document.getElementById('heuristic-container');
      if (val === 'astar') {
        hContainer.classList.remove('h-selector-group');
      } else {
        hContainer.classList.add('h-selector-group');
      }
    });

    const worldSel = document.getElementById('world-selector');
    worldSel.addEventListener('change', (e) => {
      const world = e.target.value;
      document.body.setAttribute('data-world', world);
      this.app.grid.clearBoard();
      MazeGenerator.generate(this.app.grid, world);
      this.initParticles();
    });

    const themeBtn = document.getElementById('theme-toggle');
    themeBtn.addEventListener('click', () => {
      const html = document.documentElement;
      const current = html.getAttribute('data-theme');
      const nextTheme = current === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', nextTheme);
      this.app.grid.showToast(`Theme changed to ${nextTheme.toUpperCase()}`);
    });

    const helpBtn = document.getElementById('help-toggle');
    const helpModal = document.getElementById('help-modal');
    const modalClose = document.getElementById('modal-close-btn');

    helpBtn.addEventListener('click', () => helpModal.classList.add('active'));
    modalClose.addEventListener('click', () => helpModal.classList.remove('active'));
    
    helpModal.addEventListener('click', (e) => {
      if (e.target === helpModal) helpModal.classList.remove('active');
    });

    document.addEventListener('start-moved', (e) => {
      this.updateCoordinates(e.detail.row, e.detail.col, null, null);
    });
    document.addEventListener('target-moved', (e) => {
      this.updateCoordinates(null, null, e.detail.row, e.detail.col);
    });
  },

  updateAlgoBio: function(algoKey) {
    const data = AlgorithmDatabase[algoKey];
    if (!data) return;

    document.getElementById('bio-algo-name').innerText = data.name;
    document.getElementById('bio-algo-desc').innerText = data.desc;
    document.getElementById('tel-time-complexity').innerText = data.time;
    document.getElementById('tel-space-complexity').innerText = data.space;
    document.getElementById('tel-real-world').innerText = data.system;
  },

  updateCoordinates: function(sR, sC, tR, tC) {
    const startRow = sR !== null && sR !== undefined ? sR : this.app.grid.startRow;
    const startCol = sC !== null && sC !== undefined ? sC : this.app.grid.startCol;
    const targetRow = tR !== null && tR !== undefined ? tR : this.app.grid.targetRow;
    const targetCol = tC !== null && tC !== undefined ? tC : this.app.grid.targetCol;

    const pad = (num) => String(num).padStart(2, '0');
    document.getElementById('tel-bot-pos').innerText = `${pad(startRow)} : ${pad(startCol)}`;
    document.getElementById('tel-target-pos').innerText = `${pad(targetRow)} : ${pad(targetCol)}`;
  },

  initParticles: function() {
    this.particleCanvas = document.getElementById('particle-canvas');
    if (!this.particleCanvas) return;

    this.ctx = this.particleCanvas.getContext('2d');
    this.resizeCanvas();

    // Prevent duplicates
    window.removeEventListener('resize', this.resizeCanvasBound);
    this.resizeCanvasBound = () => this.resizeCanvas();
    window.addEventListener('resize', this.resizeCanvasBound);

    this.particles = [];
    const world = document.body.getAttribute('data-world') || 'mars';
    const particleColors = this.getParticleColors(world);
    const particleCount = 80;

    for (let i = 0; i < particleCount; i++) {
      this.particles.push({
        x: Math.random() * this.particleCanvas.width,
        y: Math.random() * this.particleCanvas.height,
        radius: 0.8 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * this.getDriftSpeed(world).x,
        vy: (Math.random() - 0.5) * this.getDriftSpeed(world).y,
        color: particleColors[Math.floor(Math.random() * particleColors.length)],
        alpha: 0.15 + Math.random() * 0.65
      });
    }

    if (this.particleAnimationId) {
      cancelAnimationFrame(this.particleAnimationId);
    }
    this.animateParticles();
  },

  resizeCanvas: function() {
    this.particleCanvas.width = window.innerWidth;
    this.particleCanvas.height = window.innerHeight;
  },

  getParticleColors: function(world) {
    switch (world) {
      case 'mars':
        return ['#ff5e3a', '#c2410c', '#e2e8f0', '#78350f'];
      case 'moon':
        return ['#94a3b8', '#cbd5e1', '#475569', '#334155'];
      case 'alien':
        return ['#c084fc', '#8b5cf6', '#a855f7', '#6d28d9'];
      case 'frozen':
        return ['#e0f2fe', '#38bdf8', '#bae6fd', '#0284c7'];
      case 'volcanic':
        return ['#f97316', '#ff3300', '#78716c', '#1c1917'];
      case 'cyber':
        return ['#00ff87', '#00f2fe', '#064e3b', '#00f2fe'];
      case 'space':
        return ['#ffffff', '#cbd5e1', '#3b0764', '#00f2fe'];
      case 'forest':
        return ['#10b981', '#15803d', '#34d399', '#f59e0b'];
      default:
        return ['#00f2fe', '#e2e8f0'];
    }
  },

  getDriftSpeed: function(world) {
    switch (world) {
      case 'volcanic':
        return { x: 0.4, y: -1.2 };
      case 'frozen':
        return { x: 0.3, y: 1.0 };
      case 'mars':
        return { x: 1.2, y: 0.3 };
      case 'space':
        return { x: 0.1, y: 0.1 };
      default:
        return { x: 0.6, y: 0.6 };
    }
  },

  animateParticles: function() {
    this.ctx.clearRect(0, 0, this.particleCanvas.width, this.particleCanvas.height);
    const world = document.body.getAttribute('data-world') || 'mars';
    const baseDrift = this.getDriftSpeed(world);

    this.particles.forEach(p => {
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fill();

      p.x += p.vx + baseDrift.x * 0.1;
      p.y += p.vy + baseDrift.y * 0.1;

      if (p.x < 0) p.x = this.particleCanvas.width;
      if (p.x > this.particleCanvas.width) p.x = 0;
      if (p.y < 0) p.y = this.particleCanvas.height;
      if (p.y > this.particleCanvas.height) p.y = 0;
    });

    this.ctx.globalAlpha = 1.0;
    this.particleAnimationId = requestAnimationFrame(() => this.animateParticles());
  }
};
