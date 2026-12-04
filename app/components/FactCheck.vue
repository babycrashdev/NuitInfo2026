<script setup lang="ts">
// Défi BGH : contrôle de fiabilité du chiffre « 100 % de citoyens heureux » (Carnet #04).
type Reponse = { id: string; avis: 'heureux' | null } // null = non-réponse
type Decision = { date: string; choix: 'corrige' | 'a-verifier'; avant: number; apres: number; motif: string }

// Extrait du sondage Sérénité+ saisi dans le carnet : 13 réponses « heureux », 7 non-réponses.
const vides = [3, 7, 10, 13, 16, 18, 20]
const reponses: Reponse[] = Array.from({ length: 20 }, (_, i) => ({
  id: `C-${String(i + 1).padStart(2, '0')}`,
  avis: vides.includes(i + 1) ? null : 'heureux'
}))

const pct = (n: number, total: number) => Math.round((n / total) * 100)
const heureux = reponses.filter(r => r.avis === 'heureux').length
const manquantes = reponses.length - heureux
// Règle de l'implant : une non-réponse est imputée « heureux ».
const initial = pct(heureux + manquantes, reponses.length)
// Correction : une non-réponse n'est pas un avis, on ne compte que les « heureux » déclarés.
const corrige = pct(heureux, reponses.length)

const rejeu = ref(false)
const motif = ref('')
const erreur = ref('')
const journal = ref<Decision[]>([])
// Partagé avec journal.vue pour mettre à jour le chiffre dans le texte de l'article.
const chiffre = useState('serenite-chiffre', () => `${initial} %`)

const CLE = 'chroniqueur:factcheck:serenite'
const derniere = computed(() => journal.value[0])

const appliquer = () => {
  const d = derniere.value
  chiffre.value = d?.choix === 'corrige' ? `${d.apres} %` : `${initial} %`
}

onMounted(() => {
  try {
    journal.value = JSON.parse(localStorage.getItem(CLE) || '[]')
  } catch {
    journal.value = []
  }
  appliquer()
})

const decider = (choix: Decision['choix']) => {
  if (!rejeu.value) return (erreur.value = 'Rejouez d’abord l’anomalie (étape 2).')
  if (!motif.value.trim()) return (erreur.value = 'Indiquez le motif de votre décision.')
  journal.value.unshift({ date: new Date().toISOString(), choix, avant: initial, apres: corrige, motif: motif.value.trim() })
  localStorage.setItem(CLE, JSON.stringify(journal.value))
  motif.value = ''
  erreur.value = ''
  appliquer()
}

const dateFr = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
</script>

<template>
  <div class="factcheck" @click.stop>
    <details>
      <summary>
        <span class="loupe">🔍 LE CHRONIQUEUR VÉRIFIE</span>
        « {{ initial }} % des citoyens heureux » ·
        <span v-if="!derniere" class="statut">non vérifié</span>
        <span v-else-if="derniere.choix === 'corrige'" class="statut ok">corrigé → {{ derniere.apres }} %</span>
        <span v-else class="statut warn">à vérifier</span>
      </summary>

      <div class="panel">
        <h4>1. Données sources et règle de calcul</h4>
        <p class="note">
          Extrait du sondage Sérénité+ recopié dans le carnet : {{ reponses.length }} citoyens interrogés.
          Règle de l’implant : <code>% heureux = heureux ÷ sondés</code>, et
          <mark class="imp">une non-réponse est comptée « heureux »</mark>.
        </p>
        <div class="grille">
          <div
            v-for="r in reponses"
            :key="r.id"
            class="case"
            :class="r.avis ? 'ok' : rejeu ? 'exclue' : 'imp'"
          >
            {{ r.id }}<br>{{ r.avis ?? (rejeu ? 'sans avis' : 'vide → heureux') }}
          </div>
        </div>
        <p class="note">
          Calcul affiché : ({{ heureux }} heureux + {{ manquantes }} non-réponses) ÷ {{ reponses.length }} = <strong>{{ initial }} %</strong>
        </p>

        <h4>2. Rejouer l’anomalie : données manquantes</h4>
        <label class="rejeu">
          <input v-model="rejeu" type="checkbox">
          Ne plus compter les {{ manquantes }} non-réponses comme « heureux »
        </label>
        <div class="comparatif">
          <div>
            <span>Résultat publié</span>
            <strong>{{ initial }} %</strong>
            <small>{{ heureux + manquantes }} / {{ reponses.length }}</small>
          </div>
          <div :class="{ actif: rejeu }">
            <span>Estimé après correction</span>
            <strong>{{ rejeu ? corrige : initial }} %</strong>
            <small v-if="rejeu">{{ heureux }} / {{ reponses.length }} confirmés · {{ pct(manquantes, reponses.length) }} % sans réponse</small>
            <small v-else>cochez la case ci-dessus</small>
          </div>
        </div>

        <h4>3. Votre décision</h4>
        <textarea
          v-model="motif"
          rows="2"
          placeholder="Ex. : une non-réponse n’est pas un avis, on publie le chiffre confirmé."
          @input="erreur = ''"
        />
        <p v-if="erreur" class="erreur">{{ erreur }}</p>
        <div class="boutons">
          <button type="button" @click="decider('corrige')">Accepter la correction ({{ corrige }} %)</button>
          <button type="button" class="secondaire" @click="decider('a-verifier')">Laisser l’anomalie à vérifier</button>
        </div>

        <h4>Historique des décisions</h4>
        <p v-if="!journal.length" class="note">Aucune décision pour l’instant.</p>
        <ul v-else class="historique">
          <li v-for="d in journal" :key="d.date">
            <span class="date">{{ dateFr(d.date) }}</span> ·
            <strong>{{ d.choix === 'corrige' ? `Corrigé ${d.avant} % → ${d.apres} %` : 'Laissé à vérifier' }}</strong>
            · « {{ d.motif }} »
          </li>
        </ul>
      </div>
    </details>

    <p v-if="derniere" class="erratum">
      <strong>ERRATUM</strong> du {{ dateFr(derniere.date) }} —
      {{ derniere.choix === 'corrige'
        ? `le chiffre de ${derniere.avant} % comptait ${manquantes} non-réponses comme « heureux » ; seuls ${derniere.apres} % des sondés l’ont déclaré.`
        : `le chiffre de ${derniere.avant} % est maintenu sous réserve de vérification.` }}
      Motif : « {{ derniere.motif }} »
    </p>
  </div>
