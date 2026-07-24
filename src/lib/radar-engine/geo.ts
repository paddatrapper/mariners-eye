import type { Vector2D, GeodeticCoord } from "./types";

const NM_PER_DEGREE_LAT = 60.0;

export interface AABB {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function localToGeodetic(
  local: Vector2D,
  datum: GeodeticCoord,
): GeodeticCoord {
  const lat = datum.lat + local.y / NM_PER_DEGREE_LAT;
  // Account for longitude convergence based on latitude
  const lon_per_degree =
    NM_PER_DEGREE_LAT * Math.cos(datum.lat * (Math.PI / 180));
  const lon = datum.lon + local.x / lon_per_degree;

  return { lat, lon };
}

export function geodeticToLocal(
  coord: GeodeticCoord,
  datum: GeodeticCoord,
): Vector2D {
  const y = (coord.lat - datum.lat) * NM_PER_DEGREE_LAT;
  const lon_per_degree =
    NM_PER_DEGREE_LAT * Math.cos(datum.lat * (Math.PI / 180));
  const x = (coord.lon - datum.lon) * lon_per_degree;

  return { x, y };
}

export function computeAABB(points: Vector2D[]): AABB {
  if (points.length === 0) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  return { minX, maxX, minY, maxY };
}

export function aabbOverlap(a: AABB, b: AABB): boolean {
  return (
    a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY
  );
}
