import { describe, it, expect } from "vitest";
import { inlandWaterAreas, shoreLines, type OsmWay } from "../coast";

// Node positions as [east, north] in hundredths of a degree. The sea is in
// the south. The coastline goes east, so the land is on its left.
const positions: Record<number, [number, number]> = {
  1: [0, 0],
  2: [1, 0],
  3: [2, 0],
  4: [3, 0],
  5: [1, 2],
  6: [2, 2],
  7: [0, -1],
  8: [3, -1],
  9: [2, 3],
  11: [1, 3],
};

function way(id: number, nodes: number[]): OsmWay {
  return {
    id,
    nodes,
    geometry: nodes.map((node) => ({
      lat: 50.8 + positions[node][1] / 100,
      lon: -1.3 + positions[node][0] / 100,
    })),
  };
}

const coastline = way(1, [1, 2, 3, 4]);
const river = { id: "river", ways: [way(10, [2, 3, 6, 5, 2])] };
const estuary = { id: "estuary", ways: [way(20, [1, 2, 3, 4, 8, 7, 1])] };
const dock = { id: "dock", ways: [way(30, [5, 6, 9, 11, 5])] };

function nodesOf(lines: ReturnType<typeof shoreLines>) {
  const nodeAt = (lat: number, lon: number) =>
    Number(
      Object.entries(positions).find(
        ([, [east, north]]) =>
          Math.abs(-1.3 + east / 100 - lon) < 1e-9 &&
          Math.abs(50.8 + north / 100 - lat) < 1e-9,
      )![0],
    );
  return Object.fromEntries(
    lines.map((line) => [
      line.id,
      line.geometry.map(({ lat, lon }) => nodeAt(lat, lon)),
    ]),
  );
}

describe("inlandWaterAreas", () => {
  it("should find the areas on the land side of the coastline and the areas that join them", () => {
    const inland = inlandWaterAreas([coastline], [estuary, river, dock]);

    expect(inland.map((area) => area.id)).toEqual(["river", "dock"]);
  });

  it("should not find areas that do not touch the coastline or inland water", () => {
    const notTouching = { id: "lake", ways: [way(50, [7, 8, 9, 7])] };

    expect(inlandWaterAreas([coastline], [notTouching])).toEqual([]);
  });
});

describe("shoreLines", () => {
  it("should keep a coastline without inland water as one line", () => {
    const island = way(2, [5, 6, 9, 5]);

    expect(shoreLines([coastline, island], [estuary])).toMatchObject([
      { id: "way-1", closed: false },
      { id: "way-2", closed: true },
    ]);
  });

  it("should open the coastline across a river mouth and add the river banks", () => {
    const lines = shoreLines([coastline], [estuary, river]);

    expect(nodesOf(lines)).toEqual({
      "way-1-1": [1, 2],
      "way-1-2": [3, 4],
      "way-10-1": [3, 6, 5, 2],
    });
    expect(lines.every((line) => !line.closed)).toBe(true);
  });

  it("should open the entrance of a dock on the river", () => {
    const lines = shoreLines([coastline], [river, dock]);

    expect(nodesOf(lines)).toEqual({
      "way-1-1": [1, 2],
      "way-1-2": [3, 4],
      "way-10-1": [3, 6],
      "way-10-2": [5, 2],
      "way-30-1": [6, 9, 11, 5],
    });
  });

  it("should remove a closing coastline way that is also a part of the river", () => {
    const closingLine = way(3, [2, 3]);
    const lines = shoreLines(
      [way(1, [1, 2]), closingLine, way(4, [3, 4])],
      [{ id: "river", ways: [closingLine, way(11, [3, 6, 5, 2])] }],
    );

    expect(nodesOf(lines)).toEqual({
      "way-1": [1, 2],
      "way-4": [3, 4],
      "way-11": [3, 6, 5, 2],
    });
  });
});