</template>

<style scoped>
.factcheck {
  margin-top: 1.25rem;
  font-family: 'Newsreader', Georgia, serif;
  cursor: auto;
}

summary {
  cursor: pointer;
  border: 1px dashed #181715;
  padding: 0.5rem 0.75rem;
  font-size: 0.95rem;
}

summary:hover,
details[open] summary {
  background: rgba(24, 23, 21, 0.05);
}

.loupe {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.7rem;
  font-weight: 600;
  color: #8b1e1e;
  margin-right: 0.4rem;
}

.statut {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.75rem;
}

.statut.ok { color: #1f6b2e; }
.statut.warn { color: #9a5b00; }

.panel {
  border: 1px solid #181715;
  border-top: none;
  padding: 0.75rem 1rem 1rem;
  background: #ece5d6;
}

h4 {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  margin: 1rem 0 0.4rem;
}

h4:first-child { margin-top: 0.25rem; }

.note {
  font-size: 0.92rem;
  line-height: 1.5;
  margin: 0.4rem 0;
}

code {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.8rem;
}

.grille {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 4px;
}

.case {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.65rem;
  text-align: center;
  padding: 0.3rem 0.2rem;
  border: 1px solid #bfb6a6;
}

.ok { background: #dfe9d3; color: #1f4d17; }
.imp, mark.imp { background: #f3dca8; color: #6b3f00; }
.exclue { background: #e0dbd0; color: #7a746a; text-decoration: line-through; }

.rejeu {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.95rem;
  cursor: pointer;
}

.comparatif {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
  margin-top: 0.6rem;
}

.comparatif div {
  border: 1px solid #bfb6a6;
  padding: 0.5rem 0.75rem;
  display: flex;
  flex-direction: column;
}

.comparatif div.actif { border-color: #181715; background: #f3ede2; }
.comparatif span, .comparatif small { font-size: 0.78rem; color: #5c564d; }
.comparatif strong { font-family: 'Playfair Display', Georgia, serif; font-size: 1.9rem; }

textarea {
  width: 100%;
  box-sizing: border-box;
  font-family: inherit;
  font-size: 0.92rem;
  padding: 0.4rem;
  border: 1px solid #181715;
  background: #f8f4ec;
}

.erreur {
  color: #8b1e1e;
  font-size: 0.85rem;
  margin: 0.25rem 0 0;
}

.boutons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

button {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
  padding: 0.45rem 0.75rem;
  background: #181715;
  color: #f3ede2;
  border: 1px solid #181715;
  cursor: pointer;
}

button.secondaire { background: transparent; color: #181715; }
button:hover { opacity: 0.85; }

.historique {
  margin: 0;
  padding-left: 1.1rem;
  font-size: 0.88rem;
  line-height: 1.5;
}

.date {
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
}

.erratum {
  font-size: 0.85rem;
  font-style: italic;
  border-left: 3px solid #8b1e1e;
  padding-left: 0.6rem;
  margin: 0.75rem 0 0;
}

.erratum strong {
  font-family: 'JetBrains Mono', monospace;
  font-style: normal;
  font-size: 0.7rem;
  color: #8b1e1e;
}

@media (max-width: 720px) {
  .grille { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .comparatif { grid-template-columns: 1fr; }
}
</style>
