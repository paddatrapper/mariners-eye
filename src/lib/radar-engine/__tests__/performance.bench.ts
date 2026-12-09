import { bench, describe } from "vitest";
import { loadChart, scenarioFiles } from "@/lib/scenarios/catalogue";
import { loadScenario } from "@/lib/scenarios/load";
import { computeEchoes } from "../echoes";
import { SimulationEngine } from "../SimulationEngine";

const RANGE_NM = 12;

const chart = (await loadChart("calshot"))!;
const freeRun = scenarioFiles.find((file) => file.id === "free-run")!;
const scenario = loadScenario(freeRun, chart, () => 0);
const engine = new SimulationEngine(scenario);
const tracks = [...engine.getStaticTracks(), ...engine.getMovingTracks()];
const ownShip = engine
  .getMovingTracks()
  .find((track) => track.type === "own-ship")!;
const landmasses = engine.getActiveLandmasses(RANGE_NM);

engine.onUpdate(() => {});

describe("calshot free run", () => {
  bench("simulation tick", () => {
    engine["tick"](50);
  });

  bench(`computeEchoes at ${RANGE_NM} NM`, () => {
    computeEchoes(ownShip, tracks, landmasses, RANGE_NM);
  });

  bench("engine constructor", () => {
    new SimulationEngine(scenario);
  });
});
