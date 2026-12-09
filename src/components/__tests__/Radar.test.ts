import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Radar from "../Radar.vue";
import { demoScenario } from "@/test-utils/demoScenario";
import { useDisplayStore } from "@/stores/display";
import { useMarkersStore } from "@/stores/markers";
import { useRadarStore } from "@/stores/radar";
import { mountWithPlugins } from "@/test-utils/mount";

const SIZE = 400;
const RADIUS = (SIZE * 0.85) / 2;

describe("Radar", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should show STANDBY and no echoes when not transmitting", () => {
    const wrapper = mountWithPlugins(Radar, { props: { size: SIZE } });

    expect(wrapper.text()).toContain("STANDBY");
    expect(wrapper.find('[data-test="echoes"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("should show echoes and no STANDBY when transmitting", async () => {
    const wrapper = mountWithPlugins(Radar, {
      props: { size: SIZE },
      stubActions: false,
    });
    const radar = useRadarStore();
    radar.initializeEngine(demoScenario);
    radar.tracks = demoScenario.tracks;
    useDisplayStore().setTransmitting(true);
    await nextTick();

    expect(wrapper.text()).not.toContain("STANDBY");
    expect(wrapper.find('[data-test="echoes"]').attributes("d")).not.toBe("");
    wrapper.unmount();
  });

  it("should show LOADING and no echoes while a scenario loads", () => {
    const wrapper = mountWithPlugins(Radar, {
      props: { size: SIZE },
      stubActions: false,
      initialState: {
        radar: { tracks: demoScenario.tracks, loadingScenarioId: "free-run" },
        display: { transmitting: true },
      },
    });

    expect(wrapper.find('[data-test="radar-status"]').text()).toBe("LOADING");
    expect(wrapper.find('[data-test="echoes"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("should rotate the bearing scale and keep the labels upright in H-UP", () => {
    const wrapper = mountWithPlugins(Radar, {
      props: { size: SIZE },
      initialState: {
        radar: { tracks: [{ ...demoScenario.tracks[0], heading: 90 }] },
        display: { orientation: "H-UP" },
      },
    });
    const scale = wrapper.find('[data-test="bearing-scale"]');

    expect(scale.find("path").attributes("transform")).toBe(
      `rotate(270 ${SIZE / 2} ${SIZE / 2})`,
    );
    const labels = scale.findAll("text");
    expect(labels).toHaveLength(36);
    expect(labels[9]?.text()).toBe("90");
    expect(labels[9]?.attributes("transform")).toBeUndefined();
    expect(Number(labels[9]?.attributes("x"))).toBeCloseTo(SIZE / 2);
    expect(Number(labels[9]?.attributes("y"))).toBeCloseTo(
      SIZE / 2 - RADIUS - 20,
    );
    wrapper.unmount();
  });

  it("should give the cursor position to the display store", async () => {
    const wrapper = mountWithPlugins(Radar, { props: { size: SIZE } });
    const display = useDisplayStore();
    const svg = wrapper.find("svg");

    // The SVG starts at (0, 0), so the centre is at (SIZE / 2, SIZE / 2).
    await svg.trigger("mousemove", {
      clientX: SIZE / 2,
      clientY: SIZE / 2 - 100,
    });
    expect(display.setCursor).toHaveBeenLastCalledWith({
      displayBearing: 0,
      radiusFraction: 100 / RADIUS,
    });

    await svg.trigger("mouseleave");
    expect(display.setCursor).toHaveBeenLastCalledWith(null);
    wrapper.unmount();
  });
});

describe("Radar markers", () => {
  const cursorOnPil1Centre = { displayBearing: 90, radiusFraction: 0.25 };

  function mountWithMarkers(
    state: { transmitting?: boolean; adjusting?: string | null } = {},
  ) {
    return mountWithPlugins(Radar, {
      props: { size: SIZE },
      initialState: {
        display: {
          transmitting: state.transmitting ?? true,
          cursor: cursorOnPil1Centre,
        },
        markers: {
          values: { ebl1: 30, ebl2: null, vrm1: 0.6, vrm2: null },
          adjusting: state.adjusting ?? null,
          pils: { pil1: { angle: 0, offset: 0.375 }, pil2: null },
        },
      },
    });
  }

  it("should draw the markers that are on while transmitting", () => {
    const wrapper = mountWithMarkers();

    expect(wrapper.find('[data-test="ebl1"]').exists()).toBe(true);
    expect(wrapper.find('[data-test="vrm1"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-test="pil1"]')).toHaveLength(2);
    expect(wrapper.find('[data-test="ebl2"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("should not draw markers in standby", () => {
    const wrapper = mountWithMarkers({ transmitting: false });

    expect(wrapper.find('[data-test="ebl1"]').exists()).toBe(false);
    expect(wrapper.find('[data-test="pil1"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("should accept the marker being adjusted on a left click", async () => {
    const wrapper = mountWithMarkers({ adjusting: "ebl2" });

    expect(wrapper.find("svg").classes()).toContain("hide-cursor");
    await wrapper.find("svg").trigger("click");
    expect(useMarkersStore().accept).toHaveBeenCalled();
    wrapper.unmount();
  });

  it("should adjust the marker from the mouse movement anywhere on the page", () => {
    const wrapper = mountWithMarkers();
    const markers = useMarkersStore();
    markers.adjusting = "vrm1";

    const movement = new MouseEvent("mousemove");
    Object.defineProperties(movement, {
      movementX: { value: 3 },
      movementY: { value: 10 },
    });
    window.dispatchEvent(movement);
    expect(markers.nudge).toHaveBeenCalledWith(3, 10, 1.5 / RADIUS, 1.5);

    markers.adjusting = null;
    window.dispatchEvent(movement);
    expect(markers.nudge).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it("should cancel the adjustment on a right mouse button press anywhere", () => {
    const wrapper = mountWithMarkers();
    const markers = useMarkersStore();
    markers.adjusting = "ebl1";

    window.dispatchEvent(new MouseEvent("mousedown", { button: 0 }));
    expect(markers.cancel).not.toHaveBeenCalled();
    window.dispatchEvent(new MouseEvent("mousedown", { button: 2 }));
    expect(markers.cancel).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it("should grab a PIL at the centre of a line on a left click", async () => {
    const wrapper = mountWithMarkers();

    expect(wrapper.find("svg").classes()).not.toContain("hide-cursor");
    await wrapper.find("svg").trigger("click");
    expect(useMarkersStore().grabPil).toHaveBeenCalledWith(
      "pil1",
      "centre",
      -90,
    );
    wrapper.unmount();
  });

  it("should cancel on a right click", async () => {
    const wrapper = mountWithMarkers({ adjusting: "vrm1" });

    await wrapper.find("svg").trigger("contextmenu");
    expect(useMarkersStore().cancel).toHaveBeenCalled();
    wrapper.unmount();
  });
});
