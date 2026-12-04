<template>
  <v-container class="display-container">
    <v-row
      class="display-setting justify-end"
      density="compact"
    >
      <v-col
        cols="3"
      >
        <ToggleButton
          class="btn-display"
          width="90px"
          @click="displayStore.toggleOrientation"
        >
          {{ displayStore.orientation }}
        </ToggleButton>
      </v-col>
      <v-col cols="3">
        <v-row
          class="display-btn-row justify-end"
          density="compact"
          style="margin-bottom: 2px;"
        >
          <v-btn
            class="btn-icon-only"
            icon="mdi-menu-up"
            min-width="30px"
            rounded="0"
            style="z-index: 1;"
            @click="displayStore.rangeUp"
          />
        </v-row>
        <v-row
          class="display-btn-row justify-end"
          density="compact"
        >
          <v-btn
            class="btn-icon-only"
            icon="mdi-menu-down"
            min-width="30px"
            rounded="0"
            style="z-index: 1;"
            @click="displayStore.rangeDown"
          />
        </v-row>
      </v-col>
      <v-col cols="5">
        <v-row
          class="display-btn-row justify-end"
          density="compact"
        >
          <StatusLabel :width="btnWidth">
            RNG {{ displayStore.range }} NM
          </StatusLabel>
        </v-row>
        <v-row
          class="display-btn-row justify-end"
          density="compact"
        >
          <ToggleButton
            class="btn-display"
            :width="btnWidth"
            @click="displayStore.toggleRings"
          >
            RINGS {{ displayStore.ringsOn ? 'ON' : 'OFF' }}
          </ToggleButton>
        </v-row>
        <v-row
          class="display-btn-row justify-end"
          density="compact"
        >
          <ToggleButton
            class="btn-display"
            :width="btnWidth"
          >
            CENTRE
          </ToggleButton>
        </v-row>
        <v-row
          class="display-btn-row justify-end"
          density="compact"
        >
          <ToggleButton
            class="btn-display"
            :width="btnWidth"
          >
            REL VECTOR
          </ToggleButton>
        </v-row>
        <v-row
          class="display-btn-row justify-end"
          density="compact"
        >
          <StatusLabel
            width="100px"
          >
            GND STAB
          </StatusLabel>
        </v-row>
        <v-row
          class="display-btn-row justify-end"
          density="compact"
        >
          <ToggleButton
            active
            width="50px"
          >
            HL
          </ToggleButton>
        </v-row>
        <v-row
          class="display-btn-row justify-end"
          density="compact"
        >
          <ToggleButton
            active
            width="50px"
          >
            SYM
          </ToggleButton>
        </v-row>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
  import StatusLabel from './StatusLabel.vue';
  import ToggleButton from './ToggleButton.vue';
  import { useDisplayStore } from '@/stores/display';

  const displayStore = useDisplayStore();
  const btnWidth = '125px';
</script>

<style scoped>
.display-container {
  padding: 0px;
}

.display-setting {
  margin: 0px;
}

.btn-display {
  margin-right: 0px;
}

.display-btn-row {
  margin: 0px;
}
</style>
