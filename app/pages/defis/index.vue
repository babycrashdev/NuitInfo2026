<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { chargerJournal, formatTaux, statutPublication } from '~/utils/serenite-audit'

const { data: health, pending } = await useFetch('/api/health')

// Réussites officielles du Musée de l'Humanité (2006 - 2046) :
// Présentées comme des triomphes radieux, mais profondément dystopiques.
const achievements = [
  {
    slug: 'projet-helios-omega',
    codeId: 'SALLE-01 // PAix-ABSOLUE',
    hall: 'GALERIE DE LA SÉCURITÉ GLOBALE',
    title: 'SYSTÈME ORBITAL « HÉLIOS-OMÉGA »',
    tagline: '« La paix mondiale garantie en 0,4 seconde chrono ! »',
    award: 'GRAND PRIX LÉPINE DE LA DISSUASION 2039',
    description:
      'Fini les bombes nucléaires archaïques et leurs radiations salissantes ! Grâce à nos 48 lentilles solaires à singularité gravitationnelle, n’importe quelle capitale turbulente peut désormais être vitrifiée proprement depuis l’orbite avant même la fin d’un journal télévisé. Zéro guerre déclarée depuis 2041 : un triomphe diplomatique total.',
    propagandaMetric: '99,98% DE CONFORMITÉ GÉOPOLITIQUE'
  },
  {
    slug: 'neuropass-serenite',
    codeId: 'SALLE-02 // BONHEUR-CERTIFIÉ',
    hall: 'PAVILLON DU BIEN-ÊTRE COGNITIF',
    title: 'IMPLANT NEURAL « SÉRÉNITÉ+ »',
    tagline: '« La tristesse et l’esprit critique enfin éradiqués ! »',
    award: 'MÉDAILLE D’OR DE LA SANTÉ MENTALE 2042',
    description:
      'Pourquoi souffrir d’anxiété climatique ou de doutes existentiels quand un simple micro-courant cortical remplace vos émotions négatives par une gratitude permanente envers votre employeur ? Avec l’abonnement Sérénité+ (dès 149 €/mois, saisie automatique sur salaire), 100 % des citoyens déclarent être « extrêmement heureux ».',
    propagandaMetric: '100% DE CITOYENS « EXTRÊMEMENT HEUREUX »',
    // Chiffre contrôlé par le défi Data Detective (BGH) : /defis/data-detective
    audit: true
  },
  {
    slug: 'ecopur-biocycle',
    codeId: 'SALLE-03 // ZÉRO-DÉCHET',
    hall: 'HALL DE L’ÉCOLOGIE CIRCULAIRE',
    title: 'PROGRAMME « BIOCYCLE CITOYEN »',
    tagline: '« Même après la retraite, vous restez utile à la planète ! »',
    award: 'PRIX VERT DE L’ÉCONOMIE CIRCULAIRE 2044',
    description:
      'Pour résoudre définitivement la crise des retraites et l’épuisement des sols agricoles, chaque citoyen atteignant 68 ans ou un score social inférieur à 400 est joyeusement reconverti en engrais organique haute performance. Une boucle écologique 100 % naturelle qui nourrit nos vergers urbains.',
    propagandaMetric: '100% DE VALORISATION BIOLOGIQUE'
  },
  {
    slug: 'atmos-premium-air',
    codeId: 'SALLE-04 // AIR-PUR-PRIVÉ',
    hall: 'SALLE DES RESSOURCES BREVETÉES',
    title: 'OXYGÈNE EN BOUTEILLE « ATMOS-GOLD »',
    tagline: '« Respirez l’air authentique du XXe siècle ! »',
    award: 'INNOVATION DE L’ANNÉE 2045',
    description:
      'Suite à la privatisation réussie de la troposphère, nos dômes filtrants offrent aux abonnés Premium un air enrichi à 21 % d’oxygène pur, sans particules de plastique ni soufre industriel. Pour les citoyens sans abonnement, la respiration en zone extérieure reste gracieusement tolérée jusqu’à 15 minutes par jour.',
    propagandaMetric: 'BREVET DÉPOSÉ SUR 100% DE L’ATMOSPHÈRE'
  },
  {
    slug: 'chrono-travail-infini',
    codeId: 'SALLE-05 // PRODUCTIVITÉ-MAX',
    hall: 'GALERIE DU PROGRÈS ÉCONOMIQUE',
    title: 'SUPPRESSION DU SOMMEIL « NO-REST »',
    tagline: '« Trois fois plus de temps pour produire et consommer ! »',
    award: 'PALME D’OR DE LA CROISSANCE 2046',
    description:
      'Dormir 8 heures par nuit était un gaspillage archaïque hérité de l’âge de pierre. Grâce à la nano-synthèse caféinée injectée dans l’eau potable municipale, l’Humanité travaille désormais 22 heures sur 24 dans la joie et la bonne humeur, propulsant le PIB mondial vers des sommets historiques.',
    propagandaMetric: '+310% DE PIB PAR HABITANT'
  }
]

