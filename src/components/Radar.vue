<template>
  <div
    class="radar-container"
    :style="{ width: props.size + 'px', height: props.size + 'px' }"
  >
    <svg
      class="radar-svg"
      @mouseleave="displayStore.setCursor(null)"
      @mousemove="onMouseMove"
    >
      <defs>
        <clipPath id="radar-display-clip">
          <circle
            :cx="center.x"
            :cy="center.y"
            :r="radius"
          />
        </clipPath>
      </defs>
      <circle
        :cx="center.x"
        :cy="center.y"
        fill="blue"
        :r="radius"
        stroke="lightgray"
        stroke-width="2"
      />
      <g
        v-if="displayStore.transmitting"
        clip-path="url(#radar-display-clip)"
      >
        <path
          :d="echoPath"
          :fill="ECHO_COLOUR"
        />
        <circle
          v-for="ring in ringRadii"
          :key="`ring-${ring}`"
          :cx="center.x"
          :cy="center.y"
          fill="none"
          :r="ring"
          stroke="lightgray"
          stroke-width="1"
        />
        <line
          stroke="white"
          stroke-width="1.5"
          :x1="center.x"
          :x2="headingLineEnd.x"
          :y1="center.y"
          :y2="headingLineEnd.y"
        />
      </g>
      <line
        v-for="degree in 360"
        :key="`tick-${degree}`"
        stroke="lightgray"
        stroke-width="2"
        :x1="scalePoint(degree, radius).x"
        :x2="scalePoint(degree, radius + (degree % 10 === 0 ? 10 : 5)).x"
        :y1="scalePoint(degree, radius).y"
        :y2="scalePoint(degree, radius + (degree % 10 === 0 ? 10 : 5)).y"
      />
      <text
        v-for="degree in majorDegrees"
        :key="`label-${degree}`"
        dominant-baseline="middle"
        fill="lightgray"
        stroke-width="2"
        text-anchor="middle"
        :x="scalePoint(degree, radius + 28).x"
        :y="scalePoint(degree, radius + 20).y"
      >
        {{ degree }}
      </text>
      <text
        v-if="!displayStore.transmitting"
        dominant-baseline="middle"
        fill="white"
        font-size="64"
        font-weight="bold"
        text-anchor="middle"
        :x="center.x"
        :y="center.y"
      >
        STANDBY
      </text>
    </svg>
  </div>
</template>

<script lang="ts" setup>
  import { useRadarPicture } from '@/composables/useRadarPicture';
  import { displayBearing, toPolar } from '@/lib/radar-engine/projection';
  import type { Echo } from '@/lib/radar-engine/echoes';
  import { useDisplayStore } from '@/stores/display';
  import { useRadarStore } from '@/stores/radar';

  interface RadarProps {
    size: number
  }

  const props = defineProps<RadarProps>();

  const ECHO_COLOUR = '#fff434';

  const displayStore = useDisplayStore();
  const radarStore = useRadarStore();
  const { echoes } = useRadarPicture();

  const center = computed(() => ({ x: props.size / 2, y: props.size / 2 }));
  const radius = computed(() => props.size * 0.85 / 2);
  const pixelsPerNm = computed(() => radius.value / displayStore.range);
  const majorDegrees = computed(() => {
    return Array.from({ length: 360 / 10 }, (_, i) => i * 10);
  });

  const heading = computed(() => radarStore.ownShip?.heading ?? 0);
  const scaleRotation = computed(() => displayBearing(0, heading.value, displayStore.orientation));

  function pointAt (bearing: number, distance: number) {
    const bearingRad = bearing * (Math.PI / 180);
    return {
      x: center.value.x + distance * Math.sin(bearingRad),
      y: center.value.y - distance * Math.cos(bearingRad),
    };
  }

  function scalePoint (degree: number, distance: number) {
    return pointAt(degree + scaleRotation.value, distance);
  }

  function echoOutline (echo: Echo): string {
    const start = echo.bearing - echo.width / 2;
    const end = echo.bearing + echo.width / 2;
    const near = echo.near * pixelsPerNm.value;
    const far = echo.far * pixelsPerNm.value;
    const corners = [
      pointAt(start, near),
      pointAt(start, far),
      pointAt(end, far),
      pointAt(end, near),
    ];
    return 'M' + corners.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L') + ' Z';
  }

  const echoPath = computed(() => echoes.value.map(echoOutline).join(' '));

  const ringRadii = computed(() => {
    const innerRingCount = Math.round(displayStore.range / displayStore.ringInterval) - 1;
    if (!displayStore.ringsOn) return [];
    return Array.from(
      { length: innerRingCount },
      (_, i) => (i + 1) * displayStore.ringInterval * pixelsPerNm.value,
    );
  });

  function onMouseMove (event: MouseEvent) {
    const svgArea = (event.currentTarget as SVGSVGElement).getBoundingClientRect();
    const fromCenter = {
      x: event.clientX - svgArea.left - center.value.x,
      y: center.value.y - (event.clientY - svgArea.top),
    };
    const cursor = toPolar(fromCenter, { x: 0, y: 0 });
    displayStore.setCursor({
      displayBearing: cursor.bearing,
      radiusFraction: cursor.range / radius.value,
    });
  }

  const headingLineEnd = computed(() =>
    pointAt(displayBearing(heading.value, heading.value, displayStore.orientation), radius.value),
  );
</script>

<style scoped>
.radar-container {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: visible;
  z-index: 0;
}

.radar-svg {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: 100%;
}
</style>
