import { wantsText } from '../utils/client'
import { rendreTerminal } from '../utils/terminal'

// /api/* reste en JSON : le health affiché en texte ferait croire à une réponse JSON.
const CHEMINS_API = /^\/api\//

export default defineEventHandler((event) => {
  const { format, color } = getQuery(event)
  const chemin = getRequestURL(event).pathname
  if (CHEMINS_API.test(chemin)) return
  if (!wantsText(getHeader(event, 'user-agent'), getHeader(event, 'accept'), format)) return
  const { status, lignes } = rendreTerminal(chemin, color !== 'never')
  return new Response(lignes.join('\n') + '\n', {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      Vary: 'Accept, User-Agent',
    },
  })
})
