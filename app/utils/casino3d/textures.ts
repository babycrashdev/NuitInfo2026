import type * as THREE from 'three'
import type { PlayingCard } from '~/utils/casinoCards'
import { isRedSuit } from '~/utils/casinoCards'

export const EUROPEAN_WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
]

export const ROULETTE_REDS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
])

export function createCarpetTexture(THREEMod: typeof THREE): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!

  ctx.fillStyle = '#360814'
  ctx.fillRect(0, 0, 256, 256)

  // Motif losanges art déco or
  ctx.strokeStyle = 'rgba(218, 174, 86, 0.28)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(128, 8)
  ctx.lineTo(248, 128)
  ctx.lineTo(128, 248)
  ctx.lineTo(8, 128)
  ctx.closePath()
  ctx.stroke()

  ctx.strokeStyle = 'rgba(218, 174, 86, 0.16)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(128, 44)
  ctx.lineTo(212, 128)
  ctx.lineTo(128, 212)
  ctx.lineTo(44, 128)
  ctx.closePath()
  ctx.stroke()

  ctx.fillStyle = 'rgba(244, 200, 96, 0.34)'
  ctx.beginPath()
  ctx.arc(128, 128, 7, 0, Math.PI * 2)
  ctx.fill()

  const tex = new THREEMod.CanvasTexture(c)
  tex.wrapS = THREEMod.RepeatWrapping
  tex.wrapT = THREEMod.RepeatWrapping
  tex.repeat.set(16, 16)
  tex.colorSpace = THREEMod.SRGBColorSpace
  return tex
}

export function createMarbleTexture(THREEMod: typeof THREE): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!

  ctx.fillStyle = '#e8dfd3'
  ctx.fillRect(0, 0, 256, 256)

  // Veines de marbre chaudes
  for (let i = 0; i < 14; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(148, 118, 88, 0.22)' : 'rgba(182, 158, 132, 0.16)'
    ctx.lineWidth = 1 + (i % 3)
    ctx.beginPath()
    let x = Math.random() * 256
    let y = 0
    ctx.moveTo(x, y)
    while (y < 256) {
      y += 28
      x += (Math.random() - 0.5) * 34
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  const tex = new THREEMod.CanvasTexture(c)
  tex.wrapS = THREEMod.RepeatWrapping
  tex.wrapT = THREEMod.RepeatWrapping
  tex.colorSpace = THREEMod.SRGBColorSpace
  return tex
}

export function createSignTexture(
  THREEMod: typeof THREE,
  text: string,
  accent = '#f7d882',
  bg = '#1b070d',
): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const ctx = c.getContext('2d')!

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, c.width, c.height)

  ctx.strokeStyle = accent
  ctx.lineWidth = 8
  ctx.strokeRect(16, 16, c.width - 32, c.height - 32)
  ctx.lineWidth = 2
  ctx.strokeRect(28, 28, c.width - 56, c.height - 56)

  ctx.fillStyle = accent
  ctx.shadowColor = accent
  ctx.shadowBlur = 24
  ctx.font = '800 72px system-ui, -apple-system, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, c.width / 2, c.height / 2)

  const tex = new THREEMod.CanvasTexture(c)
  tex.colorSpace = THREEMod.SRGBColorSpace
  return tex
}

const cardTextureCache = new Map<string, THREE.CanvasTexture>()

export function getPlayingCardTexture(
  THREEMod: typeof THREE,
  card: PlayingCard,
): THREE.CanvasTexture {
  const key = card.hidden ? 'BACK' : `${card.rank}-${card.suit}`
  const existing = cardTextureCache.get(key)
  if (existing) return existing

  const c = document.createElement('canvas')
  c.width = 256
  c.height = 360
  const ctx = c.getContext('2d')!

  if (card.hidden) {
    ctx.fillStyle = '#5a0c1c'
    ctx.fillRect(0, 0, 256, 360)
    ctx.strokeStyle = '#e5bc62'
    ctx.lineWidth = 10
    ctx.strokeRect(14, 14, 228, 332)
    ctx.strokeStyle = 'rgba(229, 188, 98, 0.45)'
    ctx.lineWidth = 3
    for (let i = -360; i < 600; i += 24) {
      ctx.beginPath()
      ctx.moveTo(i, 20)
      ctx.lineTo(i + 240, 340)
      ctx.stroke()
    }
    ctx.fillStyle = '#e5bc62'
    ctx.font = '800 44px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('♠', 128, 180)
  }
  else {
    ctx.fillStyle = '#fcfaf4'
    ctx.fillRect(0, 0, 256, 360)
    ctx.strokeStyle = '#d4cab6'
    ctx.lineWidth = 8
    ctx.strokeRect(4, 4, 248, 352)

    const color = isRedSuit(card.suit) ? '#b91c1c' : '#15171e'
    ctx.fillStyle = color

    ctx.font = '800 46px system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(card.rank, 22, 18)
    ctx.font = '42px system-ui, sans-serif'
    ctx.fillText(card.suit, 24, 68)

    ctx.font = '126px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(card.suit, 128, 184)

    ctx.save()
    ctx.translate(256, 360)
    ctx.rotate(Math.PI)
    ctx.font = '800 46px system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(card.rank, 22, 18)
    ctx.restore()
  }

  const tex = new THREEMod.CanvasTexture(c)
  tex.colorSpace = THREEMod.SRGBColorSpace
  cardTextureCache.set(key, tex)
  return tex
}

