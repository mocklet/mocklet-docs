<script setup lang="ts">
// A silent demo video with a poster and a download link below it.
defineProps<{ src: string; poster: string; label: string; download: string }>()
</script>

<template>
  <video class="demo-video" controls muted playsinline preload="metadata" :poster="poster" :aria-label="label">
    <source :src="src" type="video/mp4" />
  </video>
  <p class="demo-video-download"><a :href="src" download>{{ download }}</a></p>
</template>

<style scoped>
.demo-video {
  display: block;
  width: 100%;
  margin: 16px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}
.demo-video-download {
  margin-top: 4px;
  font-size: 14px;
}
</style>
