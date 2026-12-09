import { geodeticToLocal } from "../radar-engine/geo.ts";
import type { GeodeticCoord, Vector2D } from "../radar-engine/types.ts";

export interface OsmWay {
  id: number;
  nodes: number[];
  geometry: GeodeticCoord[];
}

export interface WaterArea {
  id: string;
  ways: OsmWay[];
}

export interface ShoreLine {
  id: string;
  closed: boolean;
  geometry: GeodeticCoord[];
}

type Edge = [from: number, to: number];

const SIDE_OFFSET = 0.01;

function edgeKey([from, to]: Edge): string {
  return from < to ? `${from}:${to}` : `${to}:${from}`;
}

function wayEdges(way: OsmWay): Edge[] {
  return way.nodes.slice(1).map((to, i): Edge => [way.nodes[i], to]);
}

function areaEdges(area: WaterArea): Edge[] {
  return area.ways.flatMap(wayEdges);
}

function areaKeys(area: WaterArea): Set<string> {
  return new Set(areaEdges(area).map(edgeKey));
}

function nodeCoordinates(ways: OsmWay[]): Map<number, GeodeticCoord> {
  const coordinates = new Map<number, GeodeticCoord>();
  for (const way of ways) {
    way.nodes.forEach((node, i) => coordinates.set(node, way.geometry[i]));
  }
  return coordinates;
}

function isInside(point: Vector2D, edges: Array<[Vector2D, Vector2D]>) {
  let inside = false;
  for (const [a, b] of edges) {
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < a.x + ((point.y - a.y) * (b.x - a.x)) / (b.y - a.y)
    ) {
      inside = !inside;
    }
  }
  return inside;
}

function pointLeftOf(a: Vector2D, b: Vector2D): Vector2D {
  return {
    x: (a.x + b.x) / 2 - (b.y - a.y) * SIDE_OFFSET,
    y: (a.y + b.y) / 2 + (b.x - a.x) * SIDE_OFFSET,
  };
}

/**
 * OSM draws the coastline with the land on its left. An area on the left of
 * the coastline is inland water, for example a river above the place where
 * the coastline goes across it. An area on the right is part of the sea.
 */
function classifyAreas(
  coastline: OsmWay[],
  areas: WaterArea[],
  coordinates: Map<number, GeodeticCoord>,
) {
  const origin = coastline[0].geometry[0];
  const position = (node: number) =>
    geodeticToLocal(coordinates.get(node)!, origin);
  const coastEdges = new Map(
    coastline.flatMap(wayEdges).map((edge) => [edgeKey(edge), edge]),
  );

  const inland: WaterArea[] = [];
  const seaward = new Set<WaterArea>();
  for (const area of areas) {
    const shared = areaEdges(area)
      .map((edge) => coastEdges.get(edgeKey(edge)))
      .filter((edge) => edge !== undefined);
    if (shared.length === 0) continue;
    const segments = areaEdges(area).map(([from, to]): [Vector2D, Vector2D] => [
      position(from),
      position(to),
    ]);
    const onLandSide = shared.filter(([from, to]) =>
      isInside(pointLeftOf(position(from), position(to)), segments),
    ).length;
    if (onLandSide * 2 > shared.length) inland.push(area);
    else seaward.add(area);
  }
  return { inland, seaward };
}

/**
 * Finds the water areas that the coastline closes off from the sea, and the
 * water areas that join them, for example docks on a river.
 */
export function inlandWaterAreas(
  coastline: OsmWay[],
  areas: WaterArea[],
): WaterArea[] {
  if (coastline.length === 0) return [];
  const coordinates = nodeCoordinates([
    ...coastline,
    ...areas.flatMap((a) => a.ways),
  ]);
  const { inland, seaward } = classifyAreas(coastline, areas, coordinates);
  const openKeys = new Set(inland.flatMap((area) => [...areaKeys(area)]));
  let remaining = areas.filter((a) => !inland.includes(a) && !seaward.has(a));

  for (;;) {
    const joining = remaining.filter((area) =>
      [...areaKeys(area)].some((key) => openKeys.has(key)),
    );
    if (joining.length === 0) return inland;
    for (const area of joining) {
      inland.push(area);
      areaKeys(area).forEach((key) => openKeys.add(key));
    }
    remaining = remaining.filter((area) => !joining.includes(area));
  }
}

function keptRuns(way: OsmWay, keep: (edge: Edge) => boolean): number[][] {
  const runs: number[][] = [];
  let run: number[] = [];
  for (const edge of wayEdges(way)) {
    if (keep(edge)) {
      if (run.length === 0) run.push(edge[0]);
      run.push(edge[1]);
    } else if (run.length > 0) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length > 0) runs.push(run);

  const closed = way.nodes[0] === way.nodes[way.nodes.length - 1];
  const first = runs[0];
  const last = runs[runs.length - 1];
  if (closed && runs.length > 1 && first[0] === last[last.length - 1]) {
    runs[0] = [...last, ...first.slice(1)];
    runs.pop();
  }
  return runs;
}

/**
 * Makes the shore lines from the coastline and the water areas. The radar
 * must see across the mouth of a river, so the coastline edges that close
 * off inland water are removed. The banks of the inland water are added.
 */
export function shoreLines(
  coastline: OsmWay[],
  areas: WaterArea[],
): ShoreLine[] {
  const inland = inlandWaterAreas(coastline, areas);
  const boundaries = [
    new Set(coastline.flatMap(wayEdges).map(edgeKey)),
    ...inland.map(areaKeys),
  ];
  const timesOnBoundary = new Map<string, number>();
  for (const keys of boundaries) {
    keys.forEach((key) =>
      timesOnBoundary.set(key, (timesOnBoundary.get(key) ?? 0) + 1),
    );
  }

  const ways = new Map<number, OsmWay>();
  for (const way of [...coastline, ...inland.flatMap((a) => a.ways)]) {
    ways.set(way.id, way);
  }
  const coordinates = nodeCoordinates([...ways.values()]);
  const used = new Set<string>();
  const keep = (edge: Edge) => {
    const key = edgeKey(edge);
    if (timesOnBoundary.get(key) !== 1 || used.has(key)) return false;
    used.add(key);
    return true;
  };

  return [...ways.values()].flatMap((way) => {
    const runs = keptRuns(way, keep);
    const whole = runs.length === 1 && runs[0].length === way.nodes.length;
    return runs.map(
      (nodes, i): ShoreLine => ({
        id: whole ? `way-${way.id}` : `way-${way.id}-${i + 1}`,
        closed: whole && nodes[0] === nodes[nodes.length - 1],
        geometry: nodes.map((node) => coordinates.get(node)!),
      }),
    );
  });
}
