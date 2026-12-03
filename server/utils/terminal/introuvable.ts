import { WIDTH, wrap, fit, pad, rule, c } from '../../../shared/utils/text'
import { SALLES, type Piece } from '../../../shared/utils/musee'
import { lesPieces } from '../../../shared/utils/etat'

export const ecranIntrouvable = (chemin: string): string[] => {
  const lignes: string[] = []

  lignes.push(c.red + '404 — INTROUVABLE' + c.reset)
  lignes.push(rule('─'))
  lignes.push('')

  lignes.push(c.bold + chemin + c.reset + c.red + ' n\'existe pas dans le musée' + c.reset)
  lignes.push('')

  lignes.push(c.bold + 'CHEMINS EXISTANTS' + c.reset)
  lignes.push(rule('─'))

  lignes.push(c.cyan + '/' + c.reset)

  for (const salle of SALLES) {
    lignes.push(c.cyan + '/salles/' + salle.slug + c.reset)
  }

  lignes.push(c.cyan + '/visite' + c.reset)
  lignes.push(c.cyan + '/aide' + c.reset)

  for (const piece of lesPieces()) {
    lignes.push(c.cyan + '/pieces/' + piece.id + c.reset)
  }

  return lignes
}