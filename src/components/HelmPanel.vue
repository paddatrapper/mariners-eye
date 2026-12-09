<template>
  <v-sheet
    border
    class="helm-panel"
    :width="props.width"
  >
    <section class="helm-group">
      <h5>SCENARIO</h5>
      <v-select
        data-test="scenario-select"
        density="compact"
        hide-details
        item-title="name"
        item-value="id"
        :items="scenarioFiles"
        :loading="radarStore.loading"
        :model-value="radarStore.scenarioId"
        @update:model-value="onSelectScenario"
      />
      <p
        v-if="scenario"
        class="scenario-description"
        data-test="scenario-description"
      >
        {{ scenario.description }}
      </p>
      <v-btn
        v-if="!radarStore.gpsAvailable"
        block
        data-test="show-position"
        density="compact"
        :disabled="radarStore.positionRevealed"
        rounded="0"
        size="small"
        @click="radarStore.revealPosition()"
      >
        SHOW POSITION
      </v-btn>
    </section>
    <h4 class="helm-title">
      HELM
    </h4>
    <section
      v-for="group in groups"
      :key="group.id"
      class="helm-group"
    >
      <h5>{{ group.title }}</h5>
      <HelmReadout :id="group.id" />
      <div class="helm-steps">
        <v-btn
          v-for="step in group.steps"
          :key="step"
          :data-test="`${group.id}-step-${step}`"
          density="compact"
          :disabled="!hasOwnShip"
          min-width="0"
          rounded="0"
          size="small"
          @click="orderStep(group, step)"
        >
          {{ step > 0 ? '+' : '' }}{{ step }}
        </v-btn>
      </div>
      <v-text-field
        v-model="typedOrders[group.id]"
        :data-test="`${group.id}-input`"
        density="compact"
        :disabled="!hasOwnShip"
        hide-details
        :label="`Order (${group.unit})`"
        type="number"
        @keydown.enter="submitTypedOrder(group)"
      />
    </section>
    <p class="helm-keys">
      ←/→ or A/D: heading<br>
      ↑/↓ or W/S: speed<br>
      Shift: larger steps
    </p>
  </v-sheet>
</template>

<script lang="ts" setup>
  import {
    changeHeading,
    changeSpeed,
    helmOrderForKey,
    HEADING_LARGE_STEP,
    HEADING_STEP,
    SPEED_LARGE_STEP,
    SPEED_STEP,
  } from '@/lib/radar-engine/helm';
  import { scenarioFiles } from '@/lib/scenarios/catalogue';
  import type { HelmOrders, RadarTrack } from '@/lib/radar-engine/types';
  import { useRadarStore } from '@/stores/radar';

  interface HelmPanelProps {
    width: number
  }

  type GroupId = 'heading' | 'speed';

  interface HelmGroup {
    id: GroupId
    title: string
    unit: string
    steps: number[]
    change: (ownShip: RadarTrack, step: number) => HelmOrders
    order: (value: number) => HelmOrders
  }

  const props = defineProps<HelmPanelProps>();

  const radarStore = useRadarStore();
  const hasOwnShip = computed(() => radarStore.ownShip !== undefined);
  const typedOrders = reactive<Record<GroupId, string>>({ heading: '', speed: '' });
  const scenario = computed(() => scenarioFiles.find(file => file.id === radarStore.scenarioId));

  function onSelectScenario (id: string) {
    radarStore.selectScenario(id);
    // The helm keys do not work while the scenario list has the focus.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  const groups: HelmGroup[] = [
    {
      id: 'heading',
      title: 'HEADING',
      unit: '°T',
      steps: [-HEADING_LARGE_STEP, -HEADING_STEP, HEADING_STEP, HEADING_LARGE_STEP],
      change: changeHeading,
      order: heading => ({ heading }),
    },
    {
      id: 'speed',
      title: 'SPEED',
      unit: 'kn',
      steps: [-SPEED_LARGE_STEP, -SPEED_STEP, SPEED_STEP, SPEED_LARGE_STEP],
      change: changeSpeed,
      order: speed => ({ speed }),
    },
  ];

  function orderStep (group: HelmGroup, step: number) {
    const ownShip = radarStore.ownShip;
    if (ownShip) radarStore.orderOwnShip(group.change(ownShip, step));
  }

  function submitTypedOrder (group: HelmGroup) {
    const value = Number.parseFloat(typedOrders[group.id]);
    if (Number.isNaN(value)) return;
    radarStore.orderOwnShip(group.order(value));
    typedOrders[group.id] = '';
  }

  function isTextEntry (target: EventTarget | null): boolean {
    return target instanceof HTMLElement
      && (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName));
  }

  function onKeyDown (event: KeyboardEvent) {
    const ownShip = radarStore.ownShip;
    if (!ownShip || isTextEntry(event.target)) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const order = helmOrderForKey(event.code, event.shiftKey, ownShip);
    if (!order) return;
    event.preventDefault();
    radarStore.orderOwnShip(order);
  }

  onMounted(() => window.addEventListener('keydown', onKeyDown));
  onUnmounted(() => window.removeEventListener('keydown', onKeyDown));
</script>

<style scoped>
.helm-panel {
  padding: 8px;
}

.helm-title {
  margin: 0 0 8px;
}

.helm-group {
  margin-bottom: 16px;
}

.helm-group h5 {
  margin: 0 0 4px;
}

.helm-steps {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
}

.scenario-description {
  margin: 4px 0;
  font-size: 0.8em;
}

.helm-keys {
  margin: 0;
  font-size: 0.8em;
}
</style>
