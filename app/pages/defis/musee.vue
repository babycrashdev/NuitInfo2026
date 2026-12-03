<script setup lang="ts">
import { SALLES, PROPOS } from '#shared/utils/musee'

const { data: musee, refresh } = await useFetch('/api/pieces')

const statiques = computed(() => musee.value?.statiques ?? [])
const visiteuses = computed(() => musee.value?.visiteuses ?? [])
const idVisiteurs = computed(() => new Set(visiteuses.value.map(p => p.id)))

// Les pièces de la salle, dans l'ordre du parcours ; `pieces` arrive déjà trié par année.
const salles = computed(() =>
  [...SALLES].sort((a, b) => a.ordre - b.ordre).map(salle => ({
    salle,
    pieces: (musee.value?.pieces ?? []).filter(p => p.salle === salle.slug),
  })),
)

const form = reactive({ titre: '', annee: '' as number | '', salle: SALLES[0]?.slug ?? '', porteur: '', recit: '' })
const envoi = ref(false)
const message = ref('')

async function ajouter() {
  envoi.value = true
  message.value = ''
  try {
    // 'inventeur' : le serveur refuse 'visiteur' (liste d'origines close), l'appartenance à
    // `visiteuses` est ce qui marque la pièce comme ajoutée par le public.
    await $fetch('/api/pieces', { method: 'POST', body: { ...form, origine: 'inventeur' } })
    await refresh()
    message.value = 'Pièce ajoutée : elle est visible ici et dans le terminal.'
    form.titre = ''
    form.recit = ''
    form.porteur = ''
  } catch (e) {
    message.value = (e as { data?: { erreur?: string } }).data?.erreur ?? 'Envoi impossible.'
  } finally {
    envoi.value = false
  }
}
</script>

<template>
  <div class="defi-page">
    <NuxtLink to="/" class="back-link">← Retour à l'accueil</NuxtLink>

    <h1>Musée des réussites humaines</h1>
    <p class="periode">2006–2046</p>
    <p v-for="ligne in PROPOS.split('\n')" :key="ligne" class="lead">{{ ligne }}</p>

    <p class="compteur">
      {{ statiques.length }} pièces statiques, {{ visiteuses.length }} ajoutées par les visiteurs
    </p>

    <div class="panel">
      <h2>Terminal</h2>
      <p class="muted">Le même musée, rendu par le serveur en texte 80 colonnes :</p>
      <p><code>curl -sL https://nuitdelinfo.babycrash.fr/site</code></p>
      <p><code>curl -sL "https://nuitdelinfo.babycrash.fr/site?color=never"</code> <span class="muted">— sans couleurs</span></p>
      <p><code>curl -sL -X POST -d "titre=..&amp;annee=2026&amp;salle=communs&amp;porteur=..&amp;recit=.." https://nuitdelinfo.babycrash.fr/pieces</code></p>
    </div>

    <div v-for="{ salle, pieces } in salles" :key="salle.slug" class="panel salle">
      <h2>{{ salle.ordre }}. {{ salle.nom }}</h2>
      <p class="muted">{{ salle.proposition }}</p>

      <ul v-if="pieces.length" class="pieces">
        <li v-for="piece in pieces" :key="piece.id" class="piece">
          <div class="piece-head">
            <span class="annee">{{ piece.annee }}</span>
            <strong>{{ piece.titre }}</strong>
            <span v-if="idVisiteurs.has(piece.id)" class="visiteur">ajoutée par un visiteur</span>
          </div>
          <p class="porteur">{{ piece.porteur }}</p>
          <p class="recit">{{ piece.recit.slice(0, 180) }}{{ piece.recit.length > 180 ? '…' : '' }}</p>
        </li>
      </ul>
      <p v-else class="muted">Aucune pièce dans cette salle pour l'instant.</p>
    </div>

    <div class="panel">
      <h2>Ajouter ma pièce</h2>
      <p class="muted">
        Entrée libre : votre pièce rejoint les 4 salles, côté site et côté terminal.
      </p>

      <form class="ajout" @submit.prevent="ajouter">
        <label>
          Titre
          <input v-model="form.titre" name="titre" maxlength="60" required>
        </label>
        <label>
          Année
          <input v-model.number="form.annee" name="annee" type="number" min="2006" max="2046" required>
        </label>
        <label>
          Salle
          <select v-model="form.salle" name="salle" required>
            <option v-for="salle in SALLES" :key="salle.slug" :value="salle.slug">{{ salle.nom }}</option>
          </select>
        </label>
        <label>
          Porteur
          <input v-model="form.porteur" name="porteur" maxlength="40" required>
        </label>
        <label class="full">
          Récit
          <textarea v-model="form.recit" name="recit" rows="4" maxlength="320" required></textarea>
        </label>
        <button class="btn" type="submit" :disabled="envoi">{{ envoi ? 'Envoi…' : 'Envoyer' }}</button>
        <p v-if="message" class="message">{{ message }}</p>
      </form>
    </div>
  </div>
</template>

<style scoped>
.back-link {
  display: inline-block;
  color: var(--accent);
  margin-bottom: 1rem;
  font-size: 0.9rem;
}

.lead {
  color: var(--muted);
}

.periode {
  margin: 0 0 0.5rem;
  color: var(--accent);
  font-weight: 600;
}

.compteur {
  color: var(--muted);
  font-size: 0.9rem;
}

.muted {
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

code {
  padding: 0.15rem 0.4rem;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  font-size: 0.9em;
}

.pieces {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 1rem;
}

.piece-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.annee {
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}

.visiteur {
  font-size: 0.72rem;
  text-transform: uppercase;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
}

.porteur,
.recit {
  margin: 0.25rem 0 0;
}

.porteur {
  color: var(--muted);
  font-size: 0.9rem;
}

.ajout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 0.75rem;
  margin-top: 1rem;
}

.ajout label {
  display: grid;
  gap: 0.3rem;
  font-size: 0.85rem;
  color: var(--muted);
}

.ajout .full {
  grid-column: 1 / -1;
}

input,
select,
textarea {
  padding: 0.5rem 0.7rem;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}

textarea {
  resize: vertical;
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

.btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.message {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--accent);
}
</style>
