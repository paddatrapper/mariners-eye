<template>
  <p class="label-info">
    <template
      v-for="(line, index) in lines"
      :key="index"
    >
      <br v-if="index > 0">{{ line }}
    </template>
  </p>
</template>

<script lang="ts" setup>
  import { formatLatitude, formatLongitude } from '@/lib/radar-engine/format';
  import { localToGeodetic } from '@/lib/radar-engine/geo';
  import { useRadarStore } from '@/stores/radar';

  interface OwnShipDataProps {
    field: 'heading' | 'motion' | 'position'
  }

  const props = defineProps<OwnShipDataProps>();

  const NO_DATA = '---';

  const radarStore = useRadarStore();

  function headingLines (): string[] {
    const ownShip = radarStore.ownShip;
    return [ownShip ? ownShip.heading.toFixed(1) + '°T' : NO_DATA];
  }

  function motionLines (): string[] {
    const ownShip = radarStore.ownShip;
    return ownShip
      ? [ownShip.cog.toFixed(0) + '°', ownShip.sog.toFixed(1) + ' knts']
      : [NO_DATA, NO_DATA];
  }

  function positionLines (): string[] {
    const ownShip = radarStore.ownShip;
    if (!ownShip || !radarStore.datum || !radarStore.positionKnown) return [NO_DATA, NO_DATA];
    const position = localToGeodetic(ownShip.position, radarStore.datum);
    return [formatLatitude(position.lat), formatLongitude(position.lon)];
  }

  const LINES = { heading: headingLines, motion: motionLines, position: positionLines };

  const text = computed(() => LINES[props.field]().join('\n'));
  const lines = computed(() => text.value.split('\n'));
</script>

<style scoped>
.label-info {
  margin: 0px;
  margin-left: 5px;
}
</style>
