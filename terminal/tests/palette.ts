// Verifie que le lecteur CSS trouve les couleurs et les bordures du site reel.
// Le terminal ne recopie plus aucune couleur : si le CSS bouge, ce test le dit.
//   node terminal/tests/palette.ts
import { readFileSync } from 'node:fs'
import { terminalLireCss } from '../serveur/utils/feuille-css.ts'
import { terminalSgr256 } from '../serveur/utils/palette.ts'

const feuille = ['../../app/layouts/default.vue', '../../app/pages/defis/musee.vue', '../../app/pages/index.vue', '../../app/pages/defis/lecture-css.vue']
  .map((chemin) => {
    const fichier = readFileSync(new URL(chemin, import.meta.url), 'utf8')
    const styles = [...fichier.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1])
    return styles.join('\n')
  })
  .join('\n')

const { styleDe, parCle } = terminalLireCss(`<style>${feuille}</style>`)

const ATTENDUES: [string, string[], string, string][] = [
  ['border', ['panel'], '#222226', 'bordure des panneaux (var --border du layout)'],
  ['border', ['solid'], '#222226', 'bordure solide de la planche'],
  ['border', ['terminal-section'], '#222226', 'bordure de la section terminal (hex litteral)'],
  ['color', ['periode'], '#38bdf8', 'couleur de la periode du musee'],
  ['color', ['lead'], '#71717a', 'couleur du texte discret (var --muted)'],
  ['font-weight', ['periode'], '600', 'periode en demi-gras'],
  ['text-transform', ['maj'], 'uppercase', 'planche : majuscules'],
  ['text-decoration', ['sou'], 'underline', 'planche : soulignage'],
]

let echecs = 0
for (const [propriete, classes, attendu, quoi] of ATTENDUES) {
  const valeur = String(styleDe('div', classes)[propriete as keyof ReturnType<typeof styleDe>] ?? '')
  if (!valeur.toLowerCase().includes(attendu.toLowerCase())) {
    console.log(`FAUX  .${classes[0]}.${propriete} = '${valeur || 'absente'}' (attendu ${attendu}) — ${quoi}`)
    echecs++
  } else {
    const suffixe = valeur.startsWith('#') ? ` -> sgr ${terminalSgr256(valeur)}` : ''
    console.log(`ok    .${classes[0]}.${propriete} = ${valeur}${suffixe}`)
  }
}

const classesAvecBordure = [...parCle].filter(([, s]) => s.border || s['border-color']).map(([c]) => c)
console.log(`${classesAvecBordure.length} classes bordees dans le CSS : ${classesAvecBordure.join(' ')}`)
// Aucun code ANSI ne doit naitre d'une valeur non hex (mot-cle, rgb(), gradient), et aucun code
// hors de la plage 0..255 : un code invalide affiche du texte en couleur arbitraire.
const codesFautifs = [...parCle]
  .flatMap(([c, s]) => [s.color, s.border, s['border-color']].map((v) => [c, v] as const))
  .filter(([, v]) => {
    const brut = v?.split(' ').find((x) => x.startsWith('#'))
    if (!brut) return false
    const code = terminalSgr256(brut)
    return code === null || code < 0 || code > 255
  })
  .map(([c]) => c)
if (codesFautifs.length) console.log(`FAUX  hex malforme sur : ${codesFautifs.join(' ')}`)
console.log(echecs + codesFautifs.length ? `${echecs + codesFautifs.length} valeur(s) introuvable(s) dans le CSS` : 'lecteur CSS aligne sur le site')
process.exit(echecs + codesFautifs.length ? 1 : 0)
