import { WIDTH, wrap, fit, pad, rule, c } from '../../../shared/utils/text'
import { SALLES, piecesDeSalle } from '../../../shared/utils/musee'

export const ecranSalles = (): string[] => {
  const lignes: string[] = []

  lignes.push(c.bold + 'SALLES DU MUSÉE' + c.reset)
  lignes.push(rule('─'))
  lignes.push('')

  for (const salle of SALLES) {
    const nbPieces = piecesDeSalle(salle.slug).length
    const annees = piecesDeSalle(salle.slug).map(p => p.annee)
    const premiere = annees.length ? Math.min(...annees) : 0
    const derniere = annees.length ? Math.max(...annees) : 0

    lignes.push(c.cyan + salle.slug + c.reset + ` · ${premiere}–${derniere} · ${nbPieces} pièce${nbPieces > 1 ? 's' : ''}`)

    for (const l of wrap(salle.proposition, WIDTH - 2)) {
      lignes.push('  ' + l)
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