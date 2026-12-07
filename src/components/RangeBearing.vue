<template>
  <v-container class="pil-container fill-height w-100">
    <v-row
      v-for="pil in pilButtons"
      :key="pil.id"
      class="w-100 justify-center margin-2px"
      density="compact"
    >
      <v-spacer />
      <v-col cols="2">
        <MarkerButton
          :data-test="pil.id"
          :label="pil.label"
          :readout="pil.readout"
          :selected="pil.selected"
          @select="whenTransmitting(() => markersStore.showPil(pil.id, displayStore.range))"
          @turn-off="whenTransmitting(() => markersStore.turnOffPil(pil.id))"
        />
      </v-col>
    </v-row>
    <v-row
      class="w-100 justify-center margin-2px"
      density="compact"
    >
      <template
        v-for="marker in markerButtons"
        :key="marker.id"
      >
        <v-spacer />
        <v-col cols="2">
          <MarkerButton
            :data-test="marker.id"
            :label="marker.label"
            :readout="marker.readout"
            :selected="marker.selected"
            @select="whenTransmitting(() => markersStore.startAdjusting(marker.id, displayStore.range, headingLineBearing))"
            @turn-off="whenTransmitting(() => markersStore.turnOff(marker.id))"
          />
        </v-col>
      </template>
    </v-row>
  </v-container>
</template>

<script lang="ts" setup>
  import MarkerButton from './MarkerButton.vue';
  import { useMarkerValues } from '@/composables/useMarkerValues';
  import { formatDistance } from '@/lib/radar-engine/format';
  import { markerKind, markerReadout, type MarkerId, type PilId } from '@/lib/radar-engine/markers';
  import { displayBearing } from '@/lib/radar-engine/projection';
  import { useDisplayStore } from '@/stores/display';
  import { useMarkersStore } from '@/stores/markers';
  import { useRadarStore } from '@/stores/radar';

  const MARKER_ORDER: MarkerId[] = ['ebl1', 'vrm1', 'ebl2', 'vrm2'];
  const PIL_ORDER: PilId[] = ['pil1', 'pil2'];

  const displayStore = useDisplayStore();
  const markersStore = useMarkersStore();
  const radarStore = useRadarStore();
  const markerValues = useMarkerValues();

  const heading = computed(() => radarStore.ownShip?.heading ?? 0);
  const headingLineBearing = computed(() => displayBearing(heading.value, heading.value, displayStore.orientation));

  function buttonLabel (id: string): string {
    return `${id.slice(0, 3).toUpperCase()} ${id.slice(3)}`;
  }

  function whenTransmitting (action: () => void) {
    if (displayStore.transmitting) action();
  }

  const markerButtons = computed(() => MARKER_ORDER.map(id => {
    const value = markerValues.value[id];
    return {
      id,
      label: buttonLabel(id),
      selected: value !== null || markersStore.adjusting === id,
      readout: value === null
        ? ''
        : markerReadout(markerKind(id), value, heading.value, displayStore.orientation),
    };
  }));

  const pilButtons = computed(() => PIL_ORDER.map(id => {
    const pil = markersStore.pils[id];
    return {
      id,
      label: buttonLabel(id),
      selected: pil !== null,
      readout: pil ? formatDistance(pil.offset) : '',
    };
  }));
</script>

<style scoped>
.pil-container {
  padding: 0px;
}

.margin-2px {
  margin: 0px;
  margin-bottom: 2px;
}
</style>
