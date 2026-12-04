import { describe, it, expect } from "vitest";
import { displayBearing, fromPolar, toPolar, trueBearing } from "../projection";

describe("toPolar", () => {
  it("should give True bearings clockwise from north", () => {
    expect(toPolar({ x: 0, y: 1 }, { x: 0, y: 0 }).bearing).toBeCloseTo(0);
    expect(toPolar({ x: 1, y: 0 }, { x: 0, y: 0 }).bearing).toBeCloseTo(90);
    expect(toPolar({ x: -1, y: 0 }, { x: 0, y: 0 }).bearing).toBeCloseTo(270);
    expect(toPolar({ x: 3, y: 5 }, { x: 0, y: 1 }).range).toBeCloseTo(5);
  });
});

describe("displayBearing", () => {
  it("should keep True bearings in N-UP", () => {
    expect(displayBearing(45, 300, "N-UP")).toBe(45);
  });

  it("should give bearings relative to the heading in H-UP", () => {
    expect(displayBearing(100, 90, "H-UP")).toBe(10);
    expect(displayBearing(10, 350, "H-UP")).toBe(20);
    expect(displayBearing(350, 10, "H-UP")).toBe(340);
  });
});

describe("trueBearing", () => {
  it("should undo displayBearing in both orientations", () => {
    for (const orientation of ["H-UP", "N-UP"] as const) {
      const shown = displayBearing(15, 300, orientation);
      expect(trueBearing(shown, 300, orientation)).toBeCloseTo(15);
    }
  });
});

describe("fromPolar", () => {
  it("should undo toPolar", () => {
    const origin = { x: 1, y: -2 };
    const point = fromPolar(toPolar({ x: -3, y: 4 }, origin), origin);
    expect(point.x).toBeCloseTo(-3);
    expect(point.y).toBeCloseTo(4);
  });
});
