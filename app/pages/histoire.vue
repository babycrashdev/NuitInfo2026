<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

interface StoryBeat {
  text: string
  effect: 'awaken' | 'dome' | 'madness' | 'drone' | 'rift' | 'rush'
  cueTime: number
}

const sentences: StoryBeat[] = [
  {
    text: "Vous ouvrez les yeux. Vingt ans ont passé. Vous êtes en 2048.",
    effect: 'awaken',
    cueTime: 1.3
  },
  {
    text: "Ce que vous découvrez dehors dépasse l'imaginable : des milliardaires qui parient des vies humaines, un air devenu payant, des foules lobotomisées.",
    effect: 'dome',
    cueTime: 9.002
  },
  {
    text: "Vous voyez des choses si inhumaines qu'elles vous brisent l'esprit.",
    effect: 'madness',
    cueTime: 18.602
  },
  {
    text: "Votre raison cède. Vous perdez pied, submergé par la terreur de ce monde.",
    effect: 'drone',
    cueTime: 23.378
  },
  {
    text: "Soudain, le saut temporel s'effondre et vous arrache à 2048.",
    effect: 'rift',
    cueTime: 30.31
  },
  {
    text: "De retour en 2026, le souffle court et vos notes en main, vous courez prévenir tout le monde avant qu'il ne soit trop tard...",
    effect: 'rush',
    cueTime: 35.732
  }
]

const sceneBlinks = [17.97, 22.75, 29.73, 35.13]
const riftFlashTime = 35.23

const videoRef = ref<HTMLVideoElement | null>(null)
const visibleCount = ref(0)
const isFadingOut = ref(false)
const isMuted = ref(false)
const fallbackStarted = ref(false)
const isWaking = ref(true)
const hasWoken = ref(false)
const isBlinking = ref(false)
const isRiftFlash = ref(false)

const currentEffect = computed(() => {
  if (visibleCount.value <= 0) return 'awaken'
  return sentences[visibleCount.value - 1]?.effect ?? 'awaken'
})

const isTunnelVision = computed(() => {
  return currentEffect.value === 'madness' || currentEffect.value === 'drone'
})

const triggeredBlinks = new Set<number>()
let wakeBlinkTriggered = false
let riftFlashTriggered = false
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

const triggerBlink = (shutDurationMs = 210) => {
  isBlinking.value = true
  const t = setTimeout(() => {
    isBlinking.value = false
  }, shutDurationMs)
  timers.push(t)
}

const triggerRiftFlash = () => {
  isRiftFlash.value = true
  const t = setTimeout(() => {
    isRiftFlash.value = false
  }, 450)
  timers.push(t)
}

const startWakeSequence = () => {
  if (!isWaking.value) return
  const openTimer = setTimeout(() => {
    isWaking.value = false
    const wokenTimer = setTimeout(() => {
      hasWoken.value = true
    }, 1550)
    timers.push(wokenTimer)
  }, 180)
  timers.push(openTimer)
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

  if (isWaking.value && currentTime >= 0.08) {
    isWaking.value = false
    const wokenTimer = setTimeout(() => {
      hasWoken.value = true
    }, 1550)
    timers.push(wokenTimer)
  }

  if (hasWoken.value && !wakeBlinkTriggered && currentTime >= 1.05 && currentTime < 2.2) {
    wakeBlinkTriggered = true
    triggerBlink(140)
  }

  for (let i = 0; i < sceneBlinks.length; i++) {
    const blinkAt = sceneBlinks[i]
    if (blinkAt !== undefined && !triggeredBlinks.has(i) && currentTime >= blinkAt) {
      triggeredBlinks.add(i)
      triggerBlink(220)
    }
  }

  if (!riftFlashTriggered && currentTime >= riftFlashTime) {
    riftFlashTriggered = true
    triggerRiftFlash()
  }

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
  startWakeSequence()

  sceneBlinks.forEach((blinkAt) => {
    const t = setTimeout(() => {
      triggerBlink(220)
    }, Math.round(blinkAt * 1000))
    timers.push(t)
  })

  const flashTimer = setTimeout(() => {
    triggerRiftFlash()
  }, Math.round(riftFlashTime * 1000))
  timers.push(flashTimer)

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
  }, 44800)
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
  startWakeSequence()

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
    :class="{
      'fade-out': isFadingOut,
      'is-waking': isWaking,
      'has-woken': hasWoken,
      'is-blinking': isBlinking,
      'is-tunnel-vision': isTunnelVision,
      'is-rift-flash': isRiftFlash
    }"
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

    <div class="peripheral-blur" aria-hidden="true"></div>
    <div class="story-scrim" aria-hidden="true"></div>
    <div class="rift-flash" aria-hidden="true"></div>

    <div class="eyelids" aria-hidden="true">
      <div class="eyelid eyelid-top"></div>
      <div class="eyelid eyelid-bottom"></div>
    </div>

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
  filter: blur(0px) brightness(1);
  transform: scale(1);
  transition: filter 1.8s ease, transform 2.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.story-screen.is-waking .story-video {
  filter: blur(18px) brightness(0.38);
  transform: scale(1.06);
}

