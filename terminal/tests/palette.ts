// Verifie que le lecteur CSS trouve les couleurs et les bordures du site reel.
// Le terminal ne recopie plus aucune couleur : si le CSS bouge, ce test le dit.
//   node terminal/tests/palette.ts
import { readFileSync } from 'node:fs'
import { terminalLireCss } from '../serveur/utils/feuille-css.ts'
import { terminalSgr256 } from '../serveur/utils/palette.ts'

const feuille = ['../../app/layouts/default.vue', '../../app/pages/index.vue', '../../app/pages/defis/casino.vue', '../../app/pages/defis/exemple.vue', '../../app/pages/histoire.vue', '../../app/pages/journal.vue']
  .map((chemin) => {
    const fichier = readFileSync(new URL(chemin, import.meta.url), 'utf8')
    const styles = [...fichier.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1])
    return styles.join('\n')
  })
  .join('\n')

const { styleDe, parCle } = terminalLireCss(`<style>${feuille}</style>`)

const ATTENDUES: [string, string[], string, string][] = [
  ['background-color', ['omnipote-home'], '#000000', 'fond noir de la page accueil (index.vue)'],
  ['color', ['omnipote-home'], '#ffffff', 'texte blanc de la page accueil (index.vue)'],
  ['border', ['prompt-pill'], 'rgba(255, 255, 255, 0.14)', 'bordure de la barre prompt (index.vue)'],
  ['background', ['casino-page'], '#0a070b', 'fond casino via background shorthand (casino.vue)'],
  ['color', ['casino-page'], '#f4e6c8', 'texte casino (casino.vue)'],
  ['border', ['door-body'], '#4e0b17', 'bordure du corps de porte (casino.vue)'],
  ['background-color', ['story-screen'], '#000000', 'fond histoire (histoire.vue)'],
  ['color', ['story-screen'], '#ffffff', 'texte histoire (histoire.vue)'],
  ['background-color', ['newspaper-page'], '#000000', 'fond journal (journal.vue)'],
  ['color', ['newspaper-page'], '#181715', 'texte journal (journal.vue)'],
  ['border', ['sheet'], '#c9bfae', 'bordure de la feuille journal (journal.vue)'],
  ['border-bottom', ['masthead'], '3px double #181715', 'bordure double en-tete journal (journal.vue)'],
  ['font-weight', ['paper-title'], '900', 'titre journal en gras 900 (journal.vue)'],
  ['text-transform', ['headline'], 'uppercase', 'headline en majuscules (journal.vue)'],
  ['border', ['panel'], '1px solid', 'bordure des panneaux exemple (exemple.vue)'],
  ['font-weight', ['btn'], '600', 'bouton en demi-gras (exemple.vue)'],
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
