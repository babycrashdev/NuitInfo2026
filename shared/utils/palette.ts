// Couleurs du terminal calquées sur le CSS du site.
// Source : les variables de app/layouts/default.vue (bloc :root). Elles sont recopiées ici
// parce que le serveur ne lit pas les fichiers de app/ en production.
// Le test outillage/palette.ts verifie que cette table ne derive pas du CSS.

export const CSS = {
  bg: '#0b0f19',
  surface: '#131a2a',
  border: '#24304a',
  text: '#e6edf7',
  muted: '#94a3b8',
  accent: '#38bdf8',
  ok: '#34d399',
} as const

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
export const fond = (hex: string) => `\x1b[48;5;${sgr256(hex)}m`
export const REINITIALISER = '\x1b[0m'
