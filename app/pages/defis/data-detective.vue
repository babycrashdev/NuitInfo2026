<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import {
  ANOMALIES,
  ORDRE_CORRECTIONS,
  REGISTRE,
  REGLE_AUDIT,
  REGLE_OFFICIELLE,
  SEUIL_HEUREUX,
  SONDAGE,
  analyserLignes,
  calculer,
  cascade,
  chargerJournal,
  decisionsCourantes,
  effets,
  empreinteDonnees,
  formatPoints,
  formatTaux,
  sauverJournal,
  statutPublication,
  type AnomalyKind,
  type Choix,
  type EntreeJournal,
  type LigneAnalysee,
} from '~/utils/serenite-audit'

useHead({ title: 'Data Detective — Contre-expertise SALLE-02' })

const route = useRoute()

// --- Données & calculs -------------------------------------------------------
const lignes = analyserLignes()
const officiel = calculer(lignes)
const empreinte = empreinteDonnees()
const etapesCascade = cascade(lignes)

const lignesPar = (k: AnomalyKind) => lignes.filter(l => l.anomalies.includes(k))
const nbAnomalies = Object.fromEntries(
  ORDRE_CORRECTIONS.map(k => [k, lignesPar(k).length]),
) as Record<AnomalyKind, number>
const effetsPar = Object.fromEntries(
  ORDRE_CORRECTIONS.map(k => [k, effets(lignes, k)]),
) as Record<AnomalyKind, { isole: number, marginal: number }>

// Détail des doublons regroupés par implant
const groupesDoublons = computed(() => {
  const map = new Map<string, { garde: number, copies: number[], nom: string }>()
  for (const l of lignesPar('doublon')) {
    const g = map.get(l.implant) ?? { garde: l.ligneConservee ?? 0, copies: [], nom: l.citoyen?.nom ?? '?' }
    g.copies.push(l.ligne)
    map.set(l.implant, g)
  }
  return [...map.entries()].map(([implant, g]) => ({ implant, ...g }))
})

// --- ① Source : filtre & surlignage ------------------------------------------
const filtre = ref<'toutes' | 'anomalies'>('toutes')
const surligne = ref<AnomalyKind | null>(null)
const lignesAffichees = computed(() =>
  filtre.value === 'toutes' ? lignes : lignes.filter(l => l.anomalies.length > 0),
)

// --- ② Rejouer ---------------------------------------------------------------
const actives = ref<AnomalyKind[]>([])
const simule = computed(() => calculer(lignes, actives.value))
const delta = computed(() => simule.value.taux - officiel.taux)

function basculer(k: AnomalyKind) {
  actives.value = actives.value.includes(k)
    ? actives.value.filter(x => x !== k)
    : ORDRE_CORRECTIONS.filter(x => x === k || actives.value.includes(x))
}

const explication = computed(() => {
  const r = simule.value
  const compte = (k: AnomalyKind) => Object.values(r.raisons).filter(x => x === k).length
  const morceaux: string[] = []
  if (actives.value.includes('manquant')) morceaux.push(`${compte('manquant')} réponses vides ne comptent plus comme « heureuses »`)
  if (actives.value.includes('doublon')) morceaux.push(`${compte('doublon')} copies automatiques d’implant sont écartées`)
  if (actives.value.includes('incoherent')) morceaux.push(`${compte('incoherent')} réponses d’implants valorisés sont écartées`)
  if (morceaux.length === 0) return 'Aucune correction appliquée : c’est le calcul du Ministère.'
  return `${morceaux.join(' ; ')}. Il reste ${r.numerateur} déclarations « heureuses » sur ${r.denominateur} lignes retenues.`
})

const enRejeu = ref(false)
const journalRejeu = ref<string[]>([])
let timers: ReturnType<typeof setTimeout>[] = []

function stopRejeu() {
  timers.forEach(clearTimeout)
  timers = []
  enRejeu.value = false
}

function rejouer() {
  stopRejeu()
  enRejeu.value = true
  actives.value = []
  surligne.value = null
  journalRejeu.value = [
    `> CHARGEMENT : ${lignes.length} lignes de sondage + ${REGISTRE.length} fiches du registre civil`,
    `> RÈGLE ${REGLE_OFFICIELLE.version} : ${officiel.numerateur}/${officiel.denominateur} = ${formatTaux(officiel.taux)}`,
  ]
  ORDRE_CORRECTIONS.forEach((k, i) => {
    timers.push(setTimeout(() => {
      surligne.value = k
      actives.value = ORDRE_CORRECTIONS.slice(0, i + 1)
      const r = etapesCascade[i + 1]!.resultat
      journalRejeu.value.push(
        `> ${ANOMALIES[k].code} ${ANOMALIES[k].titre} : ${nbAnomalies[k]} ligne(s) → ${r.numerateur}/${r.denominateur} = ${formatTaux(r.taux)}`,
      )
    }, 1500 * (i + 1)))
  })
  timers.push(setTimeout(() => {
    const fin = etapesCascade[etapesCascade.length - 1]!.resultat
    journalRejeu.value.push(
      `> VERDICT : le chiffre affiché surestime le bonheur de ${formatPoints(officiel.taux - fin.taux).replace('+', '')}. Estimation corrigée : ${formatTaux(fin.taux)}.`,
    )
    surligne.value = null
    enRejeu.value = false
  }, 1500 * (ORDRE_CORRECTIONS.length + 1)))
}

