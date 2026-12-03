import { WIDTH, wrap, fit, pad, rule, c } from '../../../shared/utils/text'
import { SALLES, PIECES } from '../../../shared/utils/musee'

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

  for (const piece of PIECES) {
    lignes.push(c.cyan + '/pieces/' + piece.id + c.reset)
  }

  return lignes
}