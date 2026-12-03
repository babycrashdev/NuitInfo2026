import { image } from '#shared/utils/scene'

// Reponse FLUXEE : le serveur emet une image, attend, emet la suivante.
// curl affiche les octets des qu'ils arrivent : le terminal du jury s'anime tout seul,
// sans script cote client. Le seul caractere envoye entre deux images est le retour
// debut de ligne, donc l'ecran se re-dessine au lieu de defiler.
// Budget : 48 images calculees = 8 ms de CPU (mesure), 48 x 90 ms = 4,3 s de murs.
// Le plafond a tenir est la regle du challenge : toute reponse sous 10 s.
const IMAGES_MAX = 48
const PAUSE_MS = 90

export default defineEventHandler((event) => {
  const demande = Number(getQuery(event).images ?? IMAGES_MAX)
  const images = Math.max(1, Math.min(IMAGES_MAX, Number.isFinite(demande) ? demande : IMAGES_MAX))

  const flux = new ReadableStream<Uint8Array>({
    start(controleur) {
      const emetteur = new TextEncoder()
      let i = 0
      const envoyer = () => {
        if (i >= images) {
          controleur.enqueue(emetteur.encode('\x1b[?25h'))
          controleur.close()
          return
        }
        controleur.enqueue(emetteur.encode(`\x1b[H${image(i).join('\n')}\n`))
        i++
        setTimeout(envoyer, PAUSE_MS)
      }
      controleur.enqueue(emetteur.encode('\x1b[2J\x1b[?25l\x1b[H'))
      envoyer()
    },
  })

  return new Response(flux, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  })
})
