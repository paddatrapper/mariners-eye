<template>
  <v-sheet
    border
    height="100%"
    width="300px"
  >
    <v-container class="target-container">
      <v-row>
        <v-col cols="8">
          <v-row class="row-info">
            <StatusLabel>HDG</StatusLabel>
            <p class="label-info">
              {{ headingText }}
            </p>
          </v-row>
          <v-row class="row-info">
            <StatusLabel>COG<br>SOG</StatusLabel>
            <p class="label-info">
              {{ courseText }}<br>{{ speedText }}
            </p>
          </v-row>
          <v-row class="row-info">
            <StatusLabel class="position-status">
              POS
            </StatusLabel>
            <p class="label-info">
              {{ latitudeText }}<br>{{ longitudeText }}
            </p>
          </v-row>
        </v-col>
        <v-col>
          <v-row justify="end">
            <ToggleButton
              id="btn-acq-tgt"
              class="btn-action"
              height="3em"
              justify="end"
              width="50px"
              exclusive
            >
              ACQ<br>TGT
            </ToggleButton>
          </v-row>
          <v-row
            class="btn-action"
            justify="end"
          >
            <ToggleButton
              id="btn-del-tgt"
              class="btn-action"
              height="3em"
              justify="end"
              width="50px"
              exclusive
            >
              DEL<br>TGT
            </ToggleButton>
          </v-row>
          <v-row
            class="btn-action"
            justify="end"
          >
            <ToggleButton
              active
              height="3em"
              justify="end"
              width="50px"
            >
              ARPA<br>INFO
            </ToggleButton>
          </v-row>
          <v-row
            class="btn-action"
            justify="end"
          >
            <ToggleButton
              height="3em"
              justify="end"
              width="50px"
            >
              ARPA<br>MENU
            </ToggleButton>
          </v-row>
        </v-col>
      </v-row>
    </v-container>
  </v-sheet>
</template>

<script setup lang="ts">
  import StatusLabel from './StatusLabel.vue';
  import ToggleButton from './ToggleButton.vue';
  import { formatLatitude, formatLongitude } from '@/lib/radar-engine/format';
  import { localToGeodetic } from '@/lib/radar-engine/geo';
  import { useRadarStore } from '@/stores/radar';

  const NO_DATA = '---';

  const radarStore = useRadarStore();
  const ownShip = computed(() => radarStore.ownShip);
  const position = computed(() =>
    ownShip.value && radarStore.datum && radarStore.positionKnown
      ? localToGeodetic(ownShip.value.position, radarStore.datum)
      : undefined,
  );

  const headingText = computed(() => ownShip.value ? ownShip.value.heading.toFixed(1) + '°T' : NO_DATA);
  const courseText = computed(() => ownShip.value ? ownShip.value.cog.toFixed(0) + '°' : NO_DATA);
  const speedText = computed(() => ownShip.value ? ownShip.value.sog.toFixed(1) + ' knts' : NO_DATA);
  const latitudeText = computed(() => position.value ? formatLatitude(position.value.lat) : NO_DATA);
  const longitudeText = computed(() => position.value ? formatLongitude(position.value.lon) : NO_DATA);
</script>

<style scoped>
.label-info {
  margin: 0px;
  margin-left: 5px;
}

.row-info {
  margin: 0px;
  margin-bottom: 18px;
}

.position-status {
  padding-top: 0.5em;
}

.btn-action {
  margin: 0px;
  margin-bottom: 2px;
}

.target-container {
  padding-top: 2px;
  padding-bottom: 2px;
}
</style>
