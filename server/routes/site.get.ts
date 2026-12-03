import { clip, WIDTH } from '#shared/utils/text'
import { versTerminal } from '../utils/vers-terminal'

// Le site officiel, rendu cote serveur puis converti en ecran terminal : memes mots,
// memes couleurs, en 80 colonnes. Le HTML n'est jamais envoye au client : la conversion
// se fait ici, et la reponse est du texte.
// Le self-fetch (SSR complet) + la conversion coutent ~40 ms de CPU, les requetes
// suivantes ~1 ms : l'ecran est garde 30 s, donc une piece ajoutee apparait en moins
// de 30 s. Si le plan est plafonne en CPU par requete, remplacer la date par une cle KV.
const CHEMIN_SITE = '/defis/musee'
const DUREE_CACHE = 30_000
const SGR = /\x1b\[[0-9;]*m/g
let cache: { texte: string, a: number } | null = null

export default defineEventHandler(async (event) => {
  if (!cache || Date.now() - cache.a > DUREE_CACHE) {
    const page = await fetch(`${getRequestURL(event).origin}${CHEMIN_SITE}`, {
      headers: { 'user-agent': 'Mozilla/5.0', accept: 'text/html' },
    })
    if (!page.ok)
      return new Response('Le site na pas repondu.\n', { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
    cache = { texte: versTerminal(await page.text()), a: Date.now() }
  }

  const texte = getQuery(event).color === 'never' ? cache.texte.replace(SGR, '') : cache.texte
  return new Response(`${texte.split('\n').map(l => clip(l, WIDTH)).join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  })
})
