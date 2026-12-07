import {
  markerKind,
  markerStartValue,
  nudgeMarker,
  reorientDisplayBearing,
  startPil,
  type MarkerId,
  type ParallelIndex,
  type PilDrag,
  type PilHandle,
  type PilId,
} from "@/lib/radar-engine/markers";
import type { Orientation } from "@/lib/radar-engine/projection";

export const useMarkersStore = defineStore("markers", {
  state: () => ({
    values: {
      ebl1: null,
      ebl2: null,
      vrm1: null,
      vrm2: null,
    } as Record<MarkerId, number | null>,
    adjusting: null as MarkerId | null,
    adjustingValue: null as number | null,
    pils: { pil1: null, pil2: null } as Record<PilId, ParallelIndex | null>,
    pilDrag: null as PilDrag | null,
  }),

  actions: {
    startAdjusting(id: MarkerId, range: number, headingLineBearing: number) {
      this.cancel();
      this.adjusting = id;
      this.adjustingValue = markerStartValue(
        id,
        this.values[id],
        range,
        headingLineBearing,
      );
    },

    nudge(
      movementX: number,
      movementY: number,
      nmPerPixel: number,
      range: number,
    ) {
      if (!this.adjusting || this.adjustingValue === null) return;
      this.adjustingValue = nudgeMarker(
        markerKind(this.adjusting),
        this.adjustingValue,
        movementX,
        movementY,
        nmPerPixel,
        range,
      );
    },

    accept() {
      if (!this.adjusting) return;
      this.values[this.adjusting] = this.adjustingValue;
      this.adjusting = null;
      this.adjustingValue = null;
    },

    cancel() {
      this.adjusting = null;
      this.adjustingValue = null;
      if (this.pilDrag) {
        this.pils[this.pilDrag.id] = this.pilDrag.before;
        this.pilDrag = null;
      }
    },

    turnOff(id: MarkerId) {
      this.values[id] = null;
      if (this.adjusting === id) this.cancel();
    },

    keepTrueDirections(heading: number, from: Orientation, to: Orientation) {
      this.cancel();
      for (const id of ["ebl1", "ebl2"] as const) {
        const value = this.values[id];
        if (value !== null) {
          this.values[id] = reorientDisplayBearing(value, heading, from, to);
        }
      }
      for (const id of ["pil1", "pil2"] as const) {
        const pil = this.pils[id];
        if (pil) {
          const angle = reorientDisplayBearing(pil.angle, heading, from, to);
          this.pils[id] = { ...pil, angle };
        }
      }
    },

    showPil(id: PilId, range: number) {
      this.pils[id] ??= startPil(id, range);
    },

    turnOffPil(id: PilId) {
      this.pils[id] = null;
      if (this.pilDrag?.id === id) this.pilDrag = null;
    },

    grabPil(id: PilId, handle: PilHandle, grabOffset: number) {
      const pil = this.pils[id];
      if (!pil) return;
      this.cancel();
      this.pilDrag = { id, handle, grabOffset, before: { ...pil } };
    },

    updatePil(pil: ParallelIndex) {
      if (this.pilDrag) this.pils[this.pilDrag.id] = pil;
    },

    releasePil() {
      this.pilDrag = null;
    },
  },
});
