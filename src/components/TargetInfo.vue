<template>
  <v-sheet
    border
    height="110px"
    width="300px"
  >
    <v-container>
      <v-row
        class="row-target-info"
        density="compact"
      >
        <v-col cols="3">
          <ToggleButton>RTE</ToggleButton>
        </v-col>
        <v-col cols="3">
          <ToggleButton active>
            CAS
          </ToggleButton>
        </v-col>
        <v-col cols="3">
          <ToggleButton active>
            AIS
          </ToggleButton>
        </v-col>
        <v-col cols="3">
          <ToggleButton>DF</ToggleButton>
        </v-col>
      </v-row>
      <v-row
        class="row-target-info"
        density="compact"
      >
        <v-col>
          <p class="margin-0px">
            VECTOR
          </p>
        </v-col>
        <v-col>
          <p class="margin-0px">
            TRAILS
          </p>
        </v-col>
      </v-row>
      <v-row
        class="row-target-info"
        density="compact"
      >
        <v-col>
          <v-row>
            <v-col>
              <ToggleButton justify="center">
                OFF
              </ToggleButton>
            </v-col>
            <v-col class="target-display-unit">
              <p class="margin-0px">
                m
              </p>
            </v-col>
          </v-row>
        </v-col>
        <v-col>
          <v-row>
            <v-col>
              <ToggleButton justify="center">
                OFF
              </ToggleButton>
            </v-col>
            <v-col class="target-display-unit">
              <p class="margin-0px">
                m
              </p>
            </v-col>
          </v-row>
        </v-col>
      </v-row>
    </v-container>
  </v-sheet>
  <v-sheet
    border
    height="300px"
    width="300px"
  >
    <v-container>
      <v-row
        class="justify-center"
        density="compact"
      >
        <h4 class="margin-0px">
          ARPA INFO
        </h4>
      </v-row>
      <v-row density="compact">
        <table class="target-table">
          <tbody>
            <tr
              v-for="row in arpaRows"
              :key="row.label"
            >
              <th>{{ row.label }}</th>
              <td
                v-for="target in targets"
                :key="target.id"
              >
                {{ row.value(target) }}
              </td>
              <td
                v-for="column in placeholderColumns"
                :key="`placeholder-${column}`"
              >
                {{ row.placeholder }}
              </td>
              <td>{{ row.unit }}</td>
            </tr>
          </tbody>
        </table>
      </v-row>
    </v-container>
  </v-sheet>
</template>

<script lang="ts" setup>
  interface TargetInfo {
    id: number;
    status: string;
    bearing: number;
    range: number; // nM
    course: number;
    speed: number; // knts
    closestPointOfApproach: number;
    timeToCPA: number; // seconds
    bowCrossingRange: number; // nM
    bowCrossingTime: number; // seconds
  }

  interface ArpaRow {
    label: string;
    value: (target: TargetInfo) => number | string;
    placeholder: string;
    unit: string;
  }

  const MIN_COLUMNS = 3;

  const targets: TargetInfo[] = [];

  const arpaRows: ArpaRow[] = [
    { label: 'ID', value: target => target.id, placeholder: '==', unit: '' },
    { label: 'STAT', value: target => target.status, placeholder: '===', unit: '' },
    { label: 'BRG', value: target => target.bearing, placeholder: '===', unit: '°' },
    { label: 'RNG', value: target => target.range, placeholder: '=.===', unit: 'NM' },
    { label: 'COG', value: target => target.course, placeholder: '===', unit: '°' },
    { label: 'SOG', value: target => target.speed, placeholder: '==.=', unit: 'KT' },
    { label: 'CPA', value: target => target.closestPointOfApproach, placeholder: '==.=', unit: 'NM' },
    { label: 'TCPA', value: target => target.timeToCPA, placeholder: '==.=', unit: 'MIN' },
    { label: 'BCR', value: target => target.bowCrossingRange, placeholder: '==.=', unit: 'NM' },
    { label: 'BCT', value: target => target.bowCrossingTime, placeholder: '==.=', unit: 'MIN' },
  ];

  const placeholderColumns = Math.max(0, MIN_COLUMNS - targets.length);
</script>

<style scoped>
.target-table {
  width: 100%;
}

.target-display-unit {
  padding: 0px;
}

.row-target-info > .v-col {
  width: 63px;
}

.row-target-info {
  margin-top: 4px;
}

.margin-0px {
  margin: 0px;
}
</style>
