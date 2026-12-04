import type { BreakageFlags, RoomProp, ThrownHalfBrick, WallHole } from './types'

const INK = '#141013'

function drawOutdoorScene(
  ctx: CanvasRenderingContext2D,
  hw: number,
  hh: number,
): void {
  const w = hw * 2
  const h = hh * 2
  ctx.save()
  ctx.beginPath()
  ctx.rect(-hw, -hh, w, h)
  ctx.clip()

  // Ciel bleu lumineux
  const sky = ctx.createLinearGradient(0, -hh, 0, hh)
  sky.addColorStop(0, '#38bdf8')
  sky.addColorStop(0.7, '#bae6fd')
  sky.addColorStop(1, '#e0f2fe')
  ctx.fillStyle = sky
  ctx.fillRect(-hw, -hh, w, h)

  // Soleil BD
  ctx.fillStyle = '#fde047'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(hw * 0.45, -hh * 0.42, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Nuages BD
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(-hw * 0.38, -hh * 0.34, 15, 0, Math.PI * 2)
  ctx.arc(-hw * 0.16, -hh * 0.42, 19, 0, Math.PI * 2)
  ctx.arc(hw * 0.06, -hh * 0.32, 14, 0, Math.PI * 2)
  ctx.fill()

  // Silhouettes d'immeubles au loin
  ctx.fillStyle = '#94a3b8'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2
  const buildings = [
    [-hw * 0.85, hh * 0.06, 28, hh * 0.9],
    [-hw * 0.35, -hh * 0.05, 32, hh * 1.0],
    [hw * 0.18, hh * 0.08, 30, hh * 0.85],
    [hw * 0.52, -hh * 0.02, 28, hh * 0.95],
  ] as const
  for (const [bx, by, bw, bh] of buildings) {
    ctx.fillRect(bx, by, bw, bh)
    ctx.strokeRect(bx, by, bw, bh)
  }

  // Collines / arbres verts au premier plan extérieur
  ctx.fillStyle = '#22c55e'
  ctx.beginPath()
  ctx.moveTo(-hw - 4, hh + 4)
  ctx.quadraticCurveTo(-hw * 0.25, hh * 0.22, hw * 0.25, hh * 0.48)
  ctx.quadraticCurveTo(hw * 0.72, hh * 0.24, hw + 4, hh + 4)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

export function drawWallHoles(
  ctx: CanvasRenderingContext2D,
  holes: WallHole[],
  width: number,
  height: number,
  parallaxX: number,
  parallaxY: number,
): void {
  const px = parallaxX * 0.45
  const py = parallaxY * 0.45

  for (const hole of holes) {
    const cx = hole.nx * width + px
    const cy = hole.ny * height + py
    const r = hole.radius
    const count = hole.spikes.length

    ctx.save()
    ctx.translate(cx, cy)

    // Fissures rayonnantes dans le plâtre autour du trou
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    for (const crack of hole.cracks) {
      const ex = Math.cos(crack.angle) * (r + crack.len)
      const ey = Math.sin(crack.angle) * (r + crack.len)
      const mx = Math.cos(crack.angle + 0.14) * (r + crack.len * 0.52)
      const my = Math.sin(crack.angle + 0.14) * (r + crack.len * 0.52)
      ctx.beginPath()
      ctx.moveTo(Math.cos(crack.angle) * r * 0.7, Math.sin(crack.angle) * r * 0.7)
      ctx.lineTo(mx, my)
      ctx.lineTo(ex, ey)
      ctx.stroke()
    }

    // Contour extérieur dentelé (plâtre / brique exposée)
    ctx.beginPath()
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      const outerR = r * (hole.spikes[i] ?? 1)
      const x = Math.cos(a) * outerR
      const y = Math.sin(a) * outerR
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fillStyle = '#c2410c'
    ctx.strokeStyle = INK
    ctx.lineWidth = 3.2
    ctx.fill()
    ctx.stroke()

    // Cavité intérieure (ciel extérieur si percé à jour, sinon brique sombre)
    ctx.beginPath()
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      const innerR = r * 0.72 * (hole.spikes[i] ?? 1)
      const x = Math.cos(a) * innerR
      const y = Math.sin(a) * innerR
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()

    if (hole.showExterior) {
      ctx.save()
      ctx.clip()
      const sky = ctx.createLinearGradient(0, -r, 0, r)
      sky.addColorStop(0, '#38bdf8')
      sky.addColorStop(1, '#bae6fd')
      ctx.fillStyle = sky
      ctx.fillRect(-r * 1.4, -r * 1.4, r * 2.8, r * 2.8)
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(-r * 0.25, -r * 0.15, r * 0.34, 0, Math.PI * 2)
      ctx.arc(r * 0.18, -r * 0.22, r * 0.28, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.6
      ctx.stroke()
    } else {
      ctx.fillStyle = '#334155'
      ctx.fill()
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.4
      ctx.stroke()

      // Motif briques internes apparentes
      ctx.strokeStyle = 'rgba(20, 16, 19, 0.55)'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(-r * 0.45, -3)
      ctx.lineTo(r * 0.45, -3)
      ctx.moveTo(-r * 0.35, 6)
      ctx.lineTo(r * 0.35, 6)
      ctx.stroke()
    }

    ctx.restore()
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

export function drawRoom25D(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  parallaxX: number,
  parallaxY: number,
  halftone: CanvasPattern | null,
): void {
  // Fond général (mur du fond en perspective)
  const backLeft = width * 0.14 + parallaxX * 0.45
  const backRight = width * 0.86 + parallaxX * 0.45
  const backTop = height * 0.13 + parallaxY * 0.45
  const backBottom = height * 0.69 + parallaxY * 0.45

  // Plafond
  ctx.fillStyle = '#fef3c7'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(width, 0)
  ctx.lineTo(backRight, backTop)
  ctx.lineTo(backLeft, backTop)
  ctx.closePath()
  ctx.fill()

  // Mur gauche en perspective
  ctx.fillStyle = '#f5d0a9'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(backLeft, backTop)
  ctx.lineTo(backLeft, backBottom)
  ctx.lineTo(0, height)
  ctx.closePath()
  ctx.fill()

  // Mur droit en perspective
  ctx.fillStyle = '#efc091'
  ctx.beginPath()
  ctx.moveTo(width, 0)
  ctx.lineTo(backRight, backTop)
  ctx.lineTo(backRight, backBottom)
  ctx.lineTo(width, height)
  ctx.closePath()
  ctx.fill()

  // Mur du fond
  const wallGrad = ctx.createLinearGradient(0, backTop, 0, backBottom)
  wallGrad.addColorStop(0, '#fde6c4')
  wallGrad.addColorStop(1, '#f3ce9d')
  ctx.fillStyle = wallGrad
  ctx.fillRect(backLeft, backTop, backRight - backLeft, backBottom - backTop)

  // Sol en parquet bois (trapèze en perspective)
  const floorGrad = ctx.createLinearGradient(0, backBottom, 0, height)
  floorGrad.addColorStop(0, '#b46932')
  floorGrad.addColorStop(1, '#7c431b')
  ctx.fillStyle = floorGrad
  ctx.beginPath()
  ctx.moveTo(backLeft, backBottom)
  ctx.lineTo(backRight, backBottom)
  ctx.lineTo(width, height)
  ctx.lineTo(0, height)
  ctx.closePath()
  ctx.fill()

  // Lignes de perspective du parquet vers le point de fuite
  const vanishX = width * 0.5 + parallaxX * 0.35
  const vanishY = height * 0.38 + parallaxY * 0.35
  ctx.save()
  ctx.strokeStyle = 'rgba(20, 16, 19, 0.25)'
  ctx.lineWidth = 2
  const planks = 9
  for (let i = 0; i <= planks; i++) {
    const t = i / planks
    const bx = backLeft + (backRight - backLeft) * t
    const dx = bx - vanishX
    const dy = backBottom - vanishY
    const scale = (height - vanishY) / Math.max(20, dy)
    const fx = vanishX + dx * scale
    ctx.beginPath()
    ctx.moveTo(bx, backBottom)
    ctx.lineTo(fx, height)
    ctx.stroke()
  }

  // Lignes horizontales de lames de parquet
  for (const frac of [0.16, 0.36, 0.62]) {
    const y = backBottom + (height - backBottom) * frac
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }
  ctx.restore()

  // Trame halftone sur toute la pièce
  if (halftone) {
    ctx.fillStyle = halftone
    ctx.fillRect(0, 0, width, height)
  }

  // Plinthes du mur du fond
  ctx.fillStyle = '#78350f'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.fillRect(backLeft, backBottom - 16, backRight - backLeft, 16)
  ctx.strokeRect(backLeft, backBottom - 16, backRight - backLeft, 16)

  // Arêtes noires épaisses de la pièce BD
  ctx.strokeStyle = INK
  ctx.lineWidth = 3.5
  ctx.strokeRect(backLeft, backTop, backRight - backLeft, backBottom - backTop)

  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(backLeft, backTop)
  ctx.moveTo(width, 0)
  ctx.lineTo(backRight, backTop)
  ctx.moveTo(0, height)
  ctx.lineTo(backLeft, backBottom)
  ctx.moveTo(width, height)
  ctx.lineTo(backRight, backBottom)
  ctx.stroke()

  // Tapis salon au centre du sol
  ctx.save()
  ctx.fillStyle = '#dc2626'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(width * 0.34 + parallaxX * 0.7, backBottom + 24)
  ctx.lineTo(width * 0.66 + parallaxX * 0.7, backBottom + 24)
  ctx.lineTo(width * 0.76 + parallaxX * 0.9, height - 34)
  ctx.lineTo(width * 0.24 + parallaxX * 0.9, height - 34)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.strokeStyle = '#fde047'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(width * 0.37 + parallaxX * 0.72, backBottom + 34)
  ctx.lineTo(width * 0.63 + parallaxX * 0.72, backBottom + 34)
  ctx.lineTo(width * 0.71 + parallaxX * 0.88, height - 46)
  ctx.lineTo(width * 0.29 + parallaxX * 0.88, height - 46)
  ctx.closePath()
  ctx.stroke()
  ctx.restore()
}

export function getPropScreenPosition(
  prop: RoomProp,
  parallaxX: number,
  parallaxY: number,
): { x: number; y: number } {
  const depthFactor = 0.45 + prop.depth * 0.45
  return {
    x: prop.x + parallaxX * depthFactor,
    y: prop.y + parallaxY * depthFactor,
  }
}

export function drawRoomProp(
  ctx: CanvasRenderingContext2D,
  prop: RoomProp,
  parallaxX: number,
  parallaxY: number,
  time: number,
): void {
  const pos = getPropScreenPosition(prop, parallaxX, parallaxY)
  const w = prop.width
  const h = prop.height
  const hw = w / 2
  const hh = h / 2

  ctx.save()
  ctx.translate(pos.x, pos.y)
  if (prop.tiltAngle !== 0) {
    ctx.rotate(prop.tiltAngle)
  }

  // État détruit : ruines / cadre vide / débris fixes BD
  if (prop.state === 'destroyed') {
    if (prop.kind === 'window') {
      // Vue extérieure claire à travers la fenêtre cassée
      drawOutdoorScene(ctx, hw, hh)

      // Cadre noir épais
      ctx.strokeStyle = INK
      ctx.lineWidth = 4.5
      ctx.strokeRect(-hw, -hh, w, h)

      // Éclats de verre dentelés accrochés sur les 4 bords du cadre
      const shards: Array<Array<readonly [number, number]>> = [
        [[-hw + 2, -hh + 2], [-hw + 32, -hh + 12], [-hw + 14, -hh + 36]],
        [[hw - 2, -hh + 2], [hw - 28, -hh + 16], [hw - 8, -hh + 38]],
        [[-hw + 2, hh - 2], [-hw + 26, hh - 10], [-hw + 10, hh - 34]],
        [[hw - 2, hh - 2], [hw - 34, hh - 12], [hw - 12, hh - 38]],
        [[-10, -hh + 2], [4, -hh + 22], [18, -hh + 2]],
        [[-22, hh - 2], [-6, hh - 20], [10, hh - 2]],
      ]
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)'
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.2
      for (const poly of shards) {
        ctx.beginPath()
        poly.forEach(([sx, sy], idx) => {
          if (idx === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      }

      // Débris de verre brillants sur le rebord / sous la fenêtre
      const debris = [
        [-hw + 14, hh + 9, 12, 6, -0.25],
        [-hw + 42, hh + 12, 10, 5, 0.3],
        [-6, hh + 10, 14, 6, -0.15],
        [24, hh + 13, 11, 5, 0.4],
        [hw - 26, hh + 9, 13, 6, -0.32],
      ] as const
      for (const [dx, dy, dw, dh, rot] of debris) {
        ctx.save()
        ctx.translate(dx, dy)
        ctx.rotate(rot)
        ctx.fillStyle = '#e0f2fe'
        ctx.strokeStyle = INK
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.moveTo(-dw / 2, dh / 2)
        ctx.lineTo(0, -dh / 2)
        ctx.lineTo(dw / 2, dh / 2)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }
    } else if (prop.kind === 'painting') {
      ctx.globalAlpha = 0.78
      // Clou vide + trace plus claire sur le mur
      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      ctx.fillRect(-hw, -hh, w, h)
      ctx.fillStyle = INK
      ctx.beginPath()
      ctx.arc(0, -hh + 6, 3.5, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.globalAlpha = 0.78
      // Petit tas de gravats/débris de l'objet cassé
      ctx.fillStyle = '#475569'
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.ellipse(0, hh - 8, hw * 0.65, 9, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#94a3b8'
      ctx.fillRect(-16, hh - 16, 12, 8)
      ctx.strokeRect(-16, hh - 16, 12, 8)
      ctx.fillRect(4, hh - 14, 14, 7)
      ctx.strokeRect(4, hh - 14, 14, 7)
    }
    ctx.restore()
    return
  }

  // Ombre portée BD
  ctx.fillStyle = 'rgba(20, 16, 19, 0.32)'
  ctx.fillRect(-hw + 5, -hh + 6, w, h)

  switch (prop.kind) {
    case 'window': {
      // Décor extérieur visible derrière la vitre
      drawOutdoorScene(ctx, hw, hh)

      // Léger voile vitré + reflets diagonaux
      ctx.fillStyle = 'rgba(224, 242, 254, 0.22)'
      ctx.fillRect(-hw, -hh, w, h)

      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)'
      ctx.beginPath()
      ctx.moveTo(-hw + 12, -hh + 6)
      ctx.lineTo(-hw + 32, -hh + 6)
      ctx.lineTo(-hw + 6, hh - 6)
      ctx.lineTo(-hw + 6, hh - 26)
      ctx.closePath()
      ctx.fill()

      // Cadre & croisillons de fenêtre
      ctx.strokeStyle = INK
      ctx.lineWidth = 4
      ctx.strokeRect(-hw, -hh, w, h)
      ctx.beginPath()
      ctx.moveTo(0, -hh)
      ctx.lineTo(0, hh)
      ctx.moveTo(-hw, 0)
      ctx.lineTo(hw, 0)
      ctx.stroke()
      break
    }

    case 'painting': {
      // Cadre doré BD
      ctx.fillStyle = '#f59e0b'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3.5
      ctx.fillRect(-hw, -hh, w, h)
      ctx.strokeRect(-hw, -hh, w, h)

      // Toile intérieure (petit paysage abstrait)
      ctx.fillStyle = '#38bdf8'
      ctx.fillRect(-hw + 8, -hh + 8, w - 16, h - 16)
      ctx.fillStyle = '#22c55e'
      ctx.beginPath()
      ctx.moveTo(-hw + 8, hh - 8)
      ctx.lineTo(-8, -4)
      ctx.lineTo(hw - 8, hh - 8)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#fde047'
      ctx.beginPath()
      ctx.arc(hw * 0.32, -hh * 0.25, 8, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeRect(-hw + 8, -hh + 8, w - 16, h - 16)
      break
    }

    case 'chandelier': {
      // Chaîne plafond
      ctx.strokeStyle = INK
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.moveTo(0, -hh - 26)
      ctx.lineTo(0, -4)
      ctx.stroke()

      // Bras du lustre
      ctx.beginPath()
      ctx.moveTo(-hw + 10, 4)
      ctx.quadraticCurveTo(0, 14, hw - 10, 4)
      ctx.stroke()

      // Ampoules lumineuses
      for (const bx of [-hw + 12, 0, hw - 12]) {
        ctx.fillStyle = '#fef08a'
        ctx.beginPath()
        ctx.arc(bx, -4, 10, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      break
    }

    case 'bookshelf': {
      ctx.fillStyle = '#92400e'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3.5
      drawRoundedRect(ctx, -hw, -hh, w, h, 4)
      ctx.fill()
      ctx.stroke()

      // Étagères + rangées de livres colorés
      const shelfColors = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7']
      for (let row = 0; row < 3; row++) {
        const sy = -hh + 14 + row * (h / 3 - 4)
        ctx.fillStyle = '#78350f'
        ctx.fillRect(-hw + 6, sy + 24, w - 12, 6)
        ctx.strokeRect(-hw + 6, sy + 24, w - 12, 6)

        for (let b = 0; b < 5; b++) {
          const bx = -hw + 10 + b * ((w - 24) / 5)
          ctx.fillStyle = shelfColors[(row + b) % shelfColors.length]!
          ctx.fillRect(bx, sy + 2, 14, 22)
          ctx.strokeRect(bx, sy + 2, 14, 22)
        }
      }
      break
    }

    case 'tv-stand': {
      ctx.fillStyle = '#78350f'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3.5
      drawRoundedRect(ctx, -hw, -hh, w, h, 5)
      ctx.fill()
      ctx.stroke()

      // Tiroirs
      ctx.fillStyle = '#92400e'
      ctx.fillRect(-hw + 10, -hh + 10, hw - 16, h - 20)
      ctx.strokeRect(-hw + 10, -hh + 10, hw - 16, h - 20)
      ctx.fillRect(6, -hh + 10, hw - 16, h - 20)
      ctx.strokeRect(6, -hh + 10, hw - 16, h - 20)

      // Poignées
      ctx.fillStyle = '#fde047'
      ctx.fillRect(-18, -3, 8, 6)
      ctx.fillRect(12, -3, 8, 6)
      break
    }

    case 'tv': {
      // Pied TV
      ctx.fillStyle = '#334155'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      ctx.fillRect(-10, hh - 10, 20, 12)
      ctx.strokeRect(-10, hh - 10, 20, 12)

      // Écran TV
      ctx.fillStyle = '#0f172a'
      drawRoundedRect(ctx, -hw, -hh, w, h - 8, 6)
      ctx.fill()
      ctx.stroke()

      // Fausse bannière cookies façon web
      ctx.fillStyle = '#1e293b'
      ctx.fillRect(-hw + 6, -hh + 6, w - 12, h - 20)
      ctx.fillStyle = '#fde047'
      ctx.fillRect(-hw + 12, 0, w - 24, 18)
      ctx.fillStyle = INK
      ctx.font = '900 9px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('🍪 ACCEPTER COOKIES ?', 0, 9)

      ctx.fillStyle = '#38bdf8'
      ctx.font = '800 10px monospace'
      ctx.fillText('LIVE WEB TV', 0, -hh + 18)
      break
    }

    case 'pc': {
      // Pied moniteur
      ctx.fillStyle = '#475569'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      ctx.fillRect(-8, hh - 10, 16, 12)
      ctx.strokeRect(-8, hh - 10, 16, 12)

      // Écran PC Capgemini
      ctx.fillStyle = '#1e293b'
      drawRoundedRect(ctx, -hw, -hh, w, h - 8, 5)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = '#e0f2fe'
      ctx.fillRect(-hw + 5, -hh + 5, w - 10, h - 18)
      ctx.fillStyle = '#0284c7'
      ctx.fillRect(-hw + 5, -hh + 5, w - 10, 11)

      ctx.fillStyle = '#ffffff'
      ctx.font = '900 8px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('capgemini.dev', 0, -hh + 11)

      ctx.fillStyle = '#0f172a'
      ctx.font = '800 10px monospace'
      ctx.fillText('</CODE>', 0, 3)
      break
    }

    case 'router': {
      // Antennes Wi-Fi
      ctx.strokeStyle = INK
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.moveTo(-hw + 10, -hh + 6)
      ctx.lineTo(-hw + 4, -hh - 14)
      ctx.moveTo(hw - 10, -hh + 6)
      ctx.lineTo(hw - 4, -hh - 14)
      ctx.stroke()

      // Boîtier
      ctx.fillStyle = '#334155'
      drawRoundedRect(ctx, -hw, -hh + 4, w, h - 4, 5)
      ctx.fill()
      ctx.stroke()

      // LEDs clignotantes
      const blink = Math.sin(time * 9) > 0
      ctx.fillStyle = blink ? '#22c55e' : '#15803d'
      ctx.beginPath()
      ctx.arc(-12, 4, 3.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = blink ? '#38bdf8' : '#ef4444'
      ctx.beginPath()
      ctx.arc(0, 4, 3.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#22c55e'
      ctx.beginPath()
      ctx.arc(12, 4, 3.5, 0, Math.PI * 2)
      ctx.fill()
      break
    }

    case 'vase': {
      ctx.fillStyle = '#14b8a6'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(-8, -hh)
      ctx.lineTo(8, -hh)
      ctx.quadraticCurveTo(hw, -2, hw * 0.65, hh)
      ctx.lineTo(-hw * 0.65, hh)
      ctx.quadraticCurveTo(-hw, -2, -8, -hh)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      // Fleur BD
      ctx.fillStyle = '#f43f5e'
      ctx.beginPath()
      ctx.arc(0, -hh - 7, 7, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      break
    }

    case 'mug': {
      // Anse
      ctx.strokeStyle = INK
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.arc(hw - 2, 2, 7, -Math.PI / 2, Math.PI / 2)
      ctx.stroke()

      // Tasse
      ctx.fillStyle = '#f8fafc'
      drawRoundedRect(ctx, -hw, -hh + 4, w - 4, h - 4, 4)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = '#ef4444'
      ctx.font = '900 8px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('☕', -2, 5)
      break
    }

    case 'tnt-crate': {
      ctx.fillStyle = '#dc2626'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3.5
      drawRoundedRect(ctx, -hw, -hh, w, h, 4)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = '#fef08a'
      ctx.fillRect(-hw + 5, -11, w - 10, 22)
      ctx.strokeRect(-hw + 5, -11, w - 10, 22)

      ctx.fillStyle = '#dc2626'
      ctx.font = '900 14px "Arial Black", Impact, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('TNT', 0, 1)
      break
    }

    case 'power-strip': {
      ctx.fillStyle = '#e2e8f0'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      drawRoundedRect(ctx, -hw, -hh + 4, w, h - 6, 5)
      ctx.fill()
      ctx.stroke()

      // Prises + étincelle surcharge
      for (const px of [-16, 0, 16]) {
        ctx.fillStyle = '#1e293b'
        ctx.beginPath()
        ctx.arc(px, 2, 5, 0, Math.PI * 2)
        ctx.fill()
      }
      if (Math.sin(time * 24) > 0) {
        ctx.fillStyle = '#fde047'
        ctx.beginPath()
        ctx.arc(hw - 6, -hh + 4, 6, 0, Math.PI * 2)
        ctx.fill()
      }
      break
    }
  }

  // Fissures visibles si l'objet moyen est endommagé (1 coup reçu sur 2)
  if (prop.state === 'damaged') {
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.8
    ctx.beginPath()
    ctx.moveTo(-hw * 0.4, -hh + 4)
    ctx.lineTo(0, 0)
    ctx.lineTo(-hw * 0.2, hh - 4)
    ctx.moveTo(0, 0)
    ctx.lineTo(hw * 0.45, -hh * 0.2)
    ctx.stroke()
  }

  // Flash blanc à l'impact
  if (prop.flashTimer > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, prop.flashTimer * 6)})`
    ctx.fillRect(-hw, -hh, w, h)
  }

  ctx.restore()
}

export function drawThrownHalfBrick(ctx: CanvasRenderingContext2D, proj: ThrownHalfBrick): void {
  const u = Math.min(1, proj.t / proj.duration)
  const inv = 1 - u
  const x = proj.startX + (proj.targetX - proj.startX) * u
  // Arc parabolique en profondeur (plus tendu si lancer puissant)
  const arcPeak = 130 * (1 - proj.power * 0.65)
  const y = proj.startY + (proj.targetY - proj.startY) * u - Math.sin(u * Math.PI) * arcPeak
  const scale = 1.45 - u * 0.98

  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(proj.rotation)
  ctx.scale(scale, scale)

  // Halo feu si lancer puissant
  if (proj.power >= 0.75) {
    ctx.fillStyle = 'rgba(249, 115, 22, 0.45)'
    ctx.beginPath()
    ctx.arc(0, 0, 26, 0, Math.PI * 2)
    ctx.fill()
  }

  const w = 44
  const h = 24
  ctx.fillStyle = '#d9532f'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.fillRect(-w / 2, -h / 2, w, h)
  ctx.strokeRect(-w / 2, -h / 2, w, h)

  ctx.fillStyle = '#b53f20'
  ctx.fillRect(-w / 2 + 2, 1, w - 4, h / 2 - 3)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillRect(w / 2 - 6, -h / 2 + 2, 4, h - 4)

  ctx.restore()

  // Ombre au sol qui converge vers le point d'impact
  ctx.save()
  ctx.globalAlpha = 0.25 * inv + 0.08
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.ellipse(x, y + 36 * scale, 18 * scale, 6 * scale, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export function drawFpsForeground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  halfBricksLeft: number,
  aimX: number,
  aimY: number,
  chargeRatio: number,
  throwRecoil: number,
  parallaxX: number,
  parallaxY: number,
  flags?: BreakageFlags,
): void {
  const cssBroken = Boolean(flags?.cssBroken)
  const assetsBroken = Boolean(flags?.assetsBroken)

  // 1. Tas de demi-briques en bas à gauche qui diminue visuellement
  const maxVisual = Math.min(24, halfBricksLeft)
  ctx.save()
  for (let i = 0; i < maxVisual; i++) {
    const col = i % 5
    const row = Math.floor(i / 5)
    const bx = 46 + col * 36 + row * 4 - parallaxX * 0.25
    const by = height - 22 - row * 14 - parallaxY * 0.15

    ctx.fillStyle = cssBroken ? '#a1a1aa' : '#d9532f'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.4
    ctx.fillRect(bx, by, 32, 13)
    ctx.strokeRect(bx, by, 32, 13)
    if (!assetsBroken) {
      ctx.fillStyle = '#e2e8f0'
      ctx.fillRect(bx + 26, by + 2, 4, 9)
    }
  }

  // Compteur BD munitions en bas à gauche
  ctx.translate(20, height - 20)
  const label = flags?.fontsBroken ? `▓▒ x${halfBricksLeft}` : `🧱½ x${halfBricksLeft}`
  ctx.font = '900 18px "Arial Black", Impact, system-ui, sans-serif'
  const boxW = Math.max(104, ctx.measureText(label).width + 24)
  const boxH = 36

  ctx.fillStyle = INK
  ctx.fillRect(3, -boxH + 3, boxW, boxH)
  ctx.fillStyle = cssBroken ? '#e4e4e7' : halfBricksLeft <= 3 ? '#fca5a5' : '#fde047'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.fillRect(0, -boxH, boxW, boxH)
  ctx.strokeRect(0, -boxH, boxW, boxH)
  ctx.fillStyle = INK
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 12, -boxH / 2 + 1)
  ctx.restore()

  // 2. Main du joueur (bas droite) tenant la prochaine demi-brique
  if (halfBricksLeft <= 0) return

  const aimOffsetX = ((aimX - width / 2) / Math.max(1, width)) * 55
  const aimOffsetY = ((aimY - height / 2) / Math.max(1, height)) * 35
  const pullBackX = chargeRatio * 34
  const pullBackY = chargeRatio * 42
  const thrustY = throwRecoil * -58

  const handX = width * 0.78 + aimOffsetX + pullBackX
  const handY = height - 56 + aimOffsetY + pullBackY + thrustY

  ctx.save()
  ctx.translate(handX, handY)
  ctx.rotate(-0.18 + chargeRatio * 0.28)

  if (assetsBroken) {
    // Mode assets cassés : boîtes filaires avec croix rouge [IMG]
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    ctx.fillRect(-38, -28, 72, 38)
    ctx.strokeRect(-38, -28, 72, 38)
    ctx.strokeStyle = '#ef4444'
    ctx.beginPath()
    ctx.moveTo(-36, -26)
    ctx.lineTo(32, 8)
    ctx.moveTo(32, -26)
    ctx.lineTo(-36, 8)
    ctx.stroke()

    ctx.fillStyle = INK
    ctx.font = '900 10px monospace'
    ctx.textAlign = 'center'
    ctx.fillText('[IMG]', -2, -9)

    ctx.fillStyle = '#f4f4f5'
    ctx.strokeStyle = INK
    ctx.fillRect(-22, 0, 56, 36)
    ctx.strokeRect(-22, 0, 56, 36)
    ctx.restore()
    return
  }

  // Avant-bras / manche chantier bleu (ou monochrome si CSS cassé)
  ctx.fillStyle = cssBroken ? '#71717a' : '#0284c7'
  ctx.strokeStyle = INK
  ctx.lineWidth = 4
  ctx.fillRect(-18, 22, 54, 110)
  ctx.strokeRect(-18, 22, 54, 110)

  // Demi-brique tenue en main
  ctx.fillStyle = cssBroken ? '#a1a1aa' : '#d9532f'
  drawRoundedRect(ctx, -38, -28, 72, 38, 5)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = cssBroken ? '#71717a' : '#b53f20'
  ctx.fillRect(-35, -8, 66, 15)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillRect(22, -24, 8, 30)

  // Gant de chantier jaune BD par-dessus la brique
  ctx.fillStyle = cssBroken ? '#d4d4d8' : '#facc15'
  drawRoundedRect(ctx, -22, 0, 56, 36, 10)
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

export function drawComicReticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chargeRatio: number,
): void {
  ctx.save()
  ctx.translate(x, y)

  const baseR = 18 - chargeRatio * 4

  // Arc de charge autour du réticule
  if (chargeRatio > 0.04) {
    ctx.strokeStyle = chargeRatio >= 0.75 ? '#ef4444' : '#f97316'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(0, 0, baseR + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * chargeRatio)
    ctx.stroke()
  }

  ctx.strokeStyle = INK
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(0, 0, baseR, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = chargeRatio >= 0.75 ? '#ef4444' : '#fde047'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(0, 0, baseR, 0, Math.PI * 2)
  ctx.stroke()

  // Branches du viseur
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const) {
    ctx.strokeStyle = INK
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(dx * (baseR - 5), dy * (baseR - 5))
    ctx.lineTo(dx * (baseR + 7), dy * (baseR + 7))
    ctx.stroke()
  }

  ctx.fillStyle = '#ef4444'
  ctx.beginPath()
  ctx.arc(0, 0, 3, 0, Math.PI * 2)
  ctx.fill()

  if (chargeRatio >= 0.75) {
    ctx.font = '900 11px "Arial Black", Impact, sans-serif'
    ctx.textAlign = 'center'
    ctx.lineWidth = 3
    ctx.strokeStyle = INK
    ctx.strokeText('MAX!', 0, -baseR - 14)
    ctx.fillStyle = '#fde047'
    ctx.fillText('MAX!', 0, -baseR - 14)
  }

  ctx.restore()
}