// Boucle infinie des salles du musée
const loopMultiplier = 4
const infiniteSlides = computed(() => {
  const list = []
  for (let i = 0; i < loopMultiplier; i++) {
    for (const item of achievements) {
      list.push({ ...item, uniqueKey: `${i}-${item.slug}` })
    }
  }
  return list
})

const scrollContainer = ref<HTMLElement | null>(null)
const activeSlideIndex = ref(0)

const handleScroll = () => {
  const el = scrollContainer.value
  if (!el || achievements.length === 0) return

  const vh = el.clientHeight
  const scrollTop = el.scrollTop
  const currentIndex = Math.round(scrollTop / vh)
  activeSlideIndex.value = currentIndex

  const totalItems = achievements.length
  const maxSafeIndex = totalItems * (loopMultiplier - 1)

  if (currentIndex > maxSafeIndex) {
    const equivalentIndex = ((currentIndex - 1) % totalItems) + 1
    el.scrollTo({
      top: equivalentIndex * vh,
      behavior: 'instant' as ScrollBehavior
    })
  }
}

const scrollToSlide = (targetIndex: number) => {
  const el = scrollContainer.value
  if (!el) return
  el.scrollTo({
    top: targetIndex * el.clientHeight,
    behavior: 'smooth'
  })
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'ArrowDown' || e.key === 'PageDown') {
    e.preventDefault()
    scrollToSlide(activeSlideIndex.value + 1)
  } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
    e.preventDefault()
    if (activeSlideIndex.value > 0) {
      scrollToSlide(activeSlideIndex.value - 1)
    }
  }
}

// Défi Data Detective : statut du chiffre de la SALLE-02 après décisions de l'auditeur
const audit = ref<ReturnType<typeof statutPublication> | null>(null)
const auditStamp = computed(() => {
  const a = audit.value
  if (!a || a.etat === 'officiel') return null
  if (a.etat === 'conteste') return { cls: 'stamp-conteste', text: '⚠ CHIFFRE CONTESTÉ — À VÉRIFIER' }
  if (a.etat === 'corrige') return { cls: 'stamp-corrige', text: `CORRIGÉ PAR AUDIT : ${formatTaux(a.taux)}` }
  return { cls: 'stamp-partiel', text: `CORRIGÉ PARTIELLEMENT : ${formatTaux(a.taux)}` }
})

const currentItemIndex = computed(() => {
  if (activeSlideIndex.value === 0 || achievements.length === 0) return -1
  return (activeSlideIndex.value - 1) % achievements.length
})

