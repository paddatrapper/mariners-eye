<template>
  <v-container>
    <v-row density="compact">
      <v-col cols="12">
        <h4>CURSOR</h4>
      </v-col>
    </v-row>
    <v-row density="compact">
      <v-col cols="12">
        <p class="margin-0px">
          {{ latitudeText }}
        </p>
      </v-col>
    </v-row>
    <v-row density="compact">
      <v-col cols="12">
        <p class="margin-0px">
          {{ longitudeText }}
        </p>
      </v-col>
    </v-row>
    <v-row density="compact">
      <v-col cols="12">
        <p class="margin-0px">
          {{ distanceText }}
        </p>
      </v-col>
    </v-row>
    <v-row density="compact">
      <v-col cols="12">
        <p class="margin-0px">
          {{ bearingText }}
        </p>
      </v-col>
    </v-row>
  </v-container>
</template>

<script lang="ts" setup>
  import { formatBearing, formatLatitude, formatLongitude } from '@/lib/radar-engine/format';
  import { localToGeodetic } from '@/lib/radar-engine/geo';
  import { fromPolar, trueBearing, type PolarPosition } from '@/lib/radar-engine/projection';
  import { useDisplayStore } from '@/stores/display';
  import { useRadarStore } from '@/stores/radar';

  const NO_DATA = '---';

  const displayStore = useDisplayStore();
  const radarStore = useRadarStore();

  const cursorFromOwnShip = computed<PolarPosition | undefined>(() => {
    const cursor = displayStore.cursor;
    const ownShip = radarStore.ownShip;
    if (!displayStore.transmitting || !cursor || !ownShip) return undefined;
    return {
      range: cursor.radiusFraction * displayStore.range,
      bearing: trueBearing(cursor.displayBearing, ownShip.heading, displayStore.orientation),
    };
  });

  const cursorPosition = computed(() => {
    const ownShip = radarStore.ownShip;
    if (!cursorFromOwnShip.value || !ownShip || !radarStore.datum || !radarStore.positionKnown) return undefined;
    return localToGeodetic(fromPolar(cursorFromOwnShip.value, ownShip.position), radarStore.datum);
  });

  const latitudeText = computed(() => cursorPosition.value ? formatLatitude(cursorPosition.value.lat) : NO_DATA);
  const longitudeText = computed(() => cursorPosition.value ? formatLongitude(cursorPosition.value.lon) : NO_DATA);
  const distanceText = computed(() => cursorFromOwnShip.value ? cursorFromOwnShip.value.range.toFixed(3) + ' NM' : NO_DATA);
  const bearingText = computed(() => cursorFromOwnShip.value ? formatBearing(cursorFromOwnShip.value.bearing) : NO_DATA);
</script>

<style scoped>
.margin-0px {
  margin: 0px;
}
</style>
