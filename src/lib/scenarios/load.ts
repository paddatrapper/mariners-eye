import type { Chart, ChartLine } from "@/lib/chart/types";
import { geodeticToLocal } from "@/lib/radar-engine/geo";
import { fromPolar } from "@/lib/radar-engine/projection";
import type {
  GeodeticCoord,
  Landmass,
  RadarScenario,
  RadarTrack,
} from "@/lib/radar-engine/types";
import type { ScenarioFile } from "./schema";
import { ATLANTIC_85_MAX_SPEED, track } from "./tracks";

export const OWN_SHIP_ID = "atlantic-85";

function landmassFromLine(line: ChartLine, datum: GeodeticCoord): Landmass {
  return {
    id: line.id,
    name: line.kind,
    closed: line.closed,
    points: line.points.map(([lat, lon]) =>
      geodeticToLocal({ lat, lon }, datum),
    ),
  };
}

function chartMarkTracks(chart: Chart, datum: GeodeticCoord): RadarTrack[] {
  return chart.marks.map((mark) =>
    track({
      id: mark.id,
      type: "buoy",
      name: mark.name,
      position: geodeticToLocal(mark, datum),
      heading: 0,
      speed: 0,
    }),
  );
}

/**
 * Makes a scenario for the simulation from a scenario file and its chart.
 * The own ship starts at one of the starts of the file, picked at random.
 */
export function loadScenario(
  file: ScenarioFile,
  chart: Chart,
  random: () => number = Math.random,
): RadarScenario {
  const { datum } = file;
  const starts = file.ownShip.starts;
  const start = starts[Math.floor(random() * starts.length)];

  const ownShip = track({
    id: OWN_SHIP_ID,
    type: "own-ship",
    name: "Lifeboat",
    position: geodeticToLocal(start, datum),
    heading: start.heading,
    speed: start.speed,
    maxSpeed: ATLANTIC_85_MAX_SPEED,
  });
  const vessels = file.vessels.map(({ lat, lon, ...vessel }) =>
    track({
      ...vessel,
      type: "vessel",
      position: geodeticToLocal({ lat, lon }, datum),
    }),
  );

  return {
    id: file.id,
    name: file.name,
    datum,
    tracks: [ownShip, ...chartMarkTracks(chart, datum), ...vessels],
    landmasses: chart.lines.map((line) => landmassFromLine(line, datum)),
    drift: fromPolar(
      { bearing: file.tide.set, range: file.tide.rate },
      { x: 0, y: 0 },
    ),
    gpsAvailable: file.gpsAvailable,
  };
}
