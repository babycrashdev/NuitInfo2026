<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

interface StoryBeat {
  text: string
  effect: 'awaken' | 'dome' | 'madness' | 'drone' | 'rift' | 'rush'
  cueTime: number
}

const sentences: StoryBeat[] = [
  {
    text: "Vous ouvrez les yeux. Vingt ans ont passé. Vous êtes en 2048.",
    effect: 'awaken',
    cueTime: 0.5
  },
  {
    text: "Ce que vous découvrez dehors dépasse l'imaginable : des milliardaires qui parient des vies humaines, un air devenu payant, des foules lobotomisées.",
    effect: 'dome',
    cueTime: 4.2
  },
  {
    text: "Vous voyez des choses si inhumaines qu'elles vous brisent l'esprit.",
    effect: 'madness',
    cueTime: 8.2
  },
  {
    text: "Votre raison cède. Vous perdez pied, submergé par la terreur de ce monde.",
    effect: 'drone',
    cueTime: 12.2
  },
  {
    text: "Soudain, le saut temporel s'effondre et vous arrache à 2048.",
    effect: 'rift',
    cueTime: 16.2
  },
  {
    text: "De retour en 2026, le souffle court et vos notes en main, vous courez prévenir tout le monde avant qu'il ne soit trop tard...",
    effect: 'rush',
    cueTime: 19.7
  }
]

const videoRef = ref<HTMLVideoElement | null>(null)
const visibleCount = ref(0)
const isFadingOut = ref(false)
const isMuted = ref(false)
const fallbackStarted = ref(false)
let timers: ReturnType<typeof setTimeout>[] = []
let volumeFadeInterval: ReturnType<typeof setInterval> | null = null

const clearTimers = () => {
  timers.forEach((t) => clearTimeout(t))
  timers = []
}

const clearVolumeFade = () => {
  if (volumeFadeInterval) {
    clearInterval(volumeFadeInterval)
    volumeFadeInterval = null
  }
}

const fadeAudioOut = (durationMs: number) => {
  const video = videoRef.value
  if (!video || video.muted || video.volume <= 0) return

  clearVolumeFade()
  const initialVolume = video.volume
  const steps = 18
  const stepMs = Math.max(16, Math.floor(durationMs / steps))
  let currentStep = 0

  volumeFadeInterval = setInterval(() => {
    currentStep += 1
    const ratio = Math.max(0, 1 - currentStep / steps)
    video.volume = initialVolume * ratio
    if (currentStep >= steps) {
      clearVolumeFade()
      video.pause()
    }
  }, stepMs)
}

const goToJournal = () => {
  if (isFadingOut.value) return
  isFadingOut.value = true
  fadeAudioOut(900)
  const navTimer = setTimeout(() => {
    navigateTo('/journal')
  }, 950)
  timers.push(navTimer)
}

const handleTimeUpdate = () => {
  const video = videoRef.value
  if (!video) return

  const currentTime = video.currentTime
  let nextCount = visibleCount.value

  for (let i = nextCount; i < sentences.length; i++) {
    const beat = sentences[i]
    if (beat && currentTime >= beat.cueTime) {
      nextCount = i + 1
    }
  }

  if (nextCount > visibleCount.value) {
    visibleCount.value = nextCount
  }
}

const startFallbackTimers = () => {
  if (fallbackStarted.value) return
  fallbackStarted.value = true
  clearTimers()

  sentences.forEach((beat, index) => {
    const t = setTimeout(() => {
      if (visibleCount.value < index + 1) {
        visibleCount.value = index + 1
      }
    }, Math.round(beat.cueTime * 1000))
    timers.push(t)
  })

  const endTimer = setTimeout(() => {
    goToJournal()
  }, 24500)
  timers.push(endTimer)
}

const toggleSound = async () => {
  const video = videoRef.value
  if (!video) return

  const nextMuted = !isMuted.value
  video.muted = nextMuted
  isMuted.value = nextMuted

  if (!nextMuted) {
    video.volume = 0.85
    if (video.paused) {
      try {
        await video.play()
      } catch {
        // Ignore if browser rejects playback
      }
    }
  }
}

onMounted(async () => {
  const video = videoRef.value
  if (!video) {
    startFallbackTimers()
    return
  }

  try {
    video.muted = false
    video.volume = 0.85
    await video.play()
    isMuted.value = false
  } catch {
    try {
      video.muted = true
      isMuted.value = true
      await video.play()
    } catch {
      startFallbackTimers()
    }
  }
})

onUnmounted(() => {
  clearTimers()
  clearVolumeFade()
  if (videoRef.value) {
    videoRef.value.pause()
  }
})
</script>

<template>
  <div
    class="story-screen"
    :class="{ 'fade-out': isFadingOut }"
    @click="goToJournal"
  >
    <video
      ref="videoRef"
      src="/videos/histoire-intro.mp4"
      playsinline
      preload="auto"
      class="story-video"
      @timeupdate="handleTimeUpdate"
      @ended="goToJournal"
      @error="startFallbackTimers"
    />

    <div class="story-scrim" aria-hidden="true"></div>

    <button
      type="button"
      class="sound-toggle"
      :class="{ 'is-muted': isMuted }"
      :aria-label="isMuted ? 'Activer le son' : 'Couper le son'"
      @click.stop="toggleSound"
    >
      <svg
        v-if="!isMuted"
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      </svg>
      <svg
        v-else
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <line x1="22" y1="9" x2="16" y2="15" />
        <line x1="16" y1="9" x2="22" y2="15" />
      </svg>
      <span>{{ isMuted ? 'Activer le son' : 'Son' }}</span>
    </button>

    <div class="story-container">
      <p
        v-for="(line, index) in sentences"
        :key="index"
        class="story-line"
        :class="[
          `effect-${line.effect}`,
          {
            'is-visible': index < visibleCount,
            'is-current': index === visibleCount - 1
          }
        ]"
      >
        {{ line.text }}
      </p>
    </div>

    <span class="skip-hint" aria-hidden="true">Cliquer pour passer →</span>
  </div>
