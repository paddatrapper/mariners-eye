<template>
  <table class="helm-values">
    <tbody>
      <tr>
        <th>ORDERED</th>
        <td :data-test="`${props.id}-ordered`">
          {{ ordered }}
        </td>
      </tr>
      <tr>
        <th>ACTUAL</th>
        <td :data-test="`${props.id}-actual`">
          {{ actual }}
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script lang="ts" setup>
  import { formatBearing } from '@/lib/radar-engine/format';
  import type { RadarTrack } from '@/lib/radar-engine/types';
  import { useRadarStore } from '@/stores/radar';

  interface HelmReadoutProps {
    id: 'heading' | 'speed'
  }

  const props = defineProps<HelmReadoutProps>();

  const NO_DATA = '---';

  const radarStore = useRadarStore();

  function formatSpeed (speed: number): string {
    return speed.toFixed(1) + ' kn';
  }

  const FORMATS: Record<HelmReadoutProps['id'], { ordered: (ship: RadarTrack) => string, actual: (ship: RadarTrack) => string }> = {
    heading: {
      ordered: ship => formatBearing(ship.targetHeading),
      actual: ship => formatBearing(ship.heading),
    },
    speed: {
      ordered: ship => formatSpeed(ship.targetSpeed),
      actual: ship => formatSpeed(ship.speed),
    },
  };

  const ordered = computed(() => radarStore.ownShip ? FORMATS[props.id].ordered(radarStore.ownShip) : NO_DATA);
  const actual = computed(() => radarStore.ownShip ? FORMATS[props.id].actual(radarStore.ownShip) : NO_DATA);
</script>

<style scoped>
.helm-values {
  width: 100%;
  margin-bottom: 4px;
}

.helm-values th {
  text-align: left;
  font-weight: normal;
}

.helm-values td {
  text-align: right;
}
</style>
