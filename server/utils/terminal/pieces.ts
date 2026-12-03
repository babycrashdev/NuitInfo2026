import { type Piece } from '../../../shared/utils/musee'
import { lesPieces, lesStatiques, lesDynamiques } from '../../../shared/utils/etat'
import { c, fit, pad, rule, WIDTH } from '../../../shared/utils/text'

export const ecranPieces = (): string[] => {
  const pieces = lesPieces()
  const lignes = [
    c.bold + 'LES PIÈCES, DANS L’ORDRE DES ANNÉES' + c.reset,
    rule('─'),
  ]
  for (const p of pieces) {
    const marque = p.id > 12 ? c.yellow + ' visiteur' + c.reset : ''
    lignes.push(`${pad(String(p.id), 3)}  ${p.annee}  ${pad(p.salle, 8)}  ${fit(p.titre, 50)}${marque}`)
    lignes.push(c.cyan + `/pieces/${p.id}` + c.reset + `  ${pad('/salles/' + p.salle, 20)}${c.dim + fit(p.porteur, 36) + c.reset}`)
  }
  const statiques = lesStatiques().length
  const dynamiques = lesDynamiques().length
  lignes.push('', `Statiques: ${statiques}  Visiteurs: ${dynamiques}  Total: ${pieces.length}`, 'Une pièce = une année, un porteur, un récit.', `Ajouter la vôtre : ${c.cyan}/aide${c.reset} (POST ${c.cyan}/pieces${c.reset})`)
  return lignes
}
