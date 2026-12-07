import type { Ref, ShallowRef } from "vue";
import { useDisplayStore } from "@/stores/display";
import { useMarkersStore } from "@/stores/markers";

const RIGHT_BUTTON = 2;

/**
 * Adjusts the EBL or VRM from the movement of the mouse. While a marker is
 * adjusted, the pointer is locked to the target, so the mouse pointer is hidden
 * and the marker moves from where it was, not from where the mouse is. If the
 * pointer lock stops (for example, the trainee presses Esc), the adjustment is
 * cancelled.
 */
export function useMarkerAdjustment(
  target: Readonly<ShallowRef<Element | null>>,
  pixelsPerNm: Readonly<Ref<number>>,
) {
  const displayStore = useDisplayStore();
  const markersStore = useMarkersStore();

  function onMouseMove(event: MouseEvent) {
    markersStore.nudge(
      event.movementX ?? 0,
      event.movementY ?? 0,
      1 / pixelsPerNm.value,
      displayStore.range,
    );
  }

  // Browsers do not send contextmenu while the pointer is locked.
  function onMouseDown(event: MouseEvent) {
    if (event.button !== RIGHT_BUTTON) return;
    event.preventDefault();
    markersStore.cancel();
  }

  function lockPointer() {
    const element = target.value;
    if (!element || typeof element.requestPointerLock !== "function") return;
    Promise.resolve(element.requestPointerLock()).catch(() => {});
  }

  function releasePointer() {
    if (target.value && document.pointerLockElement === target.value) {
      document.exitPointerLock();
    }
  }

  function onPointerLockChange() {
    if (
      markersStore.adjusting &&
      document.pointerLockElement !== target.value
    ) {
      markersStore.cancel();
    }
  }

  watch(
    () => markersStore.adjusting,
    (adjusting, previous) => {
      if (adjusting && !previous) {
        lockPointer();
        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("mousedown", onMouseDown);
      } else if (!adjusting && previous) {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mousedown", onMouseDown);
        releasePointer();
      }
    },
    // Sync, so that the pointer lock is asked for in the click that started it.
    { flush: "sync" },
  );

  onMounted(() =>
    document.addEventListener("pointerlockchange", onPointerLockChange),
  );
  onUnmounted(() => {
    document.removeEventListener("pointerlockchange", onPointerLockChange);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mousedown", onMouseDown);
    releasePointer();
  });
}
