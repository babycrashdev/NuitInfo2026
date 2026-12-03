import { WIDTH, clip, pad, stripAnsi } from '#shared/utils/text'
import { REINITIALISER, couleur } from '#shared/utils/palette'
import { lireFeuille, type Style } from './feuille-css'
import { convert } from 'html-to-text'

type Noeud = { name: string, children: unknown[], attribs: Record<string, string>, data?: string, next?: Noeud }
type Constructeur = {
  openBlock: (o: { leadingLineBreaks?: number, reservedLineLength?: number }) => void
  closeBlock: (o: { trailingLineBreaks?: number, blockTransform?: (t: string) => string }) => void
  addInline: (s: string, o?: { noWordTransform?: boolean }) => void
  addLiteral: (s: string) => void
  pushWordTransform: (f: (t: string) => string) => void
  popWordTransform: () => unknown
}
type Walk = (c: unknown, b: Constructeur) => void
type Formateur = (e: Noeud, walk: Walk, b: Constructeur, o: Record<string, number>) => void
type Liseur = (balise: string, classes: string[]) => Style

const GRAS = '\x1b[1m'
const ITALIQUE = '\x1b[3m'
const SOULIGNE = '\x1b[4m'
const BARRE = '\x1b[9m'
const LARGEUR_INTERIEURE = WIDTH - 4 // 76 : '│ ' et ' │' prennent les 4 colonnes du cadre

const classesDe = (elem: Noeud): string[] => (elem.attribs.class ?? '').split(/\s+/).filter(Boolean)

// Le HTML ne met aucun espace entre deux elements en ligne (.annee puis le titre) : seul
// addLiteral en laisse un passer. Pas devant la ponctuation : `fin.` deviendrait `fin .`.
const aEspaceApres = (elem: Noeud): boolean => {
  const suite = elem.next
  return suite?.name ? true : suite?.data ? /^[0-9a-zà-ÿ]/i.test(suite.data) : false
}

