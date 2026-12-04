import type {
  Ball,
  Brick,
  FloatingText,
  FlyingBrick,
  Grenade,
  Paddle,
  Particle,
  PiledBrick,
  PowerUpCapsule,
  Rocket,
  Shockwave,
} from './types'

const INK = '#141013'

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

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
): void {
  let rot = (Math.PI / 2) * 3
  const step = Math.PI / spikes
  ctx.beginPath()
  ctx.moveTo(cx, cy - outerR)
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR)
    rot += step
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR)
    rot += step
  }
  ctx.closePath()
}

export function createHalftonePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (typeof document === 'undefined') return null
  const tile = document.createElement('canvas')
  tile.width = 16
  tile.height = 16
  const tctx = tile.getContext('2d')
  if (!tctx) return null

  tctx.fillStyle = 'rgba(20, 16, 19, 0.08)'
  tctx.beginPath()
  tctx.arc(4, 4, 1.45, 0, Math.PI * 2)
  tctx.arc(12, 12, 1.45, 0, Math.PI * 2)
  tctx.fill()

  return ctx.createPattern(tile, 'repeat')
}

export function drawArenaBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  halftone: CanvasPattern | null,
): void {
  // Fond BD chaleureux type papier/ciel d'atelier démolition
  const grad = ctx.createLinearGradient(0, 0, 0, height)
  grad.addColorStop(0, '#fdf2d6')
  grad.addColorStop(0.55, '#f7e0b5')
  grad.addColorStop(1, '#ebc992')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)

  // Trame de points halftone subtile
  if (halftone) {
    ctx.fillStyle = halftone
    ctx.fillRect(0, 0, width, height)
  }

  // Rayons d'action BD très légers en arrière-plan
  const rayLen = Math.hypot(width, height)
  ctx.save()
  ctx.translate(width * 0.5, height * 0.34)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'
  const rays = 14
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2
    const a1 = a0 + Math.PI / rays / 1.8
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(Math.cos(a0) * rayLen, Math.sin(a0) * rayLen)
    ctx.lineTo(Math.cos(a1) * rayLen, Math.sin(a1) * rayLen)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  // Ligne de sol décorative en arrière-plan
  ctx.fillStyle = 'rgba(130, 88, 52, 0.14)'
  ctx.fillRect(0, height - 26, width, 26)

  // Bordure épaisse style case de bande dessinée (indique les 4 murs rebondissants)
  ctx.strokeStyle = INK
  ctx.lineWidth = 8
  ctx.strokeRect(4, 4, width - 8, height - 8)

  // Bande jaune/noire discrète sur le bord bas pour montrer que la balle rebondit en bas
  ctx.save()
  ctx.strokeStyle = '#f59e0b'
  ctx.lineWidth = 3
  ctx.setLineDash([14, 10])
  ctx.beginPath()
  ctx.moveTo(12, height - 7)
  ctx.lineTo(width - 12, height - 7)
  ctx.stroke()
  ctx.restore()
}

