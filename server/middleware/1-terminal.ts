import type { H3Event } from 'h3'
import { clip, stripAnsi, WIDTH } from '#shared/utils/text'
import { wantsText } from '../utils/client'
import { chargerEtat } from '../utils/musee-kv'
import { ajouter, lireBrouillon, reponseAjout } from '../utils/musee-ajout'
import { versTerminal } from '../utils/vers-terminal'

// Le terminal n'a pas ses propres ecrans : il rend le site. Un chemin demande en texte
// est rendu cote serveur (SSR), converti en ANSI avec les couleurs du CSS, tronque a 80
// colonnes. Aucun HTML ne sort du serveur.
// /api/* reste en JSON : le site s'y adresse en fetch().
const CHEMINS_API = /^\/api\//
const CHEMIN_PIECES = '/pieces'
const RACCOURCIS = new Map([['/site', '/defis/musee']])
// Le self-fetch (SSR complet) + la conversion coutent ~40 ms de CPU, les requetes
// suivantes ~1 ms : chaque page est gardee 30 s, donc une piece ajoutee apparait en
// moins de 30 s.
const DUREE_CACHE = 30_000
const TAILLE_CACHE = 24
const cache = new Map<string, { status: number, texte: string, a: number }>()

const copieDe = async (event: H3Event, chemin: string) => {
  const connue = cache.get(chemin)
  if (connue && Date.now() - connue.a < DUREE_CACHE) return connue
  // Le self-fetch repart sans parametre, en UA navigateur : avec l'UA du client et
  // ?format=txt, la requete interne serait servie en texte par ce middleware, donc se
  // rappelait elle-meme. Le navigateur annonce du HTML, la boucle s'arrete la.
  // shortcut: les parametres de page sont ignores cote terminal, a propager si une page en a besoin.
  const page = await fetch(`${getRequestURL(event).origin}${chemin}`, {
    headers: { 'user-agent': 'Mozilla/5.0', accept: 'text/html' },
  }).catch(() => null)
  // Sur workerd, la premiere requete d'un isolate froid peut repondre 404 avant que Nuxt
  // ait enregistre ses routes : un seul rappel, la 2e tentative trouve la page.
  const fraiche = page?.status === 404
    ? await fetch(`${getRequestURL(event).origin}${chemin}`, {
        headers: { 'user-agent': 'Mozilla/5.0', accept: 'text/html' },
      }).catch(() => page)
    : page
  // Le 404 du site est une page comme une autre : elle est convertie, le jury ne lit jamais
  // de JSON. Seuls les 5xx et les echecs de fetch sont une reponse d'erreur.
  if (!fraiche || fraiche.status >= 500)
    // a = +INFINITY : une reponse d'erreur ne s'installe pas dans le cache, elle serait
    // servie pendant 30 s a tout le monde apres un depart a froid.
    return { status: fraiche?.status ?? 502, texte: 'Le site na pas repondu.', a: Number.POSITIVE_INFINITY }
  if (cache.size >= TAILLE_CACHE) cache.clear()
  const copie = { status: fraiche.status, texte: versTerminal(await fraiche.text()), a: Date.now() }
  cache.set(chemin, copie)
  return copie
}

export default defineEventHandler(async (event) => {
  const { pathname } = getRequestURL(event)
  const { format, color } = getQuery(event)
  const html = format === 'html'
  if (CHEMINS_API.test(pathname)) return
  if (event.method === 'POST') {
    if (pathname !== CHEMIN_PIECES) return
    return reponseAjout(await ajouter(await lireBrouillon(event), event), html)
  }
  await chargerEtat(event)
  if (html || !wantsText(getHeader(event, 'user-agent'), getHeader(event, 'accept'), format)) return

  const chemin = RACCOURCIS.get(pathname) ?? pathname
  const { status, texte } = await copieDe(event, chemin)
  const corps = color === 'never' ? stripAnsi(texte) : texte
  return new Response(`${corps.split('\n').map(l => clip(l, WIDTH)).join('\n')}\n`, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      Vary: 'Accept, User-Agent',
    },
  })
})