export function createRouletteWheelTexture(THREEMod: typeof THREE): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!
  const cx = 256
  const cy = 256
  const step = (Math.PI * 2) / EUROPEAN_WHEEL_ORDER.length

  ctx.fillStyle = '#3b1510'
  ctx.fillRect(0, 0, 512, 512)

  EUROPEAN_WHEEL_ORDER.forEach((num, idx) => {
    const start = idx * step - Math.PI / 2 - step / 2
    const end = start + step
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, 246, start, end)
    ctx.closePath()
    ctx.fillStyle = num === 0 ? '#15803d' : ROULETTE_REDS.has(num) ? '#b91c1c' : '#14151c'
    ctx.fill()
    ctx.strokeStyle = '#d4a64a'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(idx * step)
    ctx.fillStyle = '#fff5dc'
    ctx.font = '800 18px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(num), 0, -214)
    ctx.restore()
  })

  // Centre acajou & or
  ctx.beginPath()
  ctx.arc(cx, cy, 152, 0, Math.PI * 2)
  ctx.fillStyle = '#2d0d12'
  ctx.fill()
  ctx.strokeStyle = '#e4ba62'
  ctx.lineWidth = 6
  ctx.stroke()

  const tex = new THREEMod.CanvasTexture(c)
  tex.colorSpace = THREEMod.SRGBColorSpace
  return tex
}

export function createWoodPanelTexture(
  THREEMod: typeof THREE,
  baseColor = '#3a1b16',
  upperColor = '#562229',
  repeatX = 6,
): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!

  // Partie haute : papier peint damassé chaud bordeaux / crème
  ctx.fillStyle = upperColor
  ctx.fillRect(0, 0, 512, 310)
  ctx.strokeStyle = 'rgba(226, 186, 108, 0.14)'
  ctx.lineWidth = 2
  for (let x = 0; x < 512; x += 64) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 310)
    ctx.stroke()
  }
  // Moulure dorée de séparation (cimaise)
  ctx.fillStyle = '#c99b44'
  ctx.fillRect(0, 304, 512, 12)

  // Partie basse : boiseries en acajou / noyer sculptées
  ctx.fillStyle = baseColor
  ctx.fillRect(0, 316, 512, 196)
  ctx.strokeStyle = 'rgba(20, 8, 6, 0.55)'
  ctx.lineWidth = 5
  for (let i = 0; i < 2; i++) {
    const px = 22 + i * 256
    ctx.strokeRect(px, 336, 212, 146)
    ctx.strokeStyle = 'rgba(226, 186, 108, 0.25)'
    ctx.lineWidth = 2
    ctx.strokeRect(px + 10, 346, 192, 126)
    ctx.strokeStyle = 'rgba(20, 8, 6, 0.55)'
    ctx.lineWidth = 5
  }
  // Plinthe foncée
  ctx.fillStyle = '#1f0d0b'
  ctx.fillRect(0, 492, 512, 20)

  const tex = new THREEMod.CanvasTexture(c)
  tex.wrapS = THREEMod.RepeatWrapping
  tex.wrapT = THREEMod.ClampToEdgeWrapping
  tex.repeat.set(repeatX, 1)
  tex.colorSpace = THREEMod.SRGBColorSpace
  return tex
}

