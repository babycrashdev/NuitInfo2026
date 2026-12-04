// Couleurs du terminal : le CSS du site est lu dans la reponse (terminal/serveur/utils/feuille-css.ts),
// pas recopie ici. Il ne reste que la conversion hex -> 256 couleurs.
// Le test terminal/tests/palette.ts verifie que le lecteur trouve bien les couleurs du CSS reel.

const niveau = (v: number) => Math.round((v / 255) * 5)

// Une couleur « voyante » est une couleur pleine du cube ANSI (saturation >= 0,75) qui se
// distingue de l'encre en luminosite (|delta| > 0,15). La saturation est le seul critere qui
// separe un orange vif #ff8700 (1,0) d'un or sable #c99b42 (0,67) : ils ont la meme teinte que
// le beige d'encre (~0,43 de luminosite) et des luminoses proches, la teinte et la
// luminosite ne les distinguent pas de l'encre, la saturation si.
export const estVoyante = (hex: string, encreHex: string): boolean => {
  const c = terminalLueur(hex)
  const e = terminalLueur(encreHex)
  if (!c || !e) return false
  if (c.neutre) return false
  const n = hexDe(hex)!
  const rgb = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16))
  const saturation = (Math.max(...rgb) - Math.min(...rgb)) / Math.max(...rgb)
  return saturation >= 0.75 && Math.abs(c.luminosite - e.luminosite) > 0.15
}

// Le hex d'une valeur CSS ('1px solid #24304a' -> '24304a'), normalise en 6 chiffres.
const hexDe = (valeur: string): string | null => {
  const trouvee = /#([0-9a-f]{3,8})\b/i.exec(valeur)?.[1]
  if (!trouvee) return null
  const n = trouvee.length === 8 ? trouvee.slice(0, 6) : trouvee
  return n.length === 3 ? [...n].map((c) => c + c).join('') : n
}

// Luminosite 0..1 et caractere neutre (composantes proches : rampe de gris) d'une valeur CSS.
export const terminalLueur = (valeur: string): { luminosite: number, neutre: boolean } | null => {
  const n = hexDe(valeur)
  if (!n) return null
  const rgb = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16)) as [number, number, number]
  return { luminosite: (rgb[0] + rgb[1] + rgb[2]) / 765, neutre: Math.max(...rgb) - Math.min(...rgb) < 12 }
}

// hex -> code 256 couleurs : rampe de gris si le hex est neutre sombre, cube 6x6x6 sinon.
// Les pres-blancs (lumineux et peu satures) prennent la cellule chaude du cube : (5,5,5) est un
// gris blafard et un blanc sur un cadre gris ne se voit pas, (5,5,4) est le beige du papier.
// Un hex invalide (mot-cle CSS, rgb(), variable non resolue) renvoie null : jamais NaN.
export const terminalSgr256 = (hex: string): number | null => {
  const n = hex.replace('#', '')
  if (!/^([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(n)) return null
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  const ecart = Math.max(r, g, b) - Math.min(r, g, b)
  if (ecart < 12 && (r + g + b) / 3 <= 140)
    // Rampe de gris 232..255 : 24 crans, 255 est le dernier.
    return 232 + Math.min(23, Math.round(((r + g + b) / 3) * (24 / 255)))
  const chaud = ecart < 30 && (r + g + b) / 3 > 140
  return 16 + 36 * niveau(r) + 6 * niveau(g) + Math.max(0, niveau(b) - (chaud ? 1 : 0))
}

// Chaine vide si la couleur n'est pas un hex : aucun code ANSI parasite dans la sortie.
export const terminalSgr = (valeur: string): string => {
  const n = hexDe(valeur ?? '')
  const code = n === null ? null : terminalSgr256(n)
  return code === null ? '' : `\x1b[38;5;${code}m`
}
export const terminalReinit = '\x1b[0m'
