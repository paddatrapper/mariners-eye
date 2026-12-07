import type { HelmOrders, RadarTrack } from "./types";
import { normaliseBearing } from "./projection";

export const HEADING_STEP = 1; // degrees
export const HEADING_LARGE_STEP = 10; // degrees
export const SPEED_STEP = 1; // knots
export const SPEED_LARGE_STEP = 5; // knots

const HEADING_KEYS: Record<string, number> = {
  ArrowLeft: -1,
  KeyA: -1,
  ArrowRight: 1,
  KeyD: 1,
};

const SPEED_KEYS: Record<string, number> = {
  ArrowDown: -1,
  KeyS: -1,
  ArrowUp: 1,
  KeyW: 1,
};

export function changeHeading(ownShip: RadarTrack, change: number): HelmOrders {
  return { heading: normaliseBearing(ownShip.targetHeading + change) };
}

export function changeSpeed(ownShip: RadarTrack, change: number): HelmOrders {
  return { speed: Math.max(0, ownShip.targetSpeed + change) };
}

/**
 * Gives the helm order for a key, or null if the key is not a helm key.
 * The code is KeyboardEvent.code, the physical key.
 */
export function helmOrderForKey(
  code: string,
  shiftKey: boolean,
  ownShip: RadarTrack,
): HelmOrders | null {
  if (code in HEADING_KEYS) {
    const step = shiftKey ? HEADING_LARGE_STEP : HEADING_STEP;
    return changeHeading(ownShip, HEADING_KEYS[code] * step);
  }
  if (code in SPEED_KEYS) {
    const step = shiftKey ? SPEED_LARGE_STEP : SPEED_STEP;
    return changeSpeed(ownShip, SPEED_KEYS[code] * step);
  }
  return null;
}
