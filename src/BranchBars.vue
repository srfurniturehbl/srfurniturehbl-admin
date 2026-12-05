<script setup>
import { computed } from 'vue';
import { compactMoney, money } from './data.js';
const props = defineProps({ values: { type: Array, required: true } });
const maximum = computed(() => Math.max(1, ...props.values.map((v) => Math.abs(v.value))));
</script>

<template>
  <div class="branch-bars" aria-label="Revenue by store">
    <div v-for="item in values" :key="item.id" class="bar-col" :title="item.label + ' · ' + money(item.value)">
      <strong>{{ compactMoney(item.value) }}</strong>
      <div class="bar-track"><div class="prism" :class="{ negative: item.value < 0 }" :style="{ '--fill': Math.abs(item.value) / maximum * 100 + '%', '--prism': item.color }"></div></div>
      <span>{{ item.label }}</span>
    </div>
  </div>
</template>
