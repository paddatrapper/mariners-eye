import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TARGET_BEAM_WIDTH_DEG } from "@/lib/radar-engine/echoes";
import { toPolar } from "@/lib/radar-engine/projection";
import { useRadarStore } from "@/stores/radar";
import { demoScenario } from "@/test-utils/demoScenario";
import { mountWithPlugins } from "@/test-utils/mount";
import { useRadarPicture } from "../useRadarPicture";

const PictureProbe = defineComponent({
  setup: () => useRadarPicture(),
  render: () => null,
});

describe("useRadarPicture", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should show the echoes of the buoys and of the moving tracks", () => {
    const wrapper = mountWithPlugins(PictureProbe, {
      stubActions: false,
      initialState: { display: { transmitting: true, orientation: "N-UP" } },
    });
    useRadarStore().initializeEngine(demoScenario);
    vi.advanceTimersByTime(1000);

    const [ownShip, buoy, ferry] = demoScenario.tracks;
    const targetBearings = wrapper.vm.echoes
      .filter((echo) => echo.width === TARGET_BEAM_WIDTH_DEG)
      .map((echo) => echo.bearing);
    expect(buoy.type).toBe("buoy");
    expect(targetBearings).toEqual(
      expect.arrayContaining([
        expect.closeTo(toPolar(buoy.position, ownShip.position).bearing, 0),
        expect.closeTo(toPolar(ferry.position, ownShip.position).bearing, 0),
      ]),
    );
    wrapper.unmount();
  });
});
