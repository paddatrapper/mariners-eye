import type { Vector2D } from "../radar-engine/types.ts";

function distanceToSegment(p: Vector2D, a: Vector2D, b: Vector2D): number {
  const edge = { x: b.x - a.x, y: b.y - a.y };
  const lengthSquared = edge.x * edge.x + edge.y * edge.y;
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            ((p.x - a.x) * edge.x + (p.y - a.y) * edge.y) / lengthSquared,
          ),
        );
  return Math.hypot(p.x - (a.x + t * edge.x), p.y - (a.y + t * edge.y));
}

/**
 * Douglas–Peucker line simplification. Gives the indices of the points to
 * keep. No removed point is more than the tolerance from the simplified line.
 * The first and the last point are always kept.
 */
export function simplifyIndices(
  points: Vector2D[],
  tolerance: number,
): number[] {
  if (points.length <= 2) return points.map((_, i) => i);

  const keep = new Array<boolean>(points.length).fill(false);
  keep[0] = true;
  keep[points.length - 1] = true;
  const sections: Array<[number, number]> = [[0, points.length - 1]];

  while (sections.length > 0) {
    const [first, last] = sections.pop()!;
    let furthest = -1;
    let furthestDistance = tolerance;
    for (let i = first + 1; i < last; i++) {
      const distance = distanceToSegment(
        points[i],
        points[first],
        points[last],
      );
      if (distance > furthestDistance) {
        furthest = i;
        furthestDistance = distance;
      }
    }
    if (furthest !== -1) {
      keep[furthest] = true;
      sections.push([first, furthest], [furthest, last]);
    }
  }

  return keep.flatMap((kept, i) => (kept ? [i] : []));
}
