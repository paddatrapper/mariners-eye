import type { Landmass, RadarTrack, Vector2D } from "./types";
import { rayHitDistance } from "./geo";
import { normaliseBearing, toPolar } from "./projection";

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

function rayIndex(bearing: number): number {
  return (
    ((Math.round(bearing / LAND_RAY_STEP_DEG) % RAY_COUNT) + RAY_COUNT) %
    RAY_COUNT
  );
}

function updateRaysAcrossEdge(
  distances: number[],
  origin: Vector2D,
  a: Vector2D,
  b: Vector2D,
) {
  const bearingA = toPolar(a, origin).bearing;
  const bearingB = toPolar(b, origin).bearing;
  let start = bearingA;
  let span = normaliseBearing(bearingB - bearingA);
  if (span > 180) {
    start = bearingB;
    span = 360 - span;
  }
  const firstRay = Math.ceil(start / LAND_RAY_STEP_DEG);
  const lastRay = Math.floor((start + span) / LAND_RAY_STEP_DEG);
  for (let ray = firstRay; ray <= lastRay; ray++) {
    const index = ray % RAY_COUNT;
    const hit = rayHitDistance(origin, index * LAND_RAY_STEP_DEG, a, b);
    if (hit !== null && hit < distances[index]) distances[index] = hit;
  }
}

/**
 * Gives the distance to the nearest line on each ray from the origin. Ray i
 * has the bearing i × LAND_RAY_STEP_DEG. Each edge only changes the rays
 * between the bearings of its two ends.
 */
function distancesByRay(origin: Vector2D, landmasses: Landmass[]): number[] {
  const distances = new Array<number>(RAY_COUNT).fill(Infinity);
  for (const { points, closed } of landmasses) {
    const edgeCount = closed ? points.length : points.length - 1;
    for (let i = 0; i < edgeCount; i++) {
      updateRaysAcrossEdge(
        distances,
        origin,
        points[i],
        points[(i + 1) % points.length],
      );
    }
  }
  return distances;
}

function rayEchoes(
  distances: number[],
  range: number,
  depth: number,
  hiddenBeyond?: number[],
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

function targetEchoes(
  ownShip: RadarTrack,
  tracks: RadarTrack[],
  landDistances: number[],
  range: number,
  depth: number,
): Echo[] {
  const echoes: Echo[] = [];
  for (const track of tracks) {
    if (track.id === ownShip.id) continue;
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
