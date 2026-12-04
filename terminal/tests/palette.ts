// Verifie que le lecteur CSS trouve les couleurs et les bordures du site reel.
// Le terminal ne recopie plus aucune couleur : si le CSS bouge, ce test le dit.
//   node terminal/tests/palette.ts
import { readFileSync } from 'node:fs'
import { terminalLireCss } from '../serveur/utils/feuille-css.ts'
import { terminalSgr256, estVoyante } from '../serveur/utils/palette.ts'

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
  ['background', ['fp-casino'], '#09050b', 'fond casino via background shorthand (casino.vue)'],
  ['color', ['fp-casino'], '#fff6e0', 'texte casino (casino.vue)'],
  ['border', ['quicknav-panel'], '#f7d674', 'panneau d acces rapide du casino (casino.vue)'],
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

// --- Couleur de la page active dans la barre de pages ---
// La regle (estVoyante) est une couleur pleine (saturation >= 0,75) a l'ecart de luminosite
// > 0,15 de l'encre. Les cas ci-dessous sont les couleurs reelles du site, pas des reglages.
const VOYANTES: [string, string, boolean, string][] = [
  ['#c99b42', '#f4e6c8', false, 'or sable de exemple.vue : teinte du beige, pas voyant'],
  ['#ff8700', '#f4e6c8', true, 'orange de secours 208 : il satisfait la regle qu il applique'],
  ['#38bdf8', '#f4e6c8', true, 'cyan de l ancienne DA : doit rester voyant'],
  ['#f4e6c8', '#f4e6c8', false, 'l encre beige elle-meme : jamais voyante'],
  ['#ffffff', '#f4e6c8', false, 'blanc : neutre'],
  ['#000000', '#f4e6c8', false, 'noir : neutre'],
  ['rgb(255,0,0)', '#f4e6c8', false, 'valeur non hex : jamais voyante'],
]
let testEchecs = 0
for (const [couleur, encre, attendu, motif] of VOYANTES) {
  const obtenu = estVoyante(couleur, encre)
  if (obtenu !== attendu) {
    console.log(`FAUX  estVoyante(${couleur}) = ${obtenu}, attendu ${attendu} (${motif})`)
    testEchecs++
  } else {
    console.log(`ok    estVoyante(${couleur}) = ${attendu} — ${motif}`)
  }
}
console.log(testEchecs ? `${testEchecs} test(s) estVoyante echoue(s)` : 'tests estVoyante OK')
process.exit((echecs + codesFautifs.length + testEchecs) ? 1 : 0)
