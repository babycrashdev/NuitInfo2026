export interface ChallengeMeta {
  slug: string
  title: string
  description: string
  author?: string
  status: 'todo' | 'wip' | 'done'
}

/**
 * Registre central des défis.
 * Pour ajouter un défi dans la navigation, créez votre page dans `app/pages/defis/<slug>.vue`
 * puis ajoutez son entrée ici.
 */
export const CHALLENGES: ChallengeMeta[] = [
  {
    slug: 'exemple',
    title: 'Défi Exemple (Template)',
    description: 'Page de démonstration : composant client-only, appel API Nitro et structure de base.',
    author: 'Équipe Prépa',
    status: 'done',
  },
  {
    slug: 'data-detective',
    title: 'Data Detective (BGH)',
    description: 'Peut-on faire confiance au « 100 % de citoyens heureux » de la SALLE-02 ? Source, rejeu des anomalies (manquants, doublons, incohérents) et décision tracée.',
    author: 'Équipe',
    status: 'done',
  },
]
