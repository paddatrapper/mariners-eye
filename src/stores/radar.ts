import { SimulationEngine } from "@/lib/radar-engine/SimulationEngine";
import type {
  HelmOrders,
  Landmass,
  RadarTrack,
  RadarScenario,
} from "@/lib/radar-engine/types";
import { loadChart, scenarioFiles } from "@/lib/scenarios/catalogue";
import { loadScenario } from "@/lib/scenarios/load";
import { useMarkersStore } from "@/stores/markers";

export const useRadarStore = defineStore("radar", {
  state: () => ({
    engine: null as SimulationEngine | null,
    // The engine updates the tracks that move on each step, and sets the
    // static tracks (buoys) one time for each scenario.
    tracks: shallowRef<RadarTrack[]>([]),
    staticTracks: shallowRef<readonly RadarTrack[]>([]),
    isRunning: false,
    scenarioId: null as string | null,
    loadingScenarioId: null as string | null,
    gpsAvailable: true,
    positionRevealed: false,
  }),

  getters: {
    ownShip: (state) => state.tracks.find((t) => t.type === "own-ship"),
    datum: (state) => state.engine?.getDatum(),
    positionKnown: (state) => state.gpsAvailable || state.positionRevealed,
    loading: (state) => state.loadingScenarioId !== null,
  },

  actions: {
    initializeEngine(scenario: RadarScenario) {
      this.engine = markRaw(new SimulationEngine(scenario));
      this.gpsAvailable = scenario.gpsAvailable ?? true;
      this.positionRevealed = false;
      this.tracks = this.engine.getMovingTracks();
      this.staticTracks = this.engine.getStaticTracks();

      this.engine.onUpdate((updatedTracks) => {
        this.tracks = updatedTracks;
      });
    },

    /**
     * Loads the scenario file with the given id and its chart, then starts it
     * in place of the current scenario. All markers are turned off. If the
     * trainee selects a different scenario during the load, only the last
     * selection is started.
     */
    async selectScenario(id: string) {
      const file = scenarioFiles.find((scenario) => scenario.id === id);
      if (!file) return;

      this.loadingScenarioId = id;
      let chart;
      try {
        chart = await loadChart(file.chart);
      } catch (error) {
        console.error(`Cannot load the chart "${file.chart}":`, error);
      }
      if (this.loadingScenarioId !== id) return;
      this.loadingScenarioId = null;
      if (!chart) return;

      this.stopSimulation();
      useMarkersStore().$reset();
      this.initializeEngine(loadScenario(file, chart));
      this.scenarioId = id;
      this.startSimulation();
    },

    revealPosition() {
      this.positionRevealed = true;
    },

    orderOwnShip(orders: HelmOrders) {
      if (this.engine && this.ownShip) {
        this.engine.setOrders(this.ownShip.id, orders);
      }
    },

    activeLandmasses(range?: number): Landmass[] {
      return this.engine?.getActiveLandmasses(range) ?? [];
    },

    startSimulation() {
      if (this.engine) {
        this.engine.start();
        this.isRunning = true;
      }
    },

    stopSimulation() {
      if (this.engine) {
        this.engine.stop();
        this.isRunning = false;
      }
    },
  },
});
