/**
 * Gets the Calshot chart data from OpenStreetMap and writes it to
 * src/data/charts/calshot.json. Run it with `yarn chart:fetch`.
 * Set OVERPASS_URL to use a different Overpass server.
 */
import { writeFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import {
  chartFromOverpass,
  overpassQuery,
  type BoundingBox,
} from "../src/lib/chart/osm.ts";
import {
  parseOverpassResponse,
  type OverpassResponse,
} from "../src/lib/chart/overpass.ts";
import type { Chart } from "../src/lib/chart/types.ts";

const OVERPASS_URL =
  process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter";
const OUTPUT = new URL("../src/data/charts/calshot.json", import.meta.url);
const CALSHOT_STATION = { lat: 50.8202, lon: -1.3083 };
const RADIUS_NM = 13;
const ATTEMPTS = 6;
const FIRST_RETRY_DELAY_MS = 5000;

function boxAround(
  centre: { lat: number; lon: number },
  radiusNm: number,
): BoundingBox {
  const latSpan = radiusNm / 60;
  const lonSpan = radiusNm / (60 * Math.cos((centre.lat * Math.PI) / 180));
  return {
    south: centre.lat - latSpan,
    west: centre.lon - lonSpan,
    north: centre.lat + latSpan,
    east: centre.lon + lonSpan,
  };
}

async function fetchOverpass(query: string): Promise<OverpassResponse> {
  let delay = FIRST_RETRY_DELAY_MS;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(OVERPASS_URL, {
      method: "POST",
      headers: { "User-Agent": "mariners-eye-chart-fetch" },
      body: new URLSearchParams({ data: query }),
    });
    if (response.ok) return parseOverpassResponse(await response.json());
    if (attempt === ATTEMPTS) {
      throw new Error(`Overpass gave HTTP ${response.status}`);
    }
    console.warn(
      `Overpass gave HTTP ${response.status}. Try again in ${delay / 1000} s.`,
    );
    await wait(delay);
    delay *= 2;
  }
}

function toJson(chart: Chart): string {
  const { lines, marks, ...details } = chart;
  const header = JSON.stringify(details, null, 2).slice(0, -2);
  const list = (items: unknown[]) =>
    items.map((item) => "    " + JSON.stringify(item)).join(",\n");
  return `${header},
  "lines": [
${list(lines)}
  ],
  "marks": [
${list(marks)}
  ]
}
`;
}

const response = await fetchOverpass(
  overpassQuery(boxAround(CALSHOT_STATION, RADIUS_NM)),
);
const chart = chartFromOverpass(response, {
  id: "calshot",
  name: "Calshot and the central Solent",
  fetched: new Date().toISOString().slice(0, 10),
});
await writeFile(OUTPUT, toJson(chart));
const pointCount = chart.lines.reduce((sum, l) => sum + l.points.length, 0);
console.log(
  `Wrote ${chart.lines.length} lines (${pointCount} points) and ${chart.marks.length} marks.`,
);
