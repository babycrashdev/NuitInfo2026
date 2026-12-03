export const terminalLargeur = 80

export function terminalSansAnsi(s: string): string {
  return s.replace(/\x1b\[[0-9;]*m/g, '')
}

// Complete par des espaces sans toucher aux codes ANSI : le texte colore garde ses couleurs.
export function terminalPadded(text: string, width: number): string {
  const visibles = [...terminalSansAnsi(text)].length
  return visibles >= width ? text : text + ' '.repeat(width - visibles)
}

// Tronque a width caracteres VISIBLES en conservant les codes ANSI.
// A appliquer sur chaque ligne rendue au terminal : garantie 80 colonnes.
export function terminalCoupe(text: string, width: number): string {
  if ([...terminalSansAnsi(text)].length <= width) return text
  let out = ''
  let visibles = 0
  let i = 0
  let colore = false
  while (i < text.length && visibles < width - 1) {
    const code = /^\x1b\[[0-9;]*m/.exec(text.slice(i))
    if (code) {
      out += code[0]
      colore = code[0] !== '\x1b[0m'
      i += code[0].length
      continue
    }
    out += text[i]
    visibles++
    i++
  }
  // Ferme la couleur si la coupe tombe dedans : sinon le terminal reste teinte.
  return out + (colore ? '\x1b[0m' : '') + '…'
}
