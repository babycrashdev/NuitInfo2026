<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

interface StoryBeat {
  text: string
  effect: 'awaken' | 'dome' | 'drone' | 'madness' | 'rift' | 'rush'
}

const sentences: StoryBeat[] = [
  {
    text: "Vous ouvrez les yeux. Vingt ans ont passé. Vous êtes en 2048.",
    effect: 'awaken'
  },
  {
    text: "Ce que vous découvrez dehors dépasse l'imaginable : des milliardaires qui parient des vies humaines, un air devenu payant, des foules lobotomisées.",
    effect: 'dome'
  },
  {
    text: "Vous voyez des choses si inhumaines qu'elles vous brisent l'esprit.",
    effect: 'madness'
  },
  {
    text: "Votre raison cède. Vous perdez pied, submergé par la terreur de ce monde.",
    effect: 'drone'
  },
  {
    text: "Soudain, le saut temporel s'effondre et vous arrache à 2048.",
    effect: 'rift'
  },
  {
    text: "De retour en 2026, le souffle court et vos notes en main, vous courez prévenir tout le monde avant qu'il ne soit trop tard...",
    effect: 'rush'
  }
]

const visibleCount = ref(0)
const isFadingOut = ref(false)
let timers: ReturnType<typeof setTimeout>[] = []

const goToJournal = () => {
  if (isFadingOut.value) return
  isFadingOut.value = true
  const navTimer = setTimeout(() => {
    navigateTo('/journal')
  }, 950)
  timers.push(navTimer)
}

onMounted(() => {
  const intervalMs = 3500

  sentences.forEach((_, index) => {
    const t = setTimeout(() => {
      visibleCount.value = index + 1
    }, 700 + index * intervalMs)
    timers.push(t)
  })

  const endTimer = setTimeout(() => {
    goToJournal()
  }, 700 + sentences.length * intervalMs + 3200)

  timers.push(endTimer)
})

onUnmounted(() => {
  timers.forEach((t) => clearTimeout(t))
})
</script>

<template>
  <div
    class="story-screen"
    :class="{ 'fade-out': isFadingOut }"
    @click="goToJournal"
  >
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

.story-container {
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
  color: rgba(255, 255, 255, 0.35);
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