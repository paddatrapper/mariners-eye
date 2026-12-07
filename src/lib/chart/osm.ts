import { geodeticToLocal } from "../radar-engine/geo.ts";
import type { GeodeticCoord } from "../radar-engine/types.ts";
import { simplifyIndices } from "./simplify.ts";
import type { Chart, ChartLine, ChartMark, LatLon } from "./types.ts";

export interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  geometry?: GeodeticCoord[];
  tags?: Record<string, string>;
}

export interface OverpassResponse {
  elements: OverpassElement[];
}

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
const COORDINATE_DECIMALS = 6;
const STRUCTURE_TYPES = ["pier", "breakwater", "groyne"];

export function overpassQuery({ south, west, north, east }: BoundingBox) {
  const box = `(${south},${west},${north},${east})`;
  return `[out:json][timeout:180];
(
  way["natural"="coastline"]${box};
  way["man_made"~"^(${STRUCTURE_TYPES.join("|")})$"]${box};
);
out geom;
node["seamark:type"~"^(buoy|beacon)_"]${box};
out;`;
}

function round(value: number): number {
  return Number(value.toFixed(COORDINATE_DECIMALS));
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

function lineFromWay(way: OverpassElement): ChartLine | null {
  const geometry = way.geometry ?? [];
  if (geometry.length < 2) return null;
  const closed = isClosed(way, geometry);
  const simplified = simplifyGeometry(geometry);
  const points = closed ? simplified.slice(0, -1) : simplified;
  if (points.length < 2) return null;
  return {
    id: `way-${way.id}`,
    kind: way.tags?.natural === "coastline" ? "coastline" : "structure",
    closed,
    points: points.map(({ lat, lon }): LatLon => [round(lat), round(lon)]),
  };
}

function markFromNode(node: OverpassElement): ChartMark | null {
  const type = node.tags?.["seamark:type"];
  if (node.lat === undefined || node.lon === undefined || !type) return null;
  return {
    id: `node-${node.id}`,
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
 * Makes a chart from an Overpass answer. Lines are simplified, so that no
 * removed point is more than about 10 m from the line.
 */
export function chartFromOverpass(
  response: OverpassResponse,
  details: ChartDetails,
): Chart {
  const lines = response.elements
    .filter((element) => element.type === "way")
    .map(lineFromWay)
    .filter((line) => line !== null)
    .sort(byId);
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
