import type { Landmass, RadarTrack, Vector2D } from "./types";
import { rayHitDistance } from "./geo";
import { toPolar } from "./projection";

export interface Echo {
  bearing: number; // centre bearing, degrees
  width: number; // degrees
  near: number; // NM from own ship
  far: number; // NM from own ship
}

export const LAND_RAY_STEP_DEG = 0.5;
export const TARGET_BEAM_WIDTH_DEG = 2;
const ECHO_DEPTH_FRACTION = 0.02;

function nearestLandDistance(
  origin: Vector2D,
  bearing: number,
  landmasses: Landmass[],
): number {
  let nearest = Infinity;
  for (const land of landmasses) {
    const points = land.polygon;
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      const hit = rayHitDistance(origin, bearing, a, b);
      if (hit !== null && hit < nearest) nearest = hit;
    });
  }
  return nearest;
}

function landEchoes(
  origin: Vector2D,
  landmasses: Landmass[],
  range: number,
  depth: number,
): Echo[] {
  const echoes: Echo[] = [];
  for (let bearing = 0; bearing < 360; bearing += LAND_RAY_STEP_DEG) {
    const hit = nearestLandDistance(origin, bearing, landmasses);
    if (hit > range) continue;
    echoes.push({
      bearing,
      width: LAND_RAY_STEP_DEG,
      near: hit,
      far: Math.min(hit + depth, range),
    });
  }
  return echoes;
}

function targetEchoes(
  ownShip: RadarTrack,
  tracks: RadarTrack[],
  landmasses: Landmass[],
  range: number,
  depth: number,
): Echo[] {
  const echoes: Echo[] = [];
  for (const track of tracks) {
    if (track.id === ownShip.id) continue;
    const target = toPolar(track.position, ownShip.position);
    if (target.range > range) continue;
    const land = nearestLandDistance(
      ownShip.position,
      target.bearing,
      landmasses,
    );
    if (land < target.range) continue;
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
 * range. Land hides all echoes behind it. Bearings are True.
 */
export function computeEchoes(
  ownShip: RadarTrack,
  tracks: RadarTrack[],
  landmasses: Landmass[],
  range: number,
): Echo[] {
  const depth = range * ECHO_DEPTH_FRACTION;
  return [
    ...landEchoes(ownShip.position, landmasses, range, depth),
    ...targetEchoes(ownShip, tracks, landmasses, range, depth),
  ];
}
