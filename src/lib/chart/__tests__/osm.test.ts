import { describe, it, expect } from "vitest";
import { chartFromOverpass, overpassQuery } from "../osm";
import type { OverpassElement } from "../overpass";

const details = { id: "test", name: "Test", fetched: "2026-12-07" };

function way(
  id: number,
  tags: Record<string, string>,
  geometry: Array<[number, number]>,
  nodes = geometry.map((_, i) => id * 100 + i),
): OverpassElement {
  return {
    type: "way",
    id,
    nodes,
    tags,
    geometry: geometry.map(([lat, lon]) => ({ lat, lon })),
  };
}

describe("chartFromOverpass", () => {
  it("should make an open coastline and remove the points on a straight line", () => {
    const chart = chartFromOverpass(
      {
        elements: [
          way(1, { natural: "coastline" }, [
            [50.8, -1.3],
            [50.8, -1.29],
            [50.8, -1.28],
          ]),
        ],
      },
      details,
    );

    expect(chart.lines).toEqual([
      {
        id: "way-1",
        kind: "coastline",
        closed: false,
        points: [
          [50.8, -1.3],
          [50.8, -1.28],
        ],
      },
    ]);
    expect(chart.licence).toContain("OpenStreetMap contributors");
  });

  it("should make a closed structure without the repeated first point", () => {
    const geometry: Array<[number, number]> = [
      [50.8, -1.3],
      [50.8, -1.29],
      [50.81, -1.29],
      [50.8, -1.3],
    ];
    const chart = chartFromOverpass(
      {
        elements: [way(2, { man_made: "pier" }, geometry, [1, 2, 3, 1])],
      },
      details,
    );

    expect(chart.lines[0]).toMatchObject({ kind: "structure", closed: true });
    expect(chart.lines[0].points).toHaveLength(3);
  });

  it("should open the coastline across a river that is a relation, and keep the structures", () => {
    const chart = chartFromOverpass(
      {
        elements: [
          way(
            1,
            { natural: "coastline" },
            [
              [50.8, -1.3],
              [50.8, -1.29],
              [50.8, -1.28],
              [50.8, -1.27],
            ],
            [1, 2, 3, 4],
          ),
          way(
            5,
            {},
            [
              [50.8, -1.29],
              [50.8, -1.28],
              [50.82, -1.28],
              [50.82, -1.29],
              [50.8, -1.29],
            ],
            [2, 3, 6, 7, 2],
          ),
          {
            type: "relation",
            id: 9,
            tags: { natural: "water", water: "river" },
            members: [{ type: "way", ref: 5, role: "outer" }],
          },
          way(8, { man_made: "groyne" }, [
            [50.79, -1.3],
            [50.795, -1.3],
          ]),
        ],
      },
      details,
    );

    expect(chart.lines.map(({ id, kind }) => [id, kind])).toEqual([
      ["way-1-1", "coastline"],
      ["way-1-2", "coastline"],
      ["way-5-1", "coastline"],
      ["way-8", "structure"],
    ]);
    expect(chart.lines[2].points).toEqual([
      [50.8, -1.28],
      [50.82, -1.28],
      [50.82, -1.29],
      [50.8, -1.29],
    ]);
  });

  it("should remove a line whose points are the same after rounding", () => {
    const chart = chartFromOverpass(
      {
        elements: [
          way(3, { natural: "coastline" }, [
            [50.800001, -1.300001],
            [50.800002, -1.300002],
          ]),
        ],
      },
      details,
    );

    expect(chart.lines).toEqual([]);
  });

  it("should make marks from seamark nodes and use the seamark name", () => {
    const chart = chartFromOverpass(
      {
        elements: [
          {
            type: "node",
            id: 7,
            lat: 50.7912345678,
            lon: -1.2912345678,
            tags: {
              "seamark:type": "buoy_cardinal",
              "seamark:name": "Bramble",
              name: "Other",
            },
          },
          {
            type: "node",
            id: 8,
            lat: 50.8,
            lon: -1.3,
            tags: { "seamark:type": "beacon_lateral" },
          },
        ],
      },
      details,
    );

    expect(chart.marks).toEqual([
      {
        id: "node-7",
        name: "Bramble",
        type: "buoy_cardinal",
        lat: 50.79123,
        lon: -1.29123,
      },
      {
        id: "node-8",
        name: "beacon_lateral",
        type: "beacon_lateral",
        lat: 50.8,
        lon: -1.3,
      },
    ]);
  });
});

describe("overpassQuery", () => {
  it("should ask for coastline, structures and seamarks in the box", () => {
    const query = overpassQuery({
      south: 50.6,
      west: -1.6,
      north: 51,
      east: -1,
    });

    expect(query).toContain('way["natural"="coastline"](50.6,-1.6,51,-1)');
    expect(query).toContain("pier|breakwater|groyne");
    expect(query).toContain('rel["natural"="water"](50.6,-1.6,51,-1)');
    expect(query).toContain("way(r.areas)");
    expect(query).toContain('node["seamark:type"~"^(buoy|beacon)_"]');
  });
});
