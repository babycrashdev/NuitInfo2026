import { WIDTH, wrap, fit, pad, rule, c, box } from '../../../shared/utils/text'
import { findSalle, type Piece } from '../../../shared/utils/musee'
import { lesPieces } from '../../../shared/utils/etat'

function barreEfface(efface: number): string {
  const cellules = 20
  const pleines = Math.round(efface / 100 * cellules)
  const vides = cellules - pleines
  return c.red + '█'.repeat(pleines) + c.gray + '░'.repeat(vides) + c.reset + ` ${efface}%`
}

function blocPiece(p: Piece): string[] {
  const lignes: string[] = []
  const marque = p.id > 12 ? c.yellow + ' visiteur' + c.reset : ''
  lignes.push(c.bold + p.titre + c.reset + ` (${p.annee})${marque}`)
  lignes.push(`  Porteur: ${p.porteur}`)
  lignes.push(`  Origine: ${p.origine}  Effacement: ${barreEfface(p.efface)}`)
  return lignes
}

export const ecranSalle = (slug: string): string[] | null => {
  const salle = findSalle(slug)
  if (!salle) return null

  const lignes: string[] = []
  const pieces = lesPieces().filter((p: Piece) => p.salle === slug)

  lignes.push(c.bold + salle.nom + c.reset)
  lignes.push(rule('─'))
  lignes.push('')

  for (const l of wrap(salle.proposition)) {
    lignes.push(l)
  }

  lignes.push('')

  for (const [i, p] of pieces.entries()) {
    if (i) lignes.push('')
    lignes.push(...blocPiece(p))
  }

  lignes.push('')
  lignes.push(c.bold + 'CHEMINS' + c.reset)
  lignes.push(rule('─'))

  for (const p of pieces) {
    lignes.push(c.cyan + '/pieces/' + p.id + c.reset)
  }

  return lignes
}