export function createTabacFloorTexture(THREEMod: typeof THREE): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  // Damier pierre chaude / bordeaux façon tabac-presse chic français
  const s = 128
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 2; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#d8cbb8' : '#5b2824'
      ctx.fillRect(col * s, r * s, s, s)
      ctx.strokeStyle = 'rgba(40, 22, 16, 0.25)'
      ctx.lineWidth = 3
      ctx.strokeRect(col * s + 2, r * s + 2, s - 4, s - 4)
    }
  }
  const tex = new THREEMod.CanvasTexture(c)
  tex.wrapS = THREEMod.RepeatWrapping
  tex.wrapT = THREEMod.RepeatWrapping
  tex.repeat.set(7, 7)
  tex.colorSpace = THREEMod.SRGBColorSpace
  return tex
}

export function createFeltTableTexture(
  THREEMod: typeof THREE,
  kind: 'blackjack' | 'roulette' | 'poker',
): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!

  const base = kind === 'poker' ? '#0e523a' : '#115d37'
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 512, 512)

  // Grain léger de feutrine
  ctx.fillStyle = 'rgba(255,255,255,0.03)'
  for (let i = 0; i < 600; i++) {
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2)
  }

  ctx.strokeStyle = 'rgba(232, 198, 118, 0.72)'
  ctx.fillStyle = 'rgba(232, 198, 118, 0.85)'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  if (kind === 'blackjack') {
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(256, 256, 210, 0, Math.PI * 2)
    ctx.stroke()
    ctx.font = '800 26px Georgia, serif'
    ctx.fillText('BLACKJACK PAYS 3 TO 2', 256, 210)
    ctx.font = '700 18px system-ui, sans-serif'
    ctx.fillText('DEALER MUST STAND ON 17', 256, 248)
    // Cercles de mise
    for (const x of [165, 256, 347]) {
      ctx.beginPath()
      ctx.arc(x, 345, 28, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  else if (kind === 'roulette') {
    ctx.lineWidth = 3
    ctx.strokeRect(42, 36, 428, 440)
    // Grille de tapis roulette
    for (let r = 0; r < 12; r++) {
      for (let col = 0; col < 3; col++) {
        const x = 148 + col * 72
        const y = 64 + r * 32
        ctx.strokeRect(x, y, 72, 32)
        const n = r * 3 + col + 1
        ctx.fillStyle = ROULETTE_REDS.has(n) ? '#991b1b' : '#14151c'
        ctx.fillRect(x + 4, y + 4, 64, 24)
        ctx.fillStyle = '#fff5dc'
        ctx.font = '700 14px system-ui, sans-serif'
        ctx.fillText(String(n), x + 36, y + 16)
      }
    }
    ctx.strokeStyle = 'rgba(232, 198, 118, 0.75)'
    ctx.strokeRect(64, 64, 72, 384)
    ctx.fillStyle = 'rgba(232, 198, 118, 0.85)'
    ctx.font = '700 16px system-ui, sans-serif'
    ctx.fillText('1-18', 100, 120)
    ctx.fillText('ROUGE', 100, 220)
    ctx.fillText('NOIR', 100, 290)
    ctx.fillText('19-36', 100, 390)
  }
  else {
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.ellipse(256, 256, 210, 225, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.font = '800 28px Georgia, serif'
    ctx.fillText('TEXAS HOLD\'EM', 256, 175)
    ctx.font = '700 16px system-ui, sans-serif'
    ctx.fillText('GRAND SALON DE JEUX', 256, 338)
  }

  const tex = new THREEMod.CanvasTexture(c)
  tex.colorSpace = THREEMod.SRGBColorSpace
  return tex
}

export function createSlotReelStripTexture(
  THREEMod: typeof THREE,
  glyphs: string[],
): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = glyphs.length * 128
  const ctx = c.getContext('2d')!

  ctx.fillStyle = '#f8f5ee'
  ctx.fillRect(0, 0, c.width, c.height)

  glyphs.forEach((glyph, i) => {
    const y = i * 128
    ctx.strokeStyle = '#d4cbb8'
    ctx.lineWidth = 4
    ctx.strokeRect(4, y + 4, 248, 120)

    ctx.fillStyle = glyph === '777' ? '#b91c1c' : '#181922'
    ctx.font = glyph === '777' ? '900 72px system-ui, sans-serif' : '76px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(glyph, 128, y + 66)
  })

  const tex = new THREEMod.CanvasTexture(c)
  tex.wrapS = THREEMod.RepeatWrapping
  tex.wrapT = THREEMod.RepeatWrapping
  tex.colorSpace = THREEMod.SRGBColorSpace
  return tex
}