const route = useRoute()

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  audit.value = statutPublication(chargerJournal())
  // Lien profond /defis?salle=N (retour depuis la page Data Detective)
  const salle = Number(route.query.salle)
  if (Number.isInteger(salle) && salle >= 1 && salle <= achievements.length) {
    requestAnimationFrame(() => {
      const el = scrollContainer.value
      if (el) el.scrollTo({ top: salle * el.clientHeight, behavior: 'instant' as ScrollBehavior })
    })
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="museum-showcase">
    <!-- Rideaux d'ouverture CRT à l'arrivée -->
    <div class="crt-open-top"></div>
    <div class="crt-open-bottom"></div>

    <!-- Décor cyber-pixel & Scanlines -->
    <div class="background-grid"></div>
    <div class="ambient-glow"></div>
    <div class="crt-scanlines"></div>

    <!-- Barre HUD supérieure (décalée après le bandeau gauche sur desktop) -->
    <header class="top-hud">
      <div class="hud-left">
        <span class="year-pill">2006 — 2046</span>
        <span class="hud-title">MUSÉE OFFICIEL DES RÉUSSITES DE L'HUMANITÉ</span>
      </div>

      <div class="hud-right">
        <div class="api-status">
          <span class="dot" :class="{ ok: health?.status === 'ok', err: !pending && health?.status !== 'ok' }"></span>
          <span v-if="pending">SYNCHRO...</span>
          <span v-else-if="health?.status === 'ok'">MINISTÈRE: EN LIGNE</span>
          <span v-else>ARCHIVES LOCALES</span>
        </div>
      </div>
    </header>

    <!-- Indicateur latéral droit des salles du musée -->
    <nav class="side-nav" aria-label="Salles du musée">
      <button
        class="nav-dot hero-dot"
        :class="{ active: activeSlideIndex === 0 }"
        title="Hall d'entrée du Musée"
        @click="scrollToSlide(0)"
      >
        <span class="nav-label">HALL D'ENTRÉE</span>
      </button>

      <div class="nav-divider"></div>

      <button
        v-for="(ach, idx) in achievements"
        :key="ach.slug"
        class="nav-dot"
        :class="{ active: currentItemIndex === idx }"
        :title="ach.title"
        @click="scrollToSlide(idx + 1)"
      >
        <span class="nav-label">SALLE 0{{ idx + 1 }}</span>
      </button>
    </nav>

    <!-- Conteneur de Scroll Infini (Snap plein écran) -->
    <main ref="scrollContainer" class="snap-container" @scroll="handleScroll">
      <!-- SLIDE 0 : Hall d'entrée du Musée -->
      <section class="snap-slide hero-slide" :class="{ 'is-active': activeSlideIndex === 0 }">
        <div class="slide-inner">
          <div class="arrival-badge">
            <span class="pulse-ring"></span>
            EXPOSITION PERMANENTE // BONHEUR OBLIGATOIRE
          </div>

          <h1 class="hero-title">
            MUSÉE DES RÉUSSITES<br />
            <span class="gradient-text">DE L'HUMANITÉ [2046]</span>
          </h1>

          <p class="hero-subtitle">
            Bienvenue, visiteur de 2026 ! Admirez comment nos savants un peu fous et nos conglomérats visionnaires ont résolu tous les problèmes du monde grâce à des innovations merveilleuses*.
          </p>

          <p class="disclaimer-pixel">
            *Toute pensée critique envers les œuvres exposées entraînera un ajustement immédiat de votre score citoyen.
          </p>

          <button class="explore-btn" @click="scrollToSlide(1)">
            <span>COMMENCER LA VISITE GUIDÉE</span>
            <span class="arrow-down">▼</span>
          </button>
        </div>
      </section>

      <!-- SLIDES SUIVANTES : Réussites dystopiques de l'Humanité -->
      <section
        v-for="(item, index) in infiniteSlides"
        :key="item.uniqueKey"
        class="snap-slide achievement-slide"
        :class="{ 'is-active': activeSlideIndex === index + 1 }"
      >
        <div class="achievement-card">
          <!-- Barre de fenêtre rétro -->
          <div class="card-window-bar">
            <span class="code-id">{{ item.codeId }}</span>
            <span class="status-badge">★ {{ item.award }}</span>
          </div>

          <div class="card-body">
            <div class="hall-origin">
              &gt; {{ item.hall }}
            </div>

            <h2 class="achievement-title">{{ item.title }}</h2>
            <p class="achievement-tagline">{{ item.tagline }}</p>

            <div class="separator"></div>

            <p class="achievement-desc">
              {{ item.description }}
            </p>

            <div class="card-footer-bar">
              <div class="metric-group">
                <div class="metric-pill" :class="{ 'is-audited': item.audit && auditStamp }">
                  <span class="metric-dot"></span>
                  <span>{{ item.propagandaMetric }}</span>
                </div>
                <span v-if="item.audit && auditStamp" class="audit-stamp" :class="auditStamp.cls">
                  {{ auditStamp.text }}
                </span>
                <NuxtLink v-if="item.audit" to="/defis/data-detective" class="audit-btn">
                  [?] VÉRIFIER CE CHIFFRE
                </NuxtLink>
              </div>

              <button class="next-hint-btn" @click="scrollToSlide(index + 2)">
                SALLE SUIVANTE [▼]
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap');

.museum-showcase {
  --bg-dark: #070811;
  --panel-bg: #0f1224;
  --neon-cyan: #00f5d4;
  --neon-pink: #ff2a85;
  --neon-yellow: #fee440;
  --text-main: #e2e8f0;
  --text-muted: #94a3b8;

  position: relative;
  width: 100%;
  height: 100vh;
  background-color: var(--bg-dark);
  color: var(--text-main);
  font-family: 'VT323', monospace;
  -webkit-font-smoothing: none;
  overflow: hidden;
}

/* Rideaux d'ouverture CRT */
.crt-open-top,
.crt-open-bottom {
  position: fixed;
  left: 0;
  right: 0;
  height: 50vh;
  background: #070811;
  z-index: 100;
  pointer-events: none;
}

.crt-open-top {
  top: 0;
  border-bottom: 3px solid var(--neon-cyan);
  animation: openCrtTop 0.5s cubic-bezier(0.7, 0, 0.3, 1) forwards;
}

.crt-open-bottom {
  bottom: 0;
  border-top: 3px solid var(--neon-pink);
  animation: openCrtBottom 0.5s cubic-bezier(0.7, 0, 0.3, 1) forwards;
}

@keyframes openCrtTop {
  0% { transform: translateY(0); }
  100% { transform: translateY(-105%); }
}

@keyframes openCrtBottom {
  0% { transform: translateY(0); }
  100% { transform: translateY(105%); }
}

/* Grille Pixel Art 32x32 */
.background-grid {
  position: absolute;
  inset: -40px;
  background-size: 32px 32px;
  background-image:
    linear-gradient(to right, rgba(0, 245, 212, 0.07) 2px, transparent 2px),
    linear-gradient(to bottom, rgba(0, 245, 212, 0.07) 2px, transparent 2px);
  mask-image: radial-gradient(circle at center, black 50%, transparent 92%);
  -webkit-mask-image: radial-gradient(circle at center, black 50%, transparent 92%);
  pointer-events: none;
}

.ambient-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 680px;
  height: 380px;
  background: radial-gradient(circle, rgba(254, 228, 64, 0.12) 0%, rgba(255, 42, 133, 0.12) 50%, transparent 75%);
  filter: blur(45px);
  pointer-events: none;
}