</template>

<style>
html,
body {
  overflow: hidden;
  height: 100%;
  margin: 0;
  padding: 0;
  background-color: #000000;
}
</style>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500&display=swap');

.story-screen {
  position: fixed;
  inset: 0;
  z-index: 9999;
  overflow: hidden;
  background-color: #000000;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  font-family: 'Inter', sans-serif;
  cursor: pointer;
  transition: opacity 0.95s ease;
}

.story-screen.fade-out {
  opacity: 0;
}

.story-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 0;
  pointer-events: none;
}

.story-scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: radial-gradient(
    circle at 50% 50%,
    rgba(0, 0, 0, 0.42) 0%,
    rgba(0, 0, 0, 0.62) 55%,
    rgba(0, 0, 0, 0.78) 100%
  );
}

.sound-toggle {
  position: fixed;
  top: 1.4rem;
  right: 1.5rem;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.48rem 0.85rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(8px);
  color: rgba(255, 255, 255, 0.78);
  font-family: inherit;
  font-size: 0.78rem;
  font-weight: 400;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: border-color 0.25s ease, color 0.25s ease, background-color 0.25s ease;
}

.sound-toggle:hover {
  border-color: rgba(255, 255, 255, 0.36);
  color: #ffffff;
  background: rgba(0, 0, 0, 0.65);
}

.sound-toggle.is-muted {
  border-color: rgba(255, 255, 255, 0.35);
  color: #ffffff;
  animation: soundPulse 2.4s ease-in-out infinite;
}

@keyframes soundPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.18); }
  50% { box-shadow: 0 0 0 6px rgba(255, 255, 255, 0); }
}

.skip-hint {
  position: fixed;
  bottom: 1.4rem;
  right: 1.6rem;
  z-index: 3;
  font-size: 0.75rem;
  font-weight: 400;
  letter-spacing: 0.04em;
  color: rgba(255, 255, 255, 0.38);
  pointer-events: none;
}

.story-container {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 640px;
  display: flex;
  flex-direction: column;
  gap: 1.45rem;
}

.story-line {
  margin: 0;
  font-size: clamp(1.05rem, 2.1vw, 1.28rem);
  font-weight: 300;
  line-height: 1.65;
  text-align: justify;
  text-align-last: left;
  color: rgba(255, 255, 255, 0.48);
  text-shadow: 0 2px 18px rgba(0, 0, 0, 0.85);
  opacity: 0;
  transition:
    opacity 1s ease,
    color 0.8s ease,
    filter 0.8s ease,
    letter-spacing 0.8s ease;
}

.story-line.is-visible {
  opacity: 1;
}

.story-line.is-current {
  color: #ffffff;
}

/* 1. Réveil : mise au point progressive (flou -> net) */
.effect-awaken {
  filter: blur(8px);
  transform: scale(0.98);
}
.effect-awaken.is-visible {
  filter: blur(0);
  transform: scale(1);
  transition: opacity 1.3s ease, filter 1.4s ease, transform 1.4s ease, color 0.8s ease;
}

/* 2. Découverte : élévation lente et oppressante */
.effect-dome {
  transform: translateY(18px);
}
.effect-dome.is-visible {
  transform: translateY(0);
  transition: opacity 1.1s ease, transform 1.2s cubic-bezier(0.22, 1, 0.36, 1), color 0.8s ease;
}

/* 3. L'esprit qui se brise : tremblement et dédoublement */
.effect-madness.is-current {
  animation: mindFracture 0.32s infinite alternate;
  text-shadow: 2px 0 rgba(255, 255, 255, 0.28), -2px 0 rgba(255, 255, 255, 0.16);
}

@keyframes mindFracture {
  0% { transform: translate(0, 0) skewX(0deg); }
  25% { transform: translate(-1.8px, 0.6px) skewX(-1.4deg); }
  50% { transform: translate(1.8px, -0.6px) skewX(1.2deg); }
  75% { transform: translate(-1.2px, -0.5px) skewX(-0.6deg); }
  100% { transform: translate(1.2px, 0.5px) skewX(0.9deg); }
}

/* 4. Perte de raison : espacement figé et froid */
.effect-drone.is-current {
  letter-spacing: 0.03em;
}

/* 5. Déchirure temporelle : étirement horizontal puis compression */
.effect-rift {
  letter-spacing: 0.25em;
  filter: blur(4px);
}
.effect-rift.is-visible {
  letter-spacing: 0;
  filter: blur(0);
  transition: opacity 0.7s ease, letter-spacing 0.9s cubic-bezier(0.16, 1, 0.3, 1), filter 0.8s ease, color 0.8s ease;
}

/* 6. Fuite en 2026 : arrivée urgente vers l'avant */
.effect-rush {
  transform: translateX(-22px) skewX(-6deg);
}
.effect-rush.is-visible {
  transform: translateX(0) skewX(0deg);
  transition: opacity 0.85s ease, transform 0.85s cubic-bezier(0.16, 1, 0.3, 1), color 0.8s ease;
}
</style>