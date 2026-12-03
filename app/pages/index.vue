<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

// La liste de commandes lue par le jury : le terminal rend les pages du site, il suffit de
// mettre -sL devant n'importe quel chemin.
const CHEMINS_TERMINAL = [
  { url: '/', quoi: 'cette page, l’intro de l’équipe' },
  { url: '/site', quoi: 'le musée des réussites humaines' },
  { url: '/defis', quoi: 'la vitrine des défis' },
  { url: '/defis/musee', quoi: 'le musée, page officielle' },
  { url: '/defis/lecture-css', quoi: 'planche d’essai du rendu terminal' },
]

const aiQuestion = "BONJOUR INCONNU, QUE DÉSIREZ-VOUS SAVOIR ?"
const targetText = "Je souhaite me téléporter 20 ans dans le futur et voir les innovations de demain..."

const displayedText = ref('')
const currentIndex = ref(0)
const isTeleporting = ref(false)
const isReadyToLaunch = ref(false)
const isBoosted = ref(false)

let autoTypeTimer: ReturnType<typeof setInterval> | null = null
let boostTimeout: ReturnType<typeof setTimeout> | null = null

const progress = computed(() => Math.round((currentIndex.value / targetText.length) * 100))

// Ajoute N caractères d'un coup et déclenche la téléportation à 100%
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
  // Rythme automatique naturel (1 caractère toutes les 65ms)
  autoTypeTimer = setInterval(() => {
    advanceText(1)
  }, 65)
}

const stopAutoTyping = () => {
  if (autoTypeTimer) {
    clearInterval(autoTypeTimer)
    autoTypeTimer = null
  }
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.ctrlKey || e.metaKey || e.altKey || isTeleporting.value) return

  // Permet de lancer immédiatement avec Entrée ou Espace si terminé
  if ((e.key === 'Enter' || e.key === ' ') && isReadyToLaunch.value) {
    e.preventDefault()
    triggerTeleportation()
    return
  }

  // Touches standard : accélère fortement la saisie (4 caractères par frappe)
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
    navigateTo('/defis')
  }, 850)
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  // Petit délai initial avant le démarrage automatique
  setTimeout(() => {
    startAutoTyping()
  }, 350)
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
    <!-- Grille pixel cybernétique & Scanlines CRT -->
    <div class="background-grid"></div>
    <div class="crt-scanlines"></div>
    
    <!-- Halo lumineux pixelisé derrière le terminal -->
    <div 
      class="ambient-glow" 
      :class="{ 'pulse': isBoosted, 'charged': isReadyToLaunch }"
    ></div>

    <div class="content-wrapper">
      <!-- Badge IA rétro-futuriste -->
      <div class="ai-badge">
        <span class="ai-dot"></span>
        <span>SYS.TEMPOREL // v20.46 PRÊT</span>
      </div>

      <!-- Question de l'IA -->
      <h1 class="ai-prompt">
        {{ aiQuestion }}
      </h1>

      <!-- Boîte de saisie Terminal Pixel Art -->
      <div 
        class="fake-input-box"
        :class="{ 
          'is-boosted': isBoosted,
          'is-complete': isReadyToLaunch 
        }"
        @click="isReadyToLaunch ? triggerTeleportation() : advanceText(5)"
      >
        <span class="corner tl"></span>
        <span class="corner tr"></span>
        <span class="corner bl"></span>
        <span class="corner br"></span>

        <div class="terminal-header">
          <span>
            &gt; {{ isBoosted ? 'OVERCLOCK_ACTIVE [x4]' : 'AUTO_STREAM.EXE' }}
          </span>
          <span>{{ progress }}%</span>
        </div>

        <p class="typed-text">
          <span class="active-chars">{{ displayedText }}</span>
          <span class="cursor" :class="{ 'fast-blink': isReadyToLaunch || isBoosted }"></span>
        </p>

        <!-- Barre de progression segmentée -->
        <div class="progress-track">
          <div 
            class="progress-fill" 
            :class="{ 'boost-fill': isBoosted }"
            :style="{ width: `${progress}%` }"
          ></div>
        </div>
      </div>

      <!-- Statut dynamique -->
      <div class="status-container">
        <p v-if="!isReadyToLaunch" class="speed-hint">
          [ TAPEZ SUR VOTRE CLAVIER POUR ACCÉLÉRER LA TRANSMISSION ]
        </p>
        <p v-else class="status-hint visible">
          &gt;&gt; DESTINATION VERROUILLÉE : <strong>+20 ANS [2046]</strong> — WARP EN COURS...
        </p>
      </div>
    </div>

    <!-- Rideaux CRT de transition vers /defis -->
    <div class="crt-shutter-top"></div>
    <div class="crt-shutter-bottom"></div>
    <div class="crt-beam"></div>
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
@import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap');