// --- ③ Décision & journal ----------------------------------------------------
const journal = ref<EntreeJournal[]>([])
const auditeur = ref('VISITEUR-2026')
const motifs = reactive<Record<AnomalyKind, string>>({ manquant: '', doublon: '', incoherent: '' })
const erreurs = reactive<Record<AnomalyKind, string>>({ manquant: '', doublon: '', incoherent: '' })
const flash = ref('')

const decisions = computed(() => decisionsCourantes(journal.value))
const publication = computed(() => statutPublication(journal.value))
const journalTrie = computed(() => [...journal.value].sort((a, b) => b.horodatage.localeCompare(a.horodatage)))

const LIBELLE_ETAT = {
  officiel: 'NON AUDITÉ',
  conteste: '⚠ CONTESTÉ — À VÉRIFIER',
  corrige: '✔ CORRIGÉ PAR AUDIT',
  partiel: 'CORRIGÉ PARTIELLEMENT',
} as const

function decider(k: AnomalyKind, choix: Choix) {
  const motif = motifs[k].trim()
  if (motif.length < 10) {
    erreurs[k] = 'Motif obligatoire (10 caractères minimum) : il sera consultable dans le journal.'
    return
  }
  erreurs[k] = ''
  const avant = publication.value.taux
  const entree: EntreeJournal = {
    id: `DEC-${Date.now().toString(36).toUpperCase()}`,
    horodatage: new Date().toISOString(),
    auditeur: auditeur.value.trim() || 'ANONYME',
    anomalie: k,
    choix,
    motif,
    valeurAvant: avant,
    valeurApres: avant,
    regle: REGLE_AUDIT.version,
    empreinte,
  }
  entree.valeurApres = statutPublication([...journal.value, entree]).taux
  journal.value = [...journal.value, entree]
  sauverJournal(journal.value)
  localStorage.setItem('bgh-audit:auditeur', entree.auditeur)
  motifs[k] = ''
  flash.value = `${entree.id} enregistrée : ${ANOMALIES[k].code} → ${choix}`
  setTimeout(() => { flash.value = '' }, 3500)
}

