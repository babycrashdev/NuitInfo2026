import type { H3Event } from 'h3'
import type { Piece } from '#shared/utils/musee'
import { chargerPieces } from '#shared/utils/etat'

type KV = { get: (k: string) => Promise<string | null>; put: (k: string, v: string) => Promise<void> }

export const CLE_PIECES = 'musee:pieces'
export const PLAFOND = 50

// Le binding n'existe que sur Workers : en local l'etat reste en memoire, le reste est identique.
export const kvDe = (event: H3Event): KV | undefined =>
  (event.context.cloudflare as { env?: { MUSEE?: KV } } | undefined)?.env?.MUSEE

export const lirePiecesVisiteuses = async (event: H3Event): Promise<Piece[]> => {
  const brut = await kvDe(event)?.get(CLE_PIECES)
  if (!brut) return []
  try {
    const lu: unknown = JSON.parse(brut)
    return Array.isArray(lu) ? lu as Piece[] : []
  } catch {
    return []
  }
}

export const ecrirePiecesVisiteuses = async (event: H3Event, pieces: Piece[]): Promise<void> =>
  kvDe(event)?.put(CLE_PIECES, JSON.stringify(pieces))

// Les ecrans sont synchrones : l'etat de la requete est charge ici, une fois, avant le dispatch.
// Sans binding KV, on ne recharge rien : l'etat en memoire porte l'ajout, c'est ce qui rend le
// test local possible. Sans ca, chaque requete rechargerait un vide et effacerait l'ajout.
export const chargerEtat = async (event: H3Event): Promise<void> => {
  if (!kvDe(event)) return
  chargerPieces(await lirePiecesVisiteuses(event))
}