export function drawBrickPile(
  ctx: CanvasRenderingContext2D,
  piledBricks: PiledBrick[],
  collectedCount: number,
  counterPulse: number,
  canvasHeight: number,
): void {
  ctx.save()
  // Le tas reste en arrière-plan (coin bas-gauche) pour ne jamais gêner la lecture de la balle/raquette
  ctx.globalAlpha = 0.78

  // Petite ombre de tas au sol
  if (piledBricks.length > 0) {
    ctx.fillStyle = 'rgba(20, 16, 19, 0.18)'
    ctx.beginPath()
    ctx.ellipse(115, canvasHeight - 12, 108, 12, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  for (const b of piledBricks) {
    ctx.save()
    ctx.translate(b.x, b.y)
    ctx.rotate(b.rotation)

    const w = b.width
    const h = b.height
    const hw = w / 2
    const hh = h / 2

    ctx.fillStyle = b.color
    ctx.strokeStyle = INK
    ctx.lineWidth = 2
    drawRoundedRect(ctx, -hw, -hh, w, h, 3)
    ctx.fill()
    ctx.stroke()

    // Face inférieure ombragée
    ctx.fillStyle = b.shadeColor
    ctx.fillRect(-hw + 2, 1, w - 4, hh - 2)

    // Reflet blanc supérieur
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
    ctx.fillRect(-hw + 3, -hh + 2, w - 6, 3)

    ctx.restore()
  }

  ctx.restore()

  // Compteur BD en bas à gauche (au-dessus du tas, toujours net)
  ctx.save()
  const scale = 1 + counterPulse * 0.16
  ctx.translate(20, canvasHeight - 22)
  ctx.scale(scale, scale)

  const label = `🧱 x${collectedCount}`
  ctx.font = '900 18px "Arial Black", Impact, system-ui, sans-serif'
  const textWidth = ctx.measureText(label).width
  const boxW = Math.max(88, textWidth + 24)
  const boxH = 34

  // Ombre portée dure BD
  ctx.fillStyle = INK
  drawRoundedRect(ctx, 3, -boxH + 3, boxW, boxH, 8)
  ctx.fill()

  // Cartouche jaune BD
  ctx.fillStyle = '#fde047'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  drawRoundedRect(ctx, 0, -boxH, boxW, boxH, 8)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = INK
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText(label, 11, -boxH / 2 + 1)
  ctx.restore()
}

export function drawBrick(
  ctx: CanvasRenderingContext2D,
  brick: Brick,
  shakeX: number,
  shakeY: number,
  time: number,
): void {
  if (!brick.alive) return

  const x = brick.x + shakeX
  const y = brick.y + shakeY
  const w = brick.width
  const h = brick.height

  ctx.save()

  // Ombre portée dure style comics
  ctx.fillStyle = 'rgba(20, 16, 19, 0.85)'
  drawRoundedRect(ctx, x + 4, y + 4, w, h, 5)
  ctx.fill()

  // Corps de la brique
  ctx.fillStyle = brick.color
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  drawRoundedRect(ctx, x, y, w, h, 5)
  ctx.fill()

  // Moitié basse légèrement ombragée pour le volume
  ctx.fillStyle = brick.shadeColor
  ctx.beginPath()
  ctx.rect(x + 2, y + h * 0.62, w - 4, h * 0.34)
  ctx.fill()

  // Reflet blanc net sur le bord supérieur
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
  drawRoundedRect(ctx, x + 4, y + 3, w - 8, 5, 2)
  ctx.fill()

  // Détails par type de brique
  if (brick.kind === 'reinforced') {
    // Bordure métallique/pierre intérieure
    ctx.strokeStyle = 'rgba(255, 245, 230, 0.55)'
    ctx.lineWidth = 2
    ctx.strokeRect(x + 5, y + 5, w - 10, h - 10)

    // Rivets aux coins
    ctx.fillStyle = INK
    const rivets: Array<readonly [number, number]> = [
      [x + 7, y + 7],
      [x + w - 7, y + 7],
      [x + 7, y + h - 7],
      [x + w - 7, y + h - 7],
    ]
    for (const [rx, ry] of rivets) {
      ctx.beginPath()
      ctx.arc(rx, ry, 1.8, 0, Math.PI * 2)
      ctx.fill()
    }

    // Fissures BD au 1er coup
    if (brick.hp < brick.maxHp) {
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.6
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(x + w * 0.25, y + 2)
      ctx.lineTo(x + w * 0.36, y + h * 0.45)
      ctx.lineTo(x + w * 0.29, y + h * 0.72)
      ctx.lineTo(x + w * 0.44, y + h - 2)
      ctx.moveTo(x + w * 0.36, y + h * 0.45)
      ctx.lineTo(x + w * 0.58, y + h * 0.35)
      ctx.lineTo(x + w * 0.74, y + h * 0.62)
      ctx.stroke()

      // Petit contour blanc de fissure pour la lisibilité
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x + w * 0.27, y + 3)
      ctx.lineTo(x + w * 0.38, y + h * 0.45)
      ctx.stroke()
    }
  } else if (brick.kind === 'tnt') {
    // Bande centrale jaune/blanche style caisse TNT cartoon
    ctx.fillStyle = '#fef08a'
    ctx.fillRect(x + 6, y + 5, w - 12, h - 10)
    ctx.strokeStyle = INK
    ctx.lineWidth = 2
    ctx.strokeRect(x + 6, y + 5, w - 12, h - 10)

    ctx.fillStyle = '#dc2626'
    ctx.font = '900 14px "Arial Black", Impact, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('TNT', x + w / 2, y + h / 2 + 1)
  } else if (brick.kind === 'bonus') {
    // Liseré doré pulsant
    const pulse = 0.5 + 0.5 * Math.sin(time * 6 + brick.id)
    ctx.strokeStyle = pulse > 0.5 ? '#fef08a' : '#facc15'
    ctx.lineWidth = 3
    drawRoundedRect(ctx, x + 3, y + 3, w - 6, h - 6, 3)
    ctx.stroke()

    // Étoile BD au centre
    ctx.fillStyle = '#fef08a'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2
    drawStar(ctx, x + w / 2, y + h / 2, 5, 9, 4.2)
    ctx.fill()
    ctx.stroke()
  }

  // Contour noir épais final
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  drawRoundedRect(ctx, x, y, w, h, 5)
  ctx.stroke()

  // Flash blanc sur impact
  if (brick.flashTimer > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, brick.flashTimer * 7)})`
    drawRoundedRect(ctx, x, y, w, h, 5)
    ctx.fill()
  }

  ctx.restore()
}

export function drawPaddle(
  ctx: CanvasRenderingContext2D,
  paddle: Paddle,
  wideTimer: number,
): void {
  const squashY = paddle.hitSquash * 4
  const x = paddle.x - paddle.width / 2
  const y = paddle.y + squashY
  const w = paddle.width
  const h = Math.max(10, paddle.height - squashY * 0.5)

  ctx.save()

  // Halo doré si Raquette XXL active
  if (wideTimer > 0) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)'
    ctx.lineWidth = 6
    drawRoundedRect(ctx, x - 3, y - 3, w + 6, h + 6, 12)
    ctx.stroke()
  }

  // Ombre portée dure
  ctx.fillStyle = INK
  drawRoundedRect(ctx, x + 4, y + 5, w, h, 10)
  ctx.fill()

  // Corps principal
  ctx.fillStyle = wideTimer > 0 ? '#eab308' : '#0284c7'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3.5
  drawRoundedRect(ctx, x, y, w, h, 10)
  ctx.fill()

  // Poignées latérales orange/rouge style BD
  ctx.fillStyle = '#ef4444'
  drawRoundedRect(ctx, x + 2, y + 2, 16, h - 4, 7)
  ctx.fill()
  drawRoundedRect(ctx, x + w - 18, y + 2, 16, h - 4, 7)
  ctx.fill()

  // Reflet blanc supérieur
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
  drawRoundedRect(ctx, x + 22, y + 3, w - 44, 4, 2)
  ctx.fill()

  // Contour noir épais
  ctx.strokeStyle = INK
  ctx.lineWidth = 3.5
  drawRoundedRect(ctx, x, y, w, h, 10)
  ctx.stroke()

  ctx.restore()
}

export function drawBall(ctx: CanvasRenderingContext2D, ball: Ball): void {
  ctx.save()

  // Traînée BD
  for (let i = 0; i < ball.trail.length; i++) {
    const pt = ball.trail[i]
    if (!pt) continue
    const ratio = (i + 1) / (ball.trail.length + 1)
    ctx.fillStyle = `rgba(56, 189, 248, ${ratio * 0.35})`
    ctx.beginPath()
    ctx.arc(pt.x, pt.y, ball.radius * ratio * 0.85, 0, Math.PI * 2)
    ctx.fill()
  }

  // Ombre portée
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.arc(ball.x + 3, ball.y + 3, ball.radius, 0, Math.PI * 2)
  ctx.fill()

  // Boulet de démolition BD
  const grad = ctx.createRadialGradient(
    ball.x - ball.radius * 0.35,
    ball.y - ball.radius * 0.35,
    2,
    ball.x,
    ball.y,
    ball.radius,
  )
  grad.addColorStop(0, '#f8fafc')
  grad.addColorStop(0.55, '#94a3b8')
  grad.addColorStop(1, '#334155')

  ctx.fillStyle = grad
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Reflet net
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(ball.x - ball.radius * 0.32, ball.y - ball.radius * 0.32, ball.radius * 0.28, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

export function drawPowerUpCapsule(
  ctx: CanvasRenderingContext2D,
  cap: PowerUpCapsule,
  time: number,
): void {
  const wobbleX = Math.sin(time * 5 + cap.wobblePhase) * 3
  const cx = cap.x + wobbleX
  const cy = cap.y
  const w = cap.width
  const h = cap.height
  const x = cx - w / 2
  const y = cy - h / 2

  let bg = '#65a30d'
  let label = '💣 GRENADES'
  if (cap.type === 'rocket') {
    bg = '#ef4444'
    label = '🚀 ROQUETTE'
  } else if (cap.type === 'wide-paddle') {
    bg = '#2563eb'
    label = '↔️ XXL'
  }

  ctx.save()

  // Ombre
  ctx.fillStyle = INK
  drawRoundedRect(ctx, x + 3, y + 3, w, h, h / 2)
  ctx.fill()

  // Capsule
  ctx.fillStyle = bg
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  drawRoundedRect(ctx, x, y, w, h, h / 2)
  ctx.fill()
  ctx.stroke()

  // Reflet
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'
  drawRoundedRect(ctx, x + 8, y + 3, w - 16, 4, 2)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 11px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, cx, cy + 1)

  ctx.restore()
}

export function drawGrenade(ctx: CanvasRenderingContext2D, g: Grenade, time: number): void {
  ctx.save()
  ctx.translate(g.x, g.y)
  ctx.rotate(g.rotation)

  const r = g.radius

  // Corps vert olive
  ctx.fillStyle = '#4d7c0f'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.arc(0, 2, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Quadrillage simplifié façon grenade cartoon
  ctx.strokeStyle = 'rgba(20, 16, 19, 0.45)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(-r + 3, 2)
  ctx.lineTo(r - 3, 2)
  ctx.moveTo(0, -r + 5)
  ctx.lineTo(0, r - 1)
  ctx.stroke()

  // Tête acier & goupille
  ctx.fillStyle = '#94a3b8'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2
  ctx.fillRect(-5, -r - 4, 10, 6)
  ctx.strokeRect(-5, -r - 4, 10, 6)

  // Étincelle
  const spark = 3 + Math.sin(time * 28 + g.id) * 2
  ctx.fillStyle = '#fde047'
  ctx.beginPath()
  ctx.arc(5, -r - 5, spark, 0, Math.PI * 2)
  ctx.fill()

  // Reflet blanc
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.beginPath()
  ctx.arc(-r * 0.35, -1, 2.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

export function drawRocket(ctx: CanvasRenderingContext2D, r: Rocket, time: number): void {
  ctx.save()
  ctx.translate(r.x, r.y)

  const w = r.width
  const h = r.height
  const hw = w / 2
  const hh = h / 2

  // Flamme arrière animée
  const flameLen = 18 + Math.sin(time * 40) * 6
  ctx.fillStyle = '#f97316'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(-hw * 0.55, hh - 2)
  ctx.lineTo(0, hh + flameLen)
  ctx.lineTo(hw * 0.55, hh - 2)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#fef08a'
  ctx.beginPath()
  ctx.moveTo(-hw * 0.28, hh - 2)
  ctx.lineTo(0, hh + flameLen * 0.58)
  ctx.lineTo(hw * 0.28, hh - 2)
  ctx.closePath()
  ctx.fill()

  // Ailerons latéraux rouges
  ctx.fillStyle = '#dc2626'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.moveTo(-hw, hh - 6)
  ctx.lineTo(-hw - 8, hh + 5)
  ctx.lineTo(-hw + 3, hh - 16)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(hw, hh - 6)
  ctx.lineTo(hw + 8, hh + 5)
  ctx.lineTo(hw - 3, hh - 16)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Corps blanc de la roquette
  ctx.fillStyle = '#f8fafc'
  drawRoundedRect(ctx, -hw, -hh + 10, w, h - 10, 6)
  ctx.fill()
  ctx.stroke()

  // Ogive rouge pointue
  ctx.fillStyle = '#dc2626'
  ctx.beginPath()
  ctx.moveTo(-hw, -hh + 14)
  ctx.quadraticCurveTo(-hw, -hh - 4, 0, -hh - 10)
  ctx.quadraticCurveTo(hw, -hh - 4, hw, -hh + 14)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Hublot bleu cartoon
  ctx.fillStyle = '#38bdf8'
  ctx.beginPath()
  ctx.arc(0, 2, 5.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

export function drawFlyingBrick(ctx: CanvasRenderingContext2D, fb: FlyingBrick): void {
  const u = Math.min(1, fb.t / fb.duration)
  const inv = 1 - u
  const x = inv * inv * fb.startX + 2 * inv * u * fb.ctrlX + u * u * fb.targetX
  const y = inv * inv * fb.startY + 2 * inv * u * fb.ctrlY + u * u * fb.targetY
  const scale = 1 - u * 0.45

  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(fb.rotation)
  ctx.scale(scale, scale)

  const hw = fb.width / 2
  const hh = fb.height / 2

  ctx.fillStyle = fb.color
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.5
  drawRoundedRect(ctx, -hw, -hh, fb.width, fb.height, 4)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = fb.shadeColor
  ctx.fillRect(-hw + 2, 1, fb.width - 4, hh - 2)

  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
  ctx.fillRect(-hw + 3, -hh + 2, fb.width - 6, 3.5)

  ctx.restore()
}

export function drawShockwaves(ctx: CanvasRenderingContext2D, waves: Shockwave[]): void {
  for (const w of waves) {
    const alpha = Math.max(0, w.life / w.maxLife)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = w.color
    ctx.lineWidth = 5 * alpha + 1
    ctx.beginPath()
    ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = INK
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(w.x, w.y, w.radius + 3, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = p.color
    ctx.strokeStyle = p.strokeColor
    ctx.lineWidth = 1.6

    if (p.shape === 'shard') {
      ctx.translate(p.x, p.y)
      ctx.rotate(p.life * 8)
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.75)
      ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.75)
    } else {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
      ctx.fill()
      if (p.shape === 'circle') {
        ctx.stroke()
      }
    }
    ctx.restore()
  }
}

export function drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
  for (const ft of texts) {
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(ft.x, ft.y)
    ctx.rotate(ft.angle)
    ctx.scale(ft.scale, ft.scale)

    ctx.font = '900 22px "Arial Black", Impact, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    ctx.lineJoin = 'round'
    ctx.strokeStyle = INK
    ctx.lineWidth = 6
    ctx.strokeText(ft.text, 0, 0)

    ctx.fillStyle = ft.color
    ctx.fillText(ft.text, 0, 0)
    ctx.restore()
  }
}
