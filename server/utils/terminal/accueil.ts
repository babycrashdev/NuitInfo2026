import { WIDTH, wrap, fit, pad, rule, box, c, title } from '../../../shared/utils/text'
import { SALLES, PIECES, PROPOS, compter } from '../../../shared/utils/musee'

export const ecranAccueil = (): string[] => {
  const lignes: string[] = []

  lignes.push(...title('Musée des réussites humaines', '2006–2046'))

  lignes.push('')

  for (const ligne of PROPOS.split('\n')) {
    lignes.push(...wrap(ligne))
  }

  lignes.push('')

  const cmds = [
    ['/', 'Accueil', 'curl -sL https://nuitdelinfo.babycrash.fr/'],
    ['/salles', 'Liste des 4 salles', 'curl -sL https://nuitdelinfo.babycrash.fr/salles'],
    ['/salles/{slug}', 'Détail d\'une salle', 'curl -sL https://nuitdelinfo.babycrash.fr/salles/climat'],
    ['/pieces/{id}', 'Détail d\'une pièce', 'curl -sL https://nuitdelinfo.babycrash.fr/pieces/9'],
    ['/visite', 'Parcours guidé 8 étapes', 'curl -sL https://nuitdelinfo.babycrash.fr/visite'],
    ['/aide', 'Cette aide', 'curl -sL https://nuitdelinfo.babycrash.fr/aide'],
  ]

  lignes.push(c.bold + 'COMMANDES' + c.reset)
  lignes.push(rule('─'))

  for (const [chemin, desc, exemple] of cmds) {
    lignes.push(c.cyan + fit(chemin, 18) + c.reset + '  ' + desc)
    lignes.push(c.gray + '  ' + fit(exemple, WIDTH - 2) + c.reset)
  }

  lignes.push('')

  const stats = compter()
  lignes.push(c.dim + `Salles: ${stats.salles}  Pièces: ${stats.pieces}  Années: ${stats.premiere}–${stats.derniere}` + c.reset)
  lignes.push(c.dim + rule('─') + c.reset)

  return lignes
}