.crt-scanlines {
  position: fixed;
  inset: 0;
  background: linear-gradient(
    rgba(18, 16, 16, 0) 50%,
    rgba(0, 0, 0, 0.25) 50%
  );
  background-size: 100% 4px;
  pointer-events: none;
  z-index: 60;
}

/* HUD Supérieur */
.top-hud {
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  z-index: 50;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.15rem 2rem;
  pointer-events: none;
}

.hud-left,
.hud-right {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  pointer-events: auto;
}

.year-pill {
  padding: 0.45rem 0.75rem;
  background: var(--neon-yellow);
  color: #070811;
  border: 2px solid #ffffff;
  box-shadow: 3px 3px 0px #000000;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.62rem;
}

.hud-title {
  font-family: 'Press Start 2P', monospace;
  font-size: 0.58rem;
  color: var(--neon-cyan);
  text-shadow: 2px 2px 0px #000000;
}

.api-status {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.45rem 0.85rem;
  background: var(--panel-bg);
  border: 2px solid var(--neon-cyan);
  box-shadow: 3px 3px 0px #000000;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.58rem;
  color: var(--text-main);
}

.dot {
  width: 8px;
  height: 8px;
  background: #64748b;
}

.dot.ok {
  background: var(--neon-cyan);
  box-shadow: 0 0 8px var(--neon-cyan);
}

.dot.err {
  background: var(--neon-yellow);
}

/* Navigation latérale droite */
.side-nav {
  position: fixed;
  right: 1.75rem;
  top: 50%;
  transform: translateY(-50%);
  z-index: 50;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.75rem;
}

