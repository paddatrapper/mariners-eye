import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Radar from "../Radar.vue";
import { demoScenario } from "@/lib/scenarios/demo";
import { useDisplayStore } from "@/stores/display";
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
    expect(wrapper.find("path").exists()).toBe(false);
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
    expect(wrapper.find("path").attributes("d")).not.toBe("");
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
