import type { Landmass, RadarTrack, Vector2D } from "./types";
import { rayHitDistance } from "./geo";
import { fromPolar, toPolar } from "./projection";

export interface Echo {
  bearing: number; // centre bearing, degrees
  width: number; // degrees
  near: number; // NM from own ship
  far: number; // NM from own ship
}

export const LAND_RAY_STEP_DEG = 0.5;
export const TARGET_BEAM_WIDTH_DEG = 2;
const ECHO_DEPTH_FRACTION = 0.02;

const RAY_COUNT = 360 / LAND_RAY_STEP_DEG;
const RAY_DIRECTIONS: readonly Vector2D[] = Array.from(
  { length: RAY_COUNT },
  (_, ray) =>
    fromPolar({ bearing: ray * LAND_RAY_STEP_DEG, range: 1 }, { x: 0, y: 0 }),
);

function rayIndex(bearing: number): number {
  return (
    ((Math.round(bearing / LAND_RAY_STEP_DEG) % RAY_COUNT) + RAY_COUNT) %
    RAY_COUNT
  );
}

function bearingFrom(origin: Vector2D, point: Vector2D): number {
  const bearing =
    Math.atan2(point.x - origin.x, point.y - origin.y) * (180 / Math.PI);
  return bearing < 0 ? bearing + 360 : bearing;
}

function updateRaysAcrossEdge(
  distances: Float64Array,
  origin: Vector2D,
  a: Vector2D,
  b: Vector2D,
  bearingA: number,
  bearingB: number,
) {
  let start = bearingA;
  let span = bearingB - bearingA;
  if (span < 0) span += 360;
  if (span > 180) {
    start = bearingB;
    span = 360 - span;
  }
  const firstRay = Math.ceil(start / LAND_RAY_STEP_DEG);
  const lastRay = Math.floor((start + span) / LAND_RAY_STEP_DEG);
  for (let ray = firstRay; ray <= lastRay; ray++) {
    const index = ray % RAY_COUNT;
    const hit = rayHitDistance(origin, RAY_DIRECTIONS[index], a, b);
    if (hit !== null && hit < distances[index]) distances[index] = hit;
  }
}

/**
 * Gives the distance to the nearest line on each ray from the origin. Ray i
 * has the bearing i × LAND_RAY_STEP_DEG. Each edge only changes the rays
 * between the bearings of its two ends.
 */
function distancesByRay(
  origin: Vector2D,
  landmasses: Landmass[],
): Float64Array {
  const distances = new Float64Array(RAY_COUNT).fill(Infinity);
  for (const { points, closed } of landmasses) {
    const bearings = points.map((point) => bearingFrom(origin, point));
    const edgeCount = closed ? points.length : points.length - 1;
    for (let i = 0; i < edgeCount; i++) {
      const next = (i + 1) % points.length;
      updateRaysAcrossEdge(
        distances,
        origin,
        points[i],
        points[next],
        bearings[i],
        bearings[next],
      );
    }
  }
  return distances;
}

function rayEchoes(
  distances: Float64Array,
  range: number,
  depth: number,
  hiddenBeyond?: Float64Array,
): Echo[] {
  const echoes: Echo[] = [];
  distances.forEach((hit, ray) => {
    if (hit > range || hit > (hiddenBeyond?.[ray] ?? Infinity)) return;
    echoes.push({
      bearing: ray * LAND_RAY_STEP_DEG,
      width: LAND_RAY_STEP_DEG,
      near: hit,
      far: Math.min(hit + depth, range),
    });
  });
  return echoes;
}

function isInRangeBox(
  track: RadarTrack,
  ownShip: RadarTrack,
  range: number,
): boolean {
  return (
    Math.abs(track.position.x - ownShip.position.x) <= range &&
    Math.abs(track.position.y - ownShip.position.y) <= range
  );
}

function targetEchoes(
  ownShip: RadarTrack,
  tracks: RadarTrack[],
  landDistances: Float64Array,
  range: number,
  depth: number,
): Echo[] {
  const echoes: Echo[] = [];
  for (const track of tracks) {
    if (track.id === ownShip.id || !isInRangeBox(track, ownShip, range)) {
      continue;
    }
    const target = toPolar(track.position, ownShip.position);
    if (target.range > range) continue;
    if (landDistances[rayIndex(target.bearing)] < target.range) continue;
    echoes.push({
      bearing: target.bearing,
      width: TARGET_BEAM_WIDTH_DEG,
      near: Math.max(0, target.range - depth / 2),
      far: Math.min(range, target.range + depth / 2),
    });
  }
  return echoes;
}

/**
 * Calculates the echoes that the own-ship radar receives out to the given
 * range. Coastline hides all echoes behind it. Structures give echoes, but
 * they do not hide echoes. Bearings are True.
 */
export function computeEchoes(
  ownShip: RadarTrack,
  tracks: RadarTrack[],
  landmasses: Landmass[],
  range: number,
): Echo[] {
  const depth = range * ECHO_DEPTH_FRACTION;
  const isStructure = (land: Landmass) => land.kind === "structure";
  const landDistances = distancesByRay(
    ownShip.position,
    landmasses.filter((land) => !isStructure(land)),
  );
  const structureDistances = distancesByRay(
    ownShip.position,
    landmasses.filter(isStructure),
  );
  return [
    ...rayEchoes(landDistances, range, depth),
    ...rayEchoes(structureDistances, range, depth, landDistances),
    ...targetEchoes(ownShip, tracks, landDistances, range, depth),
  ];
}
