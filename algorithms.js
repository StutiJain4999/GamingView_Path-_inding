/**
 * Consolidated Algorithms Engine for Pathfinder X: Mission Nexus.
 * Contains scratch-built Data Structures and Generator Algorithms.
 * Stored in algorithms.js
 */

// ============================================================================
// DATA STRUCTURES
// ============================================================================

/**
 * Min-Heap based Priority Queue implementation.
 * Used to optimize Dijkstra and A* algorithms.
 */
class PriorityQueue {
  constructor() {
    this.heap = [];
  }

  enqueue(element, priority) {
    const item = { element, priority };
    this.heap.push(item);
    this.bubbleUp(this.heap.length - 1);
  }

  dequeue() {
    if (this.isEmpty()) return null;
    const min = this.heap[0];
    const end = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = end;
      this.sinkDown(0);
    }
    return min.element;
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  size() {
    return this.heap.length;
  }

  peek() {
    if (this.isEmpty()) return null;
    return this.heap[0].element;
  }

  clear() {
    this.heap = [];
  }

  bubbleUp(index) {
    const element = this.heap[index];
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      const parent = this.heap[parentIndex];
      if (element.priority >= parent.priority) break;
      this.heap[index] = parent;
      index = parentIndex;
    }
    this.heap[index] = element;
  }

  sinkDown(index) {
    const length = this.heap.length;
    const element = this.heap[index];

    while (true) {
      let leftChildIndex = 2 * index + 1;
      let rightChildIndex = 2 * index + 2;
      let leftChild, rightChild;
      let swapIndex = null;

      if (leftChildIndex < length) {
        leftChild = this.heap[leftChildIndex];
        if (leftChild.priority < element.priority) {
          swapIndex = leftChildIndex;
        }
      }

      if (rightChildIndex < length) {
        rightChild = this.heap[rightChildIndex];
        if (
          (swapIndex === null && rightChild.priority < element.priority) ||
          (swapIndex !== null && rightChild.priority < leftChild.priority)
        ) {
          swapIndex = rightChildIndex;
        }
      }

      if (swapIndex === null) break;
      this.heap[index] = this.heap[swapIndex];
      index = swapIndex;
    }
    this.heap[index] = element;
  }
}

/**
 * Union-Find (Disjoint-Set) with Path Compression and Union by Rank.
 * Used for Kruskal's MST algorithm.
 */
class UnionFind {
  constructor(size) {
    this.parent = new Array(size);
    this.rank = new Array(size);
    this.count = size;

    for (let i = 0; i < size; i++) {
      this.parent[i] = i;
      this.rank[i] = 0;
    }
  }

  find(i) {
    if (this.parent[i] === i) {
      return i;
    }
    this.parent[i] = this.find(this.parent[i]);
    return this.parent[i];
  }

  union(i, j) {
    const rootI = this.find(i);
    const rootJ = this.find(j);

    if (rootI === rootJ) return false;

    if (this.rank[rootI] < this.rank[rootJ]) {
      this.parent[rootI] = rootJ;
    } else if (this.rank[rootI] > this.rank[rootJ]) {
      this.parent[rootJ] = rootI;
    } else {
      this.parent[rootJ] = rootI;
      this.rank[rootI]++;
    }

    this.count--;
    return true;
  }

  connected(i, j) {
    return this.find(i) === this.find(j);
  }

  getCount() {
    return this.count;
  }
}

// ============================================================================
// ADJACENCY & HEURISTIC HELPERS
// ============================================================================

/**
 * Fetch 4-way neighbors including teleport portal channels.
 */
function getNeighbors(node, gridNodes) {
  const neighbors = [];
  const { row, col } = node;
  const numRows = gridNodes.length;
  const numCols = gridNodes[0].length;

  const directions = [
    [-1, 0], // Up
    [1, 0],  // Down
    [0, -1], // Left
    [0, 1]   // Right
  ];

  for (const [dr, dc] of directions) {
    const r = row + dr;
    const c = col + dc;
    if (r >= 0 && r < numRows && c >= 0 && c < numCols) {
      const neighbor = gridNodes[r][c];
      if (neighbor.type !== 'wall' && neighbor.type !== 'blackhole') {
        neighbors.push(neighbor);
      }
    }
  }

  // Handle portal teleport warp jumps
  if (node.type === 'portal' && node.linkedPortal) {
    const portalDest = gridNodes[node.linkedPortal.row][node.linkedPortal.col];
    if (portalDest && portalDest.type !== 'wall' && portalDest.type !== 'blackhole') {
      if (!neighbors.includes(portalDest)) {
        neighbors.push(portalDest);
      }
    }
  }

  return neighbors;
}

