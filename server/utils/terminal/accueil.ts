import { WIDTH, wrap, fit, pad, rule, box, c, title } from '../../../shared/utils/text'
import { SALLES, PROPOS, type Piece } from '../../../shared/utils/musee'
import { lesPieces } from '../../../shared/utils/etat'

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
    ['/visite.anim', 'Visite animée, fluxée par le serveur', 'curl -sL https://nuitdelinfo.babycrash.fr/visite.anim'],
    ['/site', 'Le site officiel rendu en écran', 'curl -sL https://nuitdelinfo.babycrash.fr/site'],
    ['/aide', 'Cette aide', 'curl -sL https://nuitdelinfo.babycrash.fr/aide'],
  ] as const

  lignes.push(c.bold + 'COMMANDES' + c.reset)
  lignes.push(rule('─'))

  for (const [chemin, desc, exemple] of cmds) {
    lignes.push(c.cyan + fit(chemin, 18) + c.reset + '  ' + desc)
    lignes.push(c.gray + '  ' + fit(exemple, WIDTH - 2) + c.reset)
  }

  lignes.push('')

  const pieces = lesPieces()
  const annees = pieces.map((p: Piece) => p.annee)
  const stats = {
    salles: SALLES.length,
    pieces: pieces.length,
    premiere: annees.length ? Math.min(...annees) : 0,
    derniere: annees.length ? Math.max(...annees) : 0,
  }
  lignes.push(c.dim + `Salles: ${stats.salles}  Pièces: ${stats.pieces}  Années: ${stats.premiere}–${stats.derniere}` + c.reset)
  lignes.push(c.dim + rule('─') + c.reset)

  return lignes
}