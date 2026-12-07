<template>
  <v-container
    v-resize="onResize"
    :min-width="minPageWidth"
  >
    <v-row
      class="align-start justify-center flex-nowrap"
    >
      <v-sheet
        class="sheet-screen"
        :height="minScreenHeight"
        :min-height="minScreenHeight"
        :min-width="radarScreenWidth"
        :width="radarScreenWidth"
      >
        <v-container class="container-screen">
          <v-row density="compact">
            <v-col cols="2">
              <Gain />
            </v-col>
            <v-col cols="1">
              <TI />
            </v-col>
            <v-col cols="1">
              <RM />
            </v-col>
            <v-spacer />
            <v-col cols="3">
              <DisplaySettings />
            </v-col>
            <v-col cols="3">
              <TargetActions />
            </v-col>
          </v-row>
          <v-row
            class="radar-row compact-row"
            density="compact"
          >
            <v-spacer />
            <v-col cols="1">
              <Radar :size="radarSize" />
            </v-col>
            <v-spacer />
            <v-col cols="3">
              <TargetInfo />
            </v-col>
          </v-row>
          <v-row
            class="justify-end compact-row"
            density="compact"
          >
            <v-col cols="3">
              <CursorInfo />
            </v-col>
            <v-spacer />
            <v-col cols="3">
              <v-row
                class="compact-row"
                density="compact"
              >
                <AlarmList />
              </v-row>
              <v-row
                class="compact-row"
                density="compact"
              >
                <MessageList />
              </v-row>
            </v-col>
          </v-row>
          <v-row
            density="compact"
            class="justify-end compact-row"
          >
            <v-col cols="9">
              <RangeBearing />
            </v-col>
            <v-spacer />
            <v-col cols="2">
              <PowerControls @transmit-toggle="onTransmitToggle" />
            </v-col>
          </v-row>
        </v-container>
      </v-sheet>
      <HelmPanel
        :style="{ marginLeft: HELM_PANEL_GAP + 'px' }"
        :width="HELM_PANEL_WIDTH"
      />
    </v-row>
  </v-container>
  <v-dialog
    v-model="screenSizeDialog"
    fullscreen
  >
    <v-container height="100%">
      <v-row
        class="align-center justify-center"
        style="height: 100%;"
      >
        <v-card>
          <v-card-title class="text-h5">
            Screen Size Warning
          </v-card-title>
          <v-card-text>
            The radar screen requires a minimum screen width of {{ minPageWidth }} pixels. Please resize your window or use a larger display.
          </v-card-text>
        </v-card>
      </v-row>
    </v-container>
  </v-dialog>
</template>

<script lang="ts" setup>
  import Gain from '@/components/Gain.vue';
  import DisplaySettings from '@/components/DisplaySettings.vue';
  import TargetActions from '@/components/TargetActions.vue';
  import TargetInfo from '@/components/TargetInfo.vue';
  import AlarmList from '@/components/AlarmList.vue';
  import MessageList from '@/components/MessageList.vue';
  import Radar from '@/components/Radar.vue';
  import PowerControls from '@/components/PowerControls.vue';
  import TI from '@/components/TI.vue';
  import RM from '@/components/RM.vue';
  import RangeBearing from '@/components/RangeBearing.vue';
  import CursorInfo from '@/components/CursorInfo.vue';
  import HelmPanel from '@/components/HelmPanel.vue';
  import { useDisplayStore } from '@/stores/display';
  import { useRadarStore } from '@/stores/radar';
  import { demoScenario } from '@/lib/scenarios/demo';

  const radarStore = useRadarStore();
  const displayStore = useDisplayStore();

  const radarScreenWidth = 1280;
  const HELM_PANEL_WIDTH = 220;
  const HELM_PANEL_GAP = 16;
  const minPageWidth = radarScreenWidth + HELM_PANEL_GAP + HELM_PANEL_WIDTH;
  const minScreenHeight = ref(895)
  const screenSizeDialog = ref(false);
  const radarSize = minScreenHeight.value;

  function testScreenSize () {
    const width = window.innerWidth;
    screenSizeDialog.value = width < minPageWidth
  }

  function onResize () {
    testScreenSize();
  }

  onMounted(() => {
    radarStore.initializeEngine(demoScenario);
    radarStore.startSimulation();
    onResize();
  });

  onUnmounted(() => {
    radarStore.stopSimulation();
  });

  function onTransmitToggle(isActive: boolean) {
    displayStore.setTransmitting(isActive);
  }
</script>

<style scoped>
.sheet-screen {
  background: var(--v-theme-background);
}

.container-screen {
  padding: 0px;
}

.radar-container {
  left: -400px;
  top: -180px;
}

.radar-row {
  height: 410px;
}

.compact-row {
  margin: 0px;
}
</style>
