import { terminalLargeur, terminalCoupe, terminalPadded, terminalSansAnsi } from 'terminal-utils/text'
import { terminalReinit, terminalSgr, terminalLueur, estVoyante } from 'terminal-utils/palette'
import PIXELS from 'terminal-pixels/index'
import { terminalLireCss, type StyleTerminal } from 'terminal-utils/feuille-css'
import { convert } from 'html-to-text'

type Noeud = { name: string, children: unknown[], attribs: Record<string, string>, data?: string, next?: Noeud }
type Constructeur = {
  openBlock: (o: { leadingLineBreaks?: number, reservedLineLength?: number, isPre?: boolean }) => void
  closeBlock: (o: { trailingLineBreaks?: number, blockTransform?: (t: string) => string }) => void
  addInline: (s: string, o?: { noWordTransform?: boolean }) => void
  addLiteral: (s: string) => void
  pushWordTransform: (f: (t: string) => string) => void
  popWordTransform: () => unknown
}
type Walk = (c: unknown, b: Constructeur) => void
type Formateur = (e: Noeud, walk: Walk, b: Constructeur, o: Record<string, number>) => void
type Liseur = (balise: string, classes: string[]) => StyleTerminal

const GRAS = '\x1b[1m'
const ITALIQUE = '\x1b[3m'
const SOULIGNE = '\x1b[4m'
const BARRE = '\x1b[9m'
// Regles du terminal, posee a chaque requete par le middleware depuis les options du module
// (terminal/index.ts) : largeur de l'ecran, racine du document a rendre, pages de la barre.
let configuration = { largeur: terminalLargeur, racine: [] as string[], pages: [] as string[] }
export const configurerTerminal = (c: { largeur?: number, racine?: string | string[] | null, pages?: string[] }) => {
  configuration = {
    largeur: c.largeur ?? terminalLargeur,
    racine: c.racine ? [c.racine].flat() : [],
    pages: c.pages ?? [],
  }
}
// 76 a 80 colonnes : '│ ' et ' │' prennent les 4 colonnes du cadre.
const interieure = () => configuration.largeur - 4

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

// L'encre du terminal : le terminal n'a pas de fond. Un site qui declare une page « papier »
// (journal : fond beige, encre #181715) a une encre sombre, invisible sur un terminal sombre :
// la couleur de texte declaree la plus claire de la feuille la remplace.
const encreDe = (parCle: Map<string, StyleTerminal>): string => {
  const declarees = [
    ...configuration.racine.map((c) => parCle.get(c.replace(/^\./, ''))?.color),
    parCle.get('body')?.color,
  ].filter(Boolean) as string[]
  const claire = [...declarees].sort((a, b) => (terminalLueur(b)?.luminosite ?? 0) - (terminalLueur(a)?.luminosite ?? 0))[0] ?? ''
  return (terminalLueur(claire)?.luminosite ?? 0) >= 0.45 ? terminalSgr(claire) : ''
}

// Un texte gris sombre disparait sur un fond de terminal : il prend l'encre claire du site.
const couleurDe = (valeur: string, encre: string): string => {
  const lueur = terminalLueur(valeur)
  return lueur?.neutre && lueur.luminosite < 0.4 ? encre : terminalSgr(valeur)
}

const teinteDe = (s: StyleTerminal, encre: string): string =>
  couleurDe(s.color ?? '', encre) +
  (/^(bold|bolder|[6-9]00)$/.test(s['font-weight'] ?? '') ? GRAS : '') +
  (s['font-style'] === 'italic' ? ITALIQUE : '') +
  ((s['text-decoration'] ?? '').includes('underline') ? SOULIGNE : '') +
  ((s['text-decoration'] ?? '').includes('line-through') ? BARRE : '')

const traitDe = (s: StyleTerminal): string => terminalSgr(s.border ?? '') || terminalSgr(s['border-color'] ?? '')

// Orange ANSI 256 de secours : 208 = #ff8700, 214 = #ffaf00. Utilise quand l'accent du site
// n'est pas assez voyant (peu sature ou trop proche de l'encre).
const ORANGE_SECOURS = '\x1b[38;5;208m'

