import {
  DEFAULT_RANGE_INDEX,
  RANGE_SCALES,
} from "@/lib/radar-engine/rangeScales";
import type { Orientation } from "@/lib/radar-engine/projection";

export interface ScreenCursor {
  displayBearing: number; // degrees from the top of the display
  radiusFraction: number; // 0 at the centre, 1 at the edge of the display
}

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
      this.orientation = this.orientation === "H-UP" ? "N-UP" : "H-UP";
    },

    setTransmitting(transmitting: boolean) {
      this.transmitting = transmitting;
    },

    setCursor(cursor: ScreenCursor | null) {
      this.cursor = cursor;
    },
  },
});
