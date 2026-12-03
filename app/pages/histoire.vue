<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

type Phase = 'arrival' | 'wonder' | 'glitch' | 'paper-shift'

const phase = ref<Phase>('arrival')
const currentYear = ref(2048)
const isAccelerated = ref(false)

let timers: ReturnType<typeof setTimeout>[] = []
let yearInterval: ReturnType<typeof setInterval> | null = null

const clearAllTimers = () => {
  timers.forEach((t) => clearTimeout(t))
  timers = []
  if (yearInterval) {
    clearInterval(yearInterval)
    yearInterval = null
  }
}

const startTemporalRollback = () => {
  if (phase.value === 'glitch' || phase.value === 'paper-shift') return
  clearAllTimers()
  phase.value = 'glitch'

  // Décompte rapide de 2048 vers 2026
  yearInterval = setInterval(() => {
    if (currentYear.value > 2026) {
      currentYear.value -= 1
    } else if (yearInterval) {
      clearInterval(yearInterval)
      yearInterval = null
    }
  }, 55)

  // Bascule esthétique vers le papier journal (#f3ede2)
  const shiftTimer = setTimeout(() => {
    phase.value = 'paper-shift'
  }, 1500)

  // Redirection vers journal.vue
  const navTimer = setTimeout(() => {
    navigateTo('/journal')
  }, 2400)

  timers.push(shiftTimer, navTimer)
}

const handleSkipOrAccelerate = () => {
  if (phase.value === 'arrival' || phase.value === 'wonder') {
    isAccelerated.value = true
    startTemporalRollback()
  }
}

onMounted(() => {
  // Phase 1 : Ouverture depuis le noir de index.vue
  const t1 = setTimeout(() => {
    phase.value = 'wonder'
  }, 300)

  // Phase 2 : Déclenchement automatique de l'anomalie temporelle
  const t2 = setTimeout(() => {
    startTemporalRollback()
  }, 5200)

  timers.push(t1, t2)
})

onUnmounted(() => {
  clearAllTimers()
})
</script>

<template>
  <div
    class="story-stage"
    :class="[
      `phase-${phase}`,
      { 'is-glitching': phase === 'glitch' }
    ]"
    @click="handleSkipOrAccelerate"
  >
    <!-- Grille futuriste d'arrière-plan (s'estompe lors du passage papier) -->
    <div class="cyber-grid"></div>

    <!-- Conteneur principal -->
    <main class="narrative-container">
      <!-- En-tête télémétrique -->
      <div class="telemetry-bar">
        <span class="badge">
          {{ phase === 'glitch' || phase === 'paper-shift' ? '⚠ RUPTURE DE CALIBRAGE' : 'SYS.CHRONO // ARRIVÉE CONFIRMÉE' }}
        </span>
        <span class="year-counter">
          ANNÉE : <strong>{{ currentYear }}</strong>
        </span>
      </div>

      <!-- Récit en 2048 -->
      <section v-if="phase !== 'paper-shift'" class="story-card">
        <h1 class="story-title">
          <template v-if="phase === 'arrival' || phase === 'wonder'">
            Vous avez franchi vingt ans.
          </template>
          <template v-else>
            Anomalie gravitationnelle détectée !
          </template>
        </h1>

        <p class="story-lead">
          <template v-if="phase === 'arrival' || phase === 'wonder'">
            L'air vibre d'une fréquence inconnue. Autour de vous s'élèvent des dômes translucides, des anneaux orbitaux scintillent en plein jour et chaque citoyen arbore un sourire figé d'une sérénité absolue. Vous venez d'observer des inventions qui dépassent l'entendement...
          </template>
          <template v-else>
            Le champ de confinement s'effondre ! Votre ancrage dans le futur se déchire : projection inverse imminente vers votre époque d'origine avec vos seuls carnets de notes...
          </template>
        </p>

        <!-- Indicateurs sensoriels -->
        <div class="visions-strip">
          <div class="vision-pill">
            <span class="dot"></span>
            <span>Dômes atmosphériques actifs</span>
          </div>
          <div class="vision-pill">
            <span class="dot"></span>
            <span>Synchronisation corticale : 100 %</span>
          </div>
          <div class="vision-pill">
            <span class="dot"></span>
            <span>Cycle de sommeil : aboli</span>
          </div>
        </div>

        <div class="footer-hint">
          <span v-if="phase === 'arrival' || phase === 'wonder'">
            Stabilisation de la mémoire en cours... (cliquez pour précipiter le retour)
          </span>
          <span v-else class="alert-text">
            RETOUR FORCÉ EN 2026 — ACCROCHEZ-VOUS
          </span>
        </div>
      </section>

      <!-- Transition finale vers la DA Journal Papier -->
      <section v-else class="paper-preview-transition">
        <div class="ink-line"></div>
        <p class="paper-date">PARIS · 2026 · ÉDITION DU MATIN</p>
        <h2 class="paper-flash-title">LE CHRONIQUEUR</h2>
        <p class="paper-sub">Impression de l'édition spéciale en cours...</p>
        <div class="ink-line"></div>
      </section>
    </main>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Playfair+Display:wght@900&display=swap');

