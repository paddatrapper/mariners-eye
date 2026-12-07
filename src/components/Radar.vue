<template>
  <div
    class="radar-container"
    :style="{ width: props.size + 'px', height: props.size + 'px' }"
  >
    <svg
      ref="radarSvg"
      :class="['radar-svg', { 'hide-cursor': markersStore.adjusting !== null }]"
      @click="onClick"
      @contextmenu.prevent="markersStore.cancel()"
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
        v-if="displayStore.transmitting && !radarStore.loading"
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
        <g
          fill="none"
          :stroke="MARKER_COLOUR"
          stroke-width="1.5"
        >
          <line
            v-for="ebl in eblLines"
            :key="ebl.id"
            :data-test="ebl.id"
            :stroke-dasharray="ebl.dash"
            :x1="center.x"
            :x2="ebl.end.x"
            :y1="center.y"
            :y2="ebl.end.y"
          />
          <circle
            v-for="vrm in vrmCircles"
            :key="vrm.id"
            :cx="center.x"
            :cy="center.y"
            :data-test="vrm.id"
            :r="vrm.radius"
            :stroke-dasharray="vrm.dash"
          />
          <line
            v-for="line in pilSegments"
            :key="line.key"
            :data-test="line.id"
            :stroke-dasharray="line.dash"
            :x1="line.start.x"
            :x2="line.end.x"
            :y1="line.start.y"
            :y2="line.end.y"
          />
        </g>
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
        v-if="statusText"
        data-test="radar-status"
        dominant-baseline="middle"
        fill="white"
        font-size="64"
        font-weight="bold"
        text-anchor="middle"
        :x="center.x"
        :y="center.y"
      >
        {{ statusText }}
      </text>
    </svg>
  </div>
</template>

<script lang="ts" setup>
  import { useMarkerAdjustment } from '@/composables/useMarkerAdjustment';
  import { useMarkerValues } from '@/composables/useMarkerValues';
  import { useRadarPicture } from '@/composables/useRadarPicture';
  import { displayBearing, toPolar } from '@/lib/radar-engine/projection';
  import type { Echo } from '@/lib/radar-engine/echoes';
  import {
    dragPil,
    pilGrabOffset,
    pilHandleAt,
    pilLines,
    type MarkerId,
    type PilId,
  } from '@/lib/radar-engine/markers';
  import type { Vector2D } from '@/lib/radar-engine/types';
  import { useDisplayStore } from '@/stores/display';
  import { useMarkersStore } from '@/stores/markers';
  import { useRadarStore } from '@/stores/radar';

  interface RadarProps {
    size: number
  }

  const props = defineProps<RadarProps>();

  const ECHO_COLOUR = '#fff434';
  const MARKER_COLOUR = 'white';
  const MARKER_DASHES: Record<'1' | '2', string> = { 1: '6 4', 2: '14 6' };
  const PIL_HANDLE_TOLERANCE_PX = 10;
  const EBL_IDS: MarkerId[] = ['ebl1', 'ebl2'];
  const VRM_IDS: MarkerId[] = ['vrm1', 'vrm2'];
  const PIL_IDS: PilId[] = ['pil1', 'pil2'];

  const displayStore = useDisplayStore();
  const markersStore = useMarkersStore();
  const radarStore = useRadarStore();
  const { echoes } = useRadarPicture();
  const markerValues = useMarkerValues();
  const radarSvg = useTemplateRef<SVGSVGElement>('radarSvg');

  const center = computed(() => ({ x: props.size / 2, y: props.size / 2 }));
  const radius = computed(() => props.size * 0.85 / 2);
  const pixelsPerNm = computed(() => radius.value / displayStore.range);
  useMarkerAdjustment(radarSvg, pixelsPerNm);
  const majorDegrees = computed(() => {
    return Array.from({ length: 360 / 10 }, (_, i) => i * 10);
  });

  const heading = computed(() => radarStore.ownShip?.heading ?? 0);
  const statusText = computed(() => {
    if (radarStore.loading) return 'LOADING';
    if (!displayStore.transmitting) return 'STANDBY';
    return null;
  });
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

  function markerDash (id: string): string {
    return MARKER_DASHES[id.endsWith('1') ? 1 : 2];
  }

  function toScreen (point: Vector2D) {
    return {
      x: center.value.x + point.x * pixelsPerNm.value,
      y: center.value.y - point.y * pixelsPerNm.value,
    };
  }

  const eblLines = computed(() => EBL_IDS.flatMap(id => {
    const bearing = markerValues.value[id];
    return bearing === null ? [] : [{ id, dash: markerDash(id), end: pointAt(bearing, radius.value) }];
  }));

  const vrmCircles = computed(() => VRM_IDS.flatMap(id => {
    const range = markerValues.value[id];
    return range === null ? [] : [{ id, dash: markerDash(id), radius: range * pixelsPerNm.value }];
  }));

  const pilSegments = computed(() => PIL_IDS.flatMap(id => {
    const pil = markersStore.pils[id];
    if (!pil) return [];
    const reach = 2 * displayStore.range;
    return pilLines(pil).map(({ foot, direction }, side) => ({
      id,
      key: `${id}-${side}`,
      dash: markerDash(id),
      start: toScreen({ x: foot.x - reach * direction.x, y: foot.y - reach * direction.y }),
      end: toScreen({ x: foot.x + reach * direction.x, y: foot.y + reach * direction.y }),
    }));
  }));

  function onMouseMove (event: MouseEvent) {
    const svgArea = (event.currentTarget as SVGSVGElement).getBoundingClientRect();
    const fromCenter = {
      x: event.clientX - svgArea.left - center.value.x,
      y: center.value.y - (event.clientY - svgArea.top),
    };
    const polar = toPolar(fromCenter, { x: 0, y: 0 });
    const cursor = {
      displayBearing: polar.bearing,
      radiusFraction: polar.range / radius.value,
    };
    displayStore.setCursor(cursor);

    const drag = markersStore.pilDrag;
    const pil = drag && markersStore.pils[drag.id];
    if (drag && pil) {
      markersStore.updatePil(dragPil(pil, drag, cursor, displayStore.range));
    }
  }

  function grabPilAt (cursor: NonNullable<typeof displayStore.cursor>) {
    const tolerance = PIL_HANDLE_TOLERANCE_PX / pixelsPerNm.value;
    for (const id of PIL_IDS) {
      const pil = markersStore.pils[id];
      const handle = pil && pilHandleAt(pil, cursor, displayStore.range, tolerance);
      if (pil && handle) {
        markersStore.grabPil(id, handle, pilGrabOffset(pil, cursor));
        return;
      }
    }
  }

  function onClick () {
    if (!displayStore.transmitting) return;
    if (markersStore.adjusting) {
      markersStore.accept();
      return;
    }

    const cursor = displayStore.cursor;
    if (!cursor) return;
    if (markersStore.pilDrag) {
      markersStore.releasePil();
    } else {
      grabPilAt(cursor);
    }
  }

  watch(() => displayStore.transmitting, transmitting => {
    if (!transmitting) markersStore.cancel();
  });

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

.radar-svg.hide-cursor {
  cursor: none;
}

.radar-svg {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: 100%;
}
</style>
