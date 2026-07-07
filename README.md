# Pathfinder X – Mission Nexus

A modern, futuristic Path Finding Visualizer built using HTML, CSS, and JavaScript that demonstrates classical graph algorithms through beautiful real-time animations.

Inspired by NASA Mission Control telemetry HUDs and styled with a glassmorphic cyberpunk theme, **Pathfinder X: Mission Nexus** simulates autonomous rovers navigating across hostile alien worlds. Draw custom barriers, paint weighted terrains (rocks, mountains, lava), establish warp portal links, and benchmark core search algorithms in real-time.

---

## Features

- **Interactive Grid**: Tap and drag to draw impassable walls, paint high-cost terrains, drag start/end stations, place paired warp portals, or trigger gravitational black holes.
- **BFS (Breadth-First Search)**: Visualized as concentric wavefront expansions.
- **DFS (Depth-First Search)**: Visualized as deep, single-branch probes.
- **Dijkstra Algorithm**: Visualized as systematic, cost-sensitive radial scans.
- **A\* Search**: Goal-oriented expansions using heuristics (Manhattan, Euclidean, Chebyshev, Octile).
- **Bellman-Ford**: Step-by-step edge relaxation scans that display passes.
- **Multiple Planet Themes**: Select Mars (canyons), Moon (craters), Alien (spores), Frozen (glaciers), Volcanic (lava lakes), Cyber City (block grids), Space Station, or Forest Planet.
- **Dynamic Obstacles**: Procedural terrain generation combining Cellular Automata cavern growth and Recursive Division grid splits.
- **Real-Time Statistics**: Mission control telemetry readout displaying coordinates, nodes explored, time elapsed, path cost, and estimated memory usage.
- **Responsive UI**: Responsive dashboard layout that adapts cleanly to multiple screen sizes.
- **Glassmorphism Dashboard**: backdrop filters, glowing states, neon borders, and custom buttons.
- **Dark Theme**: NASA cockpit darkness with light theme toggles.
- **Beautiful Animations**: Sequential sweeping shortest-path sweeps, floating canvas stars/spores, and coordinate pulse waves.

---

## Algorithms Used

- **Breadth-First Search (BFS)**: Level-order grid traversal; guarantees shortest path on unweighted grids.
- **Depth-First Search (DFS)**: Deep branch probe; traverses paths to exhaustion.
- **Dijkstra Algorithm**: Single-source shortest path; scans weighted nodes radially by cost.
- **A\* Search**: Heuristic-guided shortest path; optimizes expansions via estimated costs to destination.
- **Bellman-Ford**: Relaxing all edges $V-1$ times; detects negative cycles (if any) and solves weighted shortest paths.
- **Bidirectional BFS**: Executes dual BFS wavefronts concurrently from start and target to collide in the center.
- **Prim's Algorithm**: MST spanning tree growth from a seed beacon node using cut edges.
- **Kruskal's Algorithm**: MST spanning connections by sorting all global edge weights and merging trees.

---

## Data Structures

- **Graph**: Grid mapped adjacency links (supports standard 4-way shifts and portal teleports).
- **Queue**: Backs BFS and Bidirectional BFS.
- **Stack**: Backs DFS.
- **Priority Queue**: Custom-built binary Min-Heap backing Dijkstra and A* to ensure optimal $O(E \log V)$ running times.
- **Union-Find (Disjoint-Set)**: Custom class featuring path compression and rank union, backing Kruskal's MST.
- **Arrays & Hash Maps**: Stores node grids, parent backtracks, coordinate readouts, and state logs.

---

## Tech Stack

- **HTML5**: Structured HUD components, dashboard controls, and modal documentation sheets.
- **CSS3**: Core styling system containing themes variables, layout grids, scrollbars, and keyframe glows.
- **JavaScript (ES6)**: Clean, modular architecture implementing algorithms, paint brushes, and ticking engines from scratch.

---

## Folder Structure

```
Path-Finding-Visualizer
│
├── index.html                   # Main cockpit layout structure
├── style.css                    # Glassmorphism dashboard styles and themes
├── script.js                    # Node/Grid state engine & CA terrain generator
├── algorithms.js                # Custom Data Structures (Min-Heap, Union-Find) and search generators
├── ui.js                        # Telemetry updating & canvas floating particles drift
├── utils.js                     # LocalStorage grid saves, hotkeys, and PNG screenshot rasterizer
├── assets/                      # Repository media folder
│   ├── images/                  # Screen captures and assets
│   └── icons/                   # Custom system icons
├── README.md                    # Project documentation
├── LICENSE                      # MIT Open Source License
└── .gitignore                   # Version control exclusions
```

---

## Screenshots

*Screenshots will be visible here once uploaded to the assets folder.*

![Pathfinder X Dashboard](assets/images/dashboard_preview.png)

---

## Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/StutiJain4999/Path-Finding-Visualizer.git
    cd Path-Finding-Visualizer
    ```
2.  **Launch the application**:
    - Open `index.html` directly in any web browser.
    - **OR** run the project using the **Live Server** extension in VS Code.
    - **OR** serve it using a simple HTTP utility:
      ```bash
      npx http-server ./
      ```

---

## Future Improvements

- **Maze Generation**: Add more complex maze generation techniques (e.g., randomized depth-first search, Wilson's algorithm).
- **Algorithm Race**: Run algorithms side-by-side on the main screen to compete in real-time.
- **AI Path Recommendation**: Use lightweight neural networks to suggest optimal routes under dynamic hazards.
- **Save & Load Maps**: Export custom maps as file files to share with others.
- **Performance Analytics**: Generate detailed line charts graphing nodes expanded vs. time elapsed.

---

## Resume Description

Developed a futuristic Path Finding Visualizer implementing multiple graph algorithms including BFS, DFS, Dijkstra, A*, and Bellman-Ford with real-time visualization, an interactive mission control dashboard, and a responsive modern UI.

---

## License

Distributed under the [MIT License](LICENSE).
