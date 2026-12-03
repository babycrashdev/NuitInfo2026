/**
 * Data Detective (défi BGH Experts & Conseils) — contrôle du chiffre de la SALLE-02 du Musée.
 *
 * Résultat contrôlé : « 100 % DES CITOYENS DÉCLARENT ÊTRE EXTRÊMEMENT HEUREUX » (implant Sérénité+).
 * Ce module est pur (aucun accès DOM) : utilisable côté SSR, page et musée.
 *
 * Les anomalies ne sont PAS codées en dur : elles sont détectées à partir des deux sources
 * (sondage + registre civil), puis le taux est recalculé selon les corrections retenues.
 */

export type Canal = 'MANUEL' | 'AUTO-IMPLANT'
export type StatutCivil = 'ACTIF' | 'VALORISÉ'
export type AnomalyKind = 'manquant' | 'doublon' | 'incoherent'
export type Choix = 'ACCEPTÉE' | 'À VÉRIFIER'

export interface Citoyen {
  implant: string
  nom: string
  age: number
  statut: StatutCivil
  /** Date de changement de statut (ex. valorisation Biocycle, cf. SALLE-03). */
  dateStatut?: string
}

export interface Reponse {
  ligne: number
  implant: string
  canal: Canal
  /** Note de bonheur sur 10. `null` = réponse vide. */
  note: number | null
  horodatage: string
  remarque?: string
}

// ---------------------------------------------------------------------------
// Sources de données
// ---------------------------------------------------------------------------

export const SONDAGE = {
  titre: 'Sondage national du bonheur — Sérénité+',
  date: '2046-03-14',
  producteur: 'Ministère du Bien-Être Cognitif',
}

export const SEUIL_HEUREUX = 9

export const REGISTRE: Citoyen[] = [
  { implant: 'SRN-1042', nom: 'Léa Marchand', age: 34, statut: 'ACTIF' },
  { implant: 'SRN-1077', nom: 'Hugo Bernard', age: 41, statut: 'ACTIF' },
  { implant: 'SRN-1103', nom: 'Inès Roux', age: 29, statut: 'ACTIF' },
  { implant: 'SRN-1150', nom: 'Noah Petit', age: 52, statut: 'ACTIF' },
  { implant: 'SRN-1188', nom: 'Chloé Garnier', age: 23, statut: 'ACTIF' },
  { implant: 'SRN-1214', nom: 'Malik Faure', age: 37, statut: 'ACTIF' },
  { implant: 'SRN-1239', nom: 'Emma Lefèvre', age: 45, statut: 'ACTIF' },
  { implant: 'SRN-1265', nom: 'Yanis Morel', age: 31, statut: 'ACTIF' },
  { implant: 'SRN-1302', nom: 'Sarah Fontaine', age: 58, statut: 'ACTIF' },
  { implant: 'SRN-1337', nom: 'Lucas Girard', age: 26, statut: 'ACTIF' },
  { implant: 'SRN-1361', nom: 'Jade Lambert', age: 39, statut: 'ACTIF' },
  { implant: 'SRN-1390', nom: 'Adam Bonnet', age: 47, statut: 'ACTIF' },
  { implant: 'SRN-1418', nom: 'Lina Dupuis', age: 33, statut: 'ACTIF' },
  { implant: 'SRN-1446', nom: 'Tom Mercier', age: 62, statut: 'ACTIF' },
  { implant: 'SRN-1473', nom: 'Zoé Blanc', age: 28, statut: 'ACTIF' },
  { implant: 'SRN-1505', nom: 'Rayan Guérin', age: 44, statut: 'ACTIF' },
  { implant: 'SRN-1531', nom: 'Manon Chevalier', age: 36, statut: 'ACTIF' },
  { implant: 'SRN-1569', nom: 'Nathan Robin', age: 55, statut: 'ACTIF' },
  { implant: 'SRN-1594', nom: 'Alice Clément', age: 30, statut: 'ACTIF' },
  { implant: 'SRN-1620', nom: 'Sacha Perrin', age: 49, statut: 'ACTIF' },
  { implant: 'SRN-0917', nom: 'Gérard Vasseur', age: 71, statut: 'VALORISÉ', dateStatut: '2044-11-02' },
  { implant: 'SRN-0954', nom: 'Odette Lemaire', age: 69, statut: 'VALORISÉ', dateStatut: '2045-06-19' },
]

