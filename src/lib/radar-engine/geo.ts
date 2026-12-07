import type { GeodeticCoord, Landmass, Vector2D } from "./types";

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

function cross(a: Vector2D, b: Vector2D): number {
  return a.x * b.y - a.y * b.x;
}

/**
 * Returns the distance along a ray from the origin to the segment a-b, or null
 * if the ray does not hit the segment. A bearing of 0 is north (+Y).
 */
export function rayHitDistance(
  origin: Vector2D,
  bearingDeg: number,
  a: Vector2D,
  b: Vector2D,
): number | null {
  const bearingRad = bearingDeg * (Math.PI / 180);
  const direction = { x: Math.sin(bearingRad), y: Math.cos(bearingRad) };
  const edge = { x: b.x - a.x, y: b.y - a.y };
  const offset = { x: a.x - origin.x, y: a.y - origin.y };

  const denominator = cross(direction, edge);
  if (Math.abs(denominator) < 1e-12) return null;

  const distance = cross(offset, edge) / denominator;
  const edgeFraction = cross(offset, direction) / denominator;
  if (distance < 0 || edgeFraction < 0 || edgeFraction > 1) return null;
  return distance;
}

/**
 * Splits a landmass into open parts of at most maxPoints points. Next parts
 * share their end points, so no edge is lost. A closed landmass also keeps
 * its closing edge.
 */
export function splitLandmass(land: Landmass, maxPoints: number): Landmass[] {
  const points = land.closed ? [...land.points, land.points[0]] : land.points;
  if (points.length <= maxPoints) {
    return [land];
  }
  const parts: Landmass[] = [];
  for (let start = 0; start < points.length - 1; start += maxPoints - 1) {
    parts.push({
      id: `${land.id}-${parts.length}`,
      name: land.name,
      closed: false,
      points: points.slice(start, start + maxPoints),
    });
  }
  return parts;
}
