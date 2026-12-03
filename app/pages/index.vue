<script setup lang="ts">
import { CHALLENGES } from '~/utils/challenges'

const { data: health, pending } = await useFetch('/api/health')

const CHEMINS_TERMINAL = [
  { url: '/', quoi: 'cette page' },
  { url: '/site', quoi: 'le musée des réussites humaines' },
  { url: '/defis/musee', quoi: 'le musée, page officielle' },
  { url: '/defis/exemple', quoi: 'page de démonstration' },
  { url: '/defis/lecture-css', quoi: 'planche d’essai du rendu terminal' },
]
</script>

<template>
  <div class="home">
    <section class="hero">
      <div class="badge">Infrastructure prête • Déploiement auto sur main</div>
      <h1>Nuit de l'Info 2026</h1>
      <p class="subtitle">
        Page d'accueil temporaire en attendant le sujet national.
        Le socle Nuxt + Nitro + Cloudflare Workers est en ligne sur
        <code>nuitdelinfo.babycrash.fr</code>.
      </p>

      <div class="status-card">
        <div>
          <span class="status-label">API Nitro / Workers :</span>
          <span v-if="pending" class="status-pill">Vérification...</span>
          <span v-else-if="health?.status === 'ok'" class="status-pill ok">
            En ligne ({{ health.timestamp }})
          </span>
          <span v-else class="status-pill err">Hors ligne</span>
        </div>
      </div>
    </section>

    <section class="section">
      <h2>Version terminal</h2>
      <p class="lead">
        Le même site, en texte et en couleurs, pour un terminal à 80 colonnes : le serveur
        rend la page demandée puis la convertit, aucune balise ne sort du serveur.
      </p>
      <p class="muted">
        Ajoutez <code>-sL</code> devant n'importe quel chemin du site.
      </p>
      <ul>
        <li v-for="chemin in CHEMINS_TERMINAL" :key="chemin.url">
          <code>curl -sL https://nuitdelinfo.babycrash.fr{{ chemin.url }}</code>
          <span class="muted"> — {{ chemin.quoi }}</span>
        </li>
      </ul>
    </section>

    <section class="section">
      <h2>Défis de l'équipe</h2>
      <p class="muted">
        Chaque défi vit dans sa propre page sous <code>app/pages/defis/</code> pour éviter les conflits Git.
      </p>

      <div class="grid">
        <NuxtLink
          v-for="challenge in CHALLENGES"
          :key="challenge.slug"
          :to="`/defis/${challenge.slug}`"
          class="card"
        >
          <div class="card-head">
            <h3>{{ challenge.title }}</h3>
            <span class="tag">{{ challenge.status }}</span>
          </div>
          <p class="muted">{{ challenge.description }}</p>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero {
  padding: 2rem;
  border-radius: 16px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.badge {
  display: inline-block;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--accent);
  background: var(--accent-soft);
  margin-bottom: 1rem;
}

h1 {
  margin: 0 0 0.75rem;
  font-size: clamp(1.8rem, 4vw, 2.6rem);
  letter-spacing: -0.03em;
}

.subtitle {
  margin: 0;
  color: var(--muted);
  max-width: 65ch;
}

code {
  padding: 0.15rem 0.4rem;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  font-size: 0.9em;
}

.status-card {
  margin-top: 1.5rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--border);
  font-size: 0.9rem;
}

.status-label {
  color: var(--muted);
  margin-right: 0.5rem;
}

.status-pill {
  display: inline-block;
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  font-weight: 600;
}

.status-pill.ok {
  color: var(--ok);
  background: rgba(52, 211, 153, 0.14);
}

.status-pill.err {
  color: #f87171;
  background: rgba(248, 113, 113, 0.14);
}

.section {
  margin-top: 2.5rem;
}

.section h2 {
  margin: 0 0 0.4rem;
}

.muted {
  color: var(--muted);
  margin-top: 0;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
  margin-top: 1.25rem;
}

.card {
  display: block;
  padding: 1.25rem;
  border-radius: 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  transition: border-color 0.15s, transform 0.15s;
}

.card:hover {
  border-color: var(--accent);
  transform: translateY(-2px);
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.card-head h3 {
  margin: 0;
  font-size: 1.05rem;
}

.tag {
  font-size: 0.75rem;
  text-transform: uppercase;
  padding: 0.15rem 0.5rem;
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);
}
</style>