const BLOQUEE = 'Réponse bloquée par le filtre émotionnel'
const AUTO = 'Accusé de réception automatique de l’implant'

export const REPONSES: Reponse[] = [
  { ligne: 1, implant: 'SRN-1042', canal: 'MANUEL', note: 9, horodatage: '2046-03-14T08:02' },
  { ligne: 2, implant: 'SRN-1077', canal: 'MANUEL', note: 10, horodatage: '2046-03-14T08:05' },
  { ligne: 3, implant: 'SRN-1103', canal: 'MANUEL', note: 9, horodatage: '2046-03-14T08:11' },
  { ligne: 4, implant: 'SRN-1418', canal: 'MANUEL', note: null, horodatage: '2046-03-14T08:14', remarque: BLOQUEE },
  { ligne: 5, implant: 'SRN-1150', canal: 'MANUEL', note: 10, horodatage: '2046-03-14T08:20' },
  { ligne: 6, implant: 'SRN-1042', canal: 'AUTO-IMPLANT', note: 10, horodatage: '2046-03-14T08:21', remarque: AUTO },
  { ligne: 7, implant: 'SRN-1188', canal: 'MANUEL', note: 9, horodatage: '2046-03-14T08:26' },
  { ligne: 8, implant: 'SRN-1446', canal: 'MANUEL', note: null, horodatage: '2046-03-14T08:31', remarque: BLOQUEE },
  { ligne: 9, implant: 'SRN-1214', canal: 'MANUEL', note: 10, horodatage: '2046-03-14T08:37' },
  { ligne: 10, implant: 'SRN-0917', canal: 'AUTO-IMPLANT', note: 10, horodatage: '2046-03-14T08:40', remarque: AUTO },
  { ligne: 11, implant: 'SRN-1239', canal: 'MANUEL', note: 9, horodatage: '2046-03-14T08:44' },
  { ligne: 12, implant: 'SRN-1103', canal: 'AUTO-IMPLANT', note: 10, horodatage: '2046-03-14T08:45', remarque: AUTO },
  { ligne: 13, implant: 'SRN-1473', canal: 'MANUEL', note: null, horodatage: '2046-03-14T08:52', remarque: BLOQUEE },
  { ligne: 14, implant: 'SRN-1265', canal: 'MANUEL', note: 10, horodatage: '2046-03-14T08:58' },
  { ligne: 15, implant: 'SRN-1302', canal: 'MANUEL', note: 9, horodatage: '2046-03-14T09:03' },
  { ligne: 16, implant: 'SRN-1042', canal: 'AUTO-IMPLANT', note: 10, horodatage: '2046-03-14T09:04', remarque: AUTO },
  { ligne: 17, implant: 'SRN-1505', canal: 'MANUEL', note: null, horodatage: '2046-03-14T09:09', remarque: BLOQUEE },
  { ligne: 18, implant: 'SRN-1337', canal: 'MANUEL', note: 10, horodatage: '2046-03-14T09:15' },
  { ligne: 19, implant: 'SRN-1214', canal: 'AUTO-IMPLANT', note: 10, horodatage: '2046-03-14T09:16', remarque: AUTO },
  { ligne: 20, implant: 'SRN-1531', canal: 'MANUEL', note: null, horodatage: '2046-03-14T09:22', remarque: BLOQUEE },
  { ligne: 21, implant: 'SRN-1361', canal: 'MANUEL', note: 9, horodatage: '2046-03-14T09:28' },
  { ligne: 22, implant: 'SRN-0954', canal: 'AUTO-IMPLANT', note: 10, horodatage: '2046-03-14T09:30', remarque: AUTO },
  { ligne: 23, implant: 'SRN-1569', canal: 'MANUEL', note: null, horodatage: '2046-03-14T09:35', remarque: BLOQUEE },
  { ligne: 24, implant: 'SRN-1302', canal: 'AUTO-IMPLANT', note: 10, horodatage: '2046-03-14T09:36', remarque: AUTO },
  { ligne: 25, implant: 'SRN-1390', canal: 'MANUEL', note: 10, horodatage: '2046-03-14T09:41' },
  { ligne: 26, implant: 'SRN-1594', canal: 'MANUEL', note: null, horodatage: '2046-03-14T09:47', remarque: BLOQUEE },
  { ligne: 27, implant: 'SRN-1361', canal: 'AUTO-IMPLANT', note: 10, horodatage: '2046-03-14T09:48', remarque: AUTO },
  { ligne: 28, implant: 'SRN-1620', canal: 'MANUEL', note: null, horodatage: '2046-03-14T09:55', remarque: BLOQUEE },
]

