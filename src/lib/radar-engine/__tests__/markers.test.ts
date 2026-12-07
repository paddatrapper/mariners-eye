import { describe, expect, it } from "vitest";
import {
  dragPil,
  markerReadout,
  markerStartValue,
  nudgeMarker,
  pilGrabOffset,
  pilHandleAt,
  pilLines,
  pilOffsetFromCursor,
  reorientDisplayBearing,
  startPil,
  type ParallelIndex,
  type PilDrag,
} from "../markers";

const RANGE = 1.5;
const TOLERANCE = 0.02;

function cursorAt(displayBearing: number, distance: number) {
  return { displayBearing, radiusFraction: distance / RANGE };
}

describe("EBL and VRM", () => {
  it("should start an EBL on the heading line and a VRM at 40 % or 60 %", () => {
    expect(markerStartValue("ebl1", null, RANGE, 0)).toBe(0);
    expect(markerStartValue("ebl2", null, RANGE, 90)).toBe(90);
    expect(markerStartValue("vrm1", null, RANGE, 0)).toBeCloseTo(0.6);
    expect(markerStartValue("vrm2", null, RANGE, 0)).toBeCloseTo(0.9);
  });

  it("should start a marker that is on from its value", () => {
    expect(markerStartValue("ebl1", 45, RANGE, 0)).toBe(45);
    expect(markerStartValue("vrm1", 1.1, RANGE, 0)).toBe(1.1);
  });

  it("should make the VRM larger when the mouse moves down", () => {
    expect(nudgeMarker("vrm", 0.6, 0, 10, 0.01, RANGE)).toBeCloseTo(0.7);
    expect(nudgeMarker("vrm", 0.6, 0, -10, 0.01, RANGE)).toBeCloseTo(0.5);
    expect(nudgeMarker("vrm", 0.6, 50, 0, 0.01, RANGE)).toBeCloseTo(0.6);
  });

  it("should keep the VRM between 0 and the range", () => {
    expect(nudgeMarker("vrm", 0.05, 0, -10, 0.01, RANGE)).toBe(0);
    expect(nudgeMarker("vrm", 1.45, 0, 10, 0.01, RANGE)).toBe(RANGE);
  });

  it("should turn the EBL clockwise when the mouse moves right", () => {
    expect(nudgeMarker("ebl", 30, 40, 0, 0.01, RANGE)).toBeCloseTo(40);
    expect(nudgeMarker("ebl", 5, -40, 0, 0.01, RANGE)).toBeCloseTo(355);
    expect(nudgeMarker("ebl", 30, 0, 40, 0.01, RANGE)).toBeCloseTo(30);
  });

  it("should show the EBL in degrees True for the live heading", () => {
    expect(markerReadout("ebl", 30, 90, "H-UP")).toBe("120°T");
    expect(markerReadout("ebl", 30, 100, "H-UP")).toBe("130°T");
    expect(markerReadout("ebl", 30, 90, "N-UP")).toBe("030°T");
    expect(markerReadout("ebl", 30, 100, "N-UP")).toBe("030°T");
  });

  it("should keep the EBL true bearing when the orientation changes", () => {
    // Heading 090: 333 on screen is 063°T in H-UP and 063 on screen in N-UP.
    expect(reorientDisplayBearing(333, 90, "H-UP", "N-UP")).toBeCloseTo(63);
    expect(reorientDisplayBearing(63, 90, "N-UP", "H-UP")).toBeCloseTo(333);
    expect(reorientDisplayBearing(63, 90, "N-UP", "N-UP")).toBeCloseTo(63);
  });

  it("should show the VRM in NM", () => {
    expect(markerReadout("vrm", 0.6, 90, "H-UP")).toBe("0.600 NM");
  });
});

describe("PIL", () => {
  it("should start PIL 1 vertical and PIL 2 horizontal at a quarter of the range", () => {
    expect(startPil("pil1", RANGE)).toEqual({ angle: 0, offset: 0.375 });
    expect(startPil("pil2", RANGE)).toEqual({ angle: 90, offset: 0.375 });
  });

  it("should give 2 lines, one each side of own ship", () => {
    const [starboard, port] = pilLines({ angle: 0, offset: 0.5 });
    expect(starboard.foot.x).toBeCloseTo(0.5);
    expect(port.foot.x).toBeCloseTo(-0.5);
    expect(starboard.direction.x).toBeCloseTo(0);
    expect(starboard.direction.y).toBeCloseTo(1);
  });

  it("should find the centre and both ends of either line", () => {
    const pil: ParallelIndex = { angle: 0, offset: 0.9 };
    const endBearing = (Math.atan2(0.9, 1.2) * 180) / Math.PI; // 3-4-5 triangle

    expect(pilHandleAt(pil, cursorAt(90, 0.9), RANGE, TOLERANCE)).toBe(
      "centre",
    );
    expect(pilHandleAt(pil, cursorAt(270, 0.9), RANGE, TOLERANCE)).toBe(
      "centre",
    );
    expect(
      pilHandleAt(pil, cursorAt(endBearing, RANGE), RANGE, TOLERANCE),
    ).toBe("end");
    expect(
      pilHandleAt(pil, cursorAt(180 - endBearing, RANGE), RANGE, TOLERANCE),
    ).toBe("end");
    expect(
      pilHandleAt(pil, cursorAt(360 - endBearing, RANGE), RANGE, TOLERANCE),
    ).toBe("end");
    expect(pilHandleAt(pil, cursorAt(45, 0.5), RANGE, TOLERANCE)).toBeNull();
  });

  it("should take the distance off from the cursor on either side", () => {
    const pil: ParallelIndex = { angle: 0, offset: 0.375 };
    expect(pilOffsetFromCursor(pil, cursorAt(90, 0.7), RANGE)).toBeCloseTo(0.7);
    expect(pilOffsetFromCursor(pil, cursorAt(270, 0.7), RANGE)).toBeCloseTo(
      0.7,
    );
    expect(pilOffsetFromCursor(pil, cursorAt(30, 1), RANGE)).toBeCloseTo(0.5);
  });

  it("should move the lines in or out with the centre handle", () => {
    const pil: ParallelIndex = { angle: 0, offset: 0.375 };
    const drag: PilDrag = {
      id: "pil1",
      handle: "centre",
      grabOffset: 0,
      before: pil,
    };
    expect(dragPil(pil, drag, cursorAt(90, 0.8), RANGE)).toEqual({
      angle: 0,
      offset: expect.closeTo(0.8),
    });
  });

  it("should turn the lines with the end handle and wrap at 360", () => {
    const pil: ParallelIndex = { angle: 10, offset: 0.375 };
    const grabbedAt = cursorAt(20, RANGE);
    const drag: PilDrag = {
      id: "pil1",
      handle: "end",
      grabOffset: pilGrabOffset(pil, grabbedAt),
      before: pil,
    };

    expect(dragPil(pil, drag, cursorAt(50, RANGE), RANGE).angle).toBeCloseTo(
      40,
    );
    expect(dragPil(pil, drag, cursorAt(5, RANGE), RANGE).angle).toBeCloseTo(
      355,
    );
  });
});