/**
 * Calculates heuristic distance estimate to the target goal node.
 */
function calculateHeuristic(node, targetNode, type) {
  const dx = Math.abs(node.row - targetNode.row);
  const dy = Math.abs(node.col - targetNode.col);

  switch (type) {
    case 'manhattan':
      return dx + dy;
    case 'euclidean':
      return Math.sqrt(dx * dx + dy * dy);
    case 'chebyshev':
      return Math.max(dx, dy);
    case 'octile':
      return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy);
    default:
      return dx + dy;
  }
}

/**
 * Generate grid cells mapping Manhattan paths between two beacons.
 */
function getManhattanPath(u, v, gridNodes) {
  const path = [];
  
  // 1. Move horizontally
  let currCol = u.col;
  const colStep = u.col < v.col ? 1 : -1;
  while (currCol !== v.col) {
    currCol += colStep;
    const node = gridNodes[u.row][currCol];
    if (node.type !== 'beacon') {
      path.push(node);
    }
  }

  // 2. Move vertically
  let currRow = u.row;
  const rowStep = u.row < v.row ? 1 : -1;
  while (currRow !== v.row) {
    currRow += rowStep;
    const node = gridNodes[currRow][v.col];
    if (node.type !== 'beacon') {
      path.push(node);
    }
  }

  return path;
}

// ============================================================================
// ALGORITHM GENERATORS
// ============================================================================

/**
 * Breadth-First Search (BFS) Generator.
 */
function* bfsGenerator(gridNodes, startNode, targetNode) {
  const queue = [startNode];
  startNode.visited = true;
  startNode.g = 0;

  const visitedOrder = [];

  while (queue.length > 0) {
    const current = queue.shift();
    
    if (current !== startNode && current !== targetNode) {
      visitedOrder.push(current);
      yield { type: 'visit', node: current, visitedOrder: [...visitedOrder] };
    }

    if (current === targetNode) {
      const path = [];
      let temp = targetNode;
      while (temp !== null) {
        path.unshift(temp);
        temp = temp.parent;
      }
      yield { type: 'success', path, visitedOrder };
      return;
    }

    const neighbors = getNeighbors(current, gridNodes);
    for (const neighbor of neighbors) {
      if (!neighbor.visited) {
        neighbor.visited = true;
        neighbor.parent = current;
        neighbor.g = current.g + neighbor.weight;
        queue.push(neighbor);
      }
    }
  }

  yield { type: 'failure', visitedOrder };
}

/**
 * Depth-First Search (DFS) Generator.
 */
function* dfsGenerator(gridNodes, startNode, targetNode) {
  const stack = [startNode];
  const visitedOrder = [];

  while (stack.length > 0) {
    const current = stack.pop();

    if (current === targetNode) {
      const path = [];
      let temp = targetNode;
      while (temp !== null) {
        path.unshift(temp);
        temp = temp.parent;
      }
      yield { type: 'success', path, visitedOrder };
      return;
    }

    if (!current.visited) {
      current.visited = true;
      
      if (current !== startNode && current !== targetNode) {
        visitedOrder.push(current);
        yield { type: 'visit', node: current, visitedOrder: [...visitedOrder] };
      }

      const neighbors = getNeighbors(current, gridNodes);
      
      for (let i = neighbors.length - 1; i >= 0; i--) {
        const neighbor = neighbors[i];
        if (!neighbor.visited) {
          neighbor.parent = current;
          neighbor.g = current.g + neighbor.weight;
          stack.push(neighbor);
        }
      }
    }
  }

  yield { type: 'failure', visitedOrder };
}

/**
 * Dijkstra's Shortest Path Algorithm Generator.
 */
function* dijkstraGenerator(gridNodes, startNode, targetNode) {
  const pq = new PriorityQueue();
  startNode.g = 0;
  pq.enqueue(startNode, 0);

  const visitedOrder = [];

  while (!pq.isEmpty()) {
    const current = pq.dequeue();

    if (current.visited) continue;
    current.visited = true;

    if (current !== startNode && current !== targetNode) {
      visitedOrder.push(current);
      yield { type: 'visit', node: current, visitedOrder: [...visitedOrder] };
    }

    if (current === targetNode) {
      const path = [];
      let temp = targetNode;
      while (temp !== null) {
        path.unshift(temp);
        temp = temp.parent;
      }
      yield { type: 'success', path, visitedOrder };
      return;
    }

    const neighbors = getNeighbors(current, gridNodes);
    for (const neighbor of neighbors) {
      if (neighbor.visited) continue;

      const tentativeG = current.g + neighbor.weight;
      if (tentativeG < neighbor.g) {
        neighbor.g = tentativeG;
        neighbor.parent = current;
        pq.enqueue(neighbor, neighbor.g);
      }
    }
  }

  yield { type: 'failure', visitedOrder };
}

