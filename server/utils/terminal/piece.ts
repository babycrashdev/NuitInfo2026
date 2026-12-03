import { WIDTH, wrap, fit, pad, rule, c } from '../../../shared/utils/text'
import { findPiece, piecesDeSalle } from '../../../shared/utils/musee'

function barreEfface(efface: number): string {
  const cellules = 20
  const pleines = Math.round(efface / 100 * cellules)
  const vides = cellules - pleines
  return c.red + '█'.repeat(pleines) + c.gray + '░'.repeat(vides) + c.reset + ` ${efface}%`
}

export const ecranPiece = (id: number): string[] | null => {
  const piece = findPiece(id)
  if (!piece) return null

  const lignes: string[] = []
  const soeurs = piecesDeSalle(piece.salle)
  const idx = soeurs.findIndex(p => p.id === id)
  const precedente = idx > 0 ? soeurs[idx - 1] : null
  const suivante = idx < soeurs.length - 1 ? soeurs[idx + 1] : null

  lignes.push(c.bold + piece.titre + c.reset)
  lignes.push(rule('─'))
  lignes.push('')

  lignes.push(`Année: ${piece.annee}`)
  lignes.push(`Salle: ${piece.salle}`)
  lignes.push(`Porteur: ${piece.porteur}`)
  lignes.push(`Origine: ${piece.origine}`)
  lignes.push(`Effacement: ${barreEfface(piece.efface)}`)
  lignes.push('')

  lignes.push(c.bold + 'RÉCIT' + c.reset)
  lignes.push(rule('─'))

  for (const l of wrap(piece.recit)) {
    lignes.push(l)
  }

  lignes.push('')
  lignes.push(c.bold + 'CHEMINS' + c.reset)
  lignes.push(rule('─'))
  lignes.push(c.cyan + '/salles/' + piece.salle + c.reset)

  if (precedente) {
    lignes.push(c.cyan + '/pieces/' + precedente.id + c.reset + c.dim + ` (${precedente.annee} • ${precedente.titre})` + c.reset)
  }
  if (suivante) {
    lignes.push(c.cyan + '/pieces/' + suivante.id + c.reset + c.dim + ` (${suivante.annee} • ${suivante.titre})` + c.reset)
  }

  return lignes
}