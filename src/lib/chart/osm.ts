import { geodeticToLocal } from "../radar-engine/geo.ts";
import type { GeodeticCoord } from "../radar-engine/types.ts";
import { shoreLines, type OsmWay, type WaterArea } from "./coast.ts";
import type { OverpassElement, OverpassResponse } from "./overpass.ts";
import { simplifyIndices } from "./simplify.ts";
import {
  MARK_ID_PREFIX,
  type Chart,
  type ChartLine,
  type ChartMark,
  type LatLon,
} from "./types.ts";

export interface ChartDetails {
  id: string;
  name: string;
  fetched: string;
}

export interface BoundingBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

export const SIMPLIFY_TOLERANCE_NM = 10 / 1852;
export const OSM_SOURCE = "OpenStreetMap, through the Overpass API";
export const OSM_LICENCE =
  "Open Database License (ODbL) 1.0, © OpenStreetMap contributors";
const COORDINATE_DECIMALS = 5;
const STRUCTURE_TYPES = ["pier", "breakwater", "groyne"];

export function overpassQuery({ south, west, north, east }: BoundingBox) {
  const box = `(${south},${west},${north},${east})`;
  return `[out:json][timeout:180];
(
  way["natural"="coastline"]${box};
  way["man_made"~"^(${STRUCTURE_TYPES.join("|")})$"]${box};
  way["natural"="water"]${box};
  way["waterway"="riverbank"]${box};
);
out geom;
rel["natural"="water"]${box}->.areas;
.areas out body;
way(r.areas);
out geom;
node["seamark:type"~"^(buoy|beacon)_"]${box};
out;`;
}

function round(value: number): number {
  return Number(value.toFixed(COORDINATE_DECIMALS));
}

function samePoint(a: LatLon, b: LatLon): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

function roundPoints(geometry: GeodeticCoord[], closed: boolean): LatLon[] {
  const points: LatLon[] = [];
  for (const { lat, lon } of geometry) {
    const point: LatLon = [round(lat), round(lon)];
    const previous = points[points.length - 1];
    if (!previous || !samePoint(previous, point)) points.push(point);
  }
  if (
    closed &&
    points.length > 1 &&
    samePoint(points[0], points[points.length - 1])
  ) {
    points.pop();
  }
  return points;
}

function isClosed(way: OverpassElement, geometry: GeodeticCoord[]): boolean {
  if (way.nodes && way.nodes.length > 2) {
    return way.nodes[0] === way.nodes[way.nodes.length - 1];
  }
  const first = geometry[0];
  const last = geometry[geometry.length - 1];
  return (
    geometry.length > 2 && first.lat === last.lat && first.lon === last.lon
  );
}

export function simplifyGeometry(geometry: GeodeticCoord[]): GeodeticCoord[] {
  const origin = geometry[0];
  const local = geometry.map((point) => geodeticToLocal(point, origin));
  return simplifyIndices(local, SIMPLIFY_TOLERANCE_NM).map((i) => geometry[i]);
}

function chartLine(
  id: string,
  kind: ChartLine["kind"],
  closed: boolean,
  geometry: GeodeticCoord[],
): ChartLine | null {
  if (geometry.length < 2) return null;
  const simplified = simplifyGeometry(geometry);
  const points = roundPoints(
    closed ? simplified.slice(0, -1) : simplified,
    closed,
  );
  if (points.length < 2) return null;
  return { id, kind, closed, points };
}

function structureLine(way: OverpassElement): ChartLine | null {
  const geometry = way.geometry ?? [];
  return chartLine(
    `way-${way.id}`,
    "structure",
    isClosed(way, geometry),
    geometry,
  );
}

function isOsmWay(
  element: OverpassElement,
): element is OverpassElement & OsmWay {
  return (
    element.type === "way" &&
    element.nodes !== undefined &&
    element.geometry !== undefined &&
    element.nodes.length === element.geometry.length
  );
}

function isWaterArea(element: OverpassElement): boolean {
  return (
    element.tags?.natural === "water" || element.tags?.waterway === "riverbank"
  );
}

function waterAreas(
  elements: OverpassElement[],
  ways: Map<number, OsmWay>,
): WaterArea[] {
  const closedWays = elements
    .filter(isOsmWay)
    .filter(
      (way) =>
        isWaterArea(way) && way.nodes[0] === way.nodes[way.nodes.length - 1],
    )
    .map((way) => ({ id: `way-${way.id}`, ways: [way] }));
  const relations = elements
    .filter((element) => element.type === "relation" && isWaterArea(element))
    .map((relation) => ({
      id: `relation-${relation.id}`,
      ways: (relation.members ?? [])
        .filter((member) => member.type === "way")
        .map((member) => ways.get(member.ref))
        .filter((way) => way !== undefined),
    }));
  return [...closedWays, ...relations];
}

function coastlineLines(elements: OverpassElement[]): ChartLine[] {
  const ways = new Map(elements.filter(isOsmWay).map((way) => [way.id, way]));
  const coastline = [...ways.values()].filter(
    (way) => way.tags?.natural === "coastline",
  );
  return shoreLines(coastline, waterAreas(elements, ways))
    .map(({ id, closed, geometry }) =>
      chartLine(id, "coastline", closed, geometry),
    )
    .filter((line) => line !== null);
}

function markFromNode(node: OverpassElement): ChartMark | null {
  const type = node.tags?.["seamark:type"];
  if (node.lat === undefined || node.lon === undefined || !type) return null;
  return {
    id: `${MARK_ID_PREFIX}${node.id}`,
    name: node.tags?.["seamark:name"] ?? node.tags?.name ?? type,
    type,
    lat: round(node.lat),
    lon: round(node.lon),
  };
}

function byId(a: { id: string }, b: { id: string }): number {
  return a.id.localeCompare(b.id);
}

/**
 * Makes a chart from an Overpass answer. The coastline is open across the
 * mouths of rivers and docks, and their banks are in the chart. Lines are
 * simplified, so that no removed point is more than about 10 m from the line.
 */
export function chartFromOverpass(
  response: OverpassResponse,
  details: ChartDetails,
): Chart {
  const structures = response.elements
    .filter(
      (element) =>
        element.type === "way" &&
        STRUCTURE_TYPES.includes(element.tags?.man_made ?? ""),
    )
    .map(structureLine)
    .filter((line) => line !== null);
  const lines = [...coastlineLines(response.elements), ...structures].sort(
    byId,
  );
  const marks = response.elements
    .filter((element) => element.type === "node")
    .map(markFromNode)
    .filter((mark) => mark !== null)
    .sort(byId);
  return {
    ...details,
    source: OSM_SOURCE,
    licence: OSM_LICENCE,
    lines,
    marks,
  };
}
