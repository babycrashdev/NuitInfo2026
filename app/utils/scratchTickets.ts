export type TicketGameMode =
  | 'astro'
  | 'trio'
  | 'cash'
  | 'blackjack'
  | 'slots777'
  | 'diamond'
  | 'battle'
  | 'royal'

export type PrizeValue = 0 | 5 | 10 | 20 | 100

export interface ScratchTicketConfig {
  id: string
  name: string
  subtitle: string
  rule: string
  price: number
  maxWin: 20 | 100
  mode: TicketGameMode
  badge: string
  primaryColor: string
  secondaryColor: string
  accentColor: string
  foilStyle: 'gold' | 'silver'
  payoutWeights: Array<{ prize: PrizeValue; weight: number }>
}

export interface ScratchCardRound {
  prize: PrizeValue
  /** Mode-specific display cells rendered underneath the scratch foil */
  headerLabel?: string
  headerValue?: string
  cells: Array<{
    top?: string
    main: string
    sub?: string
    highlight?: boolean
  }>
  summary: string
}

export const TOP_SHELF_TICKETS: ScratchTicketConfig[] = [
  {
    id: 'etoile-or',
    name: "Étoile d'Or",
    subtitle: 'Style Banco',
    rule: 'Gratte les 3 étoiles : trouve le symbole ★ gagnant !',
    price: 0,
    maxWin: 20,
    mode: 'astro',
    badge: '★',
    primaryColor: '#e5b537',
    secondaryColor: '#946710',
    accentColor: '#fff0a8',
    foilStyle: 'gold',
    payoutWeights: [
      { prize: 0, weight: 60 },
      { prize: 5, weight: 22 },
      { prize: 10, weight: 13 },
      { prize: 20, weight: 5 },
    ],
  },
  {
    id: 'trefle-express',
    name: 'Trèfle Express',
    subtitle: 'Style Trio',
    rule: 'Gratte les 6 cases : aligne 3 symboles identiques !',
    price: 0,
    maxWin: 20,
    mode: 'trio',
    badge: '★',
    primaryColor: '#3ea457',
    secondaryColor: '#1b5a2b',
    accentColor: '#c3f7cc',
    foilStyle: 'silver',
    payoutWeights: [
      { prize: 0, weight: 60 },
      { prize: 5, weight: 22 },
      { prize: 10, weight: 13 },
      { prize: 20, weight: 5 },
    ],
  },
  {
    id: 'cash-emeraude',
    name: 'Cash Émeraude',
    subtitle: 'Style Cash',
    rule: 'Si un de tes 4 numéros correspond au Numéro Gagnant, tu remportes le gain !',
    price: 10,
    maxWin: 100,
    mode: 'cash',
    badge: '★',
    primaryColor: '#2a8c4c',
    secondaryColor: '#114424',
    accentColor: '#a2f5be',
    foilStyle: 'gold',
    payoutWeights: [
      { prize: 0, weight: 62 },
      { prize: 5, weight: 10 },
      { prize: 10, weight: 15 },
      { prize: 20, weight: 10 },
      { prize: 100, weight: 3 },
    ],
  },
  {
    id: 'rouge-et-or',
    name: 'Rouge & Or',
    subtitle: 'Style Black Jack',
    rule: 'Bats le score de la Banque (max 21) pour gagner !',
    price: 10,
    maxWin: 100,
    mode: 'blackjack',
    badge: '21',
    primaryColor: '#c9332b',
    secondaryColor: '#661113',
    accentColor: '#ffd0a6',
    foilStyle: 'silver',
    payoutWeights: [
      { prize: 0, weight: 62 },
      { prize: 10, weight: 20 },
      { prize: 20, weight: 14 },
      { prize: 100, weight: 4 },
    ],
  },
  {
    id: 'jackpot-777',
    name: 'Jackpot 777',
    subtitle: 'Style Vegas 777',
    rule: 'Gratte la grille 3×3 : trouve une ligne de 3 symboles ou le 777 !',
    price: 10,
    maxWin: 100,
    mode: 'slots777',
    badge: '777',
    primaryColor: '#b82524',
    secondaryColor: '#520a0d',
    accentColor: '#ffe08a',
    foilStyle: 'silver',
    payoutWeights: [
      { prize: 0, weight: 61 },
      { prize: 10, weight: 19 },
      { prize: 20, weight: 15 },
      { prize: 100, weight: 5 },
    ],
  },
  {
    id: 'diamant-bleu',
    name: 'Diamant Bleu',
    subtitle: 'Style Saphir',
    rule: 'Gratte les 6 gemmes : trouve le Diamant Royal 💎 !',
    price: 10,
    maxWin: 100,
    mode: 'diamond',
    badge: '💎',
    primaryColor: '#3797c9',
    secondaryColor: '#154463',
    accentColor: '#bcebff',
    foilStyle: 'silver',
    payoutWeights: [
      { prize: 0, weight: 60 },
      { prize: 10, weight: 18 },
      { prize: 20, weight: 17 },
      { prize: 100, weight: 5 },
    ],
  },
  {
    id: 'duel-royal',
    name: 'Duel Royal',
    subtitle: 'Style Bataille',
    rule: 'Gratte les 3 duels : si ta carte bat celle du Croupier, tu gagnes !',
    price: 10,
    maxWin: 100,
    mode: 'battle',
    badge: '♛',
    primaryColor: '#3761b5',
    secondaryColor: '#16295c',
    accentColor: '#c4dbff',
    foilStyle: 'silver',
    payoutWeights: [
      { prize: 0, weight: 60 },
      { prize: 10, weight: 18 },
      { prize: 20, weight: 17 },
      { prize: 100, weight: 5 },
    ],
  },
  {
    id: 'couronne-imperiale',
    name: 'Couronne Impériale',
    subtitle: 'Style Millionnaire',
    rule: 'Ouvre les 4 coffres royaux : trouve la Couronne d’Or pour jusqu’à 100 coins !',
    price: 10,
    maxWin: 100,
    mode: 'royal',
    badge: '👑',
    primaryColor: '#7b3fa8',
    secondaryColor: '#361552',
    accentColor: '#f5ccff',
    foilStyle: 'gold',
    payoutWeights: [
      { prize: 0, weight: 62 },
      { prize: 10, weight: 14 },
      { prize: 20, weight: 18 },
      { prize: 100, weight: 6 },
    ],
  },
]

