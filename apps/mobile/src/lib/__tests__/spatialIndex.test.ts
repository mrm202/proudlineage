import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { QuadtreeSpatialIndex, type LayoutPersonInput } from '../spatialIndex.js';

describe('Mobile Skia Quadtree Spatial Index & Viewport Culling', () => {
  it('culls 1,200 nodes down to visible viewport cards in under 16ms', () => {
    const index = new QuadtreeSpatialIndex<LayoutPersonInput>({
      minX: 0,
      minY: 0,
      maxX: 12000,
      maxY: 4000,
    });

    for (let i = 0; i < 1200; i++) {
      const col = i % 60;
      const row = Math.floor(i / 60);
      const x = col * 190;
      const y = row * 160;
      index.insert({
        id: `p-${i}`,
        generation: row,
        box: { minX: x, minY: y, maxX: x + 164, maxY: y + 72 },
        data: { id: `p-${i}`, display_name: `Relative ${i}`, kinshipTitle: 'Parivar' },
      });
    }

    const start = performance.now();
    const visible = index.queryViewport({ minX: 0, minY: 0, maxX: 900, maxY: 700 });
    const elapsedMs = performance.now() - start;

    assert.ok(visible.length > 0 && visible.length <= 35, `Expected <=35 visible cards, got ${visible.length}`);
    assert.ok(elapsedMs < 16, `Expected <16ms viewport query, took ${elapsedMs}ms`);
  });
});