function exporter() {
  const blob = new Blob([JSON.stringify({
    resultat: 'SALLE-02 — taux de citoyens « extrêmement heureux »',
    empreinteDonnees: empreinte,
    regleOfficielle: REGLE_OFFICIELLE.version,
    regleAudit: REGLE_AUDIT.version,
    chiffreOfficiel: officiel.taux,
    chiffrePublie: publication.value.taux,
    etat: publication.value.etat,
    journal: journal.value,
  }, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `journal-audit-salle02-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

function effacer() {
  if (!window.confirm('Effacer tout le journal d’audit de ce navigateur ? (remise à zéro de la démo)')) return
  journal.value = []
  sauverJournal([])
}

// --- Affichage ---------------------------------------------------------------
const heure = (iso: string) => iso.slice(11, 16)
const dateFr = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/')
const dateHeure = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' })

function etatLigne(l: LigneAnalysee) {
  return simule.value.etats[l.ligne]
}

function libelleEtat(l: LigneAnalysee) {
  switch (etatLigne(l)) {
    case 'heureuse': return l.note === null ? 'HEUREUX (imputé)' : 'HEUREUX'
    case 'non-declaree': return 'NON DÉCLARÉ'
    case 'non-heureuse': return 'NON HEUREUX'
    case 'ecartee': return simule.value.raisons[l.ligne] === 'doublon' ? 'ÉCARTÉE (copie)' : 'ÉCARTÉE (inactif)'
    default: return ''
  }
}

const CAS_URL: Record<string, AnomalyKind[]> = {
  manquant: ['manquant'],
  doublon: ['doublon'],
  incoherent: ['incoherent'],
  tous: [...ORDRE_CORRECTIONS],
}

onMounted(async () => {
  journal.value = chargerJournal()
  auditeur.value = localStorage.getItem('bgh-audit:auditeur') || auditeur.value
  const cas = typeof route.query.cas === 'string' ? route.query.cas : ''
  if (CAS_URL[cas]) {
    actives.value = CAS_URL[cas]!
    surligne.value = cas === 'tous' ? null : (cas as AnomalyKind)
    await nextTick()
    document.getElementById('rejouer')?.scrollIntoView({ behavior: 'smooth' })
  }
})

onUnmounted(stopRejeu)
</script>

<template>
  <div class="dd">
    <NuxtLink to="/defis?salle=2" class="back-link">&lt;&lt; RETOUR À LA SALLE-02 DU MUSÉE</NuxtLink>

    <!-- EN-TÊTE : le résultat contrôlé -->
    <header class="panel hero">
      <div class="hero-bar">
        <span>DOSSIER DE CONTRE-EXPERTISE // SALLE-02 // BONHEUR-CERTIFIÉ</span>
        <span class="sponsor">DÉFI BGH EXPERTS &amp; CONSEILS</span>
      </div>
      <p class="kicker">&gt; RÉSULTAT AFFICHÉ DANS LE MUSÉE :</p>
      <h1 class="claim">« {{ formatTaux(officiel.taux) }} DES CITOYENS DÉCLARENT ÊTRE EXTRÊMEMENT HEUREUX »</h1>
      <p class="hero-q">Peut-on faire confiance à ce chiffre ? Remontez à la source, rejouez les incohérences, puis décidez.</p>

      <div class="hero-stats">
        <div class="stat">
          <span class="stat-label">CHIFFRE OFFICIEL</span>
          <span class="stat-value pink">{{ formatTaux(officiel.taux) }}</span>
          <span class="stat-sub">{{ REGLE_OFFICIELLE.version }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">CHIFFRE PUBLIÉ APRÈS DÉCISIONS</span>
          <ClientOnly>
            <span class="stat-value" :class="publication.etat === 'conteste' ? 'yellow' : 'cyan'">{{ formatTaux(publication.taux) }}</span>
            <template #fallback><span class="stat-value cyan">…</span></template>
          </ClientOnly>
          <span class="stat-sub">corrections acceptées uniquement</span>
        </div>
        <div class="stat">
          <span class="stat-label">STATUT</span>
          <ClientOnly>
            <span class="etat-badge" :class="`etat-${publication.etat}`">{{ LIBELLE_ETAT[publication.etat] }}</span>
            <template #fallback><span class="etat-badge etat-officiel">…</span></template>
          </ClientOnly>
          <span class="stat-sub">empreinte données #{{ empreinte }}</span>
        </div>
      </div>

      <ol class="steps-nav">
        <li><a href="#source">① SOURCE &amp; RÈGLE</a></li>
        <li><a href="#rejouer">② REJOUER L’INCOHÉRENCE</a></li>
        <li><a href="#decision">③ DÉCIDER</a></li>
        <li><a href="#journal">④ JOURNAL</a></li>
      </ol>
    </header>

    <!-- ① SOURCE & RÈGLE -->
    <section id="source" class="panel">
      <h2 class="sec-title"><span class="num">①</span> D’OÙ VIENT CE CHIFFRE ?</h2>

      <div class="sources">
        <div class="source-card">
          <span class="src-tag">SOURCE A</span>
          <strong>{{ SONDAGE.titre }}</strong>
          <span>{{ SONDAGE.producteur }} — {{ dateFr(SONDAGE.date) }} — {{ lignes.length }} lignes</span>
        </div>
        <div class="source-card">
          <span class="src-tag">SOURCE B</span>
          <strong>Registre civil des porteurs d’implant</strong>
          <span>{{ REGISTRE.length }} fiches — statut ACTIF / VALORISÉ (cf. SALLE-03 Biocycle)</span>
        </div>
      </div>

      <div class="rule-grid">
        <div class="rule official">
          <div class="rule-head">RÈGLE DU MINISTÈRE <span>{{ REGLE_OFFICIELLE.version }}</span></div>
          <code class="formula">{{ REGLE_OFFICIELLE.formule }}</code>
          <ul>
            <li v-for="d in REGLE_OFFICIELLE.details" :key="d">{{ d }}</li>
          </ul>
          <div class="calc">= {{ officiel.numerateur }} / {{ officiel.denominateur }} = <strong>{{ formatTaux(officiel.taux) }}</strong></div>
        </div>
        <div class="rule audit">
          <div class="rule-head">RÈGLE DE L’AUDIT <span>{{ REGLE_AUDIT.version }}</span></div>
          <code class="formula">{{ REGLE_AUDIT.formule }}</code>
          <ul>
            <li v-for="k in ORDRE_CORRECTIONS" :key="k"><strong>{{ ANOMALIES[k].code }}</strong> — {{ ANOMALIES[k].correction }}</li>
          </ul>
        </div>
      </div>

      <div class="table-toolbar">
        <div class="chips">
          <button class="chip" :class="{ on: filtre === 'toutes' }" @click="filtre = 'toutes'">TOUTES LES LIGNES ({{ lignes.length }})</button>
          <button class="chip" :class="{ on: filtre === 'anomalies' }" @click="filtre = 'anomalies'">LIGNES SUSPECTES ({{ lignes.filter(l => l.anomalies.length).length }})</button>
        </div>
        <div class="chips">
          <button
            v-for="k in ORDRE_CORRECTIONS"
            :key="k"
            class="chip"
            :class="[`k-${k}`, { on: surligne === k }]"
            @click="surligne = surligne === k ? null : k"
          >
            SURLIGNER {{ ANOMALIES[k].code }}
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>L#</th>
              <th>IMPLANT</th>
              <th>CITOYEN (REGISTRE)</th>
              <th>CANAL</th>
              <th>NOTE /10</th>
              <th>HEURE</th>
              <th>CONTRÔLE</th>
              <th>DANS LE CALCUL</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="l in lignesAffichees"
              :key="l.ligne"
              :class="[
                `st-${etatLigne(l)}`,
                { hl: surligne && l.anomalies.includes(surligne), dim: surligne && !l.anomalies.includes(surligne) },
              ]"
            >
              <td>{{ String(l.ligne).padStart(2, '0') }}</td>
              <td class="mono">{{ l.implant }}</td>
              <td>
                {{ l.citoyen?.nom ?? 'INCONNU' }}
                <span v-if="l.citoyen?.statut === 'VALORISÉ'" class="tag-red">VALORISÉ LE {{ dateFr(l.citoyen.dateStatut ?? '') }}</span>
              </td>
              <td :class="{ auto: l.canal === 'AUTO-IMPLANT' }">{{ l.canal }}</td>
              <td>
                <template v-if="l.note === null">
                  <span class="empty">VIDE</span>
                  <span v-if="!actives.includes('manquant')" class="imputed">→ 10 imputé</span>
                </template>
                <template v-else>{{ l.note }}</template>
              </td>
              <td>{{ heure(l.horodatage) }}</td>
              <td class="flags">
                <span v-for="a in l.anomalies" :key="a" class="flag" :class="`k-${a}`" :title="ANOMALIES[a].titre">
                  {{ ANOMALIES[a].code }}
                </span>
                <span v-if="l.ligneConservee" class="flag-note">copie de L{{ String(l.ligneConservee).padStart(2, '0') }}</span>
                <span v-if="!l.anomalies.length" class="ok">OK</span>
              </td>
              <td class="etat">{{ libelleEtat(l) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="legend">Seuil « extrêmement heureux » : note ≥ {{ SEUIL_HEUREUX }}/10. La colonne « dans le calcul » suit les corrections activées en ②.</p>
    </section>

    <!-- ② REJOUER -->
    <section id="rejouer" class="panel">
      <h2 class="sec-title"><span class="num">②</span> REJOUER L’INCOHÉRENCE</h2>
      <p class="intro">Activez une ou plusieurs corrections : le tableau ① et l’estimation se mettent à jour. Ou lancez le rejeu pas à pas.</p>

      <div class="toggles">
        <button
          v-for="k in ORDRE_CORRECTIONS"
          :key="k"
          class="toggle"
          :class="[`k-${k}`, { on: actives.includes(k) }]"
          :disabled="enRejeu"
          @click="basculer(k)"
        >
          <span class="box">{{ actives.includes(k) ? '■' : '□' }}</span>
          <span>{{ ANOMALIES[k].code }} · {{ ANOMALIES[k].titre }}</span>
          <span class="count">{{ nbAnomalies[k] }} ligne(s)</span>
        </button>
        <button class="replay-btn" :disabled="enRejeu" @click="rejouer">
          {{ enRejeu ? 'REJEU EN COURS…' : '▶ REJOUER LE CAS PAS À PAS' }}
        </button>
      </div>

      <div class="compare">
        <div class="cmp-box before">
          <span class="cmp-label">RÉSULTAT INITIAL (MINISTÈRE)</span>
          <span class="cmp-value">{{ formatTaux(officiel.taux) }}</span>
          <span class="cmp-frac">{{ officiel.numerateur }} / {{ officiel.denominateur }}</span>
        </div>
        <div class="cmp-arrow">
          <span>→</span>
          <span class="cmp-delta" :class="{ neg: delta < 0 }">{{ formatPoints(delta) }}</span>
        </div>
        <div class="cmp-box after">
          <span class="cmp-label">ESTIMÉ APRÈS CORRECTION</span>
          <span class="cmp-value">{{ formatTaux(simule.taux) }}</span>
          <span class="cmp-frac">{{ simule.numerateur }} / {{ simule.denominateur }}</span>
        </div>
      </div>
      <p class="explain">&gt; {{ explication }}</p>

      <div v-if="journalRejeu.length" class="terminal" aria-live="polite">
        <p v-for="(t, i) in journalRejeu" :key="i">{{ t }}</p>
        <span v-if="enRejeu" class="cursor" />
      </div>

      <h3 class="sub-title">CASCADE DES CORRECTIONS (ORDRE FIXE)</h3>
      <div class="cascade">
        <div v-for="(e, i) in etapesCascade" :key="i" class="cas-row">
          <span class="cas-label">{{ e.kind ? `+ ${ANOMALIES[e.kind].code} ${ANOMALIES[e.kind].titre}` : 'CALCUL DU MINISTÈRE' }}</span>
          <div class="cas-track">
            <div class="cas-fill" :class="e.kind ? `k-${e.kind}` : 'k-off'" :style="{ width: `${e.resultat.taux}%` }" />
          </div>
          <span class="cas-val">{{ formatTaux(e.resultat.taux) }} <small>({{ e.resultat.numerateur }}/{{ e.resultat.denominateur }})</small></span>
        </div>
      </div>
      <p class="legend">
        Les doublons et les répondants inactifs n’ont aucun effet <em>seuls</em> : tant que les réponses vides valent 10/10, toute ligne compte comme heureuse.
        Leur effet n’apparaît qu’une fois ANO-01 corrigée — d’où l’effet « isolé » et l’effet « marginal » affichés en ③.
      </p>
    </section>

    <!-- ③ DÉCISION -->
    <section id="decision" class="panel">
      <h2 class="sec-title"><span class="num">③</span> ACCEPTER LA CORRECTION OU LAISSER À VÉRIFIER</h2>
      <div class="auditor">
        <label for="auditeur">AUDITEUR :</label>
        <input id="auditeur" v-model="auditeur" maxlength="40" />
        <span class="hint">Chaque décision est horodatée, motivée et ajoutée au journal ④ (rien n’est effacé : une nouvelle décision remplace l’ancienne sans la supprimer).</span>
      </div>

      <div v-if="flash" class="flash">{{ flash }}</div>

      <div class="ano-grid">
        <article
          v-for="k in ORDRE_CORRECTIONS"
          :key="k"
          class="ano-card"
          :class="`k-${k}`"
          @mouseenter="surligne = k"
          @mouseleave="surligne = null"
        >
          <div class="ano-head">
            <span class="ano-code">{{ ANOMALIES[k].code }}</span>
            <span class="ano-title">{{ ANOMALIES[k].titre }}</span>
          </div>
          <p class="ano-q">{{ ANOMALIES[k].question }}</p>
          <p><strong>Constat :</strong> {{ ANOMALIES[k].probleme }}</p>

          <p class="ano-rows">
            <strong>Preuve ({{ nbAnomalies[k] }}) :</strong>
            <template v-if="k === 'doublon'">
              <span v-for="g in groupesDoublons" :key="g.implant" class="proof">
                {{ g.implant }} ({{ g.nom }}) : L{{ g.garde }} gardée, L{{ g.copies.join(' + L') }} écartée(s)
              </span>
            </template>
            <template v-else-if="k === 'incoherent'">
              <span v-for="l in lignesPar(k)" :key="l.ligne" class="proof">
                L{{ l.ligne }} {{ l.implant }} ({{ l.citoyen?.nom }}) valorisé le {{ dateFr(l.citoyen?.dateStatut ?? '') }}, répond le {{ dateFr(l.horodatage) }}
              </span>
            </template>
            <template v-else>
              <span class="proof">lignes {{ lignesPar(k).map(l => `L${l.ligne}`).join(', ') }} — note vide imputée à 10/10</span>
            </template>
          </p>
          <p><strong>Correction proposée :</strong> {{ ANOMALIES[k].correction }}</p>

          <div class="effects">
            <span>EFFET ISOLÉ <b>{{ formatPoints(effetsPar[k].isole) }}</b></span>
            <span>EFFET MARGINAL <b>{{ formatPoints(effetsPar[k].marginal) }}</b></span>
          </div>

          <ClientOnly>
            <div v-if="decisions[k]" class="current" :class="decisions[k]!.choix === 'ACCEPTÉE' ? 'acc' : 'pend'">
              <span>DÉCISION ACTUELLE : <b>{{ decisions[k]!.choix }}</b></span>
              <span>« {{ decisions[k]!.motif }} »</span>
              <small>{{ decisions[k]!.auditeur }} — {{ dateHeure(decisions[k]!.horodatage) }} — {{ decisions[k]!.id }}</small>
            </div>
            <div v-else class="current none">DÉCISION ACTUELLE : NON TRAITÉE</div>
          </ClientOnly>

          <label class="motif-label" :for="`motif-${k}`">MOTIF (OBLIGATOIRE)</label>
          <textarea
            :id="`motif-${k}`"
            v-model="motifs[k]"
            rows="2"
            maxlength="280"
            placeholder="Ex. : preuve vérifiée dans le registre civil…"
          />
          <p v-if="erreurs[k]" class="err">{{ erreurs[k] }}</p>
          <div class="ano-actions">
            <button class="btn accept" @click="decider(k, 'ACCEPTÉE')">✔ ACCEPTER LA CORRECTION</button>
            <button class="btn pending" @click="decider(k, 'À VÉRIFIER')">⚠ LAISSER À VÉRIFIER</button>
          </div>
        </article>
      </div>
    </section>

    <!-- ④ JOURNAL -->
    <section id="journal" class="panel">
      <h2 class="sec-title"><span class="num">④</span> JOURNAL D’AUDIT</h2>
      <div class="journal-actions">
        <ClientOnly>
          <span>{{ journal.length }} décision(s) enregistrée(s) dans ce navigateur</span>
        </ClientOnly>
        <div class="chips">
          <button class="chip on" :disabled="!journal.length" @click="exporter">EXPORTER (JSON)</button>
          <button class="chip danger" :disabled="!journal.length" @click="effacer">EFFACER (DÉMO)</button>
        </div>
      </div>
      <ClientOnly>
        <div v-if="journalTrie.length" class="table-wrap">
          <table class="data-table journal-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>DATE</th>
                <th>AUDITEUR</th>
                <th>ANOMALIE</th>
                <th>CHOIX</th>
                <th>MOTIF</th>
                <th>CHIFFRE PUBLIÉ</th>
                <th>RÈGLE / DONNÉES</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="e in journalTrie" :key="e.id">
                <td class="mono">{{ e.id }}</td>
                <td>{{ dateHeure(e.horodatage) }}</td>
                <td>{{ e.auditeur }}</td>
                <td><span class="flag" :class="`k-${e.anomalie}`">{{ ANOMALIES[e.anomalie].code }}</span></td>
                <td :class="e.choix === 'ACCEPTÉE' ? 'c-acc' : 'c-pend'">{{ e.choix }}</td>
                <td class="motif">{{ e.motif }}</td>
                <td>{{ formatTaux(e.valeurAvant) }} → {{ formatTaux(e.valeurApres) }}</td>
                <td class="mono small">{{ e.regle }}<br>#{{ e.empreinte }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="legend">Aucune décision pour l’instant. Le journal se remplit depuis ③.</p>
      </ClientOnly>
    </section>
  </div>
</template>

<style scoped>
.dd {
  --cyan: #00f5d4;
  --pink: #ff2a85;
  --yellow: #fee440;
  --red: #ff4d4d;
  --panel: #0f1224;
  --panel2: #141830;
  font-family: 'VT323', monospace;
  font-size: 1.15rem;
  color: #e2e8f0;
}

.back-link {
  display: inline-block;
  margin-bottom: 1.25rem;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.6rem;
  color: var(--cyan);
  text-decoration: none;
}
.back-link:hover { color: var(--yellow); }

.panel {
  background: var(--panel);
  border: 3px solid var(--cyan);
  box-shadow: 6px 6px 0 #000;
  padding: 1.5rem;
  margin-bottom: 2rem;
  scroll-margin-top: 1rem;
}

/* --- En-tête --- */
.hero { border-color: var(--pink); padding-top: 0; }
.hero-bar {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0 -1.5rem 1.25rem;
  padding: 0.6rem 1.5rem;
  background: var(--pink);
  color: #fff;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.55rem;
}
.sponsor { color: #070811; }
.kicker { margin: 0; color: #7dd3fc; }
.claim {
  font-family: 'Press Start 2P', monospace;
  font-size: clamp(0.85rem, 2vw, 1.15rem);
  line-height: 1.7;
  color: #fff;
  text-shadow: 3px 3px 0 var(--pink);
  margin: 0.5rem 0 1rem;
}
.hero-q { margin: 0 0 1.25rem; color: var(--yellow); }

.hero-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}
.stat {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.9rem;
  background: #070811;
  border: 2px solid #2a3155;
}
.stat-label { font-family: 'Press Start 2P', monospace; font-size: 0.5rem; color: #94a3b8; }
.stat-value { font-family: 'Press Start 2P', monospace; font-size: 1.5rem; }
.stat-sub { color: #64748b; font-size: 1rem; }
.pink { color: var(--pink); }
.cyan { color: var(--cyan); }
.yellow { color: var(--yellow); }

.etat-badge {
  align-self: flex-start;
  padding: 0.45rem 0.6rem;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.55rem;
  border: 2px solid currentColor;
}
.etat-officiel { color: #94a3b8; }
.etat-conteste { color: var(--yellow); animation: blink 1s steps(2) infinite; }
.etat-corrige { color: var(--cyan); }
.etat-partiel { color: #7dd3fc; }

.steps-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  list-style: none;
  padding: 0;
  margin: 1.25rem 0 0;
}
.steps-nav a {
  display: inline-block;
  padding: 0.5rem 0.7rem;
  border: 2px solid var(--cyan);
  color: var(--cyan);
  text-decoration: none;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.5rem;
}
.steps-nav a:hover { background: var(--cyan); color: #070811; }

/* --- Sections --- */
.sec-title {
  font-family: 'Press Start 2P', monospace;
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--cyan);
  margin: 0 0 1.25rem;
}
.sec-title .num { color: var(--pink); margin-right: 0.4rem; }
.sub-title {
  font-family: 'Press Start 2P', monospace;
  font-size: 0.6rem;
  color: #7dd3fc;
  margin: 1.75rem 0 0.75rem;
}
.intro { margin: -0.5rem 0 1rem; color: #94a3b8; }
.legend { color: #64748b; font-size: 1.05rem; margin: 0.75rem 0 0; }

.sources {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
  margin-bottom: 1.25rem;
}
.source-card {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  padding: 0.8rem 1rem;
  background: var(--panel2);
  border-left: 4px solid var(--cyan);
}
.src-tag { font-family: 'Press Start 2P', monospace; font-size: 0.5rem; color: var(--pink); }

.rule-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}
.rule { padding: 1rem; border: 2px dashed; background: #070811; }
.rule.official { border-color: var(--pink); }
.rule.audit { border-color: var(--cyan); }
.rule ul { margin: 0.6rem 0 0; padding-left: 1.1rem; }
.rule li { margin-bottom: 0.3rem; }
.rule-head {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.55rem;
  margin-bottom: 0.6rem;
}
.rule-head span { color: #64748b; }
.formula { display: block; color: var(--yellow); font-family: 'VT323', monospace; font-size: 1.2rem; }
.calc { margin-top: 0.6rem; font-size: 1.3rem; }
.calc strong { color: var(--pink); }

.table-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}
.chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.chip {
  background: transparent;
  border: 2px solid #2a3155;
  color: #94a3b8;
  padding: 0.4rem 0.6rem;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.48rem;
  cursor: pointer;
}
.chip.on { border-color: var(--cyan); color: var(--cyan); }
.chip.k-manquant.on { border-color: var(--yellow); color: var(--yellow); }
.chip.k-doublon.on { border-color: var(--pink); color: var(--pink); }
.chip.k-incoherent.on { border-color: var(--red); color: var(--red); }
.chip.danger:hover:not(:disabled) { border-color: var(--red); color: var(--red); }
.chip:disabled { opacity: 0.4; cursor: not-allowed; }

.table-wrap { overflow-x: auto; border: 2px solid #2a3155; }
.data-table { width: 100%; border-collapse: collapse; font-size: 1.05rem; }
.data-table th {
  position: sticky;
  top: 0;
  background: var(--panel2);
  color: #7dd3fc;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.45rem;
  text-align: left;
  padding: 0.6rem 0.5rem;
  white-space: nowrap;
}
.data-table td { padding: 0.3rem 0.5rem; border-top: 1px solid #1c2140; white-space: nowrap; }
.data-table tr { transition: opacity 0.15s steps(2), background 0.15s steps(2); }
.data-table tr.dim { opacity: 0.35; }
.data-table tr.hl { background: rgba(254, 228, 64, 0.08); outline: 2px solid var(--yellow); outline-offset: -2px; }
.data-table tr.st-ecartee td:not(.etat):not(.flags) { text-decoration: line-through; color: #475569; }
.mono { font-family: 'VT323', monospace; letter-spacing: 0.04em; }
.small { font-size: 0.95rem; }
.auto { color: var(--pink); }
.empty { color: var(--yellow); }
.imputed { margin-left: 0.4rem; color: var(--pink); font-size: 0.95rem; }
.tag-red { margin-left: 0.4rem; color: var(--red); font-size: 0.9rem; }
.ok { color: #22c55e; }
.flags { display: flex; gap: 0.3rem; align-items: center; }
.flag {
  display: inline-block;
  padding: 0 0.3rem;
  font-size: 0.95rem;
  border: 1px solid currentColor;
}
.flag-note { color: #64748b; font-size: 0.9rem; }
.k-manquant { color: var(--yellow); }
.k-doublon { color: var(--pink); }
.k-incoherent { color: var(--red); }
.etat { font-size: 1rem; }
.st-heureuse .etat { color: var(--cyan); }
.st-non-declaree .etat { color: var(--yellow); }
.st-non-heureuse .etat { color: var(--pink); }
.st-ecartee .etat { color: #64748b; }

/* --- Rejouer --- */
.toggles { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.5rem; }
.toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: #070811;
  border: 2px solid #2a3155;
  padding: 0.55rem 0.75rem;
  font-family: 'VT323', monospace;
  font-size: 1.1rem;
  cursor: pointer;
}
.toggle.on { border-color: currentColor; box-shadow: 3px 3px 0 #000; }
.toggle .box { font-size: 1.2rem; }
.toggle .count { color: #64748b; }
.toggle:disabled { cursor: wait; }
.replay-btn {
  margin-left: auto;
  background: var(--pink);
  border: 3px solid #fff;
  box-shadow: 4px 4px 0 #000;
  color: #fff;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.55rem;
  padding: 0.7rem 1rem;
  cursor: pointer;
}
.replay-btn:hover:not(:disabled) { background: var(--cyan); color: #070811; }
.replay-btn:disabled { opacity: 0.6; cursor: wait; }

.compare {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: stretch;
  gap: 1rem;
}
.cmp-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  padding: 1.25rem 1rem;
  background: #070811;
  border: 3px solid;
}
.cmp-box.before { border-color: var(--pink); }
.cmp-box.after { border-color: var(--cyan); }
.cmp-label { font-family: 'Press Start 2P', monospace; font-size: 0.5rem; color: #94a3b8; text-align: center; }
.cmp-value { font-family: 'Press Start 2P', monospace; font-size: clamp(1.4rem, 4vw, 2.2rem); }
.before .cmp-value { color: var(--pink); }
.after .cmp-value { color: var(--cyan); }
.cmp-frac { color: #94a3b8; font-size: 1.3rem; }
.cmp-arrow {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-family: 'Press Start 2P', monospace;
  font-size: 1.2rem;
  color: var(--yellow);
}
.cmp-delta { font-size: 0.6rem; margin-top: 0.5rem; color: #94a3b8; }
.cmp-delta.neg { color: var(--yellow); }
.explain { margin: 1rem 0 0; color: var(--yellow); }

.terminal {
  margin-top: 1rem;
  padding: 0.75rem 1rem;
  background: #000;
  border: 2px solid #22c55e;
  color: #22c55e;
  font-size: 1.1rem;
}
.terminal p { margin: 0.15rem 0; }
.cursor {
  display: inline-block;
  width: 10px;
  height: 1rem;
  background: #22c55e;
  animation: blink 0.7s steps(2) infinite;
}

.cascade { display: flex; flex-direction: column; gap: 0.5rem; }
.cas-row { display: grid; grid-template-columns: 260px 1fr 150px; align-items: center; gap: 0.75rem; }
.cas-label { font-size: 1.05rem; }
.cas-track { height: 18px; background: #070811; border: 2px solid #2a3155; }
.cas-fill { height: 100%; background: currentColor; transition: width 0.4s steps(8); }
.cas-fill.k-off { color: var(--pink); }
.cas-val { text-align: right; font-family: 'Press Start 2P', monospace; font-size: 0.6rem; }
.cas-val small { font-family: 'VT323', monospace; font-size: 1rem; color: #64748b; }

/* --- Décision --- */
.auditor { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin-bottom: 1.25rem; }
.auditor label { font-family: 'Press Start 2P', monospace; font-size: 0.55rem; color: #7dd3fc; }
.auditor input, textarea {
  background: #070811;
  border: 2px solid #2a3155;
  color: #e2e8f0;
  font-family: 'VT323', monospace;
  font-size: 1.15rem;
  padding: 0.35rem 0.6rem;
}
.auditor input:focus, textarea:focus { outline: none; border-color: var(--cyan); }
.hint { color: #64748b; font-size: 1rem; flex-basis: 100%; }
.flash {
  margin-bottom: 1rem;
  padding: 0.6rem 0.8rem;
  border: 2px solid var(--cyan);
  color: var(--cyan);
  background: rgba(0, 245, 212, 0.08);
}

.ano-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 1rem; }
.ano-card {
  display: flex;
  flex-direction: column;
  padding: 1rem;
  background: var(--panel2);
  border: 2px solid currentColor;
  box-shadow: 4px 4px 0 #000;
}
.ano-card p { color: #e2e8f0; margin: 0 0 0.6rem; font-size: 1.05rem; }
.ano-head { display: flex; gap: 0.5rem; align-items: baseline; margin-bottom: 0.6rem; }
.ano-code { font-family: 'Press Start 2P', monospace; font-size: 0.6rem; }
.ano-title { font-family: 'Press Start 2P', monospace; font-size: 0.5rem; color: #e2e8f0; line-height: 1.5; }
.ano-card .ano-q { color: inherit; font-size: 1.15rem; }
.ano-rows .proof { display: block; color: #94a3b8; font-size: 1rem; }
.effects {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  margin: 0.25rem 0 0.75rem;
  padding: 0.4rem 0.5rem;
  background: #070811;
  color: #94a3b8;
  font-size: 1rem;
}
.effects b { color: var(--yellow); }
.current {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.5rem;
  margin-bottom: 0.75rem;
  border: 2px dashed;
  font-size: 1rem;
  color: #e2e8f0;
}
.current.acc { border-color: var(--cyan); }
.current.acc b { color: var(--cyan); }
.current.pend { border-color: var(--yellow); }
.current.pend b { color: var(--yellow); }
.current.none { border-color: #2a3155; color: #64748b; }
.current small { color: #64748b; }
.motif-label { font-family: 'Press Start 2P', monospace; font-size: 0.45rem; color: #94a3b8; margin-bottom: 0.3rem; }
textarea { width: 100%; resize: vertical; }
.err { color: var(--red) !important; font-size: 1rem !important; margin: 0.3rem 0 0 !important; }
.ano-actions { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.75rem; }
.btn {
  border: 2px solid;
  background: transparent;
  padding: 0.55rem;
  font-family: 'Press Start 2P', monospace;
  font-size: 0.48rem;
  cursor: pointer;
  box-shadow: 3px 3px 0 #000;
}
.btn.accept { color: var(--cyan); }
.btn.accept:hover { background: var(--cyan); color: #070811; }
.btn.pending { color: var(--yellow); }
.btn.pending:hover { background: var(--yellow); color: #070811; }

/* --- Journal --- */
.journal-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
  color: #94a3b8;
}
.journal-table td.motif { white-space: normal; min-width: 220px; }
.c-acc { color: var(--cyan); }
.c-pend { color: var(--yellow); }

@keyframes blink { 50% { opacity: 0; } }

@media (max-width: 720px) {
  .compare { grid-template-columns: 1fr; }
  .cmp-arrow { flex-direction: row; gap: 0.75rem; }
  .cas-row { grid-template-columns: 1fr; gap: 0.25rem; }
  .cas-val { text-align: left; }
  .replay-btn { margin-left: 0; }
}
</style>
