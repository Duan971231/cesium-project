<script setup lang="ts">
const docsUrl = import.meta.env.VITE_DOCS_URL?.trim() || `${import.meta.env.BASE_URL}docs-content/`
</script>

<template>
  <main>
    <iframe :src="docsUrl" title="山海集文档"></iframe>
  </main>
</template>

<style scoped>
iframe {
  display: block;
  width: 100%;
  height: 100dvh;
  border: 0;
}
</style>
