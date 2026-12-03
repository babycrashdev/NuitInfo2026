import { WIDTH } from '#shared/utils/text'
import { CSS, REINITIALISER, couleur } from '#shared/utils/palette'
import { convert } from 'html-to-text'

type Noeud = { children: unknown[] }
type Constructeur = {
  openBlock: (o: { leadingLineBreaks?: number }) => void
  closeBlock: (o: { trailingLineBreaks?: number }) => void
  addInline: (s: string) => void
  addLiteral: (s: string) => void
}
type Formateur = (e: Noeud, walk: (c: unknown, b: Constructeur) => void, b: Constructeur, o: Record<string, number>) => void

// Formateur de bloc colore : le code couleur entoure le contenu, le texte reste intact.
// `avant`/`apres` passent par addLiteral : addInline normalise les espaces et les perd,
// c'est le seul moyen d'espacer l'annee du titre quand le HTML ne met rien entre les deux.
const bloc = (code: string, avant = '', apres = ''): Formateur => (elem, walk, builder, opts) => {
  builder.openBlock({ leadingLineBreaks: opts.leadingLineBreaks ?? 1 })
  if (avant) builder.addLiteral(avant)
  builder.addInline(code)
  walk(elem.children, builder)
  builder.addInline(REINITIALISER)
  if (apres) builder.addLiteral(apres)
  builder.closeBlock({ trailingLineBreaks: opts.trailingLineBreaks ?? 1 })
}

const rien: Formateur = (elem, walk, builder) => {
  builder.openBlock({ leadingLineBreaks: 0 })
  builder.closeBlock({ trailingLineBreaks: 0 })
}

// Le HTML vient de app/ (layout + pages) : seules les classes porteuses de sens sont nommees,
// le reste du site tombe dans la conversion generique.
const SELECTEURS = [
  { selector: 'h1', format: 'museeAccent', options: { leadingLineBreaks: 1, trailingLineBreaks: 1 } },
  { selector: 'h2', format: 'museeAccent', options: { leadingLineBreaks: 1, trailingLineBreaks: 0 } },
  { selector: '.lead', format: 'museeTexte' },
  { selector: '.muted', format: 'museeDiscret' },
  { selector: '.annee', format: 'museeAnnee', options: { leadingLineBreaks: 0, trailingLineBreaks: 0 } },
  { selector: '.visiteur', format: 'museeSucces', options: { leadingLineBreaks: 0, trailingLineBreaks: 0 } },
  { selector: '.panel', format: 'museeTexte' },
  { selector: 'form', format: 'museeRien' },
  { selector: 'input', format: 'museeRien' },
  { selector: 'select', format: 'museeRien' },
  { selector: 'textarea', format: 'museeRien' },
  { selector: 'button', format: 'museeRien' },
  { selector: 'a', options: { linkBrackets: false, hideLinkHrefIfSameAsText: true } },
] as const

// Le site rendu (SSR) devient un ecran terminal : memes mots, memes couleurs que le navigateur.
// Sans .defi-page (accueil, 404), html-to-text rend le document entier : returnDomByDefault.
export const versTerminal = (html: string): string => convert(html, {
  wordWrap: WIDTH,
  baseElements: { selectors: ['.defi-page'] },
  formatters: {
    museeAccent: bloc(couleur(CSS.accent)),
    museeTexte: bloc(couleur(CSS.text)),
    museeDiscret: bloc(couleur(CSS.muted)),
    museeAnnee: bloc(couleur(CSS.muted), '', '  '),
    museeSucces: bloc(couleur(CSS.ok), '  · '),
    museeRien: rien,
  },
  selectors: SELECTEURS.map(s => ({ ...s })),
})
