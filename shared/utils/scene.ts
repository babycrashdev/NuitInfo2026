// Raycaster texte du musee : 80 colonnes, 16 lignes, palette 8 couleurs ANSI.
// Utilise par la demo locale (outillage/scene3d.ts) et par le flux anime du site.
// Une image ne coute que ~4 ms de calcul : c'est la ressource qui borne le nombre d'images.

const L = 80
const H = 16
const COTE = 16

// 0 = vide, 4 = mur bleu, 6 = mur jaune, 7 = mur blanc (couloir)
const PLAN = new Uint8Array(COTE * COTE)
for (let y = 0; y < COTE; y++)
  for (let x = 0; x < COTE; x++)
    PLAN[y * COTE + x] = x < 1 || x > 14 || y < 1 || y > 14 ? 7 : 0
for (let z = 4; z < 13; z += 3) { PLAN[z * COTE + 5] = 6; PLAN[z * COTE + 10] = 4 }

export const rendre = (px: number, py: number, a: number): string[] => {
  const hauteur: number[] = []
  const haut: number[] = []
  const nuance: string[] = []
  for (let c = 0; c < L; c++) {
    const dir = a + (c / L - 0.5) * 1.2
    const dx = Math.cos(dir), dy = Math.sin(dir)
    let d = 24, fond = 0
    for (let t = 1; t < 24; t++) {
      const b = PLAN[Math.floor(py + dy * t) * COTE + Math.floor(px + dx * t)]
      if (b) { d = t; fond = b; break }
    }
    hauteur[c] = Math.max(2, Math.min(H, Math.round(90 / d)))
    haut[c] = H - hauteur[c]!
    const clair = Math.max(0, Math.min(7, 7 - Math.floor(d / 4)))
    nuance[c] = fond ? `\x1b[${30 + (fond === 4 ? 4 : fond === 6 ? 6 : clair > 4 ? 7 : clair)}m` : '\x1b[90m'
  }
  const lignes: string[] = []
  for (let r = 0; r < H; r++) {
    let s = ''
    let couleur = ''
    for (let c = 0; c < L; c++) {
      const h = haut[c]!
      const bloc = r < h
        ? (r === h - 1 ? '▀' : ' ')
        : r < h + hauteur[c]!
          ? (r === h ? '▀' : r === h + hauteur[c]! - 1 ? '▄' : '█')
          : ((r - h - hauteur[c]!) % 3 === 0 ? '▄' : ' ')
      if (nuance[c] !== couleur) { couleur = nuance[c]!; s += couleur }
      s += bloc
    }
    lignes.push(s + '\x1b[0m')
  }
  return lignes
}

// Trajectoire de visite : on avance dans le couloir en balayant la salle du regard.
export const image = (i: number) => rendre(
  8 + Math.sin(i / 9) * 3,
  8 + (i / 48) * 5,
  Math.sin(i / 6) * 0.7,
)
