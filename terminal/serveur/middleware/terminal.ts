import { terminalCoupe, terminalLargeur, terminalSansAnsi } from 'terminal-utils/text'
import { terminalVeutTexte } from 'terminal-utils/client'
import { terminalFeuillesLiees } from 'terminal-utils/feuilles-liees'
import { configurerTerminal, terminalVersTexte } from 'terminal-utils/vers-terminal'

// Le terminal ne dessine pas ses propres ecrans : il rend le site. Un chemin demande en
// texte est rendu cote serveur (SSR), converti en ANSI avec les couleurs lues dans le CSS du
// site, tronque a la largeur declaree. Aucun HTML ne sort pour un client texte.
// Rien ici ne connait le site : les regles viennent des options du module (terminal/index.ts).
interface Reglages {
  largeur: number
  cache: number
  racine: string | string[] | null
  raccourcis: Record<string, string>
  pages: string[]
  exclure: string[]
}

const TAILLE_CACHE = 24
const cache = new Map<string, { status: number, texte: string, a: number }>()

// Le self-fetch (SSR complet) + la conversion coutent ~40 ms de CPU, les requetes suivantes
// ~1 ms : chaque page est garde `cache` secondes.
// La cle du cache est le chemin demande, pas le chemin rendu : la barre du bas marque la page
// visitee, un raccourci et le chemin reel rendent la meme page avec deux barres differentes.
const copieDe = async (chemin: string, duree: number, actif: string) => {
  const connue = cache.get(actif)
  if (connue && Date.now() - connue.a < duree * 1000) return connue
  // localFetch appelle le handler de l'app Nuxt dans le meme processus (node-mock-http) :
  // pas de requete reseau, pas de localhost, pas d'entree d'isolate. En UA navigateur +
  // accept: text/html, la requete interne est prise pour un navigateur par la negociation
  // ci-dessous, donc elle sort du middleware et rend du HTML : la boucle s'arrete la.
  // shortcut: les parametres de page sont ignores cote terminal, a propager si une page en a besoin.
  const fraiche = await useNitroApp().localFetch(chemin, {
    headers: { 'user-agent': 'Mozilla/5.0', accept: 'text/html' },
  }).catch(() => null)
  // Le 404 du site est une page comme une autre : elle est convertie, un client texte ne lit
  // jamais de JSON. Seuls les 5xx et les echecs de fetch sont une reponse d'erreur.
  if (!fraiche || fraiche.status >= 500)
    // a = +INFINITY : une reponse d'erreur ne s'installe pas dans le cache, elle serait
    // servie pendant toute la duree du cache a tout le monde apres un depart a froid.
    return { status: fraiche?.status ?? 502, texte: 'Le site na pas repondu.', a: Number.POSITIVE_INFINITY }
  if (cache.size >= TAILLE_CACHE) cache.clear()
  const html = await fraiche.text()
  const copie = {
    status: fraiche.status,
    texte: terminalVersTexte(html, await terminalFeuillesLiees(html), actif),
    a: Date.now(),
  }
  cache.set(actif, copie)
  return copie
}

let exclusives: { sources: string[], regex: RegExp[] } = { sources: [], regex: [] }
const exclut = (chemin: string, sources: string[]) => {
  if (exclusives.sources !== sources) exclusives = { sources, regex: sources.map((r) => new RegExp(r)) }
  return exclusives.regex.some((r) => r.test(chemin))
}

export default defineEventHandler(async (event) => {
  const reglages = (useRuntimeConfig() as { terminal?: Reglages }).terminal
  if (!reglages) return
  configurerTerminal(reglages)
  if (event.method !== 'GET' && event.method !== 'HEAD') return

  const { pathname } = getRequestURL(event)
  const { format, color } = getQuery(event)
  if (exclut(pathname, reglages.exclure)) return
  if (!terminalVeutTexte(getHeader(event, 'user-agent'), getHeader(event, 'accept'), format)) return

  const chemin = reglages.raccourcis[pathname] ?? pathname
  const { status, texte } = await copieDe(chemin, reglages.cache, pathname)
  const corps = color === 'never' ? terminalSansAnsi(texte) : texte
  return new Response(`${corps.split('\n').map((l) => terminalCoupe(l, reglages.largeur)).join('\n')}\n`, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      Vary: 'Accept, User-Agent',
    },
  })
})
