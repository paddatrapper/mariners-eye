import { defineStore } from "pinia";
import { shallowRef } from "vue";
import { SimulationEngine } from "@/lib/radar-engine/SimulationEngine";
import type { RadarTrack, RadarScenario } from "@/lib/radar-engine/types";

export const useRadarStore = defineStore("radar", {
  state: () => ({
    engine: null as SimulationEngine | null,
    tracks: shallowRef<RadarTrack[]>([]),
    isActive: false,
  }),

  actions: {
    initializeEngine(scenario: RadarScenario) {
      this.engine = new SimulationEngine(scenario);

      // Subscribe to engine updates and update shallow reactive state
      this.engine.onUpdate((updatedTracks) => {
        this.tracks = updatedTracks;
      });
    },

    startRadar() {
      if (this.engine) {
        this.engine.start();
        this.isActive = true;
      }
    },

    stopRadar() {
      if (this.engine) {
        this.engine.stop();
        this.isActive = false;
      }
    },
  },
});