// Les transformations de texte ne touchent jamais les codes ANSI : les monter d'abord.
const transformer = (texte: string, surTexte: (s: string) => string): string =>
  texte.replace(/\x1b\[[0-9;]*m|[^\x1b]+/g, (partie) => (partie.charCodeAt(0) === 27 ? partie : surTexte(partie)))

const teinteDe = (s: Style): string =>
  couleur(s.color ?? '') +
  (/^(bold|bolder|[6-9]00)$/.test(s['font-weight'] ?? '') ? GRAS : '') +
  (s['font-style'] === 'italic' ? ITALIQUE : '') +
  ((s['text-decoration'] ?? '').includes('underline') ? SOULIGNE : '') +
  ((s['text-decoration'] ?? '').includes('line-through') ? BARRE : '')

const traitDe = (s: Style): string => couleur(s.border ?? '') || couleur(s['border-color'] ?? '')

// Bordures CSS -> box-drawing. Le premier ligne du bloc fait titre du cadre, les regles
// border-top / border-bottom deviennent des filets pleine largeur.
const habillage = (texte: string, s: Style): string => {
  const filet = (c: string) => traitDe(s) + c + REINITIALISER
  const haut = s['border-top'] ? [filet('─'.repeat(WIDTH))] : []
  const bas = s['border-bottom'] ? [filet('─'.repeat(WIDTH))] : []
  // Les espaces vides que html-to-text laisse en tete et en queue du bloc ne passent pas
  // dans un cadre : elles donneraient des lignes vides encadrees.
  let lignes = texte.trim().split('\n')
  while (lignes.length && !stripAnsi(lignes[0] ?? '').trim()) lignes.shift()
  while (lignes.length && !stripAnsi(lignes[lignes.length - 1] ?? '').trim()) lignes.pop()
  // Une seule ligne vide entre deux paragraphes : html-to-text en empile deux ou trois.
  lignes = lignes.filter((l, i) => stripAnsi(l).trim() || stripAnsi(lignes[i - 1] ?? '').trim())
  const nu = lignes.join('\n')
  if (!traitDe(s)) return [...haut, nu, ...bas].join('\n')

  const encadrees = lignes.map((l) => clip(l, LARGEUR_INTERIEURE))
  const titre = encadrees.shift() ?? ''
  const chapeau = `┌ ${titre} `
  const debut = filet(chapeau)
  const reste = Math.max(1, WIDTH - [...stripAnsi(chapeau)].length - 1)
  const corps = encadrees.map((l) => `${filet('│ ')}${pad(l, LARGEUR_INTERIEURE)} ${filet('│')}`)
  return [...haut, `${debut}${'─'.repeat(reste)}${filet('┐')}`, ...corps, filet(`└${'─'.repeat(WIDTH - 2)}┘`), ...bas].join('\n')
}

const blocStyle = (styleDe: Liseur): Formateur => (elem, walk, builder, opts) => {
  const style = styleDe(elem.name, classesDe(elem))
  const teinte = teinteDe(style)
  const encadre = Boolean(traitDe(style))
  const habille = encadre || style['border-top'] || style['border-bottom']
  builder.openBlock({ leadingLineBreaks: opts.leadingLineBreaks ?? 1, reservedLineLength: encadre ? 4 : 0 })
  if (teinte) builder.addInline(teinte)
  walk(elem.children, builder)
  if (teinte) builder.addInline(REINITIALISER)
  builder.closeBlock({
    trailingLineBreaks: opts.trailingLineBreaks ?? 1,
    blockTransform: habille ? (t) => habillage(t, style) : undefined,
  })
}

const inlineStyle = (styleDe: Liseur): Formateur => (elem, walk, builder) => {
  const style = styleDe(elem.name, classesDe(elem))
  const teinte = teinteDe(style)
  const casse = style['text-transform']
  const transformerTexte = casse === 'uppercase'
    ? (s: string) => s.toUpperCase()
    : casse === 'capitalize'
      ? (s: string) => s.replace(/(^|[\s(«"])([^\s(«"])/g, (_, avant: string, lettre: string) => avant + lettre.toUpperCase())
      : undefined
  if (transformerTexte) builder.pushWordTransform((t) => transformer(t, transformerTexte))
  if (teinte) builder.addInline(teinte)
  walk(elem.children, builder)
  if (teinte) builder.addInline(REINITIALISER)
  if (transformerTexte) builder.popWordTransform()
  if (aEspaceApres(elem)) builder.addLiteral(' ')
}

const lien = (styleDe: Liseur): Formateur => (elem, walk, builder) => {
  const style = styleDe('a', classesDe(elem))
  const teinte = teinteDe(style)
  // Un lien borde (les cartes de l'accueil sont des <a> bordees) devient un cadre ;
  // les liens de texte restent en ligne, sinon la navigation sauterait une ligne par lien.
  const encadre = Boolean(traitDe(style))
  const href = elem.attribs.href
  const cible = href && href !== '#' && !href.startsWith('#') ? ` ${href}` : ''
  builder.openBlock({ leadingLineBreaks: encadre ? 1 : 0, reservedLineLength: encadre ? 4 : 0 })
  if (teinte) builder.addInline(teinte)
  walk(elem.children, builder)
  if (teinte) builder.addInline(REINITIALISER)
  if (cible) builder.addLiteral(cible)
  if (aEspaceApres(elem)) builder.addLiteral(' ')
  builder.closeBlock({
    trailingLineBreaks: encadre ? 1 : 0,
    blockTransform: encadre ? (t) => habillage(t, style) : undefined,
  })
}

const rien: Formateur = (elem, walk, builder) => {
  builder.openBlock({ leadingLineBreaks: 0 })
  builder.closeBlock({ trailingLineBreaks: 0 })
}

const BALISES_BLOCS = ['div', 'section', 'main', 'header', 'footer', 'nav', 'article', 'p', 'h1', 'h2', 'h3', 'h4']
const BALISES_INLINE = ['span', 'strong', 'b', 'em', 'i', 'code', 'label', 'small', 'sup']

// Le site rendu (SSR) devient un ecran terminal : le CSS inliné dans la réponse dicte les
// couleurs, le gras, les majuscules et les bordures. Sans .defi-page (accueil, 404),
// html-to-text rend le document entier : returnDomByDefault.
export const versTerminal = (html: string): string => {
  const { styleDe } = lireFeuille(html)
  const formateurs: Record<string, Formateur> = {
    bloc: blocStyle(styleDe),
    inline: inlineStyle(styleDe),
    lien: lien(styleDe),
    rien,
  }
  const selecteurs = [
    ...BALISES_BLOCS.map((selector) => ({ selector, format: 'bloc' })),
    ...BALISES_INLINE.map((selector) => ({ selector, format: 'inline' })),
    { selector: 'a', format: 'lien' },
    { selector: 'form', format: 'rien' },
    { selector: 'input', format: 'rien' },
    { selector: 'select', format: 'rien' },
    { selector: 'textarea', format: 'rien' },
    { selector: 'button', format: 'rien' },
  ]
  return convert(html, {
    wordWrap: WIDTH,
    baseElements: { selectors: ['.defi-page'] },
    formatters: formateurs,
    selectors: selecteurs,
  })
}
