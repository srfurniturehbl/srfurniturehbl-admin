<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { compactMoney, money } from './data.js';
const props = defineProps({ values: { type: Array, required: true }, id: { type: String, required: true } });
const selected = ref(-1);
const chartHost = ref(null);
const width = ref(630);
let observer;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    width.value = Math.max(315, Math.min(630, Math.round(entry.contentRect.width)));
  });
  observer.observe(chartHost.value);
});
onBeforeUnmount(() => observer?.disconnect());
const chart = computed(() => {
  const min = Math.min(0, ...props.values.map((p) => p.value));
  const max = Math.max(1, ...props.values.map((p) => p.value));
  const rough = (max - min) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.ceil(rough / magnitude) * magnitude;
  const low = Math.floor(min / step) * step;
  const high = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: (high - low) / step + 1 }, (_, i) => low + i * step);
  const toY = (n) => 177 - (n - low) / (high - low) * 151;
  const points = props.values.map((p, i) => ({ ...p, x: 68 + i * ((width.value - 105) / Math.max(1, props.values.length - 1)), y: toY(p.value) }));
  const path = points.map((p, i) => {
    if (!i) return 'M ' + p.x + ' ' + p.y;
    const prev = points[i - 1];
    const mid = (p.x + prev.x) / 2;
    return 'C ' + mid + ' ' + prev.y + ' ' + mid + ' ' + p.y + ' ' + p.x + ' ' + p.y;
  }).join(' ');
  return { points, path, ticks: ticks.map((value) => ({ value, y: toY(value) })), area: path + ' L ' + points.at(-1).x + ' 177 L ' + points[0].x + ' 177 Z' };
});
const active = computed(() => chart.value.points[selected.value < 0 ? props.values.length - 1 : selected.value]);
</script>
<template>
  <div ref="chartHost" class="trend">
    <svg :viewBox="`0 0 ${width} 218`" role="group" aria-label="Monthly net revenue line chart">
      <defs>
        <linearGradient :id="'wash-' + id" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop class="chart-gradient-start" stop-opacity=".48"/><stop offset="1" class="chart-gradient-end" stop-opacity=".12"/></linearGradient>
      </defs>
      <g v-for="tick in chart.ticks" :key="tick.value">
        <line x1="63" :x2="width - 24" :y1="tick.y" :y2="tick.y" class="chart-grid"/>
        <text x="51" :y="tick.y + 4" text-anchor="end" class="axis">{{ compactMoney(tick.value) }}</text>
      </g>
      <path :d="chart.area" :fill="'url(#wash-' + id + ')'"/>
      <path :d="chart.path" fill="none" class="chart-shadow" stroke-width="6" opacity=".27" transform="translate(0 4)"/>
      <path :d="chart.path" fill="none" class="chart-stroke" stroke-width="3" stroke-linecap="round"/>
      <line :x1="active.x" :x2="active.x" :y1="active.y + 8" y2="177" class="chart-guide" stroke-dasharray="4 5"/>
      <g v-for="(point, i) in chart.points" :key="point.label">
        <text :x="point.x" y="203" text-anchor="middle" class="axis">{{ point.label }}</text>
        <circle :cx="point.x" :cy="point.y" :r="i === (selected < 0 ? values.length - 1 : selected) ? 6 : 3" class="chart-dot" stroke-width="2"/>
        <circle :cx="point.x" :cy="point.y" r="13" fill="transparent" tabindex="0" role="button" :aria-label="point.label + ', ' + money(point.value)" @pointerenter="selected = i" @pointerleave="selected = -1" @focus="selected = i" @blur="selected = -1" @click="selected = i" @keydown.enter="selected = i"/>
      </g>
    </svg>
    <div class="chart-float" aria-live="polite"><span>{{ active.label }}</span><strong>{{ compactMoney(active.value) }}</strong></div>
  </div>
</template>
