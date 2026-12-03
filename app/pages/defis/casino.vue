<script setup lang="ts">
definePageMeta({
  alias: ['/casino'],
  layout: false,
})

type EntranceState = 'closed' | 'opening' | 'entered'

const state = ref<EntranceState>('closed')
const isPressing = ref(false)
const pointerX = ref(0)
const pointerY = ref(0)
let openTimer: ReturnType<typeof setTimeout> | null = null

const parallaxStyle = computed(() => ({
  '--px': `${pointerX.value}`,
  '--py': `${pointerY.value}`,
}))

function handlePointerMove(event: MouseEvent) {
  if (state.value !== 'closed') return
  const nx = (event.clientX / window.innerWidth - 0.5) * 2
  const ny = (event.clientY / window.innerHeight - 0.5) * 2
  pointerX.value = Number(nx.toFixed(3))
  pointerY.value = Number(ny.toFixed(3))
}

function openDoors() {
  if (state.value !== 'closed') return
  isPressing.value = false
  pointerX.value = 0
  pointerY.value = 0
  state.value = 'opening'
  openTimer = setTimeout(() => {
    state.value = 'entered'
  }, 1900)
}

function replayEntrance() {
  if (openTimer) {
    clearTimeout(openTimer)
    openTimer = null
  }
  state.value = 'closed'
}

function handleKeydown(event: KeyboardEvent) {
  if (state.value === 'closed' && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    openDoors()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  if (openTimer) clearTimeout(openTimer)
})
</script>

