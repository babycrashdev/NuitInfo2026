import { PIECES } from '../../../shared/utils/musee'
import { c, fit, pad, rule, WIDTH } from '../../../shared/utils/text'

export const ecranPieces = (): string[] => {
  const triees = [...PIECES].sort((a, b) => a.annee - b.annee)
  const lignes = [
    c.bold + 'LES 12 PIÈCES, DANS L’ORDRE DES ANNÉES' + c.reset,
    rule('─'),
  ]
  for (const p of triees) {
    lignes.push(`${pad(String(p.id), 3)}  ${p.annee}  ${pad(p.salle, 8)}  ${fit(p.titre, 54)}`)
    lignes.push(c.cyan + `/pieces/${p.id}` + c.reset + `  ${pad('/salles/' + p.salle, 20)}${c.dim + fit(p.porteur, 36) + c.reset}`)
  }
  lignes.push('', 'Une pièce = une année, un porteur, un récit.', `Ajouter la vôtre : curl -sL -d "piece=...&salle=climat" ${c.cyan}/pieces${c.reset}`)
  return lignes.map(l => fit(l, WIDTH))
}
