import { SimulationEngine } from "@/lib/radar-engine/SimulationEngine";
import type {
  HelmOrders,
  Landmass,
  RadarTrack,
  RadarScenario,
} from "@/lib/radar-engine/types";

export const useRadarStore = defineStore("radar", {
  state: () => ({
    engine: null as SimulationEngine | null,
    tracks: shallowRef<RadarTrack[]>([]),
    isRunning: false,
  }),

  getters: {
    ownShip: (state) => state.tracks.find((t) => t.type === "own-ship"),
    datum: (state) => state.engine?.getDatum(),
  },

  actions: {
    initializeEngine(scenario: RadarScenario) {
      this.engine = markRaw(new SimulationEngine(scenario));

      // Subscribe to engine updates and update shallow reactive state
      this.engine.onUpdate((updatedTracks) => {
        this.tracks = updatedTracks;
      });
    },

    orderOwnShip(orders: HelmOrders) {
      if (this.engine && this.ownShip) {
        this.engine.setOrders(this.ownShip.id, orders);
      }
    },

    activeLandmasses(): Landmass[] {
      return this.engine?.getActiveLandmasses() ?? [];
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
