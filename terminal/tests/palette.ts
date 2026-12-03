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
  ['border', ['panel'], '#24304a', 'bordure des panneaux'],
  ['border', ['card'], '#24304a', 'bordure des cartes'],
  ['border', ['hero'], '#24304a', 'bordure de l’encart d’accueil'],
  ['color', ['annee'], '#38bdf8', 'couleur des annees'],
  ['color', ['muted'], '#94a3b8', 'couleur du texte discret'],
  ['color', ['visiteur'], '#38bdf8', 'couleur des pieces ajoutees'],
  ['text-transform', ['tag'], 'uppercase', 'statuts en majuscules'],
  ['border', ['solid'], '#24304a', 'bordure solide de la planche'],
  ['text-decoration', ['sou'], 'underline', 'soulignage de la planche'],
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
// Aucun code ANSI ne doit naitre d'une valeur non hex (mot-cle, rgb(), gradient).
const codesFautifs = [...parCle]
  .flatMap(([c, s]) => [s.color, s.border, s['border-color']].map((v) => [c, v] as const))
  .filter(([, v]) => v && v.startsWith('#') && terminalSgr256(v.split(' ').find((x) => x.startsWith('#')) ?? '') === null)
  .map(([c]) => c)
if (codesFautifs.length) console.log(`FAUX  hex malforme sur : ${codesFautifs.join(' ')}`)
console.log(echecs + codesFautifs.length ? `${echecs + codesFautifs.length} valeur(s) introuvable(s) dans le CSS` : 'lecteur CSS aligne sur le site')
process.exit(echecs + codesFautifs.length ? 1 : 0)
