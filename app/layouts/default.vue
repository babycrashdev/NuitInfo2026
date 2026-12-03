<script setup lang="ts">
import { ref, computed } from 'vue'
import { CHALLENGES } from '~/utils/challenges'

const route = useRoute()
const isMobileMenuOpen = ref(false)

const isIntroRoute = computed(() => route.path === '/')
const isMuseumRoute = computed(() => route.path === '/defis')
</script>

<template>
  <div class="layout" :class="{ 'has-sidebar': !isIntroRoute }">
    <!-- Bouton menu mobile -->
    <button
      v-if="!isIntroRoute"
      class="mobile-toggle"
      aria-label="Ouvrir la navigation"
      @click="isMobileMenuOpen = !isMobileMenuOpen"
    >
      {{ isMobileMenuOpen ? 'Fermer' : 'Index' }}
    </button>

    <!-- BANDEAU LATÉRAL GAUCHE -->
    <aside
      v-if="!isIntroRoute"
      class="left-sidebar"
      :class="{ 'is-open': isMobileMenuOpen }"
    >
      <div class="sidebar-header">
        <NuxtLink to="/" class="brand" @click="isMobileMenuOpen = false">
          NUIT DE L'INFO
        </NuxtLink>
        <div class="edition-tag">20e Édition · 2046</div>
      </div>

      <nav class="sidebar-nav" aria-label="Navigation principale">
        <NuxtLink
          to="/defis"
          class="nav-item museum-link"
          @click="isMobileMenuOpen = false"
        >
          Musée de l'Humanité
        </NuxtLink>

        <div class="sidebar-section-title">
          Archives ({{ CHALLENGES.length }})
        </div>

        <div class="challenges-list">
          <NuxtLink
            v-for="(challenge, idx) in CHALLENGES"
            :key="challenge.slug"
            :to="`/defis/${challenge.slug}`"
            class="challenge-item"
            @click="isMobileMenuOpen = false"
          >
            <span class="challenge-num">{{ String(idx + 1).padStart(2, '0') }}</span>
            <span class="challenge-name">{{ challenge.title }}</span>
          </NuxtLink>
        </div>
      </nav>

      <div class="sidebar-footer">
        <NuxtLink to="/" class="reboot-link" @click="isMobileMenuOpen = false">
          ← Saut temporel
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
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');

:root {
  color-scheme: dark;
  --bg: #09090b;
  --surface: #0e0e11;
  --border: #222226;
  --text: #f4f4f5;
  --muted: #71717a;
  --accent: #38bdf8;
  --sidebar-width: 260px;
  /* Palette de l’ancienne DA, reprise par les pages defis (musee, exemple, planche). */
  --panel-alt: #141830;
  --ok: #34d399;
  --accent-soft: rgba(56, 189, 248, 0.14);
  --pink: #ff2a85;
  --yellow: #fee440;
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
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  -webkit-font-smoothing: antialiased;
  line-height: 1.5;
}

a {
  color: inherit;
  text-decoration: none;
}

.layout {
  min-height: 100vh;
  display: flex;
  background: var(--bg);
}

/* BANDEAU GAUCHE */
.left-sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: var(--sidebar-width);
  background: var(--surface);
  border-right: 1px solid var(--border);
  z-index: 80;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 1.75rem 1.25rem;
  overflow-y: auto;
  scrollbar-width: none;
}

.left-sidebar::-webkit-scrollbar {
  display: none;
}

.sidebar-header {
  padding-bottom: 1.25rem;
  margin-bottom: 1.25rem;
  border-bottom: 1px solid var(--border);
}

.brand {
  display: block;
  font-weight: 600;
  font-size: 0.85rem;
  letter-spacing: 0.08em;
  color: var(--text);
}

.edition-tag {
  margin-top: 0.35rem;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.7rem;
  color: var(--muted);
}

.sidebar-nav {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.museum-link {
  display: block;
  padding: 0.6rem 0.75rem;
  border-radius: 6px;
  border: 1px solid var(--border);
  font-size: 0.84rem;
  font-weight: 500;
  color: var(--text);
  transition: border-color 0.2s ease, background 0.2s ease;
}

.museum-link:hover,
.museum-link.router-link-exact-active {
  background: #18181b;
  border-color: var(--accent);
}

.sidebar-section-title {
  margin-top: 1.75rem;
  margin-bottom: 0.5rem;
  padding-left: 0.5rem;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.challenges-list {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.challenge-item {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  padding: 0.5rem 0.6rem;
  border-radius: 6px;
  transition: background 0.15s ease;
}

.challenge-item:hover,
.challenge-item.router-link-active {
  background: #18181b;
}

.challenge-num {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.7rem;
  color: var(--muted);
}

.challenge-item.router-link-active .challenge-num {
  color: var(--accent);
}

.challenge-name {
  font-size: 0.84rem;
  line-height: 1.35;
  color: var(--muted);
  transition: color 0.15s ease;
}

.challenge-item:hover .challenge-name,
.challenge-item.router-link-active .challenge-name {
  color: var(--text);
}

.sidebar-footer {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border);
}

.reboot-link {
  display: block;
  padding: 0.5rem 0.6rem;
  font-size: 0.78rem;
  color: var(--muted);
  transition: color 0.15s ease;
}

.reboot-link:hover {
  color: var(--text);
}

/* ZONE DE CONTENU */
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
  max-width: 920px;
  margin: 0 auto;
  padding: 3rem 2.5rem 5rem;
}

/* RESPONSIVE MOBILE */
.mobile-toggle {
  display: none;
  position: fixed;
  bottom: 1.25rem;
  left: 1.25rem;
  z-index: 95;
  padding: 0.6rem 1rem;
  background: #18181b;
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 6px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.75rem;
  cursor: pointer;
}

@media (max-width: 860px) {
  .mobile-toggle {
    display: block;
  }

  .left-sidebar {
    transform: translateX(-105%);
    transition: transform 0.25s ease;
  }

  .left-sidebar.is-open {
    transform: translateX(0);
  }

  .main-wrapper {
    margin-left: 0;
  }
}
</style>