import { describe, it, expect, vi } from "vitest";
import type { Chart } from "@/lib/chart/types";
import { computeEchoes } from "@/lib/radar-engine/echoes";
import { localToGeodetic } from "@/lib/radar-engine/geo";
import { SimulationEngine } from "@/lib/radar-engine/SimulationEngine";
import {
  chartIds,
  loadChart,
  readScenarioFiles,
  scenarioFiles,
} from "../catalogue";
import { loadScenario, OWN_SHIP_ID } from "../load";
import { scenarioFileSchema } from "../schema";

const datum = { lat: 50.82, lon: -1.31 };

const chart: Chart = {
  id: "test-chart",
  name: "Test chart",
  source: "test",
  licence: "test",
  fetched: "2026-12-07",
  lines: [
    {
      id: "way-1",
      kind: "coastline",
      closed: false,
      points: [
        [50.83, -1.32],
        [50.83, -1.3],
      ],
    },
  ],
  marks: [
    {
      id: "node-1",
      name: "Bramble",
      type: "buoy_cardinal",
      lat: 50.79,
      lon: -1.29,
    },
  ],
};

const file = scenarioFileSchema.parse({
  id: "test",
  name: "Test",
  description: "A test",
  chart: "test-chart",
  datum,
  ownShip: {
    starts: [
      { lat: 50.82, lon: -1.31, heading: 90, speed: 5 },
      { lat: 50.81, lon: -1.3, heading: 180, speed: 0 },
    ],
  },
  tide: { set: 90, rate: 2 },
  vessels: [
    { id: "ferry", name: "Ferry", lat: 50.8, lon: -1.3, heading: 0, speed: 12 },
  ],
});

describe("scenarioFileSchema", () => {
  it("should give GPS and no vessels when the file does not set them", () => {
    const { vessels, gpsAvailable, ...rest } = file;
    void vessels;
    void gpsAvailable;

    const parsed = scenarioFileSchema.parse(rest);
    expect(parsed.gpsAvailable).toBe(true);
    expect(parsed.vessels).toEqual([]);
  });

  it("should not accept a file without starts or with a bad heading", () => {
    expect(
      scenarioFileSchema.safeParse({ ...file, ownShip: { starts: [] } })
        .success,
    ).toBe(false);
    expect(
      scenarioFileSchema.safeParse({ ...file, tide: { set: 400, rate: 1 } })
        .success,
    ).toBe(false);
  });
});

describe("loadScenario", () => {
  it("should put the own ship at the start that the random number picks", () => {
    const first = loadScenario(file, chart, () => 0);
    const second = loadScenario(file, chart, () => 0.99);

    const ownShip = (scenario: typeof first) =>
      scenario.tracks.find((t) => t.id === OWN_SHIP_ID);
    expect(ownShip(first)?.position.x).toBeCloseTo(0, 6);
    expect(ownShip(first)?.position.y).toBeCloseTo(0, 6);
    expect(ownShip(first)).toMatchObject({ type: "own-ship", heading: 90 });
    expect(ownShip(second)?.heading).toBe(180);
  });

  it("should change chart positions to local positions that give the same latitude and longitude", () => {
    const scenario = loadScenario(file, chart, () => 0);
    const buoy = scenario.tracks.find((t) => t.id === "node-1");

    expect(buoy).toMatchObject({ type: "buoy", name: "Bramble" });
    const position = localToGeodetic(buoy!.position, datum);
    expect(position.lat).toBeCloseTo(50.79, 6);
    expect(position.lon).toBeCloseTo(-1.29, 6);
    expect(scenario.landmasses[0]).toMatchObject({
      id: "way-1",
      closed: false,
    });
    expect(scenario.landmasses[0].points[0].y).toBeCloseTo(0.6, 6);
  });

  it("should add the vessels and the tidal stream", () => {
    const scenario = loadScenario(file, chart, () => 0);

    expect(scenario.tracks.find((t) => t.id === "ferry")).toMatchObject({
      type: "vessel",
      speed: 12,
    });
    expect(scenario.drift?.x).toBeCloseTo(2, 6);
    expect(scenario.drift?.y).toBeCloseTo(0, 6);
    expect(scenario.gpsAvailable).toBe(true);
  });
});

describe("readScenarioFiles", () => {
  it("should leave out files that are not correct or that use an unknown chart", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    const files = readScenarioFiles(
      {
        "good.json": file,
        "bad.json": { id: "bad" },
        "other-chart.json": { ...file, chart: "unknown" },
      },
      ["test-chart"],
    );

    expect(files.map((f) => f.id)).toEqual(["test"]);
    expect(error).toHaveBeenCalledTimes(2);
    error.mockRestore();
  });
});

describe("the Calshot scenarios", () => {
  it("should all be correct and use the Calshot chart", () => {
    expect(scenarioFiles.map((f) => f.id).sort()).toEqual([
      "free-run",
      "position-fix",
    ]);
    expect(chartIds).toEqual(["calshot"]);
    expect(scenarioFiles.every((f) => f.chart === "calshot")).toBe(true);
  });

  it("should load a chart when it is necessary", async () => {
    const chart = await loadChart("calshot");

    expect(chart?.id).toBe("calshot");
    expect(chart?.lines.length).toBeGreaterThan(0);
    expect(await loadChart("unknown")).toBeUndefined();
  });

  it("should make the radar picture at 12 NM quickly", async () => {
    const chart = await loadChart("calshot");
    const scenario = loadScenario(scenarioFiles[0], chart!);
    const engine = new SimulationEngine(scenario);
    const ownShip = scenario.tracks[0];

    const started = performance.now();
    const echoes = computeEchoes(
      ownShip,
      scenario.tracks,
      engine.getActiveLandmasses(12),
      12,
    );
    const elapsed = performance.now() - started;

    expect(echoes.length).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(100);
  });
});