// ---------------------------------------------------------------------------
// Règles de calcul
// ---------------------------------------------------------------------------

export const REGLE_OFFICIELLE = {
  version: 'R-MINISTÈRE v1.0',
  formule: 'TAUX = lignes « heureuses » ÷ toutes les lignes',
  details: [
    `Une ligne est « heureuse » si sa note est ≥ ${SEUIL_HEUREUX}/10.`,
    'Une note vide est complétée automatiquement à 10/10 (« absence de plainte = bonheur »).',
    'Toutes les lignes du fichier sont comptées, sans contrôle de l’implant émetteur.',
  ],
}

export const REGLE_AUDIT = {
  version: 'R-AUDIT v1.0',
  formule: 'TAUX = citoyens actifs ayant déclaré une note ≥ 9 ÷ citoyens actifs interrogés',
}

export const ANOMALIES: Record<AnomalyKind, {
  code: string
  titre: string
  question: string
  probleme: string
  correction: string
}> = {
  manquant: {
    code: 'ANO-01',
    titre: 'RÉPONSES MANQUANTES',
    question: 'Une réponse vide peut-elle compter comme « extrêmement heureux » ?',
    probleme: 'Les notes vides (réponses bloquées par le filtre émotionnel) sont remplacées par 10/10.',
    correction: 'Une absence de réponse n’est pas une déclaration : le citoyen reste compté parmi les interrogés, mais pas parmi les heureux.',
  },
  doublon: {
    code: 'ANO-02',
    titre: 'RÉPONSES EN DOUBLE',
    question: 'Un même implant peut-il voter plusieurs fois ?',
    probleme: 'Certains implants ont répondu à nouveau automatiquement après la réponse manuelle de leur porteur.',
    correction: 'Une seule réponse par implant : on garde la réponse manuelle (sinon la première) et on écarte les copies.',
  },
  incoherent: {
    code: 'ANO-03',
    titre: 'RÉPONDANTS INCOHÉRENTS',
    question: 'Un citoyen peut-il répondre après sa valorisation Biocycle ?',
    probleme: 'Des implants de citoyens « valorisés » (SALLE-03) avant la date du sondage ont quand même envoyé une note.',
    correction: 'On croise avec le registre civil : les réponses d’implants inactifs à la date du sondage sont écartées.',
  },
}

export const ORDRE_CORRECTIONS: AnomalyKind[] = ['manquant', 'doublon', 'incoherent']

// ---------------------------------------------------------------------------
// Détection
// ---------------------------------------------------------------------------

export interface LigneAnalysee extends Reponse {
  citoyen?: Citoyen
  anomalies: AnomalyKind[]
  /** Pour un doublon : numéro de la ligne conservée pour cet implant. */
  ligneConservee?: number
}

const registreParImplant = new Map(REGISTRE.map(c => [c.implant, c]))

