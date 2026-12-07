import type { Vector2D } from "./types";
import { formatBearing, formatDistance } from "./format";
import {
  displayBearing,
  fromPolar,
  normaliseBearing,
  trueBearing,
  type Orientation,
  type ScreenCursor,
} from "./projection";

export type MarkerId = "ebl1" | "ebl2" | "vrm1" | "vrm2";
export type MarkerKind = "ebl" | "vrm";
export type PilId = "pil1" | "pil2";
export type PilHandle = "centre" | "end";

/**
 * A pair of parallel lines, one each side of own ship. The angle is a display
 * bearing (0 is the top of the display). The offset is the distance of each
 * line from own ship in NM.
 */
export interface ParallelIndex {
  angle: number;
  offset: number;
}

export interface PilDrag {
  id: PilId;
  handle: PilHandle;
  grabOffset: number; // degrees between the line and the cursor when grabbed
  before: ParallelIndex;
}

export interface PilLine {
  foot: Vector2D; // NM from own ship, the point on the line nearest own ship
  direction: Vector2D; // unit vector along the line
}

export const VRM_START_FRACTIONS: Record<"vrm1" | "vrm2", number> = {
  vrm1: 0.4,
  vrm2: 0.6,
};

export const PIL_START_ANGLES: Record<PilId, number> = {
  pil1: 0,
  pil2: 90,
};

const PIL_START_FRACTION = 0.25;
export const EBL_DEGREES_PER_PIXEL = 0.25;

const ORIGIN: Vector2D = { x: 0, y: 0 };

export function markerKind(id: MarkerId): MarkerKind {
  return id.startsWith("ebl") ? "ebl" : "vrm";
}

/**
 * Gives the value that a marker starts from when the trainee adjusts it.
 * A marker that is off starts on the heading line (EBL) or at its start
 * fraction of the range (VRM).
 */
export function markerStartValue(
  id: MarkerId,
  value: number | null,
  range: number,
  headingLineBearing: number,
): number {
  if (value !== null) return value;
  if (id === "vrm1" || id === "vrm2") return VRM_START_FRACTIONS[id] * range;
  return headingLineBearing;
}

/**
 * Changes a marker by a mouse movement. For a VRM, a movement down makes the
 * range larger. For an EBL, a movement to the right turns it clockwise.
 */
export function nudgeMarker(
  kind: MarkerKind,
  value: number,
  movementX: number,
  movementY: number,
  nmPerPixel: number,
  range: number,
): number {
  if (kind === "ebl") {
    return normaliseBearing(value + movementX * EBL_DEGREES_PER_PIXEL);
  }
  return Math.max(0, Math.min(range, value + movementY * nmPerPixel));
}

export function markerReadout(
  kind: MarkerKind,
  value: number,
  heading: number,
  orientation: Orientation,
): string {
  return kind === "ebl"
    ? formatBearing(trueBearing(value, heading, orientation))
    : formatDistance(value);
}

/**
 * Gives the display bearing that keeps an EBL or a PIL on the same true
 * direction when the display changes between H-UP and N-UP.
 */
export function reorientDisplayBearing(
  value: number,
  heading: number,
  from: Orientation,
  to: Orientation,
): number {
  return displayBearing(trueBearing(value, heading, from), heading, to);
}

export function startPil(id: PilId, range: number): ParallelIndex {
  return { angle: PIL_START_ANGLES[id], offset: range * PIL_START_FRACTION };
}

function cursorPoint(cursor: ScreenCursor, range: number): Vector2D {
  return fromPolar(
    { range: cursor.radiusFraction * range, bearing: cursor.displayBearing },
    ORIGIN,
  );
}

function distanceBetween(a: Vector2D, b: Vector2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function pilLines(pil: ParallelIndex): [PilLine, PilLine] {
  const direction = fromPolar({ range: 1, bearing: pil.angle }, ORIGIN);
  const starboard = fromPolar({ range: 1, bearing: pil.angle + 90 }, ORIGIN);
  const lineAt = (side: number): PilLine => ({
    foot: {
      x: side * pil.offset * starboard.x,
      y: side * pil.offset * starboard.y,
    },
    direction,
  });
  return [lineAt(1), lineAt(-1)];
}

/**
 * Finds the handle of a PIL that is under the cursor: the centre of a line or
 * an end of a line on the edge of the display.
 */
export function pilHandleAt(
  pil: ParallelIndex,
  cursor: ScreenCursor,
  range: number,
  tolerance: number,
): PilHandle | null {
  const point = cursorPoint(cursor, range);
  const halfLength = Math.sqrt(Math.max(0, range ** 2 - pil.offset ** 2));

  for (const { foot, direction } of pilLines(pil)) {
    if (distanceBetween(point, foot) <= tolerance) return "centre";
    for (const end of [halfLength, -halfLength]) {
      const endPoint = {
        x: foot.x + end * direction.x,
        y: foot.y + end * direction.y,
      };
      if (distanceBetween(point, endPoint) <= tolerance) return "end";
    }
  }
  return null;
}

export function pilOffsetFromCursor(
  pil: ParallelIndex,
  cursor: ScreenCursor,
  range: number,
): number {
  const sideways = (cursor.displayBearing - pil.angle) * (Math.PI / 180);
  return Math.abs(cursor.radiusFraction * range * Math.sin(sideways));
}

export function pilGrabOffset(
  pil: ParallelIndex,
  cursor: ScreenCursor,
): number {
  return pil.angle - cursor.displayBearing;
}

/**
 * Gives the new position of a grabbed PIL. The centre handle moves the lines in
 * or out. The end handle turns the lines.
 */
export function dragPil(
  pil: ParallelIndex,
  drag: PilDrag,
  cursor: ScreenCursor,
  range: number,
): ParallelIndex {
  if (drag.handle === "centre") {
    return { ...pil, offset: pilOffsetFromCursor(pil, cursor, range) };
  }
  return {
    ...pil,
    angle: normaliseBearing(cursor.displayBearing + drag.grabOffset),
  };
}