function pickWeightedPrize(weights: ScratchTicketConfig['payoutWeights']): PrizeValue {
  const total = weights.reduce((sum, item) => sum + item.weight, 0)
  let roll = Math.random() * total
  for (const item of weights) {
    roll -= item.weight
    if (roll <= 0) return item.prize
  }
  return weights[0]?.prize ?? 0
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function generateScratchRound(ticket: ScratchTicketConfig): ScratchCardRound {
  const prize = pickWeightedPrize(ticket.payoutWeights)
  const isWin = prize > 0

  switch (ticket.mode) {
    case 'astro': {
      const winIdx = randInt(0, 2)
      const losingSymbols = ['☾', '✦', '♦', '♠']
      const cells = Array.from({ length: 3 }, (_, i) => {
        if (isWin && i === winIdx) {
          return { top: 'ÉTOILE', main: '★', sub: `+${prize} C`, highlight: true }
        }
        return {
          top: 'SIGNE',
          main: losingSymbols[(i + randInt(0, 3)) % losingSymbols.length]!,
          sub: '0 C',
        }
      })
      return {
        prize,
        cells,
        summary: isWin ? `Étoile gagnante ! Tu remportes ${prize} coins !` : 'Aucune étoile gagnante cette fois.',
      }
    }

    case 'trio': {
      const symbols = ['♣', '♠', '♥', '♦', '★', '🔔']
      const winSym = symbols[randInt(0, 3)]!
      const cells = Array.from({ length: 6 }, (_, i) => {
        if (isWin && i < 3) {
          return { main: winSym, sub: `${prize} C`, highlight: true }
        }
        const s = isWin ? symbols[(i + 2) % symbols.length]! : symbols[i % symbols.length]!
        return { main: s, sub: `${[5, 10, 20][i % 3]} C` }
      })
      // Shuffle cells
      cells.sort(() => Math.random() - 0.5)
      return {
        prize,
        cells,
        summary: isWin ? `Trio de ${winSym} ! Tu gagnes ${prize} coins !` : 'Pas de trio identique sur ce ticket.',
      }
    }

    case 'cash': {
      const winningNum = randInt(10, 49)
      const winSlot = randInt(0, 3)
      const used = new Set<number>([winningNum])
      const cells = Array.from({ length: 4 }, (_, i) => {
        if (isWin && i === winSlot) {
          return { top: 'N°', main: String(winningNum), sub: `+${prize} C`, highlight: true }
        }
        let n = randInt(10, 49)
        while (used.has(n)) n = randInt(10, 49)
        used.add(n)
        return { top: 'N°', main: String(n), sub: `${[5, 10, 20, 100][i % 4]} C` }
      })
      return {
        prize,
        headerLabel: 'NUMÉRO GAGNANT',
        headerValue: String(winningNum),
        cells,
        summary: isWin
          ? `Le n° ${winningNum} correspond ! +${prize} coins !`
          : `Aucun numéro ne correspond au ${winningNum}.`,
      }
    }

    case 'blackjack': {
      const bank = randInt(15, 19)
      const player = isWin ? Math.min(21, bank + randInt(1, 21 - bank)) : Math.max(12, bank - randInt(1, 3))
      return {
        prize,
        headerLabel: 'BANQUE',
        headerValue: String(bank),
        cells: [
          { top: 'LA BANQUE', main: String(bank), sub: 'Score à battre' },
          {
            top: 'TA MAIN',
            main: String(player),
            sub: isWin ? `+${prize} C` : 'Perdu',
            highlight: isWin,
          },
        ],
        summary: isWin
          ? `${player} bat ${bank} ! Tu remportes ${prize} coins !`
          : `La banque gagne (${bank} contre ${player}).`,
      }
    }

    case 'slots777': {
      const icons = ['🍒', '🔔', '🍋', '♦', '⭐', '777']
      const winIcon = prize === 100 ? '777' : icons[randInt(0, 3)]!
      const winRow = randInt(0, 2)
      const cells = Array.from({ length: 9 }, (_, i) => {
        const row = Math.floor(i / 3)
        if (isWin && row === winRow) {
          return { main: winIcon, highlight: true }
        }
        const safeIcons = icons.filter((ic) => ic !== winIcon)
        return { main: safeIcons[(i + row) % safeIcons.length]! }
      })
      return {
        prize,
        cells,
        summary: isWin
          ? `Ligne gagnante (${winIcon}) ! +${prize} coins !`
          : 'Aucune ligne complète sur cette grille.',
      }
    }

    case 'diamond': {
      const winSlot = randInt(0, 5)
      const gems = ['🔹', '🔸', '⬢', '✦', '✧']
      const cells = Array.from({ length: 6 }, (_, i) => {
        if (isWin && i === winSlot) {
          return { main: '💎', sub: `+${prize} C`, highlight: true }
        }
        return { main: gems[i % gems.length]!, sub: '0 C' }
      })
      return {
        prize,
        cells,
        summary: isWin
          ? `Diamant Royal trouvé ! Tu décroches ${prize} coins !`
          : 'Le Diamant Royal ne se cachait pas ici.',
      }
    }

    case 'battle': {
      const ranks = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A']
      const winDuel = randInt(0, 2)
      const cells = Array.from({ length: 3 }, (_, i) => {
        if (isWin && i === winDuel) {
          const bIdx = randInt(0, 4)
          const pIdx = randInt(bIdx + 1, 7)
          return {
            top: `Duel ${i + 1}`,
            main: `${ranks[pIdx]} vs ${ranks[bIdx]}`,
            sub: `+${prize} C`,
            highlight: true,
          }
        }
        const pIdx = randInt(0, 4)
        const bIdx = randInt(pIdx + 1, 7)
        return {
          top: `Duel ${i + 1}`,
          main: `${ranks[pIdx]} vs ${ranks[bIdx]}`,
          sub: 'Banque',
        }
      })
      return {
        prize,
        cells,
        summary: isWin
          ? `Duel remporté ! +${prize} coins dans ta poche !`
          : 'Le Croupier a remporté tous les duels.',
      }
    }

    case 'royal': {
      const winSlot = randInt(0, 3)
      const cells = Array.from({ length: 4 }, (_, i) => {
        if (isWin && i === winSlot) {
          return { top: `Coffre ${i + 1}`, main: '👑', sub: `+${prize} C`, highlight: true }
        }
        return { top: `Coffre ${i + 1}`, main: '🗝️', sub: 'Vide' }
      })
      return {
        prize,
        cells,
        summary: isWin
          ? `Couronne d'Or trouvée ! Jackpot de ${prize} coins !`
          : 'Les coffres étaient vides cette fois-ci.',
      }
    }
  }
}
