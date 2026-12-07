import { describe, expect, it } from "vitest";
import RangeBearing from "../RangeBearing.vue";
import { demoScenario } from "@/test-utils/demoScenario";
import { useMarkersStore } from "@/stores/markers";
import { mountWithPlugins } from "@/test-utils/mount";

// The demo lifeboat heads 090.
const lifeboat = demoScenario.tracks[0];

function mountButtons(transmitting = true) {
  return mountWithPlugins(RangeBearing, {
    initialState: {
      radar: { tracks: [lifeboat] },
      display: { transmitting, orientation: "H-UP" },
      markers: {
        values: { ebl1: 30, ebl2: null, vrm1: 0.6, vrm2: null },
        pils: { pil1: { angle: 0, offset: 0.375 }, pil2: null },
      },
    },
  });
}

describe("RangeBearing", () => {
  it("should show the values of the markers that are on", () => {
    const wrapper = mountButtons();
    const readout = (id: string) =>
      wrapper.find(`[data-test="${id}"] .marker-readout`).text();

    expect(readout("ebl1")).toBe("120°T");
    expect(readout("vrm1")).toBe("0.600 NM");
    expect(readout("pil1")).toBe("0.375 NM");
    expect(readout("ebl2")).toBe("");
    expect(readout("pil2")).toBe("");
  });

  it("should start an EBL or VRM adjustment on a left click", async () => {
    const wrapper = mountButtons();

    await wrapper.find('[data-test="vrm2"] button').trigger("click");
    // In H-UP the heading line is at the top of the display.
    expect(useMarkersStore().startAdjusting).toHaveBeenCalledWith(
      "vrm2",
      1.5,
      0,
    );
  });

  it("should show a PIL on a left click", async () => {
    const wrapper = mountButtons();

    await wrapper.find('[data-test="pil2"] button').trigger("click");
    expect(useMarkersStore().showPil).toHaveBeenCalledWith("pil2", 1.5);
  });

  it("should turn markers off on a right click", async () => {
    const wrapper = mountButtons();
    const markers = useMarkersStore();

    await wrapper.find('[data-test="ebl1"] button').trigger("contextmenu");
    expect(markers.turnOff).toHaveBeenCalledWith("ebl1");
    await wrapper.find('[data-test="pil1"] button').trigger("contextmenu");
    expect(markers.turnOffPil).toHaveBeenCalledWith("pil1");
  });

  it("should do nothing in standby", async () => {
    const wrapper = mountButtons(false);
    const markers = useMarkersStore();

    await wrapper.find('[data-test="ebl1"] button').trigger("click");
    await wrapper.find('[data-test="pil1"] button').trigger("contextmenu");
    expect(markers.startAdjusting).not.toHaveBeenCalled();
    expect(markers.turnOffPil).not.toHaveBeenCalled();
  });
});