<template>
  <main class="casino-page" :style="parallaxStyle" @mousemove="handlePointerMove">
    <!-- Fond intérieur (visible tout flou à travers les vitres, puis net une fois entré) -->
    <section class="interior-backdrop" :class="{ 'is-entered': state === 'entered' }">
      <div class="ambient-orb orb-gold" />
      <div class="ambient-orb orb-crimson" />
      <div class="ambient-orb orb-emerald" />
      <div class="floor-horizon" />

      <button
        v-if="state === 'entered'"
        type="button"
        class="replay-btn"
        @click="replayEntrance"
      >
        ↻ Rejouer l'entrée
      </button>
    </section>

    <!-- Scène extérieure illustrée + grande double porte vitrée floue 3D -->
    <div
      v-if="state !== 'entered'"
      class="entrance-viewport"
      :class="{
        'is-opening': state === 'opening',
        'is-pressing': isPressing && state === 'closed',
      }"
    >
      <div class="corridor-rig">
        <div class="scene-canvas">
          <!-- Illustration extérieure découpée exactement sur l'ouverture de la porte -->
          <img
            src="/images/casino-exterior.jpg?v=2"
            alt="Entrée extérieure du casino de nuit avec un vigile devant les marches"
            class="exterior-photo"
            draggable="false"
          >

          <!-- Double porte vitrée dépolie interactive alignée au pixel dans l'encadrement -->
          <div
            class="doorway"
            role="button"
            tabindex="0"
            aria-label="Pousser les portes du casino"
            @mousedown="isPressing = true"
            @mouseup="isPressing = false"
            @mouseleave="isPressing = false"
            @click="openDoors"
          >
            <div class="door-surround">
              <div class="doors-container">
                <!-- Battant gauche -->
                <div class="door-leaf door-left">
                  <div class="door-body">
                    <div class="door-rail rail-top" />
                    <div class="door-glass">
                      <div class="glass-reflection" />
                      <div class="glass-frost-grain" />
                      <svg class="push-bar push-bar-left" viewBox="0 0 220 180" aria-hidden="true">
                        <defs>
                          <linearGradient id="brassBarL" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#f7e3a8" />
                            <stop offset="45%" stop-color="#c99b42" />
                            <stop offset="100%" stop-color="#7c591a" />
                          </linearGradient>
                        </defs>
                        <circle cx="192" cy="24" r="6" fill="#2b080e" stroke="url(#brassBarL)" stroke-width="2" />
                        <circle cx="30" cy="144" r="6" fill="#2b080e" stroke="url(#brassBarL)" stroke-width="2" />
                        <path
                          d="M 192 26 L 192 122 Q 192 148 166 148 L 30 148"
                          fill="none"
                          stroke="rgba(0,0,0,0.5)"
                          stroke-width="15"
                          stroke-linecap="round"
                          transform="translate(0, 5)"
                        />
                        <path
                          d="M 192 24 L 192 118 Q 192 144 166 144 L 30 144"
                          fill="none"
                          stroke="url(#brassBarL)"
                          stroke-width="12"
                          stroke-linecap="round"
                        />
                        <path
                          d="M 190 26 L 190 116 Q 190 140 166 140 L 34 140"
                          fill="none"
                          stroke="rgba(255,248,225,0.7)"
                          stroke-width="2.4"
                          stroke-linecap="round"
                        />
                      </svg>
                    </div>
                    <div class="door-rail rail-bottom" />
                  </div>
                  <div class="door-thickness" />
                </div>

                <!-- Battant droit -->
                <div class="door-leaf door-right">
                  <div class="door-body">
                    <div class="door-rail rail-top" />
                    <div class="door-glass">
                      <div class="glass-reflection" />
                      <div class="glass-frost-grain" />
                      <svg class="push-bar push-bar-right" viewBox="0 0 220 180" aria-hidden="true">
                        <defs>
                          <linearGradient id="brassBarR" x1="100%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stop-color="#f7e3a8" />
                            <stop offset="45%" stop-color="#c99b42" />
                            <stop offset="100%" stop-color="#7c591a" />
                          </linearGradient>
                        </defs>
                        <circle cx="28" cy="24" r="6" fill="#2b080e" stroke="url(#brassBarR)" stroke-width="2" />
                        <circle cx="190" cy="144" r="6" fill="#2b080e" stroke="url(#brassBarR)" stroke-width="2" />
                        <path
                          d="M 28 26 L 28 122 Q 28 148 54 148 L 190 148"
                          fill="none"
                          stroke="rgba(0,0,0,0.5)"
                          stroke-width="15"
                          stroke-linecap="round"
                          transform="translate(0, 5)"
                        />
                        <path
                          d="M 28 24 L 28 118 Q 28 144 54 144 L 190 144"
                          fill="none"
                          stroke="url(#brassBarR)"
                          stroke-width="12"
                          stroke-linecap="round"
                        />
                        <path
                          d="M 30 26 L 30 116 Q 30 140 54 140 L 186 140"
                          fill="none"
                          stroke="rgba(255,248,225,0.7)"
                          stroke-width="2.4"
                          stroke-linecap="round"
                        />
                      </svg>
                    </div>
                    <div class="door-rail rail-bottom" />
                  </div>
                  <div class="door-thickness" />
                </div>
              </div>
            </div>

            <div class="push-hint">Pousser pour entrer</div>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.casino-page {
  --px: 0;
  --py: 0;
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #0a070b;
  color: #f4e6c8;
  font-family: 'Georgia', 'Times New Roman', serif;
  user-select: none;
}

/* =========================================================
   FOND DERRIÈRE LA PORTE (transparaît très flou dans le verre)
   ========================================================= */
.interior-backdrop {
  position: absolute;
  inset: -2%;
  background: radial-gradient(ellipse at 50% 48%, #341d14 0%, #150b0e 58%, #070507 100%);
  overflow: hidden;
  transform: translate3d(calc(var(--px) * -6px), calc(var(--py) * -4px), 0);
  transition: transform 0.25s ease-out;
}

.ambient-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(48px);
  pointer-events: none;
  opacity: 0.82;
}

.orb-gold {
  width: 46vw;
  height: 46vw;
  max-width: 600px;
  max-height: 600px;
  top: 18%;
  left: 50%;
  transform: translateX(-50%);
  background: radial-gradient(circle, rgba(255, 200, 96, 0.56), transparent 68%);
}

