import type { H3Event } from 'h3'
import type { Piece } from '#shared/utils/musee'
import { ajouterPiece, validerBrouillon, type Brouillon } from '#shared/utils/etat'
import { PLAFOND, ecrirePiecesVisiteuses, kvDe, lirePiecesVisiteuses } from './musee-kv'

type Resultat = { piece: Piece } | { erreur: string }

const texteAjout = (r: Resultat): string =>
  'erreur' in r
    ? ['AJOUT REFUSE', r.erreur].join('\n') + '\n'
    : ['PIÈCE AJOUTÉE', `/pieces/${r.piece.id}`, `salle ${r.piece.salle} — visible dans /site et sur le site`].join('\n') + '\n'

// Le corps arrive en form-urlencoded (curl -d) ou en JSON (le site) : les deux sont lus pareil.
export const lireBrouillon = async (event: H3Event): Promise<Brouillon> => ({
  ...getQuery(event),
  ...await readBody(event).catch(() => ({})),
})

// Une seule ecriture, deux affichages : curl lit le texte, le site lit le JSON.
export const ajouter = async (brouillon: Brouillon, event: H3Event): Promise<Resultat> => {
  const valide = validerBrouillon(brouillon)
  if ('erreur' in valide) return valide
  const visiteuses = await lirePiecesVisiteuses(event)
  // Plafond verifie avant toute ecriture : un KV ecrit avec une memoire refusee donnerait
  // deux etats differents, le site afficherait une piece que le terminal ignore.
  if (visiteuses.length >= PLAFOND) return { erreur: `musee sature : ${PLAFOND} pieces visiteuses maximum` }
  const kv = kvDe(event)
  if (kv) await ecrirePiecesVisiteuses(event, [...visiteuses, valide.piece].slice(-PLAFOND))
  ajouterPiece(valide.piece)
  return { piece: valide.piece }
}

export const reponseAjout = (r: Resultat, html: boolean): Response =>
  new Response(html ? JSON.stringify(r) : texteAjout(r), {
    status: 'erreur' in r ? 400 : 201,
    headers: { 'Content-Type': html ? 'application/json' : 'text/plain; charset=utf-8' },
  })
