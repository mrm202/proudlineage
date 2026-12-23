/**
 * Client-side Quadtree Spatial Index & Viewport Culling for 1,000+ node Indian joint families.
 * Ensures each Skia GPU frame rasterizes strictly the ~30-60 visible cards & edges
 * intersecting the current pan/zoom viewport (<16ms frame budget on mid-range Android).
 */

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface SpatialNode<T = unknown> {
  id: string;
  box: BoundingBox;
  generation: number;
  data: T;
}

function intersects(a: BoundingBox, b: BoundingBox): boolean {
  return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
}

export class QuadtreeSpatialIndex<T = unknown> {
  private readonly bounds: BoundingBox;
  private readonly capacity: number;
  private readonly maxDepth: number;
  private readonly depth: number;
  private items: SpatialNode<T>[] = [];
  private children: [
    QuadtreeSpatialIndex<T>,
    QuadtreeSpatialIndex<T>,
    QuadtreeSpatialIndex<T>,
    QuadtreeSpatialIndex<T>,
  ] | null = null;

  constructor(bounds: BoundingBox, capacity = 12, depth = 0, maxDepth = 8) {
    this.bounds = bounds;
    this.capacity = capacity;
    this.depth = depth;
    this.maxDepth = maxDepth;
  }

  insert(node: SpatialNode<T>): boolean {
    if (!intersects(this.bounds, node.box)) return false;

    if (this.children === null) {
      if (this.items.length < this.capacity || this.depth >= this.maxDepth) {
        this.items.push(node);
        return true;
      }
      this.subdivide();
    }

    if (this.children) {
      for (const child of this.children) {
        child.insert(node);
      }
    }
    return true;
  }

  private subdivide() {
    const { minX, minY, maxX, maxY } = this.bounds;
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const nextDepth = this.depth + 1;

    this.children = [
      new QuadtreeSpatialIndex({ minX, minY, maxX: midX, maxY: midY }, this.capacity, nextDepth, this.maxDepth),
      new QuadtreeSpatialIndex({ minX: midX, minY, maxX, maxY: midY }, this.capacity, nextDepth, this.maxDepth),
      new QuadtreeSpatialIndex({ minX, minY: midY, maxX: midX, maxY }, this.capacity, nextDepth, this.maxDepth),
      new QuadtreeSpatialIndex({ minX: midX, minY: midY, maxX, maxY }, this.capacity, nextDepth, this.maxDepth),
    ];

    const existing = this.items;
    this.items = [];
    for (const item of existing) {
      for (const child of this.children) {
        child.insert(item);
      }
    }
  }

  queryViewport(viewport: BoundingBox): SpatialNode<T>[] {
    const out: SpatialNode<T>[] = [];
    const seen = new Set<string>();
    this.queryRecursive(viewport, seen, out);
    return out;
  }

  private queryRecursive(viewport: BoundingBox, seen: Set<string>, out: SpatialNode<T>[]) {
    if (!intersects(this.bounds, viewport)) return;

    for (const item of this.items) {
      if (!seen.has(item.id) && intersects(item.box, viewport)) {
        seen.add(item.id);
        out.push(item);
      }
    }
    if (this.children) {
      for (const child of this.children) {
        child.queryRecursive(viewport, seen, out);
      }
    }
  }
}

export interface LayoutPersonInput {
  id: string;
  display_name: string;
  kinshipTitle: string;
}

export interface LayoutEdgeInput {
  id: string;
  from_person_id: string;
  to_person_id: string;
  graph_domain: string;
}

/**
 * Computes a localized 3-4 generation focus neighborhood centered around focalPersonId
 * and indexes laid-out bounding boxes inside a Quadtree for <16ms Skia viewport culling.
 */
export function buildCulledTreeLayout(
  persons: LayoutPersonInput[],
  edges: LayoutEdgeInput[],
  focalPersonId: string,
  maxHops = 3,
): {
  index: QuadtreeSpatialIndex<LayoutPersonInput>;
  nodes: SpatialNode<LayoutPersonInput>[];
  visibleEdges: LayoutEdgeInput[];
} {
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    const l1 = adj.get(e.from_person_id) ?? [];
    l1.push(e.to_person_id);
    adj.set(e.from_person_id, l1);
    const l2 = adj.get(e.to_person_id) ?? [];
    l2.push(e.from_person_id);
    adj.set(e.to_person_id, l2);
  }

  // BFS neighborhood around focal person (localized focus subtree)
  const dist = new Map<string, number>([[focalPersonId, 0]]);
  const queue = [focalPersonId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const d = dist.get(curr)!;
    if (d >= maxHops) continue;
    for (const n of adj.get(curr) ?? []) {
      if (!dist.has(n)) {
        dist.set(n, d + 1);
        queue.push(n);
      }
    }
  }

  // Assign generational y-level from parent->child edges
  const gen = new Map<string, number>();
  const genQueue = [focalPersonId];
  gen.set(focalPersonId, 2);
  while (genQueue.length > 0) {
    const curr = genQueue.shift()!;
    const g = gen.get(curr)!;
    for (const e of edges) {
      if (e.graph_domain === 'PARTNERSHIP') {
        const peer = e.from_person_id === curr ? e.to_person_id : e.to_person_id === curr ? e.from_person_id : null;
        if (peer && !gen.has(peer)) {
          gen.set(peer, g);
          genQueue.push(peer);
        }
      } else {
        if (e.to_person_id === curr && !gen.has(e.from_person_id)) {
          gen.set(e.from_person_id, g - 1);
          genQueue.push(e.from_person_id);
        } else if (e.from_person_id === curr && !gen.has(e.to_person_id)) {
          gen.set(e.to_person_id, g + 1);
          genQueue.push(e.to_person_id);
        }
      }
    }
  }

  const focusPersons = persons.filter((p) => dist.has(p.id) || persons.length <= 80);
  const byGen = new Map<number, LayoutPersonInput[]>();
  for (const p of focusPersons) {
    const g = gen.get(p.id) ?? 2;
    const list = byGen.get(g) ?? [];
    list.push(p);
    byGen.set(g, list);
  }

  const cardW = 164;
  const cardH = 72;
  const gapX = 28;
  const gapY = 96;
  let minX = 0;
  let minY = 0;
  let maxX = 1000;
  let maxY = 1000;

  const nodes: SpatialNode<LayoutPersonInput>[] = [];
  for (const [g, list] of byGen.entries()) {
    list.forEach((p, idx) => {
      const x = idx * (cardW + gapX);
      const y = g * (cardH + gapY);
      const box = { minX: x, minY: y, maxX: x + cardW, maxY: y + cardH };
      minX = Math.min(minX, box.minX);
      minY = Math.min(minY, box.minY);
      maxX = Math.max(maxX, box.maxX);
      maxY = Math.max(maxY, box.maxY);
      nodes.push({ id: p.id, box, generation: g, data: p });
    });
  }

  const index = new QuadtreeSpatialIndex<LayoutPersonInput>({
    minX: minX - 100,
    minY: minY - 100,
    maxX: maxX + 100,
    maxY: maxY + 100,
  });
  for (const n of nodes) index.insert(n);

  const activeSet = new Set(nodes.map((n) => n.id));
  const visibleEdges = edges.filter((e) => activeSet.has(e.from_person_id) && activeSet.has(e.to_person_id));

  return { index, nodes, visibleEdges };
}
