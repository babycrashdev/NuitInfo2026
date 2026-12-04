// Convertit les images du depot en copies texte pour le terminal, par chafa : points braille,
// couleur du trait seule, 256 couleurs indexees, 80 colonnes max. A lancer a la main avant le
// deploiement final :
//
//   npm run pixel                     # toutes les images suivies par git
//   npm run pixel -- chemin.jpg       # une seule
//   npm run pixel -- --largeur 60 --hauteur 15
//
// Sortie : outillage/pixels/<chemin>.txt (la copie) + outillage/pixels/index.ts (src -> copie).
// Le module ne fait que lire cette table : option `pixels` de nuxt.config.ts.
//
// --fg-only  : chafa n'emet aucun code de couleur de fond, le terminal du visiteur garde son
//              theme (un fond impose par l'image rendrait le texte illisible sur un theme clair).
// -c 256     : codes indexes 256 couleurs, pas de 24 bits - un terminal ancien affiche quand
//              meme l'image, juste avec moins de teintes.
// --stretch  : remplit les 80x20, aspect ignore : une banniere, pas une miniature fidele.
// --probe off --polite on : reponse deterministe sans terminal, aucun code de positionnement.
import fs from 'node:fs'
import { execSync, execFileSync } from 'node:child_process'

const IMAGES = /\.(png|jpe?g|webp|avif|gif|bmp|tiff)$/i
const CHAFA = process.env.CHAFA ?? 'chafa'

const args = process.argv.slice(2)
const option = (nom, defaut) => {
  const i = args.indexOf(`--${nom}`)
  return i === -1 ? defaut : Number(args.splice(i, 2)[1])
}
const LARGEUR = Math.min(80, option('largeur', 80))
const HAUTEUR = option('hauteur', 20)
const CIBLES = args.filter((a) => !a.startsWith('--'))

const listeFichiers = () =>
  CIBLES.length
    ? CIBLES
    : execSync('git ls-files -z', { encoding: 'utf8' })
        .split('\0')
        .filter((f) => IMAGES.test(f))

const renduDe = (fichier) =>
  execFileSync(
    CHAFA,
    [
      '-f', 'symbols', '--symbols', 'braille', '--fg-only', '-c', '256', '-O', '5',
      '-s', `${LARGEUR}x${HAUTEUR}`, '--stretch', '--label', 'off', '--probe', 'off', '--polite', 'on',
      fichier,
    ],
    { encoding: 'utf8', maxBuffer: 1 << 24 },
  ).replace(/\n+$/, '\n')

const fichiers = listeFichiers()
fs.mkdirSync('outillage/pixels', { recursive: true })
const rendus = []
for (const fichier of fichiers) {
  try {
    const texte = renduDe(fichier)
    const sortie = `outillage/pixels/${fichier.replace(/[/.]/g, '_')}.txt`
    fs.writeFileSync(sortie, texte)
    rendus.push({ source: fichier, texte })
    const lignes = texte.split('\n').length - 1
    console.log(`ok  ${fichier} -> ${sortie} ${LARGEUR}x${lignes}, ${texte.length} octets`)
  } catch (e) {
    console.log(`FAUX  ${fichier}: ${String(e.message).slice(0, 120)}`)
    process.exitCode = 1
  }
}
if (!rendus.length) console.log('aucune image trouvee')

// Les copies sont inlines dans index.ts : un isolate serverless ne lit pas un fichier a cote,
// il lui faut la chaine dans le bundle.
const urlDe = (source) => `/${source.replace(/^public\//, '')}`
fs.writeFileSync(
  'outillage/pixels/index.ts',
  `// Genere par \`npm run pixel\`, ne pas editer a la main.\nconst PIXELS: Record<string, string> = {\n${rendus
    .map(({ source, texte }) => `  ${JSON.stringify(urlDe(source))}: ${JSON.stringify(texte)},`)
    .join('\n')}\n}\n\nexport default PIXELS\n`,
)
console.log(`${rendus.length} image(s), ${LARGEUR} colonnes max, table: outillage/pixels/index.ts`)

// Auto-controle des trois garanties du rendu terminal.
const tropLarges = rendus.filter((r) => r.texte.split('\n').some((l) => [...l.replace(/\x1b\[[0-9;]*m/g, '')].length > LARGEUR))
const avecFond = rendus.filter((r) => /\x1b\[4[08];/.test(r.texte))
const avec24bits = rendus.filter((r) => /\x1b\[38;2;/.test(r.texte))
if (tropLarges.length) console.log(`FAUX  ${tropLarges.length} image(s) depassent ${LARGEUR} colonnes`)
if (avecFond.length) console.log(`FAUX  ${avecFond.length} image(s) posent une couleur de fond`)
if (avec24bits.length) console.log(`FAUX  ${avec24bits.length} image(s) emettent du 24 bits (-c 256)` )
if (tropLarges.length || avecFond.length || avec24bits.length) process.exitCode = 1
else console.log('controle: largeur respectee, aucun fond, codes indexes 256')
