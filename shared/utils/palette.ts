// Couleurs du terminal : le CSS du site est lu dans la reponse (server/utils/feuille-css.ts),
// pas recopie ici. Il ne reste que la conversion hex -> 256 couleurs.
// Le test outillage/palette.ts verifie que le lecteur trouve bien les couleurs du CSS reel.

const niveau = (v: number) => Math.round((v / 255) * 5)

// hex -> code 256 couleurs : rampe de gris si le hex est neutre, cube 6x6x6 sinon.
export const sgr256 = (hex: string): number => {
  const n = hex.replace('#', '')
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  if (Math.max(r, g, b) - Math.min(r, g, b) < 12)
    return 232 + Math.round(((r + g + b) / 3) * (24 / 255))
  return 16 + 36 * niveau(r) + 6 * niveau(g) + niveau(b)
}

export const couleur = (hex: string) => `\x1b[38;5;${sgr256(hex)}m`
export const REINITIALISER = '\x1b[0m'
