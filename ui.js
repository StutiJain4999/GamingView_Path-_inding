/**
 * Pathfinder X: Adventure Edition - UI Controller
 * Handles HUD panels, modal toggles, synthesized music arpeggios, and text descriptions.
 */

const AlgorithmDatabase = {
  astar: {
    name: "★ A* Search",
    desc: "Uses heuristic to find the optimal path efficiently.",
    heuristic: "Manhattan Distance",
    optimal: "Yes",
    complete: "Yes",
    wizardComment: "Great choice! A* Search is optimal for this type of terrain. It balances speed and accuracy.",
    advisorComment: "Dense obstacles and varied terrain detected. A* Search is the best choice as it uses heuristic to find the shortest path with fewer nodes.",
    steps: [
      "Start at (0, 0)",
      "Exploring neighbors...",
      "Adding valid nodes to open set",
      "Reached destination!"
    ]
  },
  dijkstra: {
    name: "★ Dijkstra's Algorithm",
    desc: "Systematically scans all directions by cost. Guarantees the shortest path.",
    heuristic: "None (Uniform Cost)",
    optimal: "Yes",
    complete: "Yes",
    wizardComment: "Ah, Dijkstra's scroll! It expands cost-sensitive waves radially. Guarantees safety, but takes more time.",
    advisorComment: " प्रणाली scans in all directions. Reliable for calculating cheapest path under weighted obstacles.",
    steps: [
      "Start at (0, 0)",
      "Checking cheapest frontiers...",
      "Relaxing surrounding node costs",
      "Reached destination!"
    ]
  },
  bellmanford: {
    name: "★ Bellman-Ford",
    desc: "Repeatedly relaxes all edges. Slower but accepts negative weights.",
    heuristic: "None",
    optimal: "Yes",
    complete: "Yes",
    wizardComment: "Bellman-Ford is a resilient spell. Slower than Dijkstra, but works with negative costs.",
    advisorComment: "Exhaustive edge relaxations active. Best choice for complex cycles or variable paths.",
    steps: [
      "Start at (0, 0)",
      "Relaxing grid edges...",
      "Verifying no negative cycles",
      "Reached destination!"
    ]
  },
  bfs: {
    name: "★ Breadth-First Search (BFS)",
    desc: "Explores neighbors layer-by-layer. Optimal on unweighted grids.",
    heuristic: "None",
    optimal: "Yes (unweighted only)",
    complete: "Yes",
    wizardComment: "Breadth-First Search radiates in perfect circles. Best for flat grasslands where every step costs the same.",
    advisorComment: "Unweighted BFS selected. Spreads concentric circles to find fewest tiles from crystal.",
    steps: [
      "Start at (0, 0)",
      "Queueing direct neighbors...",
      "Expanding level-by-level",
      "Reached destination!"
    ]
  },
  dfs: {
    name: "★ Depth-First Search (DFS)",
    desc: "Probes deep down single branches. Slower and does not guarantee shortest path.",
    heuristic: "None",
    optimal: "No",
    complete: "Yes (finite graphs)",
    wizardComment: "Depth-First Search travels deep into the wilderness. High speed but prone to long detours.",
    advisorComment: "Plunging deep down single branches. Faster for maze solving but path will be sub-optimal.",
    steps: [
      "Start at (0, 0)",
      "Probing deep down stack...",
      "Backtracking dead-ends",
      "Reached destination!"
    ]
  },
  bidirectional: {
    name: "★ Bidirectional BFS",
    desc: "Runs dual concurrent search waves from start and end. Meeting in the middle.",
    heuristic: "None",
    optimal: "Yes (unweighted only)",
    complete: "Yes",
    wizardComment: "Double wavefront magic! Both camps start searching at once and collide in the center. Very fast!",
    advisorComment: "Running two concurrent search waves from crystal and chest. Meeting in the middle cuts time exponentially.",
    steps: [
      "Start at (0, 0) & Destination",
      "Expanding forward and backward waves...",
      "Colliding in the middle",
      "Reached destination!"
    ]
  },
  prim: {
    name: "★ Prim's MST",
    desc: "Grows a Minimum Spanning Tree step-by-step from a seed cell.",
    heuristic: "None",
    optimal: "Yes (MST)",
    complete: "Yes",
    wizardComment: "Prim's grows a spanning tree from a seed beacon. It connects all regions using the cheapest borders.",
    advisorComment: "Growing spanning tree from crystal. Connects all nodes together cheaply without cycles.",
    steps: [
      "Start at seed node",
      "Queueing cheapest cut edges...",
      "Spanning next unvisited node",
      "All nodes connected!"
    ]
  },
  kruskal: {
    name: "★ Kruskal's MST",
    desc: "Sorts edges globally and unions them, avoiding cycles.",
    heuristic: "None",
    optimal: "Yes (MST)",
    complete: "Yes",
    wizardComment: "Kruskal's sorts all global paths and merges camps. It uses Union-Find to prevent cyclic paths.",
    advisorComment: "Global sorting of all edges. Best for finding minimum network pipelines between nodes.",
    steps: [
      "Sorting edges globally",
      "Merging disjoint sets...",
      "Filtering out cyclic edges",
      "All hubs spanned!"
    ]
  }
};

