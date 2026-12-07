import { describe, it, expect } from "vitest";
import { simplifyIndices } from "../simplify";

describe("simplifyIndices", () => {
  it("should keep a line of two points", () => {
    expect(
      simplifyIndices(
        [
          { x: 0, y: 0 },
          { x: 1, y: 1 },
        ],
        0.1,
      ),
    ).toEqual([0, 1]);
  });

  it("should remove the points on a straight line", () => {
    const line = Array.from({ length: 10 }, (_, i) => ({ x: i, y: 0 }));

    expect(simplifyIndices(line, 0.01)).toEqual([0, 9]);
  });

  it("should keep the points that are more than the tolerance from the line", () => {
    const line = [
      { x: 0, y: 0 },
      { x: 1, y: 0.48 },
      { x: 2, y: 1 },
      { x: 3, y: 0.48 },
      { x: 4, y: 0 },
    ];

    expect(simplifyIndices(line, 0.1)).toEqual([0, 2, 4]);
  });

  it("should keep the shape of a closed line", () => {
    const square = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
      { x: 0, y: 0 },
    ];

    expect(simplifyIndices(square, 0.1)).toEqual([0, 1, 2, 3, 4]);
  });
});
