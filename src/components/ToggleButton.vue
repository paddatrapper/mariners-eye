<template>
  <div
    :class="divClass"
  >
    <v-btn
      :class="btnClass"
      density="compact"
      :height="props.height"
      :min-width="props.width"
      rounded="0"
      variant="flat"
      :width="props.width"
      :color="(props.selected ?? isActive) ? '#2be32e' : '#fff434'"
      @click="onClick"
    >
      <template v-if="configuredVariant === 'full'">
        <slot />
      </template>
      <template v-else-if="configuredVariant === 'compact'">
        {{ label }}
      </template>
    </v-btn>
    <p
      v-if="configuredVariant == 'compact'"
      class="btn-label"
    >
      <slot />
    </p>
  </div>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { useExclusiveToggle } from '@/composables/useExclusiveToggle';

  type Justify = 'start' | 'center' | 'end' | 'default'
  type Variant = 'full' | 'compact';

  interface ToggleButtonProps {
    id?: string;
    active?: boolean;
    class?: string;
    height?: string;
    justify?: Justify;
    width?: string;
    variant?: Variant;
    exclusive?: boolean;
    selected?: boolean;
  }

  // When the parent gives selected, the parent controls the colour.
  const props = withDefaults(defineProps<ToggleButtonProps>(), {
    id: undefined,
    class: undefined,
    height: undefined,
    justify: 'default',
    width: undefined,
    variant: 'full',
    selected: undefined,
  })
  const emit = defineEmits<{
    (e: 'click', isActive: boolean): void
  }>();

  const isActive = ref(props.active ?? false);
  const isExclusive = ref(props.exclusive ?? false);
  let toggle: () => void = () => { isActive.value = !isActive.value; };

  if (isExclusive.value) {
    if (!props.id) {
      throw new Error('An id is required when using exclusive toggle buttons.');
    }
    const exclusiveToggle = useExclusiveToggle(props.id);
    if (isExclusive.value) {
      toggle = exclusiveToggle.toggle;
    }
    watch(exclusiveToggle.isActive, (newVal: boolean) => {
      isActive.value = newVal;
    });
  }

  const label = ref('A');
  const btnClass = ref('btn-toggle btn-toggle-' + props.variant);
  if (props.class) {
    btnClass.value += ' ' + props.class;
  }
  const configuredVariant = ref<Variant>(props.variant);
  const configuredJustification = ref<Justify>(props.justify);
  const divClass = ref('container-btn-toggle justify-' + configuredJustification.value);

  function onClick() {
    if (props.selected === undefined) toggle();
    emit('click', isActive.value);
  }
</script>

<style scoped>
.btn-toggle {
  padding: 5px;
  z-index: 1;
}

.btn-label {
  margin-left: 5px;
  margin-top: 0px;
  margin-bottom: 0px;
}

.container-btn-toggle {
  padding: 0px;
  padding-bottom: 2px;
  display: flex;
  flex-direction: row
}
</style>
