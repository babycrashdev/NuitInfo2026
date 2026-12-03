import { stripAnsi } from '#shared/utils/text'
import { ecranAccueil } from './terminal/accueil'
import { ecranAide } from './terminal/aide'
import { ecranIntrouvable } from './terminal/introuvable'
import { ecranPiece } from './terminal/piece'
import { ecranPieces } from './terminal/pieces'
import { ecranSalles } from './terminal/salles'
import { ecranSalle } from './terminal/salle'
import { ecranVisite } from './terminal/visite'

type Rendu = { status: number; lignes: string[] }

const SALLE = '/salles/'
const PIECE = '/pieces/'

const ecran = (chemin: string): Rendu => {
  const racine = chemin.split('?')[0]?.replace(/\/+$/, '') || '/'
  const decodé = decodeURIComponent(racine)
  if (decodé === '/') return { status: 200, lignes: ecranAccueil() }
  if (decodé === '/aide') return { status: 200, lignes: ecranAide() }
  if (decodé === '/visite') return { status: 200, lignes: ecranVisite() }
  if (decodé === '/salles') return { status: 200, lignes: ecranSalles() }
  if (decodé === '/pieces') return { status: 200, lignes: ecranPieces() }
  if (decodé.startsWith(SALLE)) {
    const salle = ecranSalle(decodé.slice(SALLE.length))
    return salle ? { status: 200, lignes: salle } : { status: 404, lignes: ecranIntrouvable(decodé) }
  }
  if (decodé.startsWith(PIECE)) {
    const id = Number(decodé.slice(PIECE.length))
    const plaque = Number.isInteger(id) ? ecranPiece(id) : null
    return plaque ? { status: 200, lignes: plaque } : { status: 404, lignes: ecranIntrouvable(decodé) }
  }
  return { status: 404, lignes: ecranIntrouvable(decodé) }
}

export const rendreTerminal = (chemin: string, couleur: boolean): Rendu => {
  const { status, lignes } = ecran(chemin)
  return { status, lignes: couleur ? lignes : lignes.map(stripAnsi) }
}
