<template>
  <div class="marker-button">
    <ToggleButton
      :selected="props.selected"
      @click="emit('select')"
      @contextmenu.prevent="emit('turnOff')"
    >
      {{ props.label }}
    </ToggleButton>
    <span class="marker-readout">{{ props.readout }}</span>
  </div>
</template>

<script lang="ts" setup>
  import ToggleButton from './ToggleButton.vue';

  interface MarkerButtonProps {
    label: string
    selected: boolean
    readout: string
  }

  const props = defineProps<MarkerButtonProps>();
  const emit = defineEmits<{
    (e: 'select' | 'turnOff'): void
  }>();
</script>

<style scoped>
.marker-button {
  display: flex;
  align-items: flex-start;
  gap: 6px;
}

.marker-readout {
  font-size: 0.85em;
  white-space: nowrap;
}
</style>