// Bordures CSS -> box-drawing. Le premier ligne du bloc fait titre du cadre, les regles
// border-top / border-bottom deviennent des filets pleine largeur.
const habillage = (texte: string, s: StyleTerminal, encre: string): string => {
  // Le trait referme son code et rend l'encre : sans ce rendu, la couleur du trait resterait
  // collee a tout le texte du cadre (un cadre #222226 rendrait ses titres en gris sombre).
  const filet = (c: string) => traitDe(s) + c + terminalReinit + encre
  const haut = s['border-top'] ? [filet('─'.repeat(configuration.largeur))] : []
  const bas = s['border-bottom'] ? [filet('─'.repeat(configuration.largeur))] : []
  // Les espaces vides que html-to-text laisse en tete et en queue du bloc ne passent pas
  // dans un cadre : elles donneraient des lignes vides encadrees.
  let lignes = texte.trim().split('\n')
  while (lignes.length && !terminalSansAnsi(lignes[0] ?? '').trim()) lignes.shift()
  while (lignes.length && !terminalSansAnsi(lignes[lignes.length - 1] ?? '').trim()) lignes.pop()
  // Une seule ligne vide entre deux paragraphes : html-to-text en empile deux ou trois.
  lignes = lignes.filter((l, i) => terminalSansAnsi(l).trim() || terminalSansAnsi(lignes[i - 1] ?? '').trim())
  const nu = lignes.join('\n')
  if (!traitDe(s)) return [...haut, nu, ...bas].join('\n')

  const encadrees = lignes.map((l) => terminalCoupe(l, interieure()))
  const titre = encadrees.shift() ?? ''
  const chapeau = `┌ ${titre} `
  const reste = Math.max(1, configuration.largeur - [...terminalSansAnsi(chapeau)].length - 1)
  const debut = `${filet('┌ ')}${titre}${filet(` ${'─'.repeat(reste)}┐`)}`
  const corps = encadrees.map((l) => `${filet('│ ')}${terminalPadded(l, interieure())} ${filet('│')}`)
  return [...haut, debut, ...corps, filet(`└${'─'.repeat(configuration.largeur - 2)}┘`), ...bas].join('\n')
}

const blocStyle = (styleDe: Liseur, encre: string): Formateur => (elem, walk, builder, opts) => {
  const style = styleDe(elem.name, classesDe(elem))
  const teinte = teinteDe(style, encre)
  const encadre = Boolean(traitDe(style))
  const habille = encadre || style['border-top'] || style['border-bottom']
  builder.openBlock({ leadingLineBreaks: opts.leadingLineBreaks ?? 1, reservedLineLength: encadre ? 4 : 0 })
  if (teinte) builder.addInline(teinte)
  walk(elem.children, builder)
  if (teinte) builder.addInline(terminalReinit)
  builder.closeBlock({
    trailingLineBreaks: opts.trailingLineBreaks ?? 1,
    blockTransform: habille ? (t) => habillage(t, style, encre) : undefined,
  })
}

