<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const aiName = "OMNIPOTE"
const aiTagline = "L'IA omnisciente à ton service :)"
const aiQuestion = "Je sais déjà ce que tu vas me demander."
const targetText = "Je souhaite me téléporter 20 ans dans le futur et voir les innovations de demain..."

const displayedText = ref('')
const currentIndex = ref(0)
const isTeleporting = ref(false)
const isReadyToLaunch = ref(false)

let autoTypeTimer: ReturnType<typeof setInterval> | null = null

const advanceText = (step = 1) => {
  if (currentIndex.value >= targetText.length || isTeleporting.value) return

  const nextIndex = Math.min(currentIndex.value + step, targetText.length)
  displayedText.value = targetText.slice(0, nextIndex)
  currentIndex.value = nextIndex

  if (currentIndex.value >= targetText.length) {
    stopAutoTyping()
    isReadyToLaunch.value = true
    setTimeout(() => {
      triggerTeleportation()
    }, 650)
  }
}

const startAutoTyping = () => {
  stopAutoTyping()
  autoTypeTimer = setInterval(() => {
    advanceText(1)
  }, 45)
}

const stopAutoTyping = () => {
  if (autoTypeTimer) {
    clearInterval(autoTypeTimer)
    autoTypeTimer = null
  }
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.ctrlKey || e.metaKey || e.altKey || isTeleporting.value) return

  if ((e.key === 'Enter' || e.key === ' ') && isReadyToLaunch.value) {
    e.preventDefault()
    triggerTeleportation()
    return
  }

  if (e.key.length !== 1) return

  e.preventDefault()
  advanceText(4)
}

const triggerTeleportation = () => {
  if (isTeleporting.value) return
  stopAutoTyping()
  isTeleporting.value = true

  setTimeout(() => {
    navigateTo('/histoire')
  }, 750)
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  setTimeout(() => {
    startAutoTyping()
  }, 600)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  stopAutoTyping()
})
</script>

<template>
  <div
    class="omnipote-home"
    :class="{ 'is-leaving': isTeleporting }"
  >
    <!-- Identité minimaliste -->
    <header class="top-brand">
      <span class="brand-name">{{ aiName }}</span>
      <span class="brand-sep">·</span>
      <span class="brand-sub">{{ aiTagline }}</span>
    </header>

    <div class="center-stage">
      <h1 class="greeting-title">
        {{ aiQuestion }}
      </h1>

      <!-- Barre de prompt sobre -->
      <div
        class="prompt-pill"
        :class="{ 'is-ready': isReadyToLaunch }"
        @click="isReadyToLaunch ? triggerTeleportation() : advanceText(6)"
      >
        <span class="status-dot" aria-hidden="true"></span>

        <div class="prompt-input-area">
          <span v-if="displayedText" class="typed-prompt">{{ displayedText }}</span>
          <span v-else class="placeholder-prompt">Inutile d'écrire, je connais déjà ta pensée...</span>
          <span class="caret"></span>
        </div>

        <div class="pill-right">
          <span class="model-label">{{ aiName }}</span>

          <button
            type="button"
            class="send-btn"
            :class="{ active: displayedText.length > 0 }"
            aria-label="Envoyer"
            @click.stop="isReadyToLaunch ? triggerTeleportation() : advanceText(targetText.length)"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M5 12h14M13 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <img class="scene-textuelle" src="/images/StartScene.jpg" alt="Scène de départ du jeu">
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
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400&family=JetBrains+Mono:wght@400&display=swap');

.omnipote-home {
  position: fixed;
  inset: 0;
  z-index: 9999;
  overflow: hidden;
  background-color: #000000;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  user-select: none;
  transition: opacity 0.75s ease;
}

.omnipote-home.is-leaving {
  opacity: 0;
}

/* Signature discrète en haut à gauche */
.top-brand {
  position: absolute;
  top: 1.75rem;
  left: 2rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.brand-name {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.8rem;
  letter-spacing: 0.2em;
  color: rgba(255, 255, 255, 0.85);
}

.brand-sep {
  color: rgba(255, 255, 255, 0.25);
}

.brand-sub {
  font-size: 0.78rem;
  font-weight: 300;
  color: rgba(255, 255, 255, 0.4);
}

.center-stage {
  width: 100%;
  max-width: 700px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2.25rem;
}

.greeting-title {
  margin: 0;
  font-weight: 300;
  font-size: clamp(1.6rem, 3.4vw, 2.35rem);
  letter-spacing: -0.02em;
  text-align: center;
  color: rgba(255, 255, 255, 0.92);
}

/* Barre pilule minimaliste */
.prompt-pill {
  width: 100%;
  min-height: 58px;
  padding: 0.8rem 1.1rem 0.8rem 1.35rem;
  border-radius: 999px;
  background-color: #0a0a0a;
  border: 1px solid rgba(255, 255, 255, 0.14);
  display: flex;
  align-items: center;
  gap: 0.95rem;
  cursor: pointer;
  transition: border-color 0.25s ease, background-color 0.25s ease;
}

.prompt-pill:hover {
  background-color: #0f0f0f;
  border-color: rgba(255, 255, 255, 0.28);
}

.prompt-pill.is-ready {
  border-color: rgba(255, 255, 255, 0.45);
}

/* Point blanc minimaliste qui cligne très lentement */
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: rgba(255, 255, 255, 0.75);
  flex-shrink: 0;
  animation: subtleBlink 5s infinite;
}

@keyframes subtleBlink {
  0%, 94%, 100% {
    opacity: 0.85;
  }
  97% {
    opacity: 0.15;
  }
}

.prompt-input-area {
  flex: 1;
  font-size: 0.98rem;
  font-weight: 300;
  line-height: 1.45;
  color: #ffffff;
  overflow: hidden;
}

.placeholder-prompt {
  color: rgba(255, 255, 255, 0.35);
  font-style: italic;
}

.caret {
  display: inline-block;
  width: 1px;
  height: 1.15em;
  background-color: rgba(255, 255, 255, 0.8);
  vertical-align: middle;
  margin-left: 3px;
  animation: blink 1s step-end infinite;
}

.pill-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
}

.model-label {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.7rem;
  letter-spacing: 0.14em;
  color: rgba(255, 255, 255, 0.38);
}

.send-btn {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: transparent;
  color: rgba(255, 255, 255, 0.4);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

.send-btn.active {
  background-color: #ffffff;
  border-color: #ffffff;
  color: #000000;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}

@media (max-width: 600px) {
  .top-brand {
    top: 1.25rem;
    left: 1.25rem;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.2rem;
  }

  .brand-sep,
  .model-label {
    display: none;
  }

  .prompt-pill {
    border-radius: 24px;
    padding: 0.85rem 1rem;
  }
}

/* Vue uniquement dans la version texte du site, jamais à l'écran. */
.scene-textuelle {
  display: none;
}
</style>