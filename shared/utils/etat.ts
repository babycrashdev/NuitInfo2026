import { PIECES, SALLES, type Piece } from './musee'

// Source unique des pièces : statiques + celles ajoutées par les visiteurs.
// Le terminal et le site lisent tous les deux ici, c'est ce qui rend l'ajout visible des deux côtés.
// Le fichier est bundlé une fois pour le serveur et une fois pour le client : deux copies
// de ce module n'auraient pas la meme memoire. L'etat vit donc sur globalThis, clé unique.
const CLE_ETAT = '__musee_pieces_visiteuses__'
const etatGlobal = globalThis as { [CLE_ETAT]?: Piece[] }
const lectures = (): Piece[] => etatGlobal[CLE_ETAT] ?? []
const ecrire = (pieces: Piece[]) => { etatGlobal[CLE_ETAT] = pieces }

export const lesPieces = (): Piece[] => [...PIECES, ...lectures()].sort((a, b) => a.annee - b.annee)
export const lesStatiques = (): Piece[] => PIECES
export const lesDynamiques = (): Piece[] => lectures()
export const chargerPieces = (pieces: Piece[]) => ecrire(pieces)

const SALLES_VALIDES = SALLES.map(s => s.slug)
const ORIGINES = ['savant', 'inventeur', 'collectif', 'equipe', 'hasard'] as const

export type Brouillon = {
  titre?: unknown
  annee?: unknown
  salle?: unknown
  porteur?: unknown
  recit?: unknown
  origine?: unknown
}

const borne = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)

// Une pièce visiteuse est bornée : le POST vient de l'extérieur, rien n'y rentre brut.
export const validerBrouillon = (b: Brouillon): { piece: Piece } | { erreur: string } => {
  const titre = borne(b.titre, 60)
  const porteur = borne(b.porteur, 40)
  const recit = borne(b.recit, 320)
  const salle = String(b.salle ?? '').trim()
  const origine = String(b.origine ?? 'inventeur').trim()
  const annee = Number(String(b.annee ?? '').trim())
  if (titre.length < 4) return { erreur: 'titre trop court (4 caractères minimum)' }
  if (!Number.isInteger(annee) || annee < 2006 || annee > 2046) return { erreur: 'annee entre 2006 et 2046' }
  if (!SALLES_VALIDES.includes(salle)) return { erreur: `salle inconnue : ${SALLES_VALIDES.join(', ')}` }
  if (porteur.length < 2) return { erreur: 'porteur manquant' }
  if (recit.length < 20) return { erreur: 'recit trop court (20 caracteres minimum)' }
  if (!ORIGINES.includes(origine as typeof ORIGINES[number])) return { erreur: `origine inconnue : ${ORIGINES.join(', ')}` }
  const id = Math.max(12, ...lectures().map(p => p.id)) + 1
  return { piece: { id, slug: `${salle}-${annee}-${id}`, titre, annee, salle, porteur, recit, origine: origine as Piece['origine'], efface: 0 } }
}

export const ajouterPiece = (piece: Piece): void => {
  // plafond verifie par l'appelant : server/utils/musee-ajout.ts, avant toute ecriture KV.
  ecrire([...lectures(), piece])
}
