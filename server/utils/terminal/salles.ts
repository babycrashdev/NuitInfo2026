import { WIDTH, wrap, fit, pad, rule, c } from '../../../shared/utils/text'
import { SALLES, type Piece } from '../../../shared/utils/musee'
import { lesPieces } from '../../../shared/utils/etat'

export const ecranSalles = (): string[] => {
  const lignes: string[] = []
  const pieces = lesPieces()

  lignes.push(c.bold + 'SALLES DU MUSÉE' + c.reset)
  lignes.push(rule('─'))
  lignes.push('')

  for (const salle of SALLES) {
    const piecesSalle = pieces.filter((p: Piece) => p.salle === salle.slug)
    const nbPieces = piecesSalle.length
    const annees = piecesSalle.map(p => p.annee)
    const premiere = annees.length ? Math.min(...annees) : 0
    const derniere = annees.length ? Math.max(...annees) : 0

    lignes.push(c.cyan + salle.slug + c.reset + ` · ${premiere}–${derniere} · ${nbPieces} pièce${nbPieces > 1 ? 's' : ''}`)

    for (const l of wrap(salle.proposition, WIDTH - 2)) {
      lignes.push('  ' + l)
    }

    for (const p of piecesSalle) {
      const marque = p.id > 12 ? c.yellow + ' visiteur' + c.reset : ''
      lignes.push(`  ${c.cyan}/pieces/${p.id}${c.reset}  ${p.annee}  ${p.titre}${marque}`)
    }

    lignes.push('')
  }

  lignes.push(c.bold + 'CHEMINS' + c.reset)
  lignes.push(rule('─'))

  for (const salle of SALLES) {
    lignes.push(c.cyan + '/salles/' + salle.slug + c.reset)
  }

  return lignes
}