.peripheral-blur {
  position: absolute;
  inset: -16%;
  z-index: 1;
  pointer-events: none;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  -webkit-mask-image: radial-gradient(
    ellipse 66% 62% at 50% 50%,
    transparent 38%,
    rgba(0, 0, 0, 0.48) 66%,
    #000000 94%
  );
  mask-image: radial-gradient(
    ellipse 66% 62% at 50% 50%,
    transparent 38%,
    rgba(0, 0, 0, 0.48) 66%,
    #000000 94%
  );
  transform: scale(1);
  opacity: 0.92;
  transition: transform 1.2s ease, opacity 1s ease;
}

.story-screen.is-tunnel-vision .peripheral-blur {
  transform: scale(0.84);
  opacity: 1;
}

.story-scrim {
  position: absolute;
  inset: -16%;
  z-index: 2;
  pointer-events: none;
  background: radial-gradient(
    ellipse 74% 68% at 50% 50%,
    rgba(0, 0, 0, 0.28) 0%,
    rgba(0, 0, 0, 0.62) 56%,
    rgba(0, 0, 0, 0.94) 88%,
    #000000 100%
  );
  transition: opacity 0.9s ease, transform 1.2s ease;
}

.story-screen.is-tunnel-vision .story-scrim {
  transform: scale(0.86);
}

.rift-flash {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  opacity: 0;
  background: radial-gradient(
    circle at 50% 50%,
    rgba(220, 240, 255, 0.85) 0%,
    rgba(130, 195, 255, 0.45) 45%,
    rgba(0, 0, 0, 0) 80%
  );
  transition: opacity 0.14s ease-out;
}

.story-screen.is-rift-flash .rift-flash {
  opacity: 1;
}

.eyelids {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
  overflow: hidden;
}

.eyelid {
  position: absolute;
  left: -6%;
  width: 112%;
  height: 58%;
  will-change: transform;
  transition: transform 1.5s cubic-bezier(0.22, 1, 0.36, 1);
}

.eyelid-top {
  top: 0;
  transform: translateY(-106%);
  background: linear-gradient(
    to bottom,
    #000000 0%,
    #000000 72%,
    rgba(0, 0, 0, 0.88) 88%,
    rgba(0, 0, 0, 0) 100%
  );
  border-bottom-left-radius: 50% 24%;
  border-bottom-right-radius: 50% 24%;
}

.eyelid-bottom {
  bottom: 0;
  transform: translateY(106%);
  background: linear-gradient(
    to top,
    #000000 0%,
    #000000 72%,
    rgba(0, 0, 0, 0.88) 88%,
    rgba(0, 0, 0, 0) 100%
  );
  border-top-left-radius: 50% 24%;
  border-top-right-radius: 50% 24%;
}

.story-screen.is-waking .eyelid-top,
.story-screen.is-waking .eyelid-bottom {
  transform: translateY(0);
}

.story-screen.has-woken .eyelid {
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

.story-screen.is-blinking .eyelid {
  transition: transform 0.16s cubic-bezier(0.4, 0, 0.2, 1);
}

.story-screen.is-blinking .eyelid-top,
.story-screen.is-blinking .eyelid-bottom {
  transform: translateY(0);
}

.sound-toggle {
  position: fixed;
  top: 1.4rem;
  right: 1.5rem;
  z-index: 6;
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
  z-index: 6;
  font-size: 0.75rem;
  font-weight: 400;
  letter-spacing: 0.04em;
  color: rgba(255, 255, 255, 0.38);
  pointer-events: none;
}

.story-container {
  position: relative;
  z-index: 5;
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