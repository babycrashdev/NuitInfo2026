<template>
  <div class="layout">
    <header class="topbar">
      <div class="container topbar-inner">
        <NuxtLink to="/" class="brand">
          <span class="brand-dot" />
          <span>Nuit de l'Info 2026</span>
        </NuxtLink>

        <nav class="nav">
          <NuxtLink to="/" class="nav-link">Accueil</NuxtLink>
          <span aria-hidden="true"> · </span>
          <NuxtLink to="/defis/exemple" class="nav-link">Exemple Défi</NuxtLink>
        </nav>
      </div>
    </header>

    <main class="container main-content">
      <slot />
    </main>

    <footer class="footer">
      <div class="container">
        <span>Nuit de l'Info 2026 — Propulsé par Nuxt sur Cloudflare Workers</span>
      </div>
    </footer>
  </div>
</template>

<style>
:root {
  color-scheme: dark;
  --bg: #0b0f19;
  --surface: #131a2a;
  --border: #24304a;
  --text: #e6edf7;
  --muted: #94a3b8;
  --accent: #38bdf8;
  --accent-soft: rgba(56, 189, 248, 0.14);
  --ok: #34d399;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.6;
}

a {
  color: inherit;
  text-decoration: none;
}

.container {
  width: 100%;
  max-width: 1040px;
  margin: 0 auto;
  padding: 0 1.25rem;
}

.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.topbar {
  border-bottom: 1px solid var(--border);
  background: rgba(11, 15, 25, 0.85);
  backdrop-filter: blur(8px);
  position: sticky;
  top: 0;
  z-index: 20;
}

.topbar-inner {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.brand-dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: var(--accent);
  box-shadow: 0 0 12px var(--accent);
}

.nav {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.nav-link {
  padding: 0.35rem 0.7rem;
  border-radius: 8px;
  color: var(--muted);
  font-size: 0.95rem;
  transition: color 0.15s, background 0.15s;
}

.nav-link:hover,
.nav-link.router-link-active {
  color: var(--text);
  background: var(--surface);
}

.main-content {
  flex: 1;
  padding-top: 2.5rem;
  padding-bottom: 3rem;
}

.footer {
  border-top: 1px solid var(--border);
  padding: 1.25rem 0;
  color: var(--muted);
  font-size: 0.85rem;
}
</style>
