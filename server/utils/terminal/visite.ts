import { WIDTH, wrap, fit, pad, rule, c } from '../../../shared/utils/text'
import { visite } from '../../../shared/utils/musee'

export const ecranVisite = (): string[] => {
  const lignes: string[] = []
  const etapes = visite()

  lignes.push(c.bold + 'VISITE GUIDÉE — 8 ÉTAPES' + c.reset)
  lignes.push(rule('─'))
  lignes.push('')

  for (let i = 0; i < etapes.length; i++) {
    const p = etapes[i]
    const num = String(i + 1).padStart(2, ' ')
    lignes.push(c.cyan + num + c.reset + `  ${p.annee}  ${c.bold + p.titre + c.reset}  (${p.salle})`)
  }

  lignes.push('')
  lignes.push(c.bold + 'CHEMIN' + c.reset)
  lignes.push(rule('─'))

  if (etapes.length > 0) {
    lignes.push(c.cyan + '/pieces/' + etapes[0].id + c.reset)
  }

  return lignes
}