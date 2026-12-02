<script setup lang="ts">
// 1. Déclarez vos variables réactives ici
const score = ref(0)

// 2. Tout ce qui utilise `window`, `document`, `localStorage` ou `<canvas>` va dans onMounted()
onMounted(() => {
  // Exemple : initialisation d'un jeu ou écouteur d'événement
})
</script>

<template>
  <div class="defi-container">
    <NuxtLink to="/" class="back-link">← Retour à l'accueil</NuxtLink>

    <h1>Titre de mon défi</h1>
    <p>Description rapide du défi.</p>

    <!-- 3. Si vous utilisez un Canvas ou une lib 100% navigateur, entourez-la de <ClientOnly> -->
    <ClientOnly>
      <div class="box">
        <p>Score : {{ score }}</p>
        <button @click="score++">+1</button>
      </div>
      <template #fallback>
        <p>Chargement...</p>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
.defi-container {
  max-width: 800px;
}

.back-link {
  display: inline-block;
  color: var(--accent);
  margin-bottom: 1rem;
}

.box {
  padding: 1.25rem;
  border-radius: 12px;
  background: var(--surface);
  border: 1px solid var(--border);
}
</style>
