<script setup lang="ts">
import { ref, computed } from 'vue'
import { CHALLENGES } from '~/utils/challenges'

const route = useRoute()
const isMobileMenuOpen = ref(false)

// L'intro plein écran (/) masque le bandeau pour préserver l'effet de téléportation
const isIntroRoute = computed(() => route.path === '/')

// Décalage du conteneur principal sur /defis pour que le scroll snap ne passe pas sous le bandeau gauche
const isMuseumRoute = computed(() => route.path === '/defis')
</script>

<template>
  <div class="layout" :class="{ 'has-sidebar': !isIntroRoute }">
    <!-- Bouton menu mobile -->
    <button
      v-if="!isIntroRoute"
      class="mobile-toggle"
      aria-label="Ouvrir la liste des défis"
      @click="isMobileMenuOpen = !isMobileMenuOpen"
    >
      {{ isMobileMenuOpen ? '[X] FERMER' : '[=] DÉFIS' }}
    </button>

    <!-- BANDEAU LATÉRAL GAUCHE DES DÉFIS -->
    <aside
      v-if="!isIntroRoute"
      class="left-sidebar"
      :class="{ 'is-open': isMobileMenuOpen }"
    >
      <div class="sidebar-header">
        <NuxtLink to="/" class="brand" @click="isMobileMenuOpen = false">
          <span class="brand-dot" />
          <span>NUIT DE L'INFO</span>
        </NuxtLink>
        <div class="edition-tag">20ÈME ÉDITION // 2046</div>
      </div>

      <nav class="sidebar-nav" aria-label="Navigation principale">
        <NuxtLink
          to="/defis"
          class="nav-item museum-link"
          @click="isMobileMenuOpen = false"
        >
          <span class="nav-icon">★</span>
          <span>MUSÉE 2046</span>
        </NuxtLink>

        <div class="sidebar-section-title">
          &gt; DÉFIS RELEVÉS ({{ CHALLENGES.length }})
        </div>

        <div class="challenges-list">
          <NuxtLink
            v-for="(challenge, idx) in CHALLENGES"
            :key="challenge.slug"
            :to="`/defis/${challenge.slug}`"
            class="challenge-item"
            @click="isMobileMenuOpen = false"
          >
            <span class="challenge-num">#{{ String(idx + 1).padStart(2, '0') }}</span>
            <span class="challenge-name">{{ challenge.title }}</span>
          </NuxtLink>
        </div>
      </nav>

      <div class="sidebar-footer">
        <NuxtLink to="/" class="reboot-link" @click="isMobileMenuOpen = false">
          &lt;&lt; REJOUER L'INTRO
        </NuxtLink>
      </div>
    </aside>

    <!-- CONTENU PRINCIPAL -->
    <main
      class="main-wrapper"
      :class="{
        'is-intro': isIntroRoute,
        'is-museum': isMuseumRoute
      }"
    >
      <div :class="isIntroRoute || isMuseumRoute ? 'full-viewport' : 'page-container'">
        <slot />
      </div>
    </main>
  </div>
</template>

<style>
@import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap');

:root {
  color-scheme: dark;
  --bg: #070811;
  --surface: #0f1224;
  --panel-alt: #141830;
  --border: #00f5d4;
  --text: #e2e8f0;
  --muted: #94a3b8;
  --accent: #00f5d4;
  /* Reprises de l'ancienne palette, gardees par les pages defis (musee, exemple, planche). */
  --ok: #34d399;
  --accent-soft: rgba(0, 245, 212, 0.14);
  --pink: #ff2a85;
  --yellow: #fee440;
  --sidebar-width: 280px;
}

* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--text);
  font-family: 'VT323', monospace;
  -webkit-font-smoothing: none;
  line-height: 1.5;
}

a {
  color: inherit;
  text-decoration: none;
}

.layout {
  min-height: 100vh;
  display: flex;
}

/* BANDEAU GAUCHE PIXEL ART */
.left-sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: var(--sidebar-width);
  background: var(--surface);
  border-right: 4px solid var(--border);
  box-shadow: 6px 0 0 #000000;
  z-index: 80;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 1.25rem 1rem;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--accent) var(--bg);
}