/**
 * A* Search Algorithm Generator.
 */
function* astarGenerator(gridNodes, startNode, targetNode, heuristicType = 'manhattan') {
  const pq = new PriorityQueue();
  startNode.g = 0;
  startNode.h = calculateHeuristic(startNode, targetNode, heuristicType);
  startNode.f = startNode.g + startNode.h;
  pq.enqueue(startNode, startNode.f);

  const visitedOrder = [];

  while (!pq.isEmpty()) {
    const current = pq.dequeue();

    if (current.visited) continue;
    current.visited = true;

    if (current !== startNode && current !== targetNode) {
      visitedOrder.push(current);
      yield { type: 'visit', node: current, visitedOrder: [...visitedOrder] };
    }

    if (current === targetNode) {
      const path = [];
      let temp = targetNode;
      while (temp !== null) {
        path.unshift(temp);
        temp = temp.parent;
      }
      yield { type: 'success', path, visitedOrder };
      return;
    }

    const neighbors = getNeighbors(current, gridNodes);
    for (const neighbor of neighbors) {
      if (neighbor.visited) continue;

      const tentativeG = current.g + neighbor.weight;
      if (tentativeG < neighbor.g) {
        neighbor.g = tentativeG;
        neighbor.h = calculateHeuristic(neighbor, targetNode, heuristicType);
        neighbor.f = neighbor.g + neighbor.h;
        neighbor.parent = current;
        pq.enqueue(neighbor, neighbor.f);
      }
    }
  }

  yield { type: 'failure', visitedOrder };
}

/**
 * Bellman-Ford Shortest Path Algorithm Generator.
 */
function* bellmanFordGenerator(gridNodes, startNode, targetNode) {
  const numRows = gridNodes.length;
  const numCols = gridNodes[0].length;
  const totalNodes = numRows * numCols;
  
  startNode.g = 0;
  const visitedOrder = [];

  for (let pass = 1; pass < totalNodes; pass++) {
    let anyChanges = false;
    const relaxedThisPass = [];

    for (let r = 0; r < numRows; r++) {
      for (let c = 0; c < numCols; c++) {
        const u = gridNodes[r][c];
        if (u.g === Infinity || u.type === 'wall' || u.type === 'blackhole') continue;

        const neighbors = getNeighbors(u, gridNodes);
        for (const v of neighbors) {
          const tentativeG = u.g + v.weight;
          if (tentativeG < v.g) {
            v.g = tentativeG;
            v.parent = u;
            relaxedThisPass.push(v);
            anyChanges = true;
          }
        }
      }
    }

    if (relaxedThisPass.length > 0) {
      for (const node of relaxedThisPass) {
        if (node !== startNode && node !== targetNode && !visitedOrder.includes(node)) {
          visitedOrder.push(node);
        }
      }
      yield { type: 'visit_bulk', nodes: relaxedThisPass, visitedOrder: [...visitedOrder], pass };
    }

    if (!anyChanges) break;
  }

  if (targetNode.g === Infinity) {
    yield { type: 'failure', visitedOrder };
  } else {
    const path = [];
    let temp = targetNode;
    while (temp !== null) {
      path.unshift(temp);
      temp = temp.parent;
    }
    yield { type: 'success', path, visitedOrder };
  }
}

/**
 * Bidirectional Breadth-First Search (BFS) Generator.
 */
function* bidirectionalBfsGenerator(gridNodes, startNode, targetNode) {
  const queueStart = [startNode];
  const queueTarget = [targetNode];

  startNode.visited = true;
  startNode.visitedBy = 'start';
  startNode.g = 0;

  targetNode.visited = true;
  targetNode.visitedBy = 'target';
  targetNode.g = 0;

  const visitedOrder = [];

  while (queueStart.length > 0 && queueTarget.length > 0) {
    // 1. Start Wave
    const currentStart = queueStart.shift();
    if (currentStart !== startNode && currentStart !== targetNode) {
      visitedOrder.push(currentStart);
      yield { type: 'visit', node: currentStart, visitedOrder: [...visitedOrder] };
    }

    const neighborsStart = getNeighbors(currentStart, gridNodes);
    for (const neighbor of neighborsStart) {
      if (!neighbor.visited) {
        neighbor.visited = true;
        neighbor.visitedBy = 'start';
        neighbor.parent = currentStart;
        neighbor.g = currentStart.g + neighbor.weight;
        queueStart.push(neighbor);
      } else if (neighbor.visitedBy === 'target') {
        const path = reconstructBidirectionalPath(neighbor, currentStart);
        yield { type: 'success', path, visitedOrder };
        return;
      }
    }

    // 2. Target Wave
    const currentTarget = queueTarget.shift();
    if (currentTarget !== startNode && currentTarget !== targetNode) {
      visitedOrder.push(currentTarget);
      yield { type: 'visit', node: currentTarget, visitedOrder: [...visitedOrder] };
    }

    const neighborsTarget = getNeighbors(currentTarget, gridNodes);
    for (const neighbor of neighborsTarget) {
      if (!neighbor.visited) {
        neighbor.visited = true;
        neighbor.visitedBy = 'target';
        neighbor.parent = currentTarget;
        neighbor.g = currentTarget.g + neighbor.weight;
        queueTarget.push(neighbor);
      } else if (neighbor.visitedBy === 'start') {
        const path = reconstructBidirectionalPath(neighbor, currentTarget);
        yield { type: 'success', path, visitedOrder };
        return;
      }
    }
  }

  yield { type: 'failure', visitedOrder };
}

