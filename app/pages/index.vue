<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

// La liste de commandes lue par le jury : le terminal rend les pages du site, il suffit de
// mettre -sL devant n'importe quel chemin.
const CHEMINS_TERMINAL = [
  { url: '/', quoi: 'cette page, l’intro de l’équipe' },
  { url: '/site', quoi: 'le musée des réussites humaines' },
  { url: '/defis', quoi: 'la vitrine des défis' },
  { url: '/defis/musee', quoi: 'le musée, page officielle' },
  { url: '/histoire', quoi: 'le récit de la téléportation' },
  { url: '/journal', quoi: 'le journal de 2046' },
  { url: '/defis/lecture-css', quoi: 'planche d’essai du rendu terminal' },
]

const aiQuestion = "Quelle destination temporelle souhaitez-vous explorer ?"
const targetText = "Je souhaite me téléporter 20 ans dans le futur et voir les innovations de demain..."

const displayedText = ref('')
const currentIndex = ref(0)
const isTeleporting = ref(false)
const isReadyToLaunch = ref(false)
const isBoosted = ref(false)

let autoTypeTimer: ReturnType<typeof setInterval> | null = null
let boostTimeout: ReturnType<typeof setTimeout> | null = null

const progress = computed(() => Math.round((currentIndex.value / targetText.length) * 100))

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
    }, 600)
  }
}

const startAutoTyping = () => {
  stopAutoTyping()
  autoTypeTimer = setInterval(() => {
    advanceText(1)
  }, 50)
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

  isBoosted.value = true
  if (boostTimeout) clearTimeout(boostTimeout)
  boostTimeout = setTimeout(() => {
    isBoosted.value = false
  }, 180)

  advanceText(4)
}

const triggerTeleportation = () => {
  if (isTeleporting.value) return
  stopAutoTyping()
  isTeleporting.value = true

  setTimeout(() => {
    navigateTo('/histoire')
  }, 650)
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  setTimeout(() => {
    startAutoTyping()
  }, 300)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  stopAutoTyping()
  if (boostTimeout) clearTimeout(boostTimeout)
})
</script>

<template>
  <div 
    class="intro-overlay" 
    :class="{ 'teleport-active': isTeleporting }"
  >
    <div class="content-wrapper">
      <div class="sys-meta">
        SYS.NAV // HORIZON 2046
      </div>

      <h1 class="ai-prompt">
        {{ aiQuestion }}
      </h1>

      <div 
        class="terminal-box"
        :class="{ 
          'is-boosted': isBoosted,
          'is-complete': isReadyToLaunch 
        }"
        @click="isReadyToLaunch ? triggerTeleportation() : advanceText(5)"
      >
        <div class="terminal-header">
          <span>{{ isBoosted ? 'SAUT ACCÉLÉRÉ (4X)' : 'TRANSMISSION' }}</span>
          <span>{{ String(progress).padStart(3, '0') }}%</span>
        </div>

        <p class="typed-text">
          <span>{{ displayedText }}</span><span class="cursor"></span>
        </p>

        <div class="progress-track">
          <div 
            class="progress-fill" 
            :style="{ width: `${progress}%` }"
          ></div>
        </div>
      </div>

      <div class="status-container">
        <p v-if="!isReadyToLaunch" class="hint-text">
          Tapez sur le clavier ou cliquez pour accélérer
        </p>
        <p v-else class="hint-text active">
          Destination verrouillée : 2046
        </p>
      </div>
    </div>
  </div>

  <!-- Les commandes que le jury lit depuis un terminal. L'intro plein écran est pose par
       dessus dans le navigateur : cote curl, la liste sort en entier. -->
  <section class="terminal-section">
    <h2>Version terminal</h2>
    <p class="terminal-lead">
      Le même site, en texte et en couleurs, pour un terminal à 80 colonnes : le serveur rend la
      page demandée, lit les couleurs dans le CSS du site, convertit. Aucune balise ne sort.
    </p>
    <p>
      NUIT DE L'INFO — 20<sup>ÈME</sup> ÉDITION. Une requête est
      partie vers 2046 : elle demandait 20 ans dans le futur, elle revient avec les réussites de
      l'humanité. Elles sont toutes dans le musée, une salle par défi, et chaque salle se lit
      aussi bien dans un navigateur que dans un terminal.
    </p>
    <p class="terminal-quoi">
      Destination verrouillée : +20 ANS [2046]. Le texte affiché ici est celui que l'équipe a
      écrit à la main, sans javascript : cote terminal, il sort dès la première ligne.
    </p>
    <ul>
      <li v-for="chemin in CHEMINS_TERMINAL" :key="chemin.url">
        <code>curl -sL https://nuitdelinfo.babycrash.fr{{ chemin.url }}</code>
        <span class="terminal-quoi"> — {{ chemin.quoi }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=JetBrains+Mono:wght@400;500&display=swap');

.intro-overlay {
  --bg: #09090b;
  --surface: #0e0e11;
  --border: #222226;
  --text: #f4f4f5;
  --muted: #71717a;
  --accent: #38bdf8;

  position: fixed;
  inset: 0;
  z-index: 9999;
  background-color: var(--bg);
  color: var(--text);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Inter', sans-serif;
  user-select: none;
  transition: opacity 0.6s ease;
}

.intro-overlay.teleport-active {
  opacity: 0;
}

.content-wrapper {
  width: 90%;
  max-width: 600px;
}

.sys-meta {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  color: var(--muted);
  margin-bottom: 1rem;
}

.ai-prompt {
  font-weight: 500;
  font-size: clamp(1.25rem, 2.5vw, 1.65rem);
  line-height: 1.35;
  letter-spacing: -0.02em;
  color: var(--text);
  margin: 0 0 2rem;
}

.terminal-box {
  position: relative;
  width: 100%;
  min-height: 150px;
  padding: 2.5rem 1.5rem 1.75rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.2s ease;
}

.terminal-box:hover,
.terminal-box.is-boosted {
  border-color: #3f3f46;
}

.terminal-box.is-complete {
  border-color: var(--accent);
}

.terminal-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-between;
  padding: 0.55rem 1rem;
  border-bottom: 1px solid var(--border);
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.68rem;
  letter-spacing: 0.06em;
  color: var(--muted);
}

.terminal-box.is-boosted .terminal-header {
  color: var(--accent);
}

.typed-text {
  font-size: 1.05rem;
  line-height: 1.6;
  margin: 0.25rem 0 0;
  color: var(--text);
}

.cursor {
  display: inline-block;
  width: 2px;
  height: 1.15em;
  background-color: var(--accent);
  vertical-align: middle;
  margin-left: 3px;
  animation: blink 1s step-end infinite;
}

.progress-track {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--border);
}

.progress-fill {
  height: 100%;
  background: var(--accent);
  transition: width 0.08s linear;
}

.status-container {
  margin-top: 1rem;
  height: 24px;
}

.hint-text {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
  color: var(--muted);
  margin: 0;
}

.hint-text.active {
  color: var(--accent);
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}

/* Les regles sont declarees en hexes repris de la palette de l'intro : le terminal lit
   exactement ces couleurs, il n'en invente aucune. */
.terminal-section {
  border: 1px solid #222226;
  background: #0e0e11;
  color: #f4f4f5;
  padding: 1rem 1.25rem;
}

.terminal-section h2 {
  color: #38bdf8;
  text-transform: uppercase;
}

.terminal-lead,
.terminal-quoi {
  color: #71717a;
}

.terminal-section code {
  color: #38bdf8;
  font-weight: 700;
}
</style>