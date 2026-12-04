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
    cueTime: 9.074
  },
  {
    text: "Vous voyez des choses si inhumaines qu'elles vous brisent l'esprit.",
    effect: 'madness',
    cueTime: 18.77
  },
  {
    text: "Votre raison cède. Vous perdez pied, submergé par la terreur de ce monde.",
    effect: 'drone',
    cueTime: 23.57
  },
  {
    text: "Soudain, le saut temporel s'effondre et vous arrache à 2048.",
    effect: 'rift',
    cueTime: 30.646
  },
  {
    text: "De retour en 2026, le souffle court et vos notes en main, vous courez prévenir tout le monde avant qu'il ne soit trop tard...",
    effect: 'rush',
    cueTime: 36.164
  }
]

const sceneBlinks = [18.14, 22.94, 30.066, 35.564]
const sceneCutTimes = [18.32, 23.12, 30.246, 35.714]
const riftFlashTime = 35.664

const videoRef = ref<HTMLVideoElement | null>(null)
const visibleCount = ref(0)
const sceneIndex = ref(0)
const isFadingOut = ref(false)
const isMuted = ref(false)
const fallbackStarted = ref(false)
const isWaking = ref(true)
const hasWoken = ref(false)
const isBlinking = ref(false)
const isRiftFlash = ref(false)

const currentBeat = computed(() => {
  if (visibleCount.value <= 0) return null
  return sentences[visibleCount.value - 1] ?? null
})

const currentEffect = computed(() => currentBeat.value?.effect ?? 'awaken')

const isTunnelVision = computed(() => {
  return currentEffect.value === 'madness' || currentEffect.value === 'drone'
})

const triggeredBlinks = new Set<number>()
const triggeredCuts = new Set<number>()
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

  for (let i = 0; i < sceneCutTimes.length; i++) {
    const cutAt = sceneCutTimes[i]
    if (cutAt !== undefined && !triggeredCuts.has(i) && currentTime >= cutAt) {
      triggeredCuts.add(i)
      sceneIndex.value = i + 1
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

  sceneCutTimes.forEach((cutAt, idx) => {
    const t = setTimeout(() => {
      sceneIndex.value = idx + 1
    }, Math.round(cutAt * 1000))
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
  }, 45440)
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
    <div class="video-stage">
      <video
        ref="videoRef"
        src="/videos/histoire-intro.mp4"
        playsinline
        preload="auto"
        class="story-video"
        :class="sceneIndex % 2 === 0 ? 'drift-even' : 'drift-odd'"
        @timeupdate="handleTimeUpdate"
        @ended="goToJournal"
        @error="startFallbackTimers"
      />
    </div>

    <div class="peripheral-blur" aria-hidden="true"></div>
    <div class="story-scrim" aria-hidden="true"></div>
    <div class="rift-flash" aria-hidden="true"></div>

    <div class="eyelids" aria-hidden="true">
      <div class="eyelid eyelid-top"></div>
      <div class="eyelid eyelid-bottom"></div>
    </div>

    <div class="letterbox letterbox-top" aria-hidden="true"></div>
    <div class="letterbox letterbox-bottom" aria-hidden="true"></div>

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
        width="15"
        height="15"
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
        width="15"
        height="15"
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

    <div class="subtitle-stage">
      <Transition name="subtitle-fade" mode="out-in">
        <p
          v-if="currentBeat"
          :key="visibleCount"
          class="subtitle-line"
        >
          {{ currentBeat.text }}
        </p>
      </Transition>
    </div>

    <!-- Le recit de l'intro, tel que la video le dit. Le terminal ne lit pas la video :
         il imprime ces phrases. Masquees a l'ecran par display:none, regle qu'il ignore. -->
    <div class="recit-textuel">
      <h1>Nuit du 5 décembre 2026 — ce que j'ai vu</h1>
      <p v-for="(phrase, index) in sentences" :key="index">
        {{ index + 1 }}. {{ phrase.text }}
      </p>
      <p>Les preuves sont réunies dans les carnets : <a href="/journal">les carnets du journal</a>.</p>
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
  font-family: 'Inter', sans-serif;
  cursor: pointer;
  transition: opacity 0.95s ease;
}

.story-screen.fade-out {
  opacity: 0;
}

.video-stage {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  filter: blur(0px) brightness(1);
  transition: filter 1.8s ease;
}

.story-screen.is-waking .video-stage {
  filter: blur(18px) brightness(0.36);
}

.story-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  will-change: transform;
}

.story-video.drift-even {
  animation: driftEven 18s linear forwards;
}

.story-video.drift-odd {
  animation: driftOdd 18s linear forwards;
}

@keyframes driftEven {
  from { transform: scale(1); }
  to { transform: scale(1.07); }
}

@keyframes driftOdd {
  from { transform: scale(1); }
  to { transform: scale(1.07); }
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
    rgba(0, 0, 0, 0.22) 0%,
    rgba(0, 0, 0, 0.58) 58%,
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
    rgba(225, 240, 255, 0.85) 0%,
    rgba(160, 200, 240, 0.4) 45%,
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

.letterbox {
  position: fixed;
  left: 0;
  right: 0;
  height: clamp(36px, 8vh, 84px);
  background-color: #000000;
  z-index: 6;
  pointer-events: none;
}

.letterbox-top {
  top: 0;
}

.letterbox-bottom {
  bottom: 0;
}

.sound-toggle {
  position: fixed;
  top: clamp(8px, 2vh, 22px);
  right: 1.5rem;
  z-index: 7;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.38rem 0.78rem;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(15, 15, 15, 0.72);
  color: rgba(255, 255, 255, 0.78);
  font-family: inherit;
  font-size: 0.76rem;
  font-weight: 400;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: border-color 0.25s ease, color 0.25s ease, background-color 0.25s ease;
}

.sound-toggle:hover {
  border-color: rgba(255, 255, 255, 0.36);
  color: #ffffff;
  background: rgba(30, 30, 30, 0.9);
}

.sound-toggle.is-muted {
  border-color: rgba(255, 255, 255, 0.38);
  color: #ffffff;
  animation: soundPulse 2.4s ease-in-out infinite;
}

@keyframes soundPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.18); }
  50% { box-shadow: 0 0 0 6px rgba(255, 255, 255, 0); }
}

.skip-hint {
  position: fixed;
  bottom: clamp(10px, 2.2vh, 24px);
  right: 1.6rem;
  z-index: 7;
  font-size: 0.74rem;
  font-weight: 400;
  letter-spacing: 0.04em;
  color: rgba(255, 255, 255, 0.42);
  pointer-events: none;
}

.subtitle-stage {
  position: fixed;
  left: 50%;
  bottom: clamp(54px, 11vh, 110px);
  transform: translateX(-50%);
  z-index: 5;
  width: min(90vw, 760px);
  text-align: center;
  pointer-events: none;
  padding: 0 1rem;
}

.subtitle-line {
  margin: 0;
  font-size: clamp(1.02rem, 1.9vw, 1.24rem);
  font-weight: 400;
  line-height: 1.55;
  letter-spacing: 0.012em;
  color: #f3f1ec;
  text-shadow:
    0 2px 12px rgba(0, 0, 0, 0.95),
    0 0 28px rgba(0, 0, 0, 0.85);
}

.subtitle-fade-enter-active,
.subtitle-fade-leave-active {
  transition: opacity 0.45s ease, transform 0.45s ease;
}

.subtitle-fade-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.subtitle-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* Vue seulement par la version texte du site, jamais a l'ecran. */
.recit-textuel {
  display: none;
}
</style>
