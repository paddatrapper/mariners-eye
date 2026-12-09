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
            <OwnShipData field="heading" />
          </v-row>
          <v-row class="row-info">
            <StatusLabel>COG<br>SOG</StatusLabel>
            <OwnShipData field="motion" />
          </v-row>
          <v-row class="row-info">
            <StatusLabel class="position-status">
              POS
            </StatusLabel>
            <OwnShipData field="position" />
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
  //
</script>

<style scoped>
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
