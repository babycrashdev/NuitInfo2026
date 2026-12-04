export type Suit = '♠' | '♥' | '♦' | '♣'
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A'

export interface PlayingCard {
  id: string
  suit: Suit
  rank: Rank
  hidden?: boolean
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣']
const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']

export const RANK_VALUE: Record<Rank, number> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
}

export function isRedSuit(suit: Suit): boolean {
  return suit === '♥' || suit === '♦'
}

export function createShuffledDeck(decks = 1): PlayingCard[] {
  const cards: PlayingCard[] = []
  let uid = 0
  for (let d = 0; d < decks; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({ id: `${d}-${rank}-${suit}-${uid++}`, suit, rank })
      }
    }
  }
  // Fisher-Yates shuffle (uniforme)
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = cards[i]!
    cards[i] = cards[j]!
    cards[j] = tmp
  }
  return cards
}

export function scoreBlackjackHand(cards: PlayingCard[]): { total: number; soft: boolean } {
  let total = 0
  let aces = 0
  for (const c of cards) {
    if (c.hidden) continue
    if (c.rank === 'A') {
      total += 11
      aces++
    }
    else if (c.rank === 'K' || c.rank === 'Q' || c.rank === 'J') {
      total += 10
    }
    else {
      total += Number(c.rank)
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10
    aces--
  }
  return { total, soft: aces > 0 }
}

export interface PokerEvaluation {
  category: number // 0 = Carte haute .. 9 = Quinte Flush Royale
  label: string
  tiebreakers: number[]
}

const HAND_LABELS = [
  'Carte Haute',
  'Paire',
  'Double Paire',
  'Brelan',
  'Quinte',
  'Couleur',
  'Full',
  'Carré',
  'Quinte Flush',
  'Quinte Flush Royale',
]

function evaluateFiveCards(cards: PlayingCard[]): PokerEvaluation {
  const vals = cards.map(c => RANK_VALUE[c.rank]).sort((a, b) => b - a)
  const isFlush = cards.every(c => c.suit === cards[0]!.suit)

  const counts = new Map<number, number>()
  for (const v of vals) counts.set(v, (counts.get(v) ?? 0) + 1)

  const groups = [...counts.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1]
    return b[0] - a[0]
  })

  // Détection Quinte (y compris A-2-3-4-5)
  let straightHigh = 0
  if (groups.length === 5) {
    if (vals[0]! - vals[4]! === 4) {
      straightHigh = vals[0]!
    }
    else if (vals[0] === 14 && vals[1] === 5 && vals[2] === 4 && vals[3] === 3 && vals[4] === 2) {
      straightHigh = 5
    }
  }

  let category = 0
  let tiebreakers: number[] = []

  if (isFlush && straightHigh > 0) {
    category = straightHigh === 14 ? 9 : 8
    tiebreakers = [straightHigh]
  }
  else if (groups[0]![1] === 4) {
    category = 7
    tiebreakers = [groups[0]![0], groups[1]![0]]
  }
  else if (groups[0]![1] === 3 && groups[1]![1] === 2) {
    category = 6
    tiebreakers = [groups[0]![0], groups[1]![0]]
  }
  else if (isFlush) {
    category = 5
    tiebreakers = vals
  }
  else if (straightHigh > 0) {
    category = 4
    tiebreakers = [straightHigh]
  }
  else if (groups[0]![1] === 3) {
    category = 3
    tiebreakers = [groups[0]![0], groups[1]![0], groups[2]![0]]
  }
  else if (groups[0]![1] === 2 && groups[1]![1] === 2) {
    category = 2
    tiebreakers = [groups[0]![0], groups[1]![0], groups[2]![0]]
  }
  else if (groups[0]![1] === 2) {
    category = 1
    tiebreakers = [groups[0]![0], groups[1]![0], groups[2]![0], groups[3]![0]]
  }
  else {
    category = 0
    tiebreakers = vals
  }

  return {
    category,
    label: HAND_LABELS[category]!,
    tiebreakers,
  }
}

export function comparePokerEvaluations(a: PokerEvaluation, b: PokerEvaluation): number {
  if (a.category !== b.category) return a.category - b.category
  const len = Math.max(a.tiebreakers.length, b.tiebreakers.length)
  for (let i = 0; i < len; i++) {
    const av = a.tiebreakers[i] ?? 0
    const bv = b.tiebreakers[i] ?? 0
    if (av !== bv) return av - bv
  }
  return 0
}

/** Évalue la meilleure main de 5 cartes parmi 5 à 7 cartes */
export function evaluateBestPokerHand(cards: PlayingCard[]): PokerEvaluation {
  const n = cards.length
  if (n < 5) {
    const vals = cards.map(c => RANK_VALUE[c.rank]).sort((a, b) => b - a)
    const isPair = n >= 2 && vals[0] === vals[1]
    return {
      category: isPair ? 1 : 0,
      label: isPair ? 'Paire' : 'Carte Haute',
      tiebreakers: vals,
    }
  }
  let best: PokerEvaluation | null = null
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const ev = evaluateFiveCards([cards[a]!, cards[b]!, cards[c]!, cards[d]!, cards[e]!])
            if (!best || comparePokerEvaluations(ev, best) > 0) {
              best = ev
            }
          }
        }
      }
    }
  }
  return best!
}
