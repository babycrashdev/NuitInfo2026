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
    slug: 'casse-briques',
    title: 'Défi Capgemini — Casse-Briques Démolition',
    description: 'Jeu BD en 3 actes : Casse-briques fermé → Tranchage Ninja à la truelle → FPS 2.5D « Tout Casser ».',
    author: 'Équipe Capgemini',
    status: 'done',
  },
]
