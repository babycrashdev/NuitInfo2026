import { WIDTH, wrap, fit, pad, rule, c } from '../../../shared/utils/text'
import { SALLES, type Piece } from '../../../shared/utils/musee'
import { lesPieces } from '../../../shared/utils/etat'

function calculerVisite(pieces: Piece[]): Piece[] {
  const parSalle = new Map<string, Piece[]>()
  for (const p of pieces) {
    const arr = parSalle.get(p.salle) ?? []
    arr.push(p)
    parSalle.set(p.salle, arr)
  }
  const choisies: Piece[] = []
  for (const [, ps] of parSalle) {
    const triees = ps.sort((a, b) => a.annee - b.annee)
    const premiere = triees[0]
    const derniere = triees[triees.length - 1]
    if (premiere) choisies.push(premiere)
    if (triees.length > 2 && derniere) choisies.push(derniere)
  }
  return choisies.sort((a, b) => a.annee - b.annee).slice(0, 8)
}

export const ecranVisite = (): string[] => {
  const lignes: string[] = []
  const etapes = calculerVisite(lesPieces())

  lignes.push(c.bold + 'VISITE GUIDÉE — 8 ÉTAPES' + c.reset)
  lignes.push(rule('─'))
  lignes.push('')

  let rang = 0
  for (const p of etapes) {
    const num = String(++rang).padStart(2, ' ')
    const marque = p.id > 12 ? c.yellow + ' visiteur' + c.reset : ''
    lignes.push(c.cyan + num + c.reset + `  ${p.annee}  ${c.bold + p.titre + c.reset}  (${p.salle})${marque}`)
  }

  lignes.push('')
  lignes.push(c.bold + 'CHEMIN' + c.reset)
  lignes.push(rule('─'))

  const premiere = etapes.at(0)
  if (premiere) lignes.push(c.cyan + '/pieces/' + premiere.id + c.reset)

  return lignes
}