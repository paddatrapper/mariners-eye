<template>
  <g data-test="bearing-scale">
    <path
      :d="ticksPath"
      stroke="lightgray"
      stroke-width="2"
      :transform="`rotate(${props.rotation} ${props.centerX} ${props.centerY})`"
    />
    <text
      v-for="label in labels"
      :key="label.degree"
      dominant-baseline="middle"
      fill="lightgray"
      stroke-width="2"
      text-anchor="middle"
      :x="label.x"
      :y="label.y"
    >
      {{ label.degree }}
    </text>
  </g>
</template>

<script lang="ts" setup>
  interface BearingScaleProps {
    centerX: number
    centerY: number
    radius: number
    rotation: number
  }

  const props = defineProps<BearingScaleProps>();

  const MAJOR_TICK_LENGTH = 10;
  const MINOR_TICK_LENGTH = 5;
  const LABEL_X_OFFSET = 28;
  const LABEL_Y_OFFSET = 20;
  const MAJOR_DEGREES = Array.from({ length: 36 }, (_, i) => i * 10);

  function pointAt (bearing: number, distance: number) {
    const bearingRad = bearing * (Math.PI / 180);
    return {
      x: props.centerX + distance * Math.sin(bearingRad),
      y: props.centerY - distance * Math.cos(bearingRad),
    };
  }

  const ticksPath = computed(() => Array.from({ length: 360 }, (_, degree) => {
    const length = degree % 10 === 0 ? MAJOR_TICK_LENGTH : MINOR_TICK_LENGTH;
    const inner = pointAt(degree, props.radius);
    const outer = pointAt(degree, props.radius + length);
    return `M${inner.x.toFixed(2)} ${inner.y.toFixed(2)}L${outer.x.toFixed(2)} ${outer.y.toFixed(2)}`;
  }).join(''));

  const labels = computed(() => MAJOR_DEGREES.map(degree => {
    const bearing = degree + props.rotation;
    return {
      degree,
      x: pointAt(bearing, props.radius + LABEL_X_OFFSET).x,
      y: pointAt(bearing, props.radius + LABEL_Y_OFFSET).y,
    };
  }));
</script>
