import type { PlayingCard } from '~/utils/casinoCards'
import {
  comparePokerEvaluations,
  createShuffledDeck,
  evaluateBestPokerHand,
} from '~/utils/casinoCards'

export type PokerStyleLabel = 'Inconnu' | 'Prudent' | 'Équilibré' | 'Agressif' | 'Bluffeur'

export interface PlayerPokerProfile {
  handsPlayed: number
  playerRaises: number
  playerChecks: number
  playerFolds: number
  showdownBluffsCaught: number
}

export interface PokerAIDecision {
  action: 'check' | 'call' | 'raise' | 'fold'
  raiseAmount: number
  equity: number
  isBluff: boolean
  styleRead: PokerStyleLabel
  taunt: string
  debugSummary: string
}

export interface PokerAIDecisionInput {
  aiHole: PlayingCard[]
  board: PlayingCard[]
  pot: number
  toCall: number
  blind: number
  street: 'preflop' | 'flop' | 'turn' | 'river'
  profile: PlayerPokerProfile
}

function cardKey(c: PlayingCard): string {
  return `${c.rank}-${c.suit}`
}

/**
 * Simulation Monte-Carlo rapide (< 12 ms) pour estimer la probabilité de victoire
 * de l'IA face à une main adverse aléatoire, en réutilisant l'évaluateur 7 cartes.
 */
export function estimatePokerEquity(
  aiHole: PlayingCard[],
  board: PlayingCard[],
  iterations = 240,
): number {
  const used = new Set<string>([...aiHole, ...board].map(cardKey))
  const baseRemaining = createShuffledDeck(1).filter(c => !used.has(cardKey(c)))
  const missingBoard = Math.max(0, 5 - board.length)
  const drawCount = 2 + missingBoard
  if (baseRemaining.length < drawCount) return 0.5

  let score = 0
  const pool = baseRemaining.slice()

  for (let iter = 0; iter < iterations; iter++) {
    // Fisher-Yates partiel ultra-rapide sur les `drawCount` premières cartes
    for (let i = 0; i < drawCount; i++) {
      const j = i + Math.floor(Math.random() * (pool.length - i))
      const tmp = pool[i]!
      pool[i] = pool[j]!
      pool[j] = tmp
    }

    const oppHole = [pool[0]!, pool[1]!]
    const simBoard = missingBoard > 0
      ? [...board, ...pool.slice(2, 2 + missingBoard)]
      : board

    const aiEv = evaluateBestPokerHand([...aiHole, ...simBoard])
    const oppEv = evaluateBestPokerHand([...oppHole, ...simBoard])
    const cmp = comparePokerEvaluations(aiEv, oppEv)
    if (cmp > 0) score += 1
    else if (cmp === 0) score += 0.5
  }

  return score / iterations
}

/**
 * Profile dynamiquement le joueur au fil de la session.
 */
export function classifyPlayerStyle(profile: PlayerPokerProfile): PokerStyleLabel {
  const totalActs = profile.playerRaises + profile.playerChecks
  if (profile.handsPlayed < 2 && totalActs < 4) return 'Inconnu'
  if (profile.showdownBluffsCaught >= 2) return 'Bluffeur'
  const aggRatio = profile.playerRaises / Math.max(1, totalActs)
  const foldRatio = profile.playerFolds / Math.max(1, profile.handsPlayed)
  if (aggRatio >= 0.56) return profile.showdownBluffsCaught >= 1 ? 'Bluffeur' : 'Agressif'
  if (foldRatio >= 0.38 || aggRatio <= 0.18) return 'Prudent'
  return 'Équilibré'
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!
}