export function analyserLignes(reponses: Reponse[] = REPONSES): LigneAnalysee[] {
  // Ligne conservée par implant : la réponse manuelle, sinon la plus ancienne.
  const conservee = new Map<string, Reponse>()
  for (const r of reponses) {
    const actuelle = conservee.get(r.implant)
    if (!actuelle) {
      conservee.set(r.implant, r)
    } else if (actuelle.canal !== 'MANUEL' && r.canal === 'MANUEL') {
      conservee.set(r.implant, r)
    }
  }

  return reponses.map((r) => {
    const citoyen = registreParImplant.get(r.implant)
    const anomalies: AnomalyKind[] = []
    if (r.note === null) anomalies.push('manquant')
    const garde = conservee.get(r.implant)
    if (garde && garde.ligne !== r.ligne) anomalies.push('doublon')
    const inactif = !citoyen
      || (citoyen.statut !== 'ACTIF' && (!citoyen.dateStatut || citoyen.dateStatut <= SONDAGE.date))
    if (inactif) anomalies.push('incoherent')
    return {
      ...r,
      citoyen,
      anomalies,
      ligneConservee: anomalies.includes('doublon') ? garde?.ligne : undefined,
    }
  })
}

// ---------------------------------------------------------------------------
// Calcul
// ---------------------------------------------------------------------------

export type EtatLigne = 'heureuse' | 'non-declaree' | 'non-heureuse' | 'ecartee'

export interface Resultat {
  numerateur: number
  denominateur: number
  taux: number
  etats: Record<number, EtatLigne>
  /** Raison de l'exclusion ou du changement de statut, par ligne. */
  raisons: Record<number, AnomalyKind>
}

export function calculer(lignes: LigneAnalysee[], corrections: Iterable<AnomalyKind> = []): Resultat {
  const set = new Set(corrections)
  const etats: Record<number, EtatLigne> = {}
  const raisons: Record<number, AnomalyKind> = {}
  let numerateur = 0
  let denominateur = 0

  for (const l of lignes) {
    if (set.has('doublon') && l.anomalies.includes('doublon')) {
      etats[l.ligne] = 'ecartee'
      raisons[l.ligne] = 'doublon'
      continue
    }
    if (set.has('incoherent') && l.anomalies.includes('incoherent')) {
      etats[l.ligne] = 'ecartee'
      raisons[l.ligne] = 'incoherent'
      continue
    }
    denominateur++
    if (l.note === null) {
      if (set.has('manquant')) {
        etats[l.ligne] = 'non-declaree'
        raisons[l.ligne] = 'manquant'
      } else {
        etats[l.ligne] = 'heureuse' // imputation officielle à 10/10
        numerateur++
      }
    } else if (l.note >= SEUIL_HEUREUX) {
      etats[l.ligne] = 'heureuse'
      numerateur++
    } else {
      etats[l.ligne] = 'non-heureuse'
    }
  }

  return {
    numerateur,
    denominateur,
    taux: denominateur === 0 ? 0 : (numerateur / denominateur) * 100,
    etats,
    raisons,
  }
}

/** Effet d'une correction seule, et effet quand les deux autres sont déjà appliquées. */
export function effets(lignes: LigneAnalysee[], kind: AnomalyKind) {
  const officiel = calculer(lignes).taux
  const isole = calculer(lignes, [kind]).taux - officiel
  const toutes = calculer(lignes, ORDRE_CORRECTIONS).taux
  const sansLui = calculer(lignes, ORDRE_CORRECTIONS.filter(k => k !== kind)).taux
  return { isole, marginal: toutes - sansLui }
}

/** Cascade : corrections appliquées une à une, dans l'ordre fixe. */
export function cascade(lignes: LigneAnalysee[]) {
  const etapes: { kind: AnomalyKind | null, resultat: Resultat }[] = [{ kind: null, resultat: calculer(lignes) }]
  const actives: AnomalyKind[] = []
  for (const k of ORDRE_CORRECTIONS) {
    actives.push(k)
    etapes.push({ kind: k, resultat: calculer(lignes, actives) })
  }
  return etapes
}

