// Lecteur CSS minimal, 70 lignes, zero dependance.
// La feuille du site est inlinée dans le HTML du SSR (2 blocues, ~3,4 ko) : rien n'est lu sur
// le disque cote serveur, et la table construite est gardee avec la page convertie.
// Le terminal ne retient que ce qu'un texte peut rendre : couleur, gras, soulignement,
// majuscules, bordures.
// shortcut: seules les regles a selecteur simple (une classe, ou une balise) sont retenues.
// Selecteurs composes (.panel h2), etats (:hover, :disabled) et cascade complete ne sont pas
// resolus. A remplacer par postcss (deja dans node_modules) si le site en a besoin.

export type StyleTerminal = Partial<{
  color: string
  background: string
  'background-color': string
  border: string
  'border-color': string
  'border-top': string
  'border-bottom': string
  'font-weight': string
  'font-style': string
  'text-transform': string
  'text-decoration': string
}>

const PROPRIES = Object.keys({
  color: '',
  background: '',
  'background-color': '',
  border: '',
  'border-color': '',
  'border-top': '',
  'border-bottom': '',
  'font-weight': '',
  'font-style': '',
  'text-transform': '',
  'text-decoration': '',
}) as (keyof StyleTerminal)[]

const regle = /([^{}]+)\{([^{}]*)\}/g
const selecteurSimple = /^\.?[-\w]+$/
const variable = /var\((--[\w-]+)(?:\s*,\s*([^()]+))?\)/

const declarationsDe = (corps: string, variables: Map<string, string>): StyleTerminal => {
  const style: StyleTerminal = {}
  for (const brut of corps.split(';')) {
    const deuxPoints = brut.indexOf(':')
    if (deuxPoints < 0) continue
    const propriete = brut.slice(0, deuxPoints).trim() as keyof StyleTerminal
    if (!PROPRIES.includes(propriete)) continue
    let valeur = brut.slice(deuxPoints + 1).trim()
    for (let essai = 0; essai < 6; essai++) {
      const trouvee = variable.exec(valeur)
      if (!trouvee?.[1]) break
      valeur = valeur.replace(trouvee[0] ?? '', variables.get(trouvee[1]) ?? trouvee[2] ?? '')
    }
    style[propriete] = valeur
  }
  return style
}

export const terminalLireCss = (html: string, cssExterne = '') => {
  const css = [
    ...[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((blocue) => blocue[1] ?? ''),
    cssExterne,
  ]
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')

  const variables = new Map<string, string>()
  const parCle = new Map<string, StyleTerminal>()
  const ordre: string[] = []

  for (const [, preludeBrut = '', corps = ''] of css.matchAll(regle)) {
    // Un @import en tete de feuille se retrouve colle au selecteur qui suit dans le prelude
    // capture par la regex : on ne garde que ce qui reste apres le dernier ';'.
    const brut = preludeBrut.slice(preludeBrut.lastIndexOf(';') + 1).trim()
    if (brut.startsWith('@')) continue
    if (brut === ':root') {
      for (const ligne of corps.split(';')) {
        const deuxPoints = ligne.indexOf(':')
        if (deuxPoints < 0) continue
        const nom = ligne.slice(0, deuxPoints).trim()
        if (nom.startsWith('--')) variables.set(nom, ligne.slice(deuxPoints + 1).trim())
      }
      continue
    }
    for (const sel of brut.split(',')) {
      const propre = sel.replace(/\[data-v-[\da-f]+\]/g, '').trim()
      // Les selecteurs composes et les etats ne sont pas resolus : hors perimetre.
      if (!selecteurSimple.test(propre)) continue
      const cle = propre.startsWith('.') ? propre.slice(1) : propre.toLowerCase()
      // Une regle peut declarer ses propres variables (--neon-cyan sur .intro-overlay) :
      // elles entrent dans la table, les regles lues apres peuvent s'en servir.
      for (const [, nom, valeur] of corps.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) if (nom && valeur) variables.set(nom, valeur.trim())
      const style = declarationsDe(corps, variables)
      if (!Object.keys(style).length) continue
      if (!parCle.has(cle)) ordre.push(cle)
      parCle.set(cle, { ...parCle.get(cle), ...style })
    }
  }

  // Fusion a la main : balise d'abord, puis les classes dans l'ordre ou la feuille les declare.
  const styleDe = (balise: string, classes: string[]): StyleTerminal => {
    let fusion = parCle.get(balise) ?? {}
    for (const cle of ordre) {
      if (classes.includes(cle)) fusion = { ...fusion, ...parCle.get(cle) }
    }
    return fusion
  }

  return { styleDe, variables, parCle }
}
