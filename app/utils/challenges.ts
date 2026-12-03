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
    slug: 'musee',
    title: 'Musée des réussites humaines',
    description: 'Quatre salles, 2006–2046 : le même musée en web et en terminal (curl), avec ajouts des visiteurs.',
    author: 'Équipe NuitInfo',
    status: 'wip',
  },
]