.intro-overlay {
  --bg-dark: #070811;
  --panel-bg: #0f1224;
  --neon-cyan: #00f5d4;
  --neon-pink: #ff2a85;
  --neon-yellow: #fee440;
  --text-main: #e2e8f0;
  --text-muted: #7dd3fc;

  position: fixed;
  inset: 0;
  z-index: 9999;
  background-color: var(--bg-dark);
  color: var(--text-main);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-family: 'VT323', monospace;
  -webkit-font-smoothing: none;
  user-select: none;
}

/* Grille Pixel Art 32x32 */
.background-grid {
  position: absolute;
  inset: -64px;
  background-size: 32px 32px;
  background-image: 
    linear-gradient(to right, rgba(0, 245, 212, 0.08) 2px, transparent 2px),
    linear-gradient(to bottom, rgba(0, 245, 212, 0.08) 2px, transparent 2px);
  mask-image: radial-gradient(circle at center, black 45%, transparent 90%);
  -webkit-mask-image: radial-gradient(circle at center, black 45%, transparent 90%);
}

/* Effet écran cathodique (Scanlines) */
.crt-scanlines {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    rgba(18, 16, 16, 0) 50%, 
    rgba(0, 0, 0, 0.35) 50%
  );
  background-size: 100% 4px;
  pointer-events: none;
  z-index: 3;
}

/* Halo néon rétro */
.ambient-glow {
  position: absolute;
  width: 560px;
  height: 240px;
  background: radial-gradient(circle, rgba(0, 245, 212, 0.16) 0%, rgba(255, 42, 133, 0.12) 55%, transparent 75%);
  filter: blur(28px);
  pointer-events: none;
  transition: transform 0.15s steps(3);
}

.ambient-glow.pulse {
  transform: scale(1.18);
  background: radial-gradient(circle, rgba(254, 228, 64, 0.28) 0%, rgba(255, 42, 133, 0.18) 55%, transparent 75%);
}

.ambient-glow.charged {
  transform: scale(1.35);
  background: radial-gradient(circle, rgba(0, 245, 212, 0.35) 0%, rgba(254, 228, 64, 0.25) 55%, transparent 75%);
}

.content-wrapper {
  position: relative;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 92%;
  max-width: 720px;
}

/* Badge IA style cartouche arcade */
.ai-badge {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 16px;
  background: var(--panel-bg);
  border: 3px solid var(--neon-cyan);
  box-shadow: 4px 4px 0px #000000;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.65rem;
  letter-spacing: 0.05em;
  color: var(--neon-cyan);
  margin-bottom: 1.75rem;
}

.ai-dot {
  width: 8px;
  height: 8px;
  background-color: var(--neon-pink);
  box-shadow: 0 0 8px var(--neon-pink);
  animation: pulseDot 0.8s steps(2) infinite;
}

.ai-prompt {
  font-family: 'Press Start 2P', monospace;
  font-size: clamp(0.95rem, 2.2vw, 1.3rem);
  line-height: 1.6;
  color: #ffffff;
  text-shadow: 3px 3px 0px var(--neon-pink);
  margin: 0 0 2rem 0;
  text-align: center;
}

/* Boîte principale style fenêtre HUD 16-bit */
.fake-input-box {
  position: relative;
  width: 100%;
  min-height: 155px;
  padding: 2.25rem 2rem 2rem;
  background: var(--panel-bg);
  border: 4px solid var(--neon-cyan);
  box-shadow: 
    8px 8px 0px #000000,
    inset 0 0 20px rgba(0, 245, 212, 0.12);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  cursor: pointer;
  transition: transform 0.1s steps(2), border-color 0.15s steps(2), box-shadow 0.15s steps(2);
}

.corner {
  position: absolute;
  width: 8px;
  height: 8px;
  background: var(--neon-pink);
}
.corner.tl { top: -4px; left: -4px; }
.corner.tr { top: -4px; right: -4px; }
.corner.bl { bottom: -4px; left: -4px; }
.corner.br { bottom: -4px; right: -4px; }

.terminal-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-between;
  padding: 4px 12px;
  background: rgba(0, 245, 212, 0.15);
  border-bottom: 2px solid rgba(0, 245, 212, 0.4);
  font-family: 'Press Start 2P', monospace;
  font-size: 0.55rem;
  color: var(--neon-cyan);
}

.fake-input-box.is-boosted {
  transform: translate(-2px, -2px);
  border-color: var(--neon-yellow);
  box-shadow: 
    10px 10px 0px #000000,
    inset 0 0 25px rgba(254, 228, 64, 0.22);
}

