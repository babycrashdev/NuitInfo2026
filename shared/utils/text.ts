export const WIDTH = 80

export function wrap(text: string, width = WIDTH): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (!normalized) return ['']
  const lines: string[] = []
  let current = ''
  for (const word of normalized.split(' ')) {
    if (current.length + (current ? 1 : 0) + word.length <= width) {
      current += (current ? ' ' : '') + word
    } else {
      if (current) lines.push(current)
      if (word.length > width) {
        for (let i = 0; i < word.length; i += width) {
          lines.push(word.slice(i, i + width))
        }
        current = ''
      } else {
        current = word
      }
    }
  }
  if (current) lines.push(current)
  return lines
}

export function fit(text: string, width: number): string {
  const stripped = stripAnsi(text)
  if (stripped.length > width) return stripped.slice(0, width - 1) + '…'
  return stripped.padEnd(width)
}

export function pad(text: string, width: number, align: 'left' | 'right' = 'left'): string {
  const stripped = stripAnsi(text)
  if (stripped.length >= width) return stripped.slice(0, width)
  const padding = ' '.repeat(width - stripped.length)
  return align === 'right' ? padding + stripped : stripped + padding
}

export function rule(char: string, width = WIDTH): string {
  return char.repeat(width)
}

export function box(lines: string[], width = WIDTH): string[] {
  const inner = width - 2
  const top = '┌' + rule('─', inner) + '┐'
  const bottom = '└' + rule('─', inner) + '┘'
  const content = lines.map(l => '│' + fit(l, inner) + '│')
  return [top, ...content, bottom]
}

export function table(rows: string[][], widths: number[]): string[] {
  const total = widths.reduce((a, b) => a + b, 0) + (widths.length - 1) * 3
  if (total > WIDTH) throw new Error('table exceeds WIDTH')
  const out: string[] = []
  for (let r = 0; r < rows.length; r++) {
    const cells = (rows[r] ?? []).map((c, i) => pad(c, widths[i] ?? 0))
    out.push(cells.join(' │ '))
    if (r === 0) out.push(rule('─', total))
  }
  return out
}

export const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  gray: '\x1b[90m',
} as const

export function stripAnsi(s: string): string {
  return s.replace(/\x1b\[[0-9;]*m/g, '')
}

export function title(text: string, subtitle?: string): string[] {
  const lines = [c.bold + text + c.reset]
  if (subtitle) lines.push(c.dim + subtitle + c.reset)
  return box(lines)
}