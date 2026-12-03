import { clip, WIDTH } from '#shared/utils/text'
import { wantsText } from '../utils/client'
import { rendreTerminal } from '../utils/terminal'
import { chargerEtat } from '../utils/musee-kv'
import { ajouter, lireBrouillon, reponseAjout } from '../utils/musee-ajout'

// /api/* reste en JSON : le health affiche en texte ferait croire a une reponse JSON.
const CHEMINS_API = /^\/api\//
// Les reponses fluxees et la conversion du site sont des routes Nitro, pas des ecrans :
// la negociation ne doit pas les convertir en ecran 404.
const CHEMINS_ROUTE = /^\/(visite\.anim|site)$/
const CHEMIN_PIECES = '/pieces'

export default defineEventHandler(async (event) => {
  const { format, color } = getQuery(event)
  const chemin = getRequestURL(event).pathname
  const html = format === 'html'
  if (CHEMINS_API.test(chemin)) return
  if (CHEMINS_ROUTE.test(chemin)) return
  if (event.method === 'POST') {
    if (chemin !== CHEMIN_PIECES) return
    return reponseAjout(await ajouter(await lireBrouillon(event), event), html)
  }
  await chargerEtat(event)
  if (html || !wantsText(getHeader(event, 'user-agent'), getHeader(event, 'accept'), format)) return
  const { status, lignes } = rendreTerminal(chemin, color !== 'never')
  return new Response(lignes.map(l => clip(l, WIDTH)).join('\n') + '\n', {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      Vary: 'Accept, User-Agent',
    },
  })
})
