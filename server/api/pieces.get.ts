import type { H3Event } from 'h3'
import { lesDynamiques, lesPieces, lesStatiques } from '#shared/utils/etat'
import { chargerEtat } from '../utils/musee-kv'

export default defineEventHandler(async (event: H3Event) => {
  await chargerEtat(event)
  return { statiques: lesStatiques(), visiteuses: lesDynamiques(), pieces: lesPieces() }
})