function reconstructBidirectionalPath(intersectionNode, currentFromOtherSide) {
  const startSideNode = intersectionNode.visitedBy === 'start' ? intersectionNode : currentFromOtherSide;
  const targetSideNode = intersectionNode.visitedBy === 'target' ? intersectionNode : currentFromOtherSide;

  const startPath = [];
  let temp = startSideNode;
  while (temp !== null) {
    startPath.unshift(temp);
    temp = temp.parent;
  }

  const targetPath = [];
  temp = targetSideNode;
  while (temp !== null) {
    targetPath.push(temp);
    temp = temp.parent;
  }

  return [...startPath, ...targetPath];
}

/**
 * Prim's Minimum Spanning Tree (MST) Algorithm Generator.
 */
function* primGenerator(gridNodes, beacons) {
  if (beacons.length < 2) {
    yield { type: 'failure', message: 'Need at least 2 energy beacons to construct MST.' };
    return;
  }

  const visitedBeacons = new Set();
  const unvisitedBeacons = new Set(beacons);

  const startBeacon = beacons[0];
  visitedBeacons.add(startBeacon);
  unvisitedBeacons.delete(startBeacon);

  const mstEdges = [];
  const visitedOrder = [startBeacon];

  while (unvisitedBeacons.size > 0) {
    let minEdge = null;
    let minWeight = Infinity;

    for (const u of visitedBeacons) {
      for (const v of unvisitedBeacons) {
        const weight = Math.abs(u.row - v.row) + Math.abs(u.col - v.col);
        if (weight < minWeight) {
          minWeight = weight;
          minEdge = { u, v, weight };
        }
      }
    }

    if (!minEdge) break;

    const { u, v } = minEdge;
    visitedBeacons.add(v);
    unvisitedBeacons.delete(v);

    const edgePath = getManhattanPath(u, v, gridNodes);
    mstEdges.push(...edgePath);
    visitedOrder.push(v);

    yield {
      type: 'mst-step',
      edgeNodes: edgePath,
      newBeacon: v,
      visitedOrder: [...visitedOrder]
    };
  }

  yield { type: 'mst-success', path: mstEdges, visitedOrder };
}

/**
 * Kruskal's Minimum Spanning Tree (MST) Algorithm Generator.
 */
function* kruskalGenerator(gridNodes, beacons) {
  if (beacons.length < 2) {
    yield { type: 'failure', message: 'Need at least 2 energy beacons to construct MST.' };
    return;
  }

  const N = beacons.length;
  const uf = new UnionFind(N);

  const allEdges = [];
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      const u = beacons[i];
      const v = beacons[j];
      const weight = Math.abs(u.row - v.row) + Math.abs(u.col - v.col);
      allEdges.push({ i, j, u, v, weight });
    }
  }

  allEdges.sort((a, b) => a.weight - b.weight);

  const mstEdges = [];
  const visitedOrder = [];
  let edgesCount = 0;

  for (const edge of allEdges) {
    if (uf.union(edge.i, edge.j)) {
      const edgePath = getManhattanPath(edge.u, edge.v, gridNodes);
      mstEdges.push(...edgePath);

      if (!visitedOrder.includes(edge.u)) visitedOrder.push(edge.u);
      if (!visitedOrder.includes(edge.v)) visitedOrder.push(edge.v);

      edgesCount++;

      yield {
        type: 'mst-step',
        edgeNodes: edgePath,
        newBeacon: edge.v,
        visitedOrder: [...visitedOrder]
      };

      if (edgesCount === N - 1) break;
    }
  }

  yield { type: 'mst-success', path: mstEdges, visitedOrder };
}
