export interface SpecialLot {
  id: string
  icon: string
  name: string
  rarityLabel: string
  bonusCoins: number
  description: string
}

export const SPECIAL_LOT: SpecialLot = {
  id: 'grand-lot-special',
  icon: '🏆',
  name: 'Un nouvel article ???!!!',
  rarityLabel: 'LOT SPÉCIAL UNIQUE',
  bonusCoins: 250,
  description: 'Tu viens de débloquer une récompense mystérieuse du Grand Casino : Un nouvel article ???!!!',
}

/**
 * Chance de remporter le Lot Spécial unique lors d'une victoire à un jeu du casino.
 * (Ne tombe qu'une seule fois par session une fois débloqué.)
 */
export function rollSpecialLotDrop(alreadyWon: boolean, winAmount: number): SpecialLot | null {
  if (alreadyWon) return null
  const chance = winAmount >= 40 ? 0.35 : 0.2
  return Math.random() < chance ? SPECIAL_LOT : null
}
