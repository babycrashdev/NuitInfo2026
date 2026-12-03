import { WIDTH, wrap, fit, pad, rule, c } from '../../../shared/utils/text'

export const ecranAide = (): string[] => {
  const lignes: string[] = []

  lignes.push(c.bold + 'AIDE — MUSÉE DES RÉUSSITES HUMAINES' + c.reset)
  lignes.push(rule('─'))
  lignes.push('')

  lignes.push(c.bold + 'COMMANDES DISPONIBLES' + c.reset)
  lignes.push(rule('─'))

  const cmds = [
    ['/', 'Accueil du musée'],
    ['/salles', 'Liste des 4 salles avec leurs propositions'],
    ['/salles/{slug}', 'Détail d\'une salle (slug: energie, climat, sante, communs)'],
    ['/pieces/{id}', 'Détail d\'une pièce (id: 1 à 12)'],
    ['/visite', 'Parcours guidé de 8 étapes chronologiques'],
    ['/visite.anim', 'Visite animée : le serveur fluxe image par image (4,3 s)'],
    ['/site', 'Le site officiel rendu en écran terminal, couleurs du CSS'],
    ['/aide', 'Cette page d\'aide'],
  ] as const

  for (const [cmd, desc] of cmds) {
    lignes.push(c.cyan + fit(cmd, 20) + c.reset + desc)
  }

  lignes.push('')
  lignes.push(c.bold + 'RÈGLE DES 10 SECONDES' + c.reset)
  lignes.push(rule('─'))
  lignes.push('Chaque requête doit répondre en moins de 10 secondes.')
  lignes.push('Le serveur coupe la connexion au-delà.')

  lignes.push('')
  lignes.push(c.bold + 'PARAMÈTRES' + c.reset)
  lignes.push(rule('─'))
  lignes.push('Ajoutez des données POST pour filtrer :')
  lignes.push(c.gray + '  curl -X POST -d "titre=..&annee=2026&salle=communs&porteur=..&recit=.." /pieces' + c.reset)
  lignes.push(c.dim + '  Champs : titre, annee (2006-2046), salle, porteur, recit, origine' + c.reset)
  lignes.push('')

  lignes.push(c.bold + 'COULEURS ANSI' + c.reset)
  lignes.push(rule('─'))
  lignes.push('Les réponses incluent des codes ANSI par défaut.')
  lignes.push('Pour les désactiver : ajoutez ' + c.cyan + '?color=never' + c.reset + ' à l\'URL.')
  lignes.push(c.yellow + 'Attention : les couleurs se coupent avec ?color=never' + c.reset)

  return lignes
}