.orb-crimson {
  width: 34vw;
  height: 34vw;
  max-width: 440px;
  max-height: 440px;
  bottom: 10%;
  left: 26%;
  background: radial-gradient(circle, rgba(186, 36, 54, 0.42), transparent 70%);
}

.orb-emerald {
  width: 30vw;
  height: 30vw;
  max-width: 400px;
  max-height: 400px;
  bottom: 14%;
  right: 24%;
  background: radial-gradient(circle, rgba(32, 124, 92, 0.28), transparent 70%);
}

.floor-horizon {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 22vh;
  background: linear-gradient(to top, rgba(6, 4, 6, 0.9), transparent);
}

.replay-btn {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  z-index: 40;
  padding: 0.65rem 1.15rem;
  border-radius: 999px;
  border: 1px solid rgba(214, 168, 84, 0.45);
  background: rgba(20, 10, 14, 0.82);
  color: #f3dba2;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.85rem;
  letter-spacing: 0.04em;
  cursor: pointer;
  backdrop-filter: blur(8px);
  transition: border-color 0.2s, background 0.2s, transform 0.2s;
}

.replay-btn:hover {
  border-color: #f7e1a0;
  background: rgba(45, 14, 22, 0.92);
  transform: translateY(-1px);
}

/* =========================================================
   SCÈNE EXTÉRIEURE ILLUSTRÉE & AVANCÉE VERS LA PORTE
   ========================================================= */
.entrance-viewport {
  position: absolute;
  inset: 0;
  z-index: 10;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.corridor-rig {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  transform-origin: 50% 59.25%;
  transform: scale(1);
  transition:
    transform 1.75s cubic-bezier(0.32, 0.08, 0.22, 1) 0.22s,
    opacity 0.55s ease 1.32s;
  will-change: transform, opacity;
}

.entrance-viewport.is-opening .corridor-rig {
  transform: scale(5.4);
  opacity: 0;
  pointer-events: none;
}

/* Boîte exacte 1376x768 en cover pour aligner image et porte au pixel près */
.scene-canvas {
  position: relative;
  width: max(100vw, calc(100vh * 1376 / 768));
  height: max(100vh, calc(100vw * 768 / 1376));
  flex-shrink: 0;
}

/* Illustration extérieure avec découpe transparente exacte sur l'ouverture de la porte */
.exterior-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  pointer-events: none;
  clip-path: polygon(
    evenodd,
    0% 0%,
    100% 0%,
    100% 100%,
    0% 100%,
    0% 0%,
    41.21% 37.63%,
    58.72% 37.63%,
    58.72% 80.86%,
    41.21% 80.86%,
    41.21% 37.63%
  );
}

/* =========================================================
   DOUBLE PORTE VITRÉE FLOUE 3D (ALIGNÉE DANS LE CADRE DE L'ILLUSTRATION)
   ========================================================= */
.doorway {
  position: absolute;
  left: 41.21%;
  top: 37.63%;
  width: 17.51%;
  height: 43.23%;
  cursor: pointer;
  outline: none;
  perspective: 950px;
  perspective-origin: 50% 50%;
}

.door-surround {
  width: 100%;
  height: 100%;
  padding: 5px 5px 0;
  background: transparent;
  box-shadow:
    inset 0 0 0 4px #56101b,
    inset 0 0 0 5px rgba(235, 190, 102, 0.32);
  transform-style: preserve-3d;
}

.doors-container {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  gap: 2px;
  transform-style: preserve-3d;
}

.door-leaf {
  position: relative;
  width: calc(50% - 1px);
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 1.2s cubic-bezier(0.22, 0.9, 0.28, 1);
  will-change: transform;
}

.door-left {
  transform-origin: left center;
}

.door-right {
  transform-origin: right center;
}

.doorway:hover .door-left {
  transform: rotateY(5deg);
}

