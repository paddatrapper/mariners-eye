import {
  DEFAULT_RANGE_INDEX,
  RANGE_SCALES,
} from "@/lib/radar-engine/rangeScales";
import type { Orientation, ScreenCursor } from "@/lib/radar-engine/projection";
import { useMarkersStore } from "./markers";
import { useRadarStore } from "./radar";

export const useDisplayStore = defineStore("display", {
  state: () => ({
    rangeIndex: DEFAULT_RANGE_INDEX,
    ringsOn: false,
    orientation: "H-UP" as Orientation,
    transmitting: false,
    cursor: null as ScreenCursor | null,
  }),

  getters: {
    range: (state) => RANGE_SCALES[state.rangeIndex].range,
    ringInterval: (state) => RANGE_SCALES[state.rangeIndex].ringInterval,
  },

  actions: {
    rangeUp() {
      this.rangeIndex = Math.min(this.rangeIndex + 1, RANGE_SCALES.length - 1);
    },

    rangeDown() {
      this.rangeIndex = Math.max(this.rangeIndex - 1, 0);
    },

    toggleRings() {
      this.ringsOn = !this.ringsOn;
    },

    toggleOrientation() {
      const from = this.orientation;
      const to = from === "H-UP" ? "N-UP" : "H-UP";
      const heading = useRadarStore().ownShip?.heading ?? 0;
      useMarkersStore().keepTrueDirections(heading, from, to);
      this.orientation = to;
    },

    setTransmitting(transmitting: boolean) {
      this.transmitting = transmitting;
    },

    setCursor(cursor: ScreenCursor | null) {
      this.cursor = cursor;
    },
  },
});
