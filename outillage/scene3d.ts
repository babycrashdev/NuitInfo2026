// Démo 3D du musée : raycaster texte, 80 colonnes, 16 lignes, palette 8 couleurs ANSI.
// `node outillage/scene3d.ts`        -> visite animée (ton terminal)
// `node outillage/scene3d.ts 12`     -> une seule image, à coller dans un écran texte
// Un vrai Doom interactif est impossible : curl n'a ni stdin ni TTY, et le serveur ne sait
// pas si le client a un terminal. Ici tout est emis d'avance, une image a la fois.

const L = 80
const H = 16
const COTE = 16

// 0 = vide, 4 = mur bleu (salle Energie), 6 = mur jaune (salle Climat), 7 = mur blanc (couloir)
const PLAN = new Uint8Array(COTE * COTE)
for (let y = 0; y < COTE; y++)
  for (let x = 0; x < COTE; x++)
    PLAN[y * COTE + x] = x < 1 || x > 14 || y < 1 || y > 14 ? 7 : 0
for (let z = 4; z < 13; z += 3) { PLAN[z * COTE + 5] = 6; PLAN[z * COTE + 10] = 4 }

const rendre = (px: number, py: number, a: number): string[] => {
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

const image = Number(process.argv[2])
if (Number.isFinite(image)) {
  console.log(rendre(8, 8, image * 0.09).join('\n'))
  process.exit(0)
}

// Visite animee : 48 images, 70 ms, boucle sur le couloir central.
const FRAME = 48
const PAS = 70
process.stdout.write('\x1b[?25l\x1b[2J')
process.on('SIGINT', () => { process.stdout.write('\x1b[?25h\n'); process.exit(0) })
for (let i = 0; i < FRAME; i++) {
  const a = Math.sin(i / 6) * 0.7
  const px = 8 + Math.sin(i / 9) * 3
  const py = 8 + (i / FRAME) * 5
  process.stdout.write(`\x1b[H${rendre(px, py, a).join('\n')}\n` +
    `\x1b[90m  Musee des reussites humaines - salle en cours \x1b[36m${(i + 1).toString().padStart(2, '0')}/${FRAME}\x1b[0m\n` +
    `\x1b[90m  node outillage/scene3d.ts 12  -> une seule image\x1b[0m\n`)
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, PAS)
}
process.stdout.write('\x1b[?25h')
