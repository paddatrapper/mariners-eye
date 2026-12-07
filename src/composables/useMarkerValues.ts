import type { MarkerId } from "@/lib/radar-engine/markers";
import { useMarkersStore } from "@/stores/markers";

/**
 * Gives the EBL and VRM values to show. The marker being adjusted shows its
 * value from the adjustment.
 */
export function useMarkerValues() {
  const markersStore = useMarkersStore();

  return computed<Record<MarkerId, number | null>>(() => {
    const id = markersStore.adjusting;
    if (!id || markersStore.adjustingValue === null) return markersStore.values;
    return { ...markersStore.values, [id]: markersStore.adjustingValue };
  });
}