.nav-divider {
  width: 14px;
  height: 3px;
  background: var(--neon-pink);
  margin: 0.15rem 0;
}

.nav-dot {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  background: transparent;
  border: none;
  padding: 4px;
  cursor: pointer;
}

.nav-dot::after {
  content: '';
  width: 10px;
  height: 10px;
  background: #1e293b;
  border: 2px solid var(--neon-cyan);
  box-shadow: 2px 2px 0px #000;
  transition: all 0.15s steps(2);
}

.nav-dot.active::after {
  height: 26px;
  background: var(--neon-yellow);
  border-color: #ffffff;
  box-shadow: 2px 2px 0px var(--neon-pink);
}

.nav-label {
  position: absolute;
  right: 26px;
  white-space: nowrap;
  padding: 0.4rem 0.7rem;
  background: var(--panel-bg);
  border: 2px solid var(--neon-cyan);
  box-shadow: 3px 3px 0px #000000;
  color: var(--neon-cyan);
  font-family: 'Press Start 2P', monospace;
  font-size: 0.55rem;
  opacity: 0;
  transform: translateX(6px);
  pointer-events: none;
  transition: all 0.15s steps(2);
}

.nav-dot:hover .nav-label {
  opacity: 1;
  transform: translateX(0);
}

/* Conteneur Scroll Snap */
.snap-container {
  position: absolute;
  inset: 0;
  z-index: 2;
  height: 100vh;
  overflow-y: scroll;
  scroll-snap-type: y mandatory;
  scroll-behavior: smooth;
  scrollbar-width: none;
}

.snap-container::-webkit-scrollbar {
  display: none;
}

.snap-slide {
  height: 100vh;
  width: 100%;
  scroll-snap-align: start;
  scroll-snap-stop: always;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
}

.slide-inner,
.achievement-card {
  opacity: 0.25;
  transform: translateY(20px) scale(0.97);
  transition: all 0.4s steps(6);
}

.snap-slide.is-active .slide-inner,
.snap-slide.is-active .achievement-card {
  opacity: 1;
  transform: translateY(0) scale(1);
}

/* SLIDE 0 : HERO DU MUSÉE */
.slide-inner {
  max-width: 760px;
  text-align: center;
}

.arrival-badge {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 0.55rem 1.1rem;
  background: var(--panel-bg);
  border: 2px solid var(--neon-yellow);
  box-shadow: 4px 4px 0px #000000;
  color: var(--neon-yellow);
  font-family: 'Press Start 2P', monospace;
  font-size: 0.62rem;
  margin-bottom: 1.75rem;
}

.pulse-ring {
  width: 8px;
  height: 8px;
  background: var(--neon-pink);
  animation: blinkStep 0.8s steps(2) infinite;
}

.hero-title {
  font-family: 'Press Start 2P', monospace;
  font-size: clamp(1.3rem, 2.8vw, 2.05rem);
  line-height: 1.45;
  color: #ffffff;
  text-shadow: 4px 4px 0px #000000;
  margin: 0 0 1.5rem;
}

.gradient-text {
  color: var(--neon-cyan);
  text-shadow: 4px 4px 0px var(--neon-pink);
}

.hero-subtitle {
  font-size: 1.6rem;
  line-height: 1.38;
  color: var(--text-main);
  max-width: 54ch;
  margin: 0 auto 1rem;
}

.disclaimer-pixel {
  font-size: 1.25rem;
  color: var(--neon-pink);
  margin: 0 auto 2.25rem;
}

.explore-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.9rem;
  padding: 1rem 1.75rem;
  background: var(--neon-yellow);
  color: #070811;
  border: 3px solid #ffffff;
  box-shadow: 6px 6px 0px var(--neon-pink);
  font-family: 'Press Start 2P', monospace;
  font-size: 0.75rem;
  cursor: pointer;
  transition: transform 0.1s steps(2), box-shadow 0.1s steps(2);
}

.explore-btn:hover {
  transform: translate(-2px, -2px);
  background: var(--neon-cyan);
  box-shadow: 8px 8px 0px var(--neon-pink);
}

.explore-btn:active {
  transform: translate(3px, 3px);
  box-shadow: 2px 2px 0px var(--neon-pink);
}

