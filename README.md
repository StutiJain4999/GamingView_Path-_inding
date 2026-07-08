# ⚔️ Pathfinder X: Adventure Edition

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)](#)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](#)
[![JS Version](https://img.shields.io/badge/JavaScript-ES6-yellow.svg)](#)
[![CSS Version](https://img.shields.io/badge/CSS-Vanilla-orange.svg)](#)

A premium fantasy-strategy RPG pathfinding visualizer. It reimagines classical graph-search algorithms (like A* and Dijkstra) as hero quests across hostile fantasy biomes. Built entirely from scratch using HTML5, Vanilla CSS, and modern JavaScript, it delivers a high-fidelity strategy game experience with 2.5D overlapping environment graphics, character animation rigs, audio synthesizers, and real-time telemetry HUD panels.

---

## 🎮 Live Demonstration

👉 **[Launch Pathfinder X Adventure Edition (Vercel Live Demo)](https://pathfinder-x-adventure.vercel.app)**

---

## 🌟 Core Features

- **Interactive Adventure Grid**: Click and drag to plant towering wall trees, place heavy boulder roadblocks, or paint lava canals.
- **Drag-and-Drop Repositioning**: Reposition the **Start Crystal** and **Treasure Chest** by dragging them. Snaps to the grid with validation checks.
- **8 Distinct Biomes**: Seamlessly swap environments, immediately changing ground textures, obstacles, ambient lighting filters, and floating particle effects.
- **Backing Generator Model**: Integrates real graph generators from `algorithms.js` and updates the HUD instantly with execution metrics.
- **MST Energy Beacons**: Animates Minimum Spanning Trees (MST) connecting randomly seeded beacons.
- **Audio Synthesizer Engine**: Includes an interactive oscillator-driven sound engine generating procedural C-major scales.

---

## 🌍 The Biome System

Each of the 8 selectable terrains implements its own color grading filter, custom background particles, and unique obstacles:

| Biome | Ground Turf | Wall Obstacle | Weight Rock | Weight Water | Bridge Planks | Particles | Lighting Overlay |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **🌳 Forest** | Grass | Oak Trees | Boulders | Deep River | Wooden Bridge | Amber Embers | Soft Green Glow |
| **🏜️ Scorched Desert** | Sand | Saguaro Cactus | Dry Rocks | Red Lava River | Wooden Bridge | Sandstorm Dust | Sepia Orange |
| **🏰 Elven Ruins** | Marble Tiles | Broken Pillars | Magic Crystals | Deep River | Wooden Bridge | Teal Sparks | Mystical Cyan |
| **👾 Mystic Swamp** | Purple Water | Giant Mushrooms | Dead Trees | Purple River | Wooden Bridge | Poison Spores | Deep Purple |
| **❄️ Glacial Highlands** | Snow | Frozen Pines | Ice Rocks | Frozen River | Wooden Bridge | Falling Snow | Icy Blue |
| **🔥 Burning Magma** | Obsidian | Volcano Cones | Volcanic Rocks | Molten Lava | Lava Bridge | Flame Ash | Crimson Red |
| **🌌 Runestone Gates** | Stone Floor | Rune Monoliths | Ancient Pillars | Blue River | Wooden Bridge | Purple Glyphs | Dark Magic Blue |
| **⛓️ Iron Pillars** | Steel Plates | Iron Pillars | Chains | Dark Liquid | Steel Bridge | Steam Mists | Warning Yellow |

---

## 🧠 Algorithms & Complexity

| Algorithm | Type | Time Complexity | Space Complexity | Best Used For |
| :--- | :--- | :--- | :--- | :--- |
| **A\* Search** | Pathfinding | $O(E \log V)$ | $O(V)$ | Optimal heuristic-guided search |
| **Dijkstra's** | Pathfinding | $O(E \log V)$ | $O(V)$ | Optimal weighted graph search |
| **BFS** | Pathfinding | $O(V + E)$ | $O(V)$ | Shortest path on unweighted maps |
| **DFS** | Pathfinding | $O(V + E)$ | $O(V)$ | Depth-first maze traversal |
| **Bellman-Ford** | Pathfinding | $O(V \cdot E)$ | $O(V)$ | Graphs with negative weights |
| **Bidirectional BFS** | Pathfinding | $O(b^{d/2})$ | $O(b^{d/2})$ | Dual wavefront fast collision |
| **Prim's MST** | Spanning Tree | $O(E \log V)$ | $O(V)$ | Growing MST from a single seed beacon |
| **Kruskal's MST** | Spanning Tree | $O(E \log V)$ | $O(V)$ | Connecting disjoint nodes globally |

---

## 🛠️ Tech Stack & Data Structures

- **HTML5 & CSS3**: Core layout panels, folded ribbons, responsive grids, and keyframe animations.
- **JavaScript (ES6)**: State engines, custom Min-Heaps, and Union-Find disjoint-sets.
- **PriorityQueue (Min-Heap)**: Backs A* and Dijkstra for logarithmic priority operations.
- **Union-Find (Disjoint-Set)**: Custom class featuring path compression and rank union, backing Kruskal's MST.

---

## 📂 Folder Structure

```
GamingView_Path-_inding
│
├── index.html                   # Main strategic game HUD layout
├── style.css                    # RPG panel system, gold frame variables, and 2.5D cells
├── script.js                    # Grid node state machine, animations, and telemetry
├── ui.js                        # Synthesizer audio and spore particle loop
├── algorithms.js                # Core pathfinding search generators (bfs, dfs, astar, prim)
├── utils.js                     # Binary Heap structures and Union-Find data helpers
├── assets/                      # Repository assets
│   ├── images/                  # 28 Premium vector SVG tiles and sprites
│   └── icons/                   # Custom system icons
├── README.md                    # Premium documentation
├── LICENSE                      # Open source license
└── .gitignore                   # Version control exclusion file
```

---

## 🚀 Installation & Local Execution

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/StutiJain4999/GamingView_Path-_inding.git
    cd GamingView_Path-_inding
    ```
2.  **Serve Locally**:
    Run a simple local HTTP utility to prevent local browser file-sharing CORS restrictions on SVG assets:
    ```bash
    npx http-server ./
    ```
3.  **Open in Browser**:
    Navigate to `http://127.0.0.1:8080` in your web browser.

---

## 🎮 Interface Controls

- **Start Camp (📍 Place Start)**: Drag and drop the Blue Crystal to change the hero starting position.
- **Target Chest (🏆 Place End)**: Drag and drop the Treasure Chest to relocate the target destination.
- **Draw Obstacles**: Click and drag on empty tiles to plant wall trees. Repeating the drag upgrades the tile to a boulder roadblock.
- **Clear Board**: Press **RESET** to clear all paths, coordinates, and obstacles.
- **Clear Path**: Press **CLEAR** to clean search footprints and return the character to the start site.
- **Terrain Type**: Select your biome environment from the dropdown.

---

## 📜 License

Distributed under the [MIT License](LICENSE).
