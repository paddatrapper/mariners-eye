import { describe, it, expect } from "vitest";
import { splitLandmass } from "../geo";
import type { Landmass } from "../types";

function line(pointCount: number, closed: boolean): Landmass {
  return {
    id: "coast",
    name: "Coast",
    closed,
    points: Array.from({ length: pointCount }, (_, i) => ({ x: i, y: 0 })),
  };
}

describe("splitLandmass", () => {
  it("should not split a short line", () => {
    const land = line(10, true);

    expect(splitLandmass(land, 64)).toEqual([land]);
  });

  it("should split a long open line into parts that share their ends", () => {
    const parts = splitLandmass(line(10, false), 4);

    expect(parts.map((part) => part.points.map((p) => p.x))).toEqual([
      [0, 1, 2, 3],
      [3, 4, 5, 6],
      [6, 7, 8, 9],
    ]);
    expect(parts.every((part) => !part.closed)).toBe(true);
  });

  it("should keep the closing edge of a long closed line", () => {
    const parts = splitLandmass(line(6, true), 4);
    const last = parts[parts.length - 1].points;

    expect(last[last.length - 2].x).toBe(5);
    expect(last[last.length - 1].x).toBe(0);
  });
});