// ---------------------------------------------------------------------------
// Traçabilité
// ---------------------------------------------------------------------------

/** Empreinte FNV-1a 32 bits des deux sources (identifie la version des données auditées). */
export function empreinteDonnees(): string {
  const txt = JSON.stringify({ REGISTRE, REPONSES, SONDAGE })
  let h = 0x811C9DC5
  for (let i = 0; i < txt.length; i++) {
    h ^= txt.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0')
}

export function formatTaux(taux: number): string {
  const arrondi = Math.round(taux * 10) / 10
  return `${arrondi.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`
}

export function formatPoints(delta: number): string {
  const arrondi = Math.round(delta * 10) / 10
  if (arrondi === 0) return '±0 pt'
  const signe = arrondi > 0 ? '+' : '−'
  return `${signe}${Math.abs(arrondi).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} pt`
}

export interface EntreeJournal {
  id: string
  horodatage: string
  auditeur: string
  anomalie: AnomalyKind
  choix: Choix
  motif: string
  /** Chiffre publié avant / après cette décision. */
  valeurAvant: number
  valeurApres: number
  regle: string
  empreinte: string
}

export const STORAGE_KEY = 'bgh-audit:salle-02:v1'

function estEntree(x: unknown): x is EntreeJournal {
  if (!x || typeof x !== 'object') return false
  const e = x as Record<string, unknown>
  return typeof e.id === 'string'
    && typeof e.horodatage === 'string'
    && typeof e.auditeur === 'string'
    && ORDRE_CORRECTIONS.includes(e.anomalie as AnomalyKind)
    && (e.choix === 'ACCEPTÉE' || e.choix === 'À VÉRIFIER')
    && typeof e.motif === 'string'
    && typeof e.valeurAvant === 'number'
    && typeof e.valeurApres === 'number'
}

/** À appeler uniquement côté navigateur (onMounted). */
export function chargerJournal(): EntreeJournal[] {
  try {
    const brut = localStorage.getItem(STORAGE_KEY)
    if (!brut) return []
    const data = JSON.parse(brut)
    return Array.isArray(data) ? data.filter(estEntree) : []
  } catch {
    return []
  }
}

export function sauverJournal(journal: EntreeJournal[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(journal))
}

/** Dernière décision par anomalie (le journal est en ajout seul, la plus récente fait foi). */
export function decisionsCourantes(journal: EntreeJournal[]): Partial<Record<AnomalyKind, EntreeJournal>> {
  const res: Partial<Record<AnomalyKind, EntreeJournal>> = {}
  for (const e of journal) {
    const prev = res[e.anomalie]
    if (!prev || prev.horodatage <= e.horodatage) res[e.anomalie] = e
  }
  return res
}

export function correctionsAcceptees(journal: EntreeJournal[]): AnomalyKind[] {
  const d = decisionsCourantes(journal)
  return ORDRE_CORRECTIONS.filter(k => d[k]?.choix === 'ACCEPTÉE')
}

/** Statut du chiffre affiché dans le musée, d'après les décisions enregistrées. */
export function statutPublication(journal: EntreeJournal[]) {
  const d = decisionsCourantes(journal)
  const lignes = analyserLignes()
  const acceptees = correctionsAcceptees(journal)
  const taux = calculer(lignes, acceptees).taux
  const enAttente = ORDRE_CORRECTIONS.filter(k => d[k]?.choix === 'À VÉRIFIER')
  const traitees = ORDRE_CORRECTIONS.filter(k => d[k])
  let etat: 'officiel' | 'conteste' | 'corrige' | 'partiel'
  if (enAttente.length > 0) etat = 'conteste'
  else if (traitees.length === 0) etat = 'officiel'
  else if (acceptees.length === ORDRE_CORRECTIONS.length) etat = 'corrige'
  else etat = 'partiel'
  return { etat, taux, acceptees, enAttente, traitees }
}