.story-stage {
  --bg: #09090b;
  --surface: #0e0e11;
  --border: #222226;
  --text: #f4f4f5;
  --muted: #71717a;
  --accent: #38bdf8;
  --danger: #ef4444;

  position: fixed;
  inset: 0;
  z-index: 9999;
  background-color: var(--bg);
  color: var(--text);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Inter', sans-serif;
  overflow: hidden;
  cursor: pointer;
  transition:
    background-color 0.85s cubic-bezier(0.22, 1, 0.36, 1),
    color 0.85s ease;
}

/* Grille cyber subtile héritée de index.vue */
.cyber-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, rgba(56, 189, 248, 0.04) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(56, 189, 248, 0.04) 1px, transparent 1px);
  background-size: 42px 42px;
  pointer-events: none;
  transition: opacity 0.6s ease;
}

.narrative-container {
  position: relative;
  z-index: 2;
  width: 90%;
  max-width: 660px;
  opacity: 0;
  transform: translateY(14px);
  transition: opacity 0.7s ease, transform 0.7s ease;
}

.phase-wonder .narrative-container,
.phase-glitch .narrative-container,
.phase-paper-shift .narrative-container {
  opacity: 1;
  transform: translateY(0);
}

/* Barre supérieure */
.telemetry-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  color: var(--accent);
  margin-bottom: 1.25rem;
  transition: color 0.3s ease;
}

.phase-glitch .telemetry-bar {
  color: var(--danger);
}

.phase-paper-shift .telemetry-bar {
  opacity: 0;
}

.year-counter strong {
  font-size: 0.95rem;
}

/* Carte narrative 2048 */
.story-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 2.25rem 2rem;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
  transition: border-color 0.3s ease, transform 0.15s ease;
}

.phase-glitch .story-card {
  border-color: var(--danger);
  box-shadow: 0 0 35px rgba(239, 68, 68, 0.2);
}

.story-title {
  font-weight: 600;
  font-size: clamp(1.5rem, 3vw, 2.1rem);
  line-height: 1.2;
  letter-spacing: -0.02em;
  margin: 0 0 1.15rem;
}

.story-lead {
  font-size: 1.05rem;
  line-height: 1.7;
  color: #d4d4d8;
  margin: 0 0 1.75rem;
}

.visions-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-bottom: 1.75rem;
}

.vision-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.4rem 0.75rem;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border);
  border-radius: 999px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
  color: #a1a1aa;
}

.vision-pill .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}

.phase-glitch .vision-pill .dot {
  background: var(--danger);
}

.footer-hint {
  border-top: 1px solid var(--border);
  padding-top: 1rem;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
  color: var(--muted);
}

.alert-text {
  color: var(--danger);
  font-weight: 600;
}

/* Animation de secousse / glitch lors du retour brutal */
.is-glitching .narrative-container {
  animation: temporalShake 0.22s infinite;
}

@keyframes temporalShake {
  0% { transform: translate(0, 0) skewX(0deg); }
  25% { transform: translate(-3px, 1px) skewX(-1deg); }
  50% { transform: translate(3px, -1px) skewX(1deg); }
  75% { transform: translate(-2px, -1px) skewX(0.5deg); }
  100% { transform: translate(0, 0) skewX(0deg); }
}

/* ========================================================= */
/* PHASE FINALE : TRANSFORMATION VERS LE PAPIER JOURNAL       */
/* ========================================================= */
.story-stage.phase-paper-shift {
  background-color: #f3ede2;
  color: #181715;
}

.phase-paper-shift .cyber-grid {
  opacity: 0;
}

.paper-preview-transition {
  text-align: center;
  padding: 2rem 1rem;
  animation: inkAppear 0.65s ease forwards;
}

.ink-line {
  height: 3px;
  border-top: 2px solid #181715;
  border-bottom: 1px solid #181715;
  margin: 1.25rem auto;
  max-width: 480px;
}

.paper-date {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.74rem;
  letter-spacing: 0.14em;
  color: #4a453e;
  margin: 0 0 0.5rem;
}

.paper-flash-title {
  font-family: 'Playfair Display', Georgia, serif;
  font-weight: 900;
  font-size: clamp(2.2rem, 5vw, 3.6rem);
  letter-spacing: 0.05em;
  margin: 0;
  color: #181715;
}

.paper-sub {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.75rem;
  color: #6b655c;
  margin: 0.75rem 0 0;
}

@keyframes inkAppear {
  from {
    opacity: 0;
    transform: scale(0.96);
    filter: blur(4px);
  }
  to {
    opacity: 1;
    transform: scale(1);
    filter: blur(0);
  }
}
</style>