function buildTaunt(
  action: PokerAIDecision['action'],
  style: PokerStyleLabel,
  isBluff: boolean,
): string {
  if (action === 'fold') {
    return pickRandom([
      'Trop cher pour moi, je te laisse le pot.',
      'Bien joué… je couche mes cartes sur ce coup.',
      'Je ne paie pas ça ce soir, le pot est à toi.',
    ])
  }
  if (action === 'raise') {
    if (isBluff) {
      return style === 'Prudent'
        ? pickRandom([
            'Tu joues serré… voyons si tu tiens la pression !',
            'Allez, j\'ajoute des jetons. Tu vas vraiment suivre ?',
          ])
        : pickRandom([
            'J\'ai ce qu\'il faut. À toi de voir si tu suis.',
            'Je monte les enchères, le tapis chauffe !',
          ])
    }
    return pickRandom([
      'Ma main est solide — je relance !',
      'J\'avance mes jetons, montre-moi ce que tu as.',
      'On ne va pas en rester là : relance !',
    ])
  }
  if (action === 'call') {
    if (style === 'Bluffeur' || style === 'Agressif') {
      return pickRandom([
        'Tu relances encore ? Je te paie pour voir !',
        'Joli cinéma, mais je suis ta mise.',
        'Je ne crois pas à ton bluff — payé !',
      ])
    }
    return pickRandom([
      'Je suis ta mise, voyons la suite.',
      'D\'accord, je paie. Cartes suivantes !',
    ])
  }
  return pickRandom([
    'Parole. Voyons ce que le tapis nous réserve.',
    'Check. Je te laisse l\'initiative.',
  ])
}

/**
 * Moteur de décision adaptatif de l'IA Poker :
 * combine équité Monte-Carlo, cotes du pot (pot odds), bluff opportuniste et lecture du joueur.
 */
export function decidePokerAIAction(input: PokerAIDecisionInput): PokerAIDecision {
  const { aiHole, board, pot, toCall, blind, street, profile } = input
  const styleRead = classifyPlayerStyle(profile)
  const equity = estimatePokerEquity(aiHole, board, 240)
  const potOdds = toCall > 0 ? toCall / Math.max(1, pot + toCall) : 0
  const eqPct = Math.round(equity * 100)
  const oddsPct = Math.round(potOdds * 100)

  // Adaptation tactique selon le profil détecté
  const bluffChance = styleRead === 'Prudent'
    ? 0.28
    : styleRead === 'Bluffeur' || styleRead === 'Agressif'
      ? 0.08
      : 0.16

  // Hero-call plus facilement contre un joueur agressif/bluffeur
  const callMargin = styleRead === 'Bluffeur'
    ? -0.07
    : styleRead === 'Agressif'
      ? -0.03
      : 0.05

  let action: PokerAIDecision['action'] = 'check'
  let raiseAmount = 0
  let isBluff = false
  let reason = ''

  if (equity >= 0.67) {
    // Main forte : relance de valeur (ou slow-play 22 % du temps au preflop/flop)
    if ((street === 'preflop' || street === 'flop') && toCall === 0 && Math.random() < 0.22) {
      action = 'check'
      reason = `Slow-play (équité ${eqPct} %)`
    }
    else {
      action = 'raise'
      raiseAmount = equity >= 0.8 ? blind * 2 : blind
      reason = `Relance de valeur (équité ${eqPct} %)`
    }
  }
  else if (toCall === 0) {
    if (equity < 0.38 && street !== 'preflop' && Math.random() < bluffChance) {
      action = 'raise'
      raiseAmount = blind
      isBluff = true
      reason = `Bluff ciblé (${styleRead} · équité ${eqPct} %)`
    }
    else if (equity >= 0.56 && Math.random() < 0.45) {
      action = 'raise'
      raiseAmount = blind
      reason = `Mise de pression (équité ${eqPct} %)`
    }
    else {
      action = 'check'
      reason = `Parole prudente (équité ${eqPct} %)`
    }
  }
  else {
    // Face à une mise du joueur
    if (equity >= potOdds + callMargin) {
      action = 'call'
      reason = `Suivi rentable (équité ${eqPct} % vs cotes ${oddsPct} %)`
    }
    else if (street !== 'river' && equity < 0.34 && toCall <= blind && Math.random() < bluffChance * 0.65) {
      action = 'raise'
      raiseAmount = blind
      isBluff = true
      reason = `Sur-relance bluff (équité ${eqPct} %)`
    }
    else {
      action = 'fold'
      reason = `Abandon mathématique (équité ${eqPct} % < cotes ${oddsPct} %)`
    }
  }

  return {
    action,
    raiseAmount,
    equity,
    isBluff,
    styleRead,
    taunt: buildTaunt(action, styleRead, isBluff),
    debugSummary: reason,
  }
}
