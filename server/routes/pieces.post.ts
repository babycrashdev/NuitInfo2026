import { ajouter, lireBrouillon, reponseAjout } from '../utils/musee-ajout'

// L'action partagee cote terminal : curl poste ici et lit du texte, le site poste /api/pieces
// et lit du JSON. Une seule ecriture des deux cotes.
export default defineEventHandler(async (event) =>
  reponseAjout(await ajouter(await lireBrouillon(event), event), getQuery(event).format === 'html'))