.doorway:hover .door-right {
  transform: rotateY(-5deg);
}

.entrance-viewport.is-pressing .door-left {
  transform: rotateY(12deg);
  transition-duration: 0.16s;
}

.entrance-viewport.is-pressing .door-right {
  transform: rotateY(-12deg);
  transition-duration: 0.16s;
}

.entrance-viewport.is-opening .door-left {
  transform: rotateY(90deg);
  transition: transform 1.15s cubic-bezier(0.18, 0.88, 0.24, 1);
}

.entrance-viewport.is-opening .door-right {
  transform: rotateY(-90deg);
  transition: transform 1.15s cubic-bezier(0.18, 0.88, 0.24, 1);
}

.door-body {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  border: 3px solid #4e0b17;
  box-shadow:
    inset 0 0 0 1px rgba(226, 182, 94, 0.38),
    0 8px 22px rgba(0, 0, 0, 0.45);
}

.door-rail {
  flex-shrink: 0;
  background: linear-gradient(180deg, #5f101f 0%, #3d0812 60%, #27040b 100%);
}

.rail-top {
  height: 11%;
  border-bottom: 1px solid rgba(226, 182, 94, 0.35);
}

.rail-bottom {
  height: 17%;
  border-top: 1px solid rgba(226, 182, 94, 0.35);
}

/* Vitre transparente très floue + reflet dynamique au curseur */
.door-glass {
  position: relative;
  flex: 1;
  background: linear-gradient(
    155deg,
    rgba(255, 244, 228, 0.16) 0%,
    rgba(116, 26, 40, 0.14) 50%,
    rgba(18, 8, 12, 0.24) 100%
  );
  backdrop-filter: blur(22px) saturate(1.25);
  -webkit-backdrop-filter: blur(22px) saturate(1.25);
  overflow: hidden;
  box-shadow:
    inset 0 0 18px rgba(0, 0, 0, 0.38),
    inset 0 1px 0 rgba(255, 240, 210, 0.22);
}

.glass-reflection {
  position: absolute;
  inset: -25%;
  background: linear-gradient(
    118deg,
    transparent 30%,
    rgba(255, 246, 228, 0.16) 46%,
    rgba(255, 246, 228, 0.04) 53%,
    transparent 68%
  );
  pointer-events: none;
  transform: translateX(calc(var(--px) * 14px));
  transition: transform 0.35s ease-out;
}

.glass-frost-grain {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 0);
  background-size: 5px 5px;
  opacity: 0.45;
  pointer-events: none;
}

.push-bar {
  position: absolute;
  top: 54%;
  transform: translateY(-50%);
  width: 78%;
  height: auto;
  overflow: visible;
  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.55));
  transition: filter 0.25s ease;
}

.push-bar-left {
  right: 4px;
}

.push-bar-right {
  left: 4px;
}

.doorway:hover .push-bar {
  filter: drop-shadow(0 3px 12px rgba(240, 194, 96, 0.45));
}

.door-thickness {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 12px;
  background: linear-gradient(to bottom, #3a0710, #641120 45%, #2a040b 100%);
  border-left: 1px solid rgba(226, 182, 94, 0.35);
  border-right: 1px solid rgba(226, 182, 94, 0.35);
  pointer-events: none;
}

.door-left .door-thickness {
  right: 0;
  transform-origin: right center;
  transform: rotateY(90deg);
}

.door-right .door-thickness {
  left: 0;
  transform-origin: left center;
  transform: rotateY(-90deg);
}

.push-hint {
  position: absolute;
  bottom: -34px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 12;
  padding: 0.32rem 0.9rem;
  border-radius: 999px;
  background: rgba(16, 6, 9, 0.78);
  border: 1px solid rgba(224, 178, 88, 0.48);
  color: rgba(250, 232, 192, 0.95);
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.7rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.55);
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.entrance-viewport.is-opening .push-hint {
  opacity: 0;
  transform: translateX(-50%) translateY(6px);
}
</style>
