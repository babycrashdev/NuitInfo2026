import { ajouter, lireBrouillon } from '../utils/musee-ajout'

export default defineEventHandler(async (event) => {
  const r = await ajouter(await lireBrouillon(event), event)
  if ('erreur' in r) {
    setResponseStatus(event, 400)
    return { erreur: r.erreur }
  }
  setResponseStatus(event, 201)
  return { piece: r.piece }
})
