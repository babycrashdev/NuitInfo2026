// Verifie que shared/utils/palette.ts ne derive pas du CSS du site : les deux tables
// doivent rester identiques. A lancer apres toute retouche des couleurs.
//   node outillage/palette.ts
import { readFileSync } from 'node:fs'
import { CSS, sgr256 } from '../shared/utils/palette.ts'

const css = readFileSync(new URL('../app/layouts/default.vue', import.meta.url), 'utf8')
const trouve = [...css.matchAll(/--([a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)]

let echecs = 0
for (const [nom, hex] of Object.entries(CSS)) {
  const dansCss = trouve.find(([, c]) => c === nom)?.[2].toLowerCase()
  if (dansCss !== hex.toLowerCase()) {
    console.log(`FAUX  ${nom}: palette=${hex} css=${dansCss ?? 'absent'}`)
    echecs++
  } else {
    console.log(`ok    ${nom.padEnd(8)} ${hex} -> sgr ${sgr256(hex)}`)
  }
}
console.log(echecs ? `${echecs} couleur(s) desalignee(s)` : 'palette alignee sur le CSS')
process.exit(echecs ? 1 : 0)