.arrow-down {
  animation: bounceDown 0.8s steps(2) infinite;
}

@keyframes bounceDown {
  0%, 49% { transform: translateY(0); }
  50%, 100% { transform: translateY(4px); }
}

@keyframes blinkStep {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0.2; }
}

/* CARTE RÉUSSITE DYSTOPIQUE */
.achievement-card {
  width: 100%;
  max-width: 760px;
  background: var(--panel-bg);
  border: 4px solid var(--neon-yellow);
  box-shadow:
    10px 10px 0px #000000,
    inset 0 0 24px rgba(254, 228, 64, 0.08);
}

.card-window-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 1.25rem;
  background: var(--neon-yellow);
  color: #070811;
  border-bottom: 4px solid #000000;
}

.code-id {
  font-family: 'Press Start 2P', monospace;
  font-size: 0.65rem;
}

.status-badge {
  font-family: 'Press Start 2P', monospace;
  font-size: 0.56rem;
  padding: 0.28rem 0.55rem;
  background: #070811;
  color: var(--neon-cyan);
}

.card-body {
  padding: 2.15rem 2.4rem;
}

.hall-origin {
  font-family: 'Press Start 2P', monospace;
  font-size: 0.62rem;
  color: var(--neon-pink);
  margin-bottom: 0.9rem;
  line-height: 1.5;
}

.achievement-title {
  font-family: 'Press Start 2P', monospace;
  font-size: clamp(1.05rem, 2.3vw, 1.5rem);
  line-height: 1.4;
  margin: 0 0 0.7rem;
  color: #ffffff;
  text-shadow: 3px 3px 0px #000000;
}

.achievement-tagline {
  font-size: 1.5rem;
  color: var(--neon-cyan);
  margin: 0;
}

.separator {
  height: 4px;
  background: repeating-linear-gradient(
    90deg,
    var(--neon-yellow) 0px,
    var(--neon-yellow) 8px,
    transparent 8px,
    transparent 14px
  );
  margin: 1.4rem 0;
}

.achievement-desc {
  font-size: 1.5rem;
  line-height: 1.42;
  color: #cbd5e1;
  margin: 0 0 2rem;
}

.card-footer-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.metric-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.65rem 1rem;
  background: #070811;
  border: 2px solid var(--neon-cyan);
  font-family: 'Press Start 2P', monospace;
  font-size: 0.58rem;
  color: var(--neon-cyan);
}

.metric-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}

.metric-pill.is-audited span:last-child {
  text-decoration: line-through;
  text-decoration-color: var(--neon-pink);
  text-decoration-thickness: 2px;
}

.audit-stamp {
  padding: 0.5rem 0.7rem;
  border: 3px solid currentColor;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.55rem;
  transform: rotate(-3deg);
  background: #070811;
}

.stamp-corrige { color: var(--neon-cyan); }
.stamp-partiel { color: #7dd3fc; }
.stamp-conteste { color: var(--neon-yellow); animation: stampBlink 0.8s steps(2) infinite; }

@keyframes stampBlink { 50% { opacity: 0.35; } }

.audit-btn {
  padding: 0.6rem 0.8rem;
  background: var(--neon-yellow);
  border: 3px solid #000;
  box-shadow: 4px 4px 0 #000;
  color: #070811;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.55rem;
  text-decoration: none;
  transition: all 0.1s steps(2);
}

.audit-btn:hover {
  background: var(--neon-cyan);
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0 #000;
}

.metric-dot {
  width: 8px;
  height: 8px;
  background: var(--neon-pink);
}

.next-hint-btn {
  background: var(--neon-pink);
  border: 3px solid #ffffff;
  box-shadow: 4px 4px 0 #000000;
  color: #ffffff;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.65rem;
  cursor: pointer;
  padding: 0.8rem 1.15rem;
  transition: all 0.1s steps(2);
}

.next-hint-btn:hover {
  background: var(--neon-cyan);
  color: #070811;
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0 #000000;
}

@media (max-width: 860px) {
  .hud-title,
  .side-nav {
    display: none;
  }
  .card-body {
    padding: 1.5rem;
  }
}
</style>