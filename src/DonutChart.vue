<script setup>
import { computed, ref } from 'vue';
import { number } from './data.js';
const props = defineProps({ slices: { type: Array, required: true }, caption: { type: String, default: 'Total units' } });
const selected = ref('');
const total = computed(() => props.slices.reduce((sum, part) => sum + part.value, 0));
const legend = computed(() => {
  let offset = 0;
  const span = 2 * Math.PI * 60;
  return props.slices.map((item) => {
    const percent = total.value ? item.value / total.value : 0;
    const piece = { ...item, percent, offset: -offset, length: Math.max(0, span * percent - (percent < 1 ? 3.5 : 0)), span };
    offset += span * percent;
    return piece;
  });
});
const active = computed(() => legend.value.find((item) => item.label === selected.value));
</script>
<template>
  <div class="donut-layout">
    <div class="donut-visual">
      <svg viewBox="0 0 178 161" aria-hidden="true">
        <ellipse cx="89" cy="135" rx="60" ry="9" fill="#342b67" opacity=".10"/>
        <g transform="translate(89 88) scale(1 .88) rotate(-90)">
          <circle r="60" fill="none" stroke="#cdc4ed" stroke-width="23"/>
          <circle v-for="item in legend.filter((part) => part.value)" :key="item.label" r="60" fill="none" :stroke="item.color" stroke-width="23" :stroke-dasharray="item.length + ' ' + item.span" :stroke-dashoffset="item.offset" class="donut-face"/>
        </g>
        <g transform="translate(89 77) scale(1 .88) rotate(-90)">
          <circle r="60" fill="none" stroke="#ede8f9" stroke-width="23"/>
          <circle v-for="item in legend.filter((part) => part.value)" :key="item.label" r="60" fill="none" :stroke="item.color" stroke-width="23" :stroke-dasharray="item.length + ' ' + item.span" :stroke-dashoffset="item.offset" :opacity="!active || selected === item.label ? 1 : .32" @pointerenter="selected = item.label" @pointerleave="selected = ''"/>
        </g>
      </svg>
      <div class="donut-total"><strong>{{ number(active?.value ?? total) }}</strong><span>{{ active?.label ?? caption }}</span></div>
    </div>
    <div class="donut-legend">
      <button v-for="item in legend" :key="item.label" type="button" :aria-pressed="selected === item.label" @focus="selected = item.label" @blur="selected = ''" @pointerenter="selected = item.label" @pointerleave="selected = ''" @click="selected = item.label">
        <i :style="{ background: item.color }"></i><span>{{ item.label }}</span><strong>{{ Math.round(item.percent * 100) }}%</strong>
      </button>
    </div>
  </div>
</template>
