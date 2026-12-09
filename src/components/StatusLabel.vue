<template>
  <v-row
    v-if="props.row"
    :class="rowClass"
    density="compact"
  >
    <v-card
      :class="cardClass"
      density="compact"
      :height="props.height"
      rounded="0"
      :variant="btnVariant"
      :width="props.width"
    >
      <v-card-text class="card-status-text">
        <slot />
      </v-card-text>
    </v-card>
  </v-row>
  <v-card
    v-else
    :class="cardClass"
    density="compact"
    :height="props.height"
    rounded="0"
    :variant="btnVariant"
    :width="props.width"
  >
    <v-card-text class="card-status-text">
      <slot />
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
  import type { VBtn, VRow } from 'vuetify/components';

  type UnwrapReadonlyArray<A> = A extends Readonly<Array<infer I>> ? I : A;
  type Justify = 'start' | 'center' | 'end' | 'default'
  type Variant = UnwrapReadonlyArray<VBtn['variant']>

  interface StatusLabelProps {
    class?: string;
    disabled?: boolean;
    height?: string;
    justify?: Justify;
    row?: boolean;
    width?: string;
    variant?: Variant;
  }

  const props = defineProps<StatusLabelProps>()

  const cardClass = computed(() => ['card-status', props.class, { disabled: props.disabled }]);
  const rowClass = computed(() => ['row-status', `justify-${props.justify ?? 'default'}`, props.class]);
  const btnVariant = computed<Variant>(() => props.variant ?? 'outlined');
</script>

<style scoped>
.card-status-text {
  padding: 5px;
}

.card-status.disabled {
  background: rgb(var(--v-theme-on-code));
  color: black;
  border-color: white;
}

</style>
