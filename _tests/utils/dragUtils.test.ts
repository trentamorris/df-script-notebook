import assert from "node:assert/strict";
import {
  DEFAULT_AUTO_SCROLL_BASE_SPEED,
  DEFAULT_AUTO_SCROLL_EDGE_ZONE,
  calculateEdgeScrollVelocity,
} from "../../src/utils/dragUtils";

declare const process: any;

/** Clips a scroller rect to the visible viewport width, matching useDragAutoScroll. */
function clipHorizontalBounds(rawLeft: number, rawRight: number, viewportWidth: number) {
  return {
    left: Math.max(rawLeft, 0),
    right: Math.min(rawRight, viewportWidth),
  };
}

const EDGE = DEFAULT_AUTO_SCROLL_EDGE_ZONE; // 40

// 1. Center of container -> no horizontal scroll
assert.equal(calculateEdgeScrollVelocity(500, 0, 1000), 0);

// 2. Exact inner boundary of left & right edge zones -> no scroll
assert.equal(calculateEdgeScrollVelocity(EDGE, 0, 1000), 0);
assert.equal(calculateEdgeScrollVelocity(1000 - EDGE, 0, 1000), 0);

// 3. Just inside left edge zone (1px past boundary) -> negative velocity
assert.ok(calculateEdgeScrollVelocity(EDGE - 1, 0, 1000) <= 0);
assert.ok(calculateEdgeScrollVelocity(EDGE - 15, 0, 1000) < 0);

// 4. Just inside right edge zone (1px past boundary) -> positive velocity
assert.ok(calculateEdgeScrollVelocity(1000 - EDGE + 1, 0, 1000) >= 0);
assert.ok(calculateEdgeScrollVelocity(1000 - EDGE + 15, 0, 1000) > 0);

// 5. At the exact left and right edges -> base speed in the corresponding direction
assert.equal(calculateEdgeScrollVelocity(0, 0, 1000), -DEFAULT_AUTO_SCROLL_BASE_SPEED);
assert.equal(calculateEdgeScrollVelocity(1000, 0, 1000), DEFAULT_AUTO_SCROLL_BASE_SPEED);

// 6. Dragging past the edge increases speed up to the proximity cap (3x base speed)
const atRightEdge = calculateEdgeScrollVelocity(1000, 0, 1000);
const pastRightEdge = calculateEdgeScrollVelocity(1080, 0, 1000); // proximity = 3
const wayPastRightEdge = calculateEdgeScrollVelocity(5000, 0, 1000); // capped at 3
assert.ok(pastRightEdge > atRightEdge);
assert.equal(wayPastRightEdge, pastRightEdge);

// 7. Symmetry: mirrored positions on left and right produce equal-and-opposite velocities
for (const offset of [10, 20, 40, 80, 200]) {
  const leftV = calculateEdgeScrollVelocity(EDGE - offset, 0, 1000);
  const rightV = calculateEdgeScrollVelocity(1000 - EDGE + offset, 0, 1000);
  assert.equal(leftV, -rightV, `symmetry failed for offset=${offset}`);
}

// 8. Scroller wider than viewport: unclipped right edge is unreachable, clipped right edge triggers scroll
const unclipped = { left: 0, right: 2400 };
const clipped = clipHorizontalBounds(unclipped.left, unclipped.right, 1280);
assert.equal(calculateEdgeScrollVelocity(1275, unclipped.left, unclipped.right), 0, "unclipped misses right edge");
assert.ok(calculateEdgeScrollVelocity(1275, clipped.left, clipped.right) > 0, "clipped triggers right scroll");

// 9. Scroller scrolled partially offscreen left: clipped left edge (0) triggers left scroll
const offLeft = clipHorizontalBounds(-600, 1800, 1280);
assert.equal(calculateEdgeScrollVelocity(10, -600, 1800), 0, "unclipped misses left edge");
assert.ok(calculateEdgeScrollVelocity(10, offLeft.left, offLeft.right) < 0, "clipped triggers left scroll");

// 10. Non-zero container offset (e.g. sidebar to the left of the canvas)
assert.equal(calculateEdgeScrollVelocity(200 + EDGE, 200, 1200), 0);
assert.ok(calculateEdgeScrollVelocity(200 + 5, 200, 1200) < 0);
assert.ok(calculateEdgeScrollVelocity(1200 - 5, 200, 1200) > 0);

// 11. Custom edgeThreshold widens/narrows the trigger zone
assert.equal(calculateEdgeScrollVelocity(940, 0, 1000, { edgeThreshold: 40 }), 0);
assert.ok(calculateEdgeScrollVelocity(940, 0, 1000, { edgeThreshold: 80 }) > 0);

// 12. Very close to inner edge with default base speed (4px): verify rounding behavior at 1px vs 6px
//     Note: 1/40 * 4 = 0.1 rounds to 0; 6/40 * 4 = 0.6 rounds to 1.
assert.equal(calculateEdgeScrollVelocity(1000 - EDGE + 1, 0, 1000), 0);
assert.equal(calculateEdgeScrollVelocity(1000 - EDGE + 6, 0, 1000), 1);

console.log("dragUtils tests passed");
process.exit(0);
