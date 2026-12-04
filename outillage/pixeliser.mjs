// Convertit les images du depot en pre-rendus terminal (couleur de trait + densite braille),
// 80 colonnes max. A lancer a la main avant le deploiement final :
//
//   node outillage/pixeliser.mjs [--largeur 80] [--hauteur 20] [fichier ...]
//
// Entree : les images raster suivies par git (les SVG sont dessines en texte par le site, ils
// n'ont rien a pixeliser), ou seulement celles donnees en arguments.
// Sortie : outillage/pixels/<chemin>.txt + outillage/pixels/index.ts (la table source -> rendu).
//
// sharp et pas chafa : sharp est deja dans node_modules (dependance transitive de Nuxt), il
// n'installe rien. La sortie ne pose JAMAIS de couleur de fond : le terminal du visiteur garde
// son theme, on ne colore que le trait.
// shortcut: sharp n'est pas dans package.json (il est tire par Nuxt). S'il vient a manquer :
//           npm i -D sharp, le script ne change pas.
import fs from 'node:fs'
import { execSync } from 'node:child_process'

const IMAGES = /\.(png|jpe?g|webp|avif|gif|bmp|tiff)$/i

const args = process.argv.slice(2)
const option = (nom, defaut) => {
  const i = args.indexOf(`--${nom}`)
  if (i === -1) return defaut
  return Number(args.splice(i, 2)[1])
}
const LARGEUR = Math.min(80, option('largeur', 80))
const HAUTEUR = option('hauteur', 20)
const CIBLES = args.filter((a) => !a.startsWith('--'))

// 8 teintes assez claires pour un fond sombre, ramenees aux couleurs pleines du cube ANSI 256
// par terminalSgr256 : c'est la fonction qui colore deja tout le reste du site.
const TEINTES = ['#ff0000', '#ff8700', '#ffd700', '#4e9a06', '#38bdf8', '#4f6dfd', '#a855f7', '#f472b6']
const BRUILLE = ['⠀', '·', '▒', '█']

const sharp = (await import('sharp')).default
const { terminalSgr256 } = await import('../terminal/serveur/utils/palette.ts')
const SGRS = TEINTES.map((t) => `\x1b[38;5;${terminalSgr256(t) ?? 7}m`)

const listeFichiers = () => {
  if (CIBLES.length) return CIBLES
  // Les images suivies par git : node_modules, .output et les pre-rendus sont exclus d'office.
  return execSync('git ls-files -z', { encoding: 'utf8' })
    .split('\0')
    .filter((f) => IMAGES.test(f))
}

// Teinte la plus proche en RGB. Un pixel peu sature (gris, beige, noir) renvoie -1 : sa
// luminosite est portee par la densite du braille, pas par une couleur.
const teinteDe = (r, g, b) => {
  const max = Math.max(r, g, b)
  if (max === 0 || (max - Math.min(r, g, b)) / max < 0.22) return -1
  const d = max - Math.min(r, g, b)
  const h = max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4)
  const teinte = h < 0 ? h + 360 : h
  let meilleur = 0
  let ecart = Infinity
  TEINTES.forEach((t, i) => {
    const [tr, tg, tb] = [1, 3, 5].map((j) => parseInt(t.slice(j, j + 2), 16))
    const e = (tr - r) ** 2 + (tg - g) ** 2 + (tb - b) ** 2
    if (e < ecart) {
      ecart = e
      meilleur = i
    }
  })
  return meilleur
}

const renduDe = async (fichier) => {
  const { width, height } = await sharp(fichier).metadata()
  const large = Math.min(LARGEUR, width)
  // Les points braille sont 2 fois plus hauts que larges : 2x2 pixels par cellule.
  const hauteur = Math.max(1, Math.min(HAUTEUR, Math.round(((height / width) * large) / 2)))
  const brut = await sharp(fichier).autoOrient().resize(large * 2, hauteur * 2, { fit: 'fill' }).blur(1).removeAlpha().toColourspace('srgb').raw().toBuffer()
  const lignes = []
  for (let y = 0; y < hauteur; y++) {
    let ligne = ''
    let teinteCourante = null
    for (let x = 0; x < large; x++) {
      let r = 0
      let g = 0
      let b = 0
      for (let dy = 0; dy < 2; dy++)
        for (let dx = 0; dx < 2; dx++) {
          const i = ((y * 2 + dy) * large * 2 + x * 2 + dx) * 3
          r += brut[i]
          g += brut[i + 1]
          b += brut[i + 2]
        }
      r /= 4
      g /= 4
      b /= 4
      const luminosite = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
      const teinte = teinteDe(r, g, b)
      if (teinte !== teinteCourante) {
        ligne += teinteCourante !== null ? '\x1b[0m' : ''
        ligne += teinte === -1 ? '\x1b[0m' : SGRS[teinte]
        teinteCourante = teinte
      }
      ligne += BRUILLE[luminosite < 0.22 ? 3 : luminosite < 0.5 ? 2 : luminosite < 0.78 ? 1 : 0]
    }
    lignes.push(`${ligne}\x1b[0m`)
  }
  return { texte: `${lignes.join('\n')}\n`, largeur: large, hauteur, source: `${width}x${height}` }
}

const fichiers = listeFichiers()
fs.mkdirSync('outillage/pixels', { recursive: true })
const rendus = []
for (const fichier of fichiers) {
  try {
    const { texte, largeur, hauteur, source } = await renduDe(fichier)
    const sortie = `outillage/pixels/${fichier.replace(/[/.]/g, '_')}.txt`
    fs.writeFileSync(sortie, texte)
    rendus.push({ source: fichier, sortie, texte, largeur, hauteur })
    console.log(`ok  ${fichier} (${source}) -> ${sortie} ${largeur}x${hauteur}, ${texte.length} octets`)
  } catch (e) {
    console.log(`FAUX  ${fichier}: ${String(e).message.slice(0, 100)}`)
    process.exitCode = 1
  }
}

// Les rendus sont inlines dans index.ts : un isolate workerd ne sait pas lire un fichier a
// cote, il lui faut la chaine dans le bundle.
const urlDe = (source) => `/${source.replace(/^public\//, '')}`
fs.writeFileSync(
  'outillage/pixels/index.ts',
  `// Genere par \`node outillage/pixeliser.mjs\`, ne pas editer a la main.\nconst PIXELS: Record<string, string> = {\n${rendus
    .map(({ source, texte }) => `  ${JSON.stringify(urlDe(source))}: ${JSON.stringify(texte)},`)
    .join('\n')}\n}\n\nexport default PIXELS\n`,
)
console.log(`${rendus.length} image(s), ${LARGEUR} colonnes max, table: outillage/pixels/index.ts`)

// Auto-controle des deux garanties du rendu terminal : 80 colonnes visibles, aucun code de fond.
const lignesTropLarges = rendus.filter((r) => r.texte.split('\n').some((l) => [...l.replace(/\x1b\[[0-9;]*m/g, '')].length > LARGEUR))
const codesDeFond = rendus.filter((r) => /\x1b\[4[08];/.test(r.texte))
if (lignesTropLarges.length) console.log(`FAUX  ${lignesTropLarges.length} image(s) depassent ${LARGEUR} colonnes`)
if (codesDeFond.length) console.log(`FAUX  ${codesDeFond.length} image(s) posent une couleur de fond`)
if (lignesTropLarges.length || codesDeFond.length) process.exitCode = 1
else console.log('controle: aucune ligne au-dela de la largeur, aucune couleur de fond')