// Retro Web Audio Synth Soundtrack Player
const MusicPlayer = {
  ctx: null,
  osc: null,
  gain: null,
  isPlaying: false,
  melodyInterval: null,

  init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }
  },

  start() {
    if (!this.ctx) this.init();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isPlaying = true;
    const notes = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25]; // C major scale arpeggio
    let step = 0;

    this.melodyInterval = setInterval(() => {
      if (!this.isPlaying) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle'; // Soft retro waveform
      osc.frequency.setValueAtTime(notes[step % notes.length], this.ctx.currentTime);
      
      gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.45);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.5);

      step++;
    }, 280); // Rhythmic arpeggio tempo
  },

  stop() {
    this.isPlaying = false;
    if (this.melodyInterval) {
      clearInterval(this.melodyInterval);
    }
  }
};

// UI Toggles & Bindings
document.addEventListener("DOMContentLoaded", () => {
  // Navigation tabs
  const tabVisualizer = document.getElementById("nav-visualizer");
  const tabCompare = document.getElementById("nav-compare");
  const tabHow = document.getElementById("nav-howitworks");
  const tabAbout = document.getElementById("nav-about");
  
  const stageSandbox = document.getElementById("sandbox-stage");
  const stageComparison = document.getElementById("comparison-stage");
  
  const modalHelp = document.getElementById("help-modal");
  const modalClose = document.getElementById("modal-close-btn");

  const selectAlgo = document.getElementById("algo-selector");

  // Tab activation
  tabVisualizer.addEventListener("click", () => {
    tabVisualizer.classList.add("active");
    tabCompare.classList.remove("active");
    stageSandbox.classList.add("active");
    stageComparison.classList.remove("active");
    showNotification("Visualizer mode active. Create your quest map!");
  });

  tabCompare.addEventListener("click", () => {
    tabCompare.classList.add("active");
    tabVisualizer.classList.remove("active");
    stageComparison.classList.add("active");
    stageSandbox.classList.remove("active");
    showNotification("Comparison mode active. Run spells side-by-side!");
    // Trigger comparison map generation
    if (window.initComparisonStage) {
      window.initComparisonStage();
    }
  });

  // Modal open
  const openHelp = () => {
    modalHelp.classList.add("active");
  };

  tabHow.addEventListener("click", openHelp);
  tabAbout.addEventListener("click", openHelp);
  
  modalClose.addEventListener("click", () => {
    modalHelp.classList.remove("active");
  });

  // Close modal when clicking outside
  modalHelp.addEventListener("click", (e) => {
    if (e.target === modalHelp) {
      modalHelp.classList.remove("active");
    }
  });

  // Music toggle
  const musicBtn = document.getElementById("music-btn");
  musicBtn.addEventListener("click", () => {
    if (MusicPlayer.isPlaying) {
      MusicPlayer.stop();
      musicBtn.classList.remove("playing");
      showNotification("Epic Music Halted.");
    } else {
      MusicPlayer.start();
      musicBtn.classList.add("playing");
      showNotification("Retro Synthesizer Soundtrack Active 🎵");
    }
  });

  // Algorithm selector description updates
  selectAlgo.addEventListener("change", (e) => {
    const key = e.target.value;
    const data = AlgorithmDatabase[key];
    if (data) {
      // Info card
      document.getElementById("bio-algo-name").innerText = data.name;
      document.getElementById("bio-algo-desc").innerText = data.desc;
      document.getElementById("bio-heuristic").innerText = data.heuristic;
      document.getElementById("tel-optimal").innerText = data.optimal;
      document.getElementById("tel-complete").innerText = data.complete;
      
      // Wizard Dialogue
      document.getElementById("wizard-dialog-text").innerText = data.wizardComment;
      
      // AI Advisor
      document.getElementById("ai-advisor-text").innerText = data.advisorComment;

      // Algorithm Steps
      const stepsList = document.getElementById("steps-list");
      stepsList.innerHTML = "";
      data.steps.forEach((step, idx) => {
        const li = document.createElement("li");
        li.className = `step-item ${idx === 0 ? 'active' : ''}`;
        li.innerHTML = `<span class="step-num">${idx + 1}</span> <span class="step-txt">${step}</span>`;
        stepsList.appendChild(li);
      });

      // Reset winner card state
      document.getElementById("winner-algo-name").innerText = data.name.replace("★ ", "");
      const winnerRibbon = document.getElementById("winner-badge-text");
      winnerRibbon.className = "winner-badge-ribbon";
      winnerRibbon.innerText = "Optimal Path Found!";

      showNotification(`Spell changed: ${data.name}`);
    }
  });
});

// Helper toast notifier
function showNotification(msg) {
  const toast = document.getElementById("notification-banner");
  if (!toast) return;
  toast.innerText = msg;
  toast.classList.add("active");
  
  // Clear previous timeout
  if (window.toastTimeout) clearTimeout(window.toastTimeout);
  window.toastTimeout = setTimeout(() => {
    toast.classList.remove("active");
  }, 2500);
}
window.showNotification = showNotification;
