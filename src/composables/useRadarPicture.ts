import { computeEchoes, type Echo } from "@/lib/radar-engine/echoes";
import { displayBearing } from "@/lib/radar-engine/projection";
import { useDisplayStore } from "@/stores/display";
import { useRadarStore } from "@/stores/radar";

export const PICTURE_REFRESH_MS = 1000; // One antenna rotation

/**
 * Gives the echoes of the last antenna rotation. Bearings are display bearings
 * at the time of the rotation.
 */
export function useRadarPicture() {
  const radarStore = useRadarStore();
  const displayStore = useDisplayStore();
  const echoes = shallowRef<Echo[]>([]);
  let timer: ReturnType<typeof setInterval> | null = null;

  function refresh() {
    const ownShip = radarStore.ownShip;
    if (!ownShip) {
      echoes.value = [];
      return;
    }
    echoes.value = computeEchoes(
      ownShip,
      [...radarStore.staticTracks, ...radarStore.tracks],
      radarStore.activeLandmasses(displayStore.range),
      displayStore.range,
    ).map((echo) => ({
      ...echo,
      bearing: displayBearing(
        echo.bearing,
        ownShip.heading,
        displayStore.orientation,
      ),
    }));
  }

  function stopRefresh() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  watch(
    () => displayStore.transmitting,
    (transmitting) => {
      stopRefresh();
      if (transmitting) {
        refresh();
        timer = setInterval(refresh, PICTURE_REFRESH_MS);
      } else {
        echoes.value = [];
      }
    },
    { immediate: true },
  );

  watch(
    () => [displayStore.range, displayStore.orientation, radarStore.scenarioId],
    () => {
      if (displayStore.transmitting) refresh();
    },
  );

  onUnmounted(stopRefresh);

  return { echoes };
}
