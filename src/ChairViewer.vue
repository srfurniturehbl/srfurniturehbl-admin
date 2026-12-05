<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Box, Layers3, RotateCcw } from 'lucide-vue-next';
import { imageUrl } from './data.js';
import { makeScene } from './chair.js';

const props = defineProps({ expanded: Boolean, immersive: Boolean });
const emit = defineEmits(['details', 'update:expanded']);
const canvas = ref(null);
const host = ref(null);
const unavailable = ref(false);
const amount = ref(props.expanded ? 100 : 0);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let scene, observer, pointer, frame, visible = true, current = amount.value / 100, spin = -.12, spinGoal = -.12, previous = 0, mounted = false, dirty = true, aspect = 1;
let visibilityObserver;

watch(() => props.expanded, (value) => { amount.value = value ? 100 : 0; });
const explode = () => {
  amount.value = amount.value > 0 ? 0 : 100;
  emit('update:expanded', amount.value > 0);
};
function resize() {
  const width = host.value.clientWidth || 1;
  const height = host.value.clientHeight || 1;
  scene.renderer.setSize(width, height, false);
  aspect = width / height;
  dirty = true;
}
function frameCamera() {
  const extent = props.immersive ? 1.96 : 1.46 + .27 * current;
  const vertical = Math.max(extent, 1.7 / aspect);
  Object.assign(scene.camera, { top: vertical, bottom: -vertical, left: -vertical * aspect, right: vertical * aspect });
  scene.camera.updateProjectionMatrix();
}
function animate(time) {
  frame = requestAnimationFrame(animate);
  if (!visible) return;
  const separationTarget = amount.value / 100;
  const animating = Math.abs(separationTarget - current) > .0002 || Math.abs(spinGoal - spin) > .0002;
  if (!dirty && !animating) return;
  dirty = false;
  const dt = Math.min((time - previous) / 1000 || .016, .08);
  previous = time;
  const step = reduced.matches ? 1 : 1 - Math.exp(-dt * 9);
  current += (separationTarget - current) * step;
  spin += (spinGoal - spin) * step;
  scene.chair.rotation.y = spin;
  for (const { item, offset } of scene.parts) item.position.copy(offset).multiplyScalar(current);
  frameCamera();
  scene.camera.lookAt(0, 1.04 + current * .31, 0);
  scene.renderer.render(scene.scene, scene.camera);
}
function down(event) {
  if (unavailable.value || (event.pointerType === 'mouse' && event.button !== 0)) return;
  pointer = { id: event.pointerId, x: event.clientX, angle: spinGoal };
  event.currentTarget.setPointerCapture(event.pointerId);
}
function drag(event) {
  if (event.pointerId === pointer?.id) spinGoal = pointer.angle + (event.clientX - pointer.x) * .012;
}
function up() { pointer = null; }
function keys(event) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  spinGoal += event.key === 'ArrowRight' ? .26 : -.26;
}
onMounted(() => {
  try {
    scene = makeScene(canvas.value);
    scene.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    resize();
    observer = new ResizeObserver(resize);
    observer.observe(host.value);
    visibilityObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    visibilityObserver.observe(host.value);
    frame = requestAnimationFrame(animate);
    mounted = true;
  } catch {
    unavailable.value = true;
  }
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  observer?.disconnect();
  visibilityObserver?.disconnect();
  if (!mounted) return;
  const materials = new Set();
  scene.scene.traverse((item) => {
    item.geometry?.dispose();
    if (item.material) materials.add(item.material);
  });
  materials.forEach((material) => material.dispose());
  scene.textures.forEach((texture) => texture.dispose());
  scene.renderer.dispose();
  scene.renderer.forceContextLoss();
});
</script>

<template>
  <div class="chair-shell" :class="{ 'is-immersive': immersive }">
    <div class="chair-stage" ref="host" :class="{ 'no-webgl': unavailable }">
      <canvas ref="canvas" aria-label="Oakline 3D model" tabindex="0"
        @pointerdown="down" @pointermove="drag" @pointerup="up" @pointercancel="up" @lostpointercapture="up" @keydown="keys"></canvas>
      <img v-if="unavailable" class="chair-fallback" :src="imageUrl('showroom.webp')" alt="Oak lounge chair in a showroom">
    </div>
    <div v-if="!unavailable" class="chair-controls">
      <button class="model-button" type="button" @click="explode"><component :is="amount ? Box : Layers3" :size="16" />{{ amount ? 'Full view' : 'Parts view' }}</button>
      <label v-if="immersive" class="explode-slider">Spacing <input v-model.number="amount" type="range" min="0" max="100" aria-label="Part separation"></label>
      <button class="model-icon" type="button" aria-label="Reset rotation" title="Reset rotation" @click="spinGoal = -.12"><RotateCcw :size="16" /></button>
      <button v-if="!immersive" class="model-icon" type="button" aria-label="Open furniture studio" title="Open furniture studio" @click="$emit('details')"><Box :size="17" /></button>
    </div>
  </div>
</template>