.fake-input-box.is-boosted .terminal-header {
  color: var(--neon-yellow);
  background: rgba(254, 228, 64, 0.15);
}

.fake-input-box.is-complete {
  border-color: var(--neon-pink);
  box-shadow: 
    8px 8px 0px var(--neon-cyan),
    inset 0 0 30px rgba(255, 42, 133, 0.25);
}

.typed-text {
  font-size: 1.65rem;
  line-height: 1.4;
  margin: 0.5rem 0 0;
  color: #ffffff;
  letter-spacing: 0.03em;
}

.active-chars {
  color: var(--neon-cyan);
  text-shadow: 0 0 6px rgba(0, 245, 212, 0.4);
}

.cursor {
  display: inline-block;
  width: 12px;
  height: 1.1em;
  background-color: var(--neon-pink);
  vertical-align: middle;
  margin-left: 6px;
  animation: blink 0.8s steps(2) infinite;
}

.cursor.fast-blink {
  background-color: var(--neon-yellow);
  animation: blink 0.2s steps(2) infinite;
}

/* Barre de progression segmentée en pixels */
.progress-track {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 10px;
  background: #05060c;
  border-top: 2px solid rgba(0, 245, 212, 0.4);
}

.progress-fill {
  height: 100%;
  background: repeating-linear-gradient(
    90deg,
    var(--neon-cyan) 0px,
    var(--neon-cyan) 12px,
    #05060c 12px,
    #05060c 15px
  );
  transition: width 0.08s linear;
}

.progress-fill.boost-fill {
  background: repeating-linear-gradient(
    90deg,
    var(--neon-yellow) 0px,
    var(--neon-yellow) 12px,
    #05060c 12px,
    #05060c 15px
  );
}

.status-container {
  height: 36px;
  margin-top: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.speed-hint {
  font-family: 'Press Start 2P', monospace;
  font-size: 0.58rem;
  color: var(--muted);
  margin: 0;
  text-align: center;
  animation: pulseDot 1.4s steps(2) infinite;
}

.status-hint {
  font-family: 'Press Start 2P', monospace;
  font-size: 0.68rem;
  line-height: 1.5;
  color: var(--text-muted);
  margin: 0;
  text-align: center;
}

.status-hint strong {
  color: var(--neon-yellow);
  text-shadow: 2px 2px 0px #000;
}

/* --- NOUVELLE TRANSITION CRT SANS BUG --- */
.crt-shutter-top,
.crt-shutter-bottom {
  position: fixed;
  left: 0;
  right: 0;
  height: 50vh;
  background: #070811;
  z-index: 20;
  pointer-events: none;
  transition: transform 0.42s cubic-bezier(0.7, 0, 0.3, 1);
}

.crt-shutter-top {
  top: 0;
  transform: translateY(-100%);
  border-bottom: 3px solid var(--neon-cyan);
}

.crt-shutter-bottom {
  bottom: 0;
  transform: translateY(100%);
  border-top: 3px solid var(--neon-pink);
}

.crt-beam {
  position: fixed;
  top: 50%;
  left: 0;
  right: 0;
  height: 4px;
  transform: translateY(-50%) scaleX(0);
  background: #ffffff;
  box-shadow: 0 0 24px var(--neon-cyan), 0 0 48px var(--neon-pink);
  z-index: 25;
  pointer-events: none;
}

.teleport-active .crt-shutter-top,
.teleport-active .crt-shutter-bottom {
  transform: translateY(0);
}

.teleport-active .crt-beam {
  animation: crtLineFlash 0.5s ease-out 0.35s forwards;
}

@keyframes crtLineFlash {
  0% {
    transform: translateY(-50%) scaleX(1);
    opacity: 1;
  }
  60% {
    transform: translateY(-50%) scaleX(1);
    opacity: 1;
  }
  100% {
    transform: translateY(-50%) scaleX(0);
    opacity: 0;
  }
}

@keyframes blink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}

@keyframes pulseDot {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0.35; }
}

/* Les regles sont declarees en hexes repris de la palette de l'intro : le terminal lit
   exactement ces couleurs, il n'en invente aucune. */
.terminal-section {
  border: 1px solid #00f5d4;
  background: #0f1224;
  color: #e2e8f0;
  padding: 1rem 1.25rem;
}

.terminal-section h2 {
  color: #fee440;
  text-transform: uppercase;
}

.terminal-lead,
.terminal-quoi {
  color: #7dd3fc;
}

.terminal-section code {
  color: #00f5d4;
  font-weight: 700;
}
</style>