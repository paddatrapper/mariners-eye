import type { Vector2D } from "./types";

export type Orientation = "H-UP" | "N-UP";

export interface ScreenCursor {
  displayBearing: number; // degrees from the top of the display
  radiusFraction: number; // 0 at the centre, 1 at the edge of the display
}

export interface PolarPosition {
  range: number; // NM
  bearing: number; // degrees True
}

export function normaliseBearing(bearing: number): number {
  return ((bearing % 360) + 360) % 360;
}

export function toPolar(point: Vector2D, origin: Vector2D): PolarPosition {
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  return {
    range: Math.hypot(dx, dy),
    bearing: normaliseBearing(Math.atan2(dx, dy) * (180 / Math.PI)),
  };
}

export function fromPolar(polar: PolarPosition, origin: Vector2D): Vector2D {
  const bearingRad = polar.bearing * (Math.PI / 180);
  return {
    x: origin.x + polar.range * Math.sin(bearingRad),
    y: origin.y + polar.range * Math.cos(bearingRad),
  };
}

function displayRotation(heading: number, orientation: Orientation): number {
  return orientation === "H-UP" ? heading : 0;
}

export function displayBearing(
  trueBearing: number,
  heading: number,
  orientation: Orientation,
): number {
  return normaliseBearing(trueBearing - displayRotation(heading, orientation));
}

export function trueBearing(
  displayBearing: number,
  heading: number,
  orientation: Orientation,
): number {
  return normaliseBearing(
    displayBearing + displayRotation(heading, orientation),
  );
}
