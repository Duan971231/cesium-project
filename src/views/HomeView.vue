<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { RouterLink } from 'vue-router'

import { scheduleGlobePreload } from '@/router/globe'

let cancelPreload: (() => void) | undefined
onMounted(() => {
  cancelPreload = scheduleGlobePreload()
})
onUnmounted(() => cancelPreload?.())

const docsBase = (
  import.meta.env.VITE_DOCS_URL?.trim() || `${import.meta.env.BASE_URL}docs-content/`
).replace(/\/$/, '')
</script>

<template>
  <main class="welcome">
    <header class="brand">
      <img src="/shanhai-logo.png" alt="" width="44" height="44" />
      <span>山海集</span>
    </header>
    <section class="cover" aria-labelledby="welcome-title">
      <div class="hero-art" aria-hidden="true">
        <span class="orbit-back"></span>
        <img class="hero-shadow" src="/k1.png" alt="" width="902" height="1406" />
        <img src="/K2.png" alt="" width="902" height="1406" fetchpriority="high" />
      </div>
      <div class="cover-copy">
        <div class="cover-heading">
          <h1 id="welcome-title">山海<span>集</span></h1>
          <p>用 Cesium 构建三维地球，从第一张底图到全球风场。</p>
        </div>
        <div class="actions">
          <a
            class="enter-button"
            :href="`${docsBase}/guide/intro.html`"
            target="_blank"
            rel="noopener"
          >
            学习文档 <span aria-hidden="true">→</span>
          </a>
          <a
            class="docs-link"
            :href="`${docsBase}/api/reference.html`"
            target="_blank"
            rel="noopener"
          >
            API 速查
          </a>
          <a class="docs-link" :href="`${docsBase}/cases.html`" target="_blank" rel="noopener">
            案例中心
          </a>
          <RouterLink class="docs-link" :to="{ name: 'globe' }">地图工作台</RouterLink>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.welcome {
  user-select: none;
  display: grid;
  grid-template-rows: auto 1fr;
  min-height: 100svh;
  overflow: clip;
  padding: clamp(18px, 3vw, 40px) clamp(20px, 6vw, 100px);
  background: radial-gradient(ellipse at 28% 44%, #423556 0%, #22273f 35%, #101929 70%);
}
.cover {
  width: min(100%, 1500px);
  margin-inline: auto;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  column-gap: clamp(24px, 4vw, 72px);
  align-items: center;
}
.cover-copy {
  grid-area: 1 / 2;
  position: relative;
  z-index: 1;
  padding-block: 30px;
}
.hero-art {
  position: relative;
  isolation: isolate;
  grid-area: 1 / 1;
  height: clamp(320px, 83svh, 940px);
}
.hero-art::before,
.hero-art::after,
.orbit-back {
  content: '';
  position: absolute;
  left: 50%;
  top: 51%;
  width: 90%;
  aspect-ratio: 1;
  border-radius: 50%;
  transform: translate(-50%, -50%);
}
.hero-art::before {
  background: linear-gradient(148deg, #bc9cb7, #73688c 43%, #3e405e 76%);
  box-shadow:
    inset 1px 1px 1px #f5d1e9a8,
    0 0 84px #c499d214;
}
.hero-art::after,
.orbit-back {
  width: 117%;
  aspect-ratio: 3.4;
  border: 1px solid #236b73;
  box-shadow: 0 0 0 1px #a2e6de;
  transform: translate(-50%, -50%) rotate(-27deg);
}
.orbit-back {
  z-index: -1;
  clip-path: inset(-2px -2px 50%);
}
.hero-art::after {
  z-index: 2;
  clip-path: inset(50% -2px -2px);
}
.hero-art img {
  position: absolute;
  z-index: 1;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
}
.hero-shadow {
  translate: 2.6% 1.8%;
  opacity: 0.32;
}
.cover-heading {
  width: max-content;
  max-width: 100%;
}
h1 {
  margin: 0;
  color: #fff9fc;
  font-size: clamp(2.5rem, 6.4vw, 6.5rem);
  white-space: nowrap;
  line-height: 1.06;
  letter-spacing: -0.045em;
}
h1 span {
  color: #debed8;
}
.cover-heading p {
  max-width: 24em;
  margin: 24px 0 0;
  line-height: 1.85;
  color: #c4c9da;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 30px;
}
.actions > * {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-height: 46px;
  padding: 0 20px;
  border-radius: 8px;
  font-size: 0.95rem;
}
.enter-button {
  background: #f0deec;
  color: #302537;
  font-weight: 650;
  text-decoration: none;
}
.enter-button:hover {
  background: #fff3fb;
}
.docs-link {
  border: 1px solid #51586d;
  background: #1c2436;
  color: #e0e5f0;
  text-decoration: none;
}
.docs-link:hover {
  background: #29354b;
}
@media (prefers-reduced-motion: no-preference) {
  .hero-art {
    animation: art-enter 700ms ease-out;
  }
  .hero-art img {
    animation: hover-art 6s ease-in-out infinite;
  }
  .hero-art .hero-shadow {
    animation-delay: -0.7s;
  }
  .cover-copy {
    animation: reveal 550ms ease-out both;
  }
}
@keyframes art-enter {
  from {
    opacity: 0;
    transform: translateX(-24px);
  }
}
@keyframes hover-art {
  50% {
    transform: translateY(-9px);
  }
}
@keyframes reveal {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@media (max-width: 680px) {
  .cover {
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
  }
  .hero-art {
    grid-area: 1 / 1;
    width: min(100%, 460px, 63svh);
    height: clamp(220px, 49svh, 500px);
    justify-self: center;
  }
  .cover-copy {
    grid-area: 2 / 1;
    padding-block: 0 16px;
    text-align: center;
  }
  h1 {
    font-size: clamp(2rem, 8vw, 3rem);
  }
  .cover-heading {
    margin-inline: auto;
  }
  .cover-heading p {
    margin-top: 12px;
  }
  .actions {
    justify-content: center;
    margin-top: 20px;
  }
}
</style>
