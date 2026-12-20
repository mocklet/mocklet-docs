<script setup lang="ts">
// A silent demo video with a poster and a download link for browsers that cannot play it.
defineProps<{ src: string; poster: string; label: string; download: string }>()
</script>

<template>
  <video class="demo-video" controls muted playsinline preload="metadata" :poster="poster" :aria-label="label">
    <source :src="src" type="video/mp4" />
    <a :href="src">{{ download }}</a>
  </video>
</template>

<style scoped>
.demo-video {
  display: block;
  width: 100%;
  margin: 16px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}
</style>
