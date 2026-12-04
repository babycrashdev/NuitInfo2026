<script setup lang="ts">
const clicks = ref(0)
const clientSize = ref('Chargement...')

onMounted(() => {
  clientSize.value = `${window.innerWidth} x ${window.innerHeight} px`
})

const { data: apiData, refresh } = await useFetch('/api/health')
</script>

<template>
  <div class="defi-page">
    <NuxtLink to="/" class="back-link">← Retour à l'accueil</NuxtLink>

    <h1>Défi Exemple (Template de référence)</h1>
    <p class="lead">
      Ce fichier montre comment structurer un défi sans risque de bug SSR/hydratation.
    </p>

    <div class="panel">
      <h2>1. Interactivité Vue standard</h2>
      <p>Compteur local : <strong>{{ clicks }}</strong></p>
      <button class="btn" @click="clicks++">Incrémenter</button>
    </div>

    <div class="panel">
      <h2>2. Code navigateur uniquement (<code>window</code>, Canvas, jeux...)</h2>
      <p>
        Utilisez <code>onMounted()</code> ou la balise <code>&lt;ClientOnly&gt;</code> pour tout ce qui
        accède au DOM, à <code>window</code>, ou à <code>localStorage</code>.
      </p>
      <ClientOnly>
        <p>Taille détectée côté client : <strong>{{ clientSize }}</strong></p>
        <template #fallback>
          <p>Chargement côté client...</p>
        </template>
      </ClientOnly>
    </div>

    <div class="panel">
      <h2>3. Appel à une route serveur Nitro</h2>
      <pre>{{ apiData }}</pre>
      <button class="btn" @click="() => refresh()">Rafraîchir /api/health</button>
    </div>
  </div>
</template>

<style scoped>
/* La DA de jesse a retire la palette globale du layout : les variables que cette page
   consommait sont declarees ici, dans les tons du casino. */
.defi-page {
  --text: #f4e6c8;
  --muted: #9a8763;
  --surface: #14100c;
  --border: #2b2018;
  --accent: #c99b42;
  --accent-soft: rgba(201, 155, 66, 0.14);
  min-height: 100vh;
  padding: 2rem clamp(1rem, 5vw, 4rem);
  background: #0a070b;
  color: var(--text);
}

.back-link {
  display: inline-block;
  color: var(--accent);
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.lead {
  color: var(--muted);
}

.panel {
  margin-top: 1.25rem;
  padding: 1.25rem;
  border-radius: 14px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.panel h2 {
  margin-top: 0;
  font-size: 1.1rem;
}

.btn {
  padding: 0.5rem 0.95rem;
  border: 1px solid var(--accent);
  border-radius: 8px;
  background: var(--accent-soft);
  color: var(--text);
  font-weight: 600;
  cursor: pointer;
}

pre {
  padding: 0.75rem;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.35);
  overflow-x: auto;
  font-size: 0.85rem;
}
</style>
