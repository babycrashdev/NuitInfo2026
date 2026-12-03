// Couleurs du terminal : le CSS du site est lu dans la reponse (terminal/serveur/utils/feuille-css.ts),
// pas recopie ici. Il ne reste que la conversion hex -> 256 couleurs.
// Le test terminal/tests/palette.ts verifie que le lecteur trouve bien les couleurs du CSS reel.

const niveau = (v: number) => Math.round((v / 255) * 5)

// hex -> code 256 couleurs : rampe de gris si le hex est neutre, cube 6x6x6 sinon.
// Un hex invalide (mot-cle CSS, rgb(), variable non resolue) renvoie null : jamais NaN.
export const terminalSgr256 = (hex: string): number | null => {
  const n = hex.replace('#', '')
  if (!/^([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(n)) return null
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  if (Math.max(r, g, b) - Math.min(r, g, b) < 12)
    // Rampe de gris 232..255 : 24 crans, 255 est le dernier.
    return 232 + Math.min(23, Math.round(((r + g + b) / 3) * (24 / 255)))
  return 16 + 36 * niveau(r) + 6 * niveau(g) + niveau(b)
}

// Chaine vide si la couleur n'est pas un hex : aucun code ANSI parasite dans la sortie.
// Le hex est cherche dans la valeur (un trait CSS porte `1px solid #24304a`).
export const terminalSgr = (valeur: string): string => {
  const trouvee = /#([0-9a-f]{3,8})\b/i.exec(valeur)?.[1]
  if (!trouvee) return ''
  const h = trouvee.length === 8 ? trouvee.slice(0, 6) : trouvee
  const code = terminalSgr256(h.length === 3 ? `#${[...h].map((c) => c + c).join('')}` : `#${h}`)
  return code === null ? '' : `\x1b[38;5;${code}m`
}
export const terminalReinit = '\x1b[0m'
