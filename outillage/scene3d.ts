// Demo locale de la scene 3D : 80 colonnes, 16 lignes, 8 couleurs ANSI.
// `npm run 3d`          -> visite animee dans ton terminal
// `npm run 3d -- 12`    -> une seule image (angle 12)
// Cote site, la meme scene est fluxee par le serveur : curl -sL .../visite.anim
// Un Doom interactif par curl seul est impossible : curl n'a ni stdin ni TTY.

import { image, rendre } from '../shared/utils/scene.ts'

const imageSeule = Number(process.argv[2])
if (Number.isFinite(imageSeule)) {
  console.log(rendre(8, 8, imageSeule * 0.09).join('\n'))
  process.exit(0)
}

const FRAME = 48
const PAS = 90
process.stdout.write('\x1b[2J\x1b[?25l')
process.on('SIGINT', () => { process.stdout.write('\x1b[?25h\n'); process.exit(0) })
for (let i = 0; i < FRAME; i++) {
  process.stdout.write(`\x1b[H${image(i).join('\n')}\n` +
    `\x1b[90m  Musee des reussites humaines  image \x1b[36m${(i + 1).toString().padStart(2, '0')}/${FRAME}\x1b[0m\n` +
    `\x1b[90m  Site : curl -sL https://nuitdelinfo.babycrash.fr/visite.anim\x1b[0m\n`)
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, PAS)
}
process.stdout.write('\x1b[?25h')