const inlineStyle = (styleDe: Liseur, encre: string): Formateur => (elem, walk, builder) => {
  const style = styleDe(elem.name, classesDe(elem))
  const teinte = teinteDe(style, encre)
  const casse = style['text-transform']
  const transformerTexte = casse === 'uppercase'
    ? (s: string) => s.toUpperCase()
    : casse === 'capitalize'
      ? (s: string) => s.replace(/(^|[\s(«"])([^\s(«"])/g, (_, avant: string, lettre: string) => avant + lettre.toUpperCase())
      : undefined
  if (transformerTexte) builder.pushWordTransform((t) => transformer(t, transformerTexte))
  if (teinte) builder.addInline(teinte)
  walk(elem.children, builder)
  if (teinte) builder.addInline(terminalReinit)
  if (transformerTexte) builder.popWordTransform()
  if (aEspaceApres(elem)) builder.addLiteral(' ')
}

const lien = (styleDe: Liseur, encre: string): Formateur => (elem, walk, builder) => {
  const style = styleDe('a', classesDe(elem))
  const teinte = teinteDe(style, encre)
  // Un lien borde (les cartes de l'accueil sont des <a> bordees) devient un cadre ;
  // les liens de texte restent en ligne, sinon la navigation sauterait une ligne par lien.
  const encadre = Boolean(traitDe(style))
  const href = elem.attribs.href
  const cible = href && href !== '#' && !href.startsWith('#') ? ` ${href}` : ''
  builder.openBlock({ leadingLineBreaks: encadre ? 1 : 0, reservedLineLength: encadre ? 4 : 0 })
  if (teinte) builder.addInline(teinte)
  walk(elem.children, builder)
  if (teinte) builder.addInline(terminalReinit)
  if (cible) builder.addLiteral(cible)
  if (aEspaceApres(elem)) builder.addLiteral(' ')
  builder.closeBlock({
    trailingLineBreaks: encadre ? 1 : 0,
    blockTransform: encadre ? (t) => habillage(t, style, encre) : undefined,
  })
}

const rien: Formateur = (elem, walk, builder) => {
  builder.openBlock({ leadingLineBreaks: 0 })
  builder.closeBlock({ trailingLineBreaks: 0 })
}

// Une <img> devient sa copie texte : `npm run pixel` (outillage/pixeliser.mjs) parcourt les
// images du depot et ecrit le dossier declare par l'option `pixels`. Sans copie, on retombe sur
// l'alt, comme avant. La copie ne colore que le trait, jamais le fond : le terminal du visiteur
// garde son theme.
const image: Formateur = (elem, walk, builder) => {
  const src = (elem.attribs.src ?? '').split(/[?#]/)[0] ?? ''
  const pixel = PIXELS[src.startsWith('/') ? src : `/${src}`]
  // isPre : html-to-text rend le bloc verbatim, sans plier les lignes ni toucher aux newline.
  builder.openBlock({ leadingLineBreaks: 1, isPre: true })
  if (pixel) builder.addInline(pixel.split('\n').map((l: string) => terminalCoupe(l, configuration.largeur)).join('\n'), { noWordTransform: true })
  else if (elem.attribs.alt) builder.addLiteral(elem.attribs.alt)
  builder.closeBlock({ trailingLineBreaks: 1 })
}

// Un <iframe> est une fenetre de navigateur : le terminal n'en a pas. Le texte de la page appelee
// est recupere par le middleware (profondeur 1) et insere a la place. Sans texte — iframe externe,
// page absente —, l'adresse est imprimee : c'est la seule trace utile a un client texte.
const cadre = (textes: Record<string, string>): Formateur => (elem, walk, builder) => {
  const src = (elem.attribs.src ?? '').split('#')[0] ?? ''
  const texte = textes[src] ?? textes[src.split('?')[0] ?? '']
  builder.openBlock({ leadingLineBreaks: 1, isPre: true })
  if (texte) builder.addInline(texte.split('\n').map((l: string) => terminalCoupe(l, configuration.largeur)).join('\n'), { noWordTransform: true })
  else if (src) builder.addLiteral(src)
  builder.closeBlock({ trailingLineBreaks: 1 })
}

const BALISES_BLOCS = ['div', 'section', 'main', 'header', 'footer', 'nav', 'article', 'p', 'h1', 'h2', 'h3', 'h4']
const BALISES_INLINE = ['span', 'strong', 'b', 'em', 'i', 'code', 'label', 'small', 'sup']

// Le site rendu (SSR) devient un ecran terminal : le CSS inliné dans la réponse dicte les
// couleurs, le gras, les majuscules et les bordures. Sans `racine` declaree par le site,
// html-to-text rend le document entier : returnDomByDefault.
// Barre de navigation du bas : les pages declarees dans les options du module, la page servie
// en gras et a la couleur d'accent du site. Les chemins ne sont jamais coupes, la barre se plie.
// La page active doit etre voyante : si l'accent du site est trop proche de l'encre (beige),
// on utilise un orange ANSI 256 de secours (208).
const barreDePages = (actif: string, variables: Map<string, string>, encre: string): string => {
  if (!configuration.pages.length) return ''
  const accentHex = variables.get('--accent') ?? ''
  const accent = accentHex && estVoyante(accentHex, encre) ? terminalSgr(accentHex) : ORANGE_SECOURS
  const discret = terminalSgr(variables.get('--muted') ?? '')
  const elements = configuration.pages.map((chemin) =>
    chemin === actif ? `${GRAS}${accent}${chemin}${terminalReinit}` : `${discret}${chemin}${terminalReinit}`,
  )
  const lignes: string[] = []
  let courant = ''
  for (const element of elements) {
    const candidat = courant ? `${courant}${discret} · ${terminalReinit}${element}` : element
    if (courant && terminalSansAnsi(candidat).length > configuration.largeur) { lignes.push(courant); courant = element }
    else courant = candidat
  }
  lignes.push(courant)
  const filet = `${discret} PAGES ${'─'.repeat(Math.max(0, Math.min(configuration.largeur, 40) - 7))}${terminalReinit}`
  return `\n\n${filet}\n${lignes.join('\n')}\n`
}

export const terminalVersTexte = (html: string, cssExterne = '', actif = '', cadres: Record<string, string> = {}): string => {
  const { styleDe, variables, parCle } = terminalLireCss(html, cssExterne)
  const encre = encreDe(parCle)
  const formateurs: Record<string, Formateur> = {
    bloc: blocStyle(styleDe, encre),
    inline: inlineStyle(styleDe, encre),
    lien: lien(styleDe, encre),
    image,
    cadre: cadre(cadres),
    rien,
  }
  const selecteurs = [
    ...BALISES_BLOCS.map((selector) => ({ selector, format: 'bloc' })),
    ...BALISES_INLINE.map((selector) => ({ selector, format: 'inline' })),
    { selector: 'a', format: 'lien' },
    { selector: 'img', format: 'image' },
    { selector: 'iframe', format: 'cadre' },
    { selector: 'form', format: 'rien' },
    { selector: 'input', format: 'rien' },
    { selector: 'select', format: 'rien' },
    { selector: 'textarea', format: 'rien' },
    { selector: 'button', format: 'rien' },
  ]
  const corps = convert(html, {
    wordWrap: configuration.largeur,
    // Racine declaree par le site (terminal: { racine: '.defi-page' }) : sans elle, tout le
    // document est rendu, entete et pied compris.
    ...(configuration.racine.length ? { baseElements: { selectors: configuration.racine } } : {}),
    formatters: formateurs,
    selectors: selecteurs,
  })
  return `${corps}${barreDePages(actif, variables, encre)}`
}