.sidebar-header {
  border-bottom: 3px solid rgba(0, 245, 212, 0.25);
  padding-bottom: 1rem;
  margin-bottom: 1rem;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.72rem;
  color: var(--accent);
  text-shadow: 2px 2px 0 #000;
}

.brand-dot {
  width: 10px;
  height: 10px;
  flex-shrink: 0;
  background: var(--pink);
  box-shadow: 0 0 8px var(--pink);
}

.edition-tag {
  margin-top: 0.65rem;
  display: inline-block;
  padding: 0.25rem 0.5rem;
  background: var(--bg);
  border: 2px solid var(--pink);
  font-family: 'Press Start 2P', monospace;
  font-size: 0.52rem;
  color: var(--yellow);
}

.sidebar-nav {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.museum-link {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.75rem 0.85rem;
  background: var(--bg);
  border: 2px solid var(--yellow);
  box-shadow: 3px 3px 0 #000;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.65rem;
  color: var(--yellow);
  transition: transform 0.1s steps(2), background 0.1s steps(2);
}

.museum-link:hover,
.museum-link.router-link-exact-active {
  background: var(--yellow);
  color: #070811;
  transform: translate(-1px, -1px);
}

.sidebar-section-title {
  margin-top: 1rem;
  margin-bottom: 0.35rem;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.56rem;
  color: var(--pink);
  letter-spacing: 0.04em;
}

.challenges-list {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.challenge-item {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.65rem 0.75rem;
  background: var(--panel-alt);
  border: 2px solid rgba(0, 245, 212, 0.3);
  box-shadow: 3px 3px 0 #000;
  transition: all 0.1s steps(2);
}

.challenge-item:hover,
.challenge-item.router-link-active {
  border-color: var(--accent);
  background: rgba(0, 245, 212, 0.14);
  transform: translate(2px, 0);
}

.challenge-num {
  font-family: 'Press Start 2P', monospace;
  font-size: 0.55rem;
  color: var(--accent);
  padding-top: 0.25rem;
}

.challenge-name {
  font-size: 1.3rem;
  line-height: 1.2;
  color: var(--text);
}

.challenge-item.router-link-active .challenge-name {
  color: var(--yellow);
}

.sidebar-footer {
  margin-top: 1.25rem;
  padding-top: 0.9rem;
  border-top: 2px dashed rgba(0, 245, 212, 0.3);
}

.reboot-link {
  display: block;
  text-align: center;
  padding: 0.6rem;
  background: var(--bg);
  border: 2px solid var(--muted);
  font-family: 'Press Start 2P', monospace;
  font-size: 0.55rem;
  color: var(--muted);
  transition: all 0.1s steps(2);
}

.reboot-link:hover {
  border-color: var(--pink);
  color: var(--pink);
}

/* ZONE DE CONTENU À DROITE DU BANDEAU */
.main-wrapper {
  flex: 1;
  margin-left: var(--sidebar-width);
  min-height: 100vh;
}

.main-wrapper.is-intro {
  margin-left: 0;
}

.full-viewport {
  width: 100%;
  height: 100vh;
}

.page-container {
  max-width: 980px;
  margin: 0 auto;
  padding: 2.5rem 2rem 4rem;
}

/* RESPONSIVE MOBILE */
.mobile-toggle {
  display: none;
  position: fixed;
  bottom: 1rem;
  left: 1rem;
  z-index: 95;
  padding: 0.7rem 1rem;
  background: var(--pink);
  color: #fff;
  border: 3px solid #fff;
  box-shadow: 4px 4px 0 #000;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.65rem;
  cursor: pointer;
}

@media (max-width: 860px) {
  .mobile-toggle {
    display: block;
  }

  .left-sidebar {
    transform: translateX(-105%);
    transition: transform 0.2s steps(4);
  }

  .left-sidebar.is-open {
    transform: translateX(0);
  }

  .main-wrapper {
    margin-left: 0;
  }
}
</style>