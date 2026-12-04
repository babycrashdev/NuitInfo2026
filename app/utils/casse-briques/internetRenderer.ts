import type { BreakageFlags, InternetNode, VoidBrick } from './types'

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

export function drawInternetPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
): void {
  const pulse = 1 + Math.sin(time * 6) * 0.06
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(pulse, pulse)

  // Halo néon bleu clignotant
  ctx.fillStyle = 'rgba(56, 189, 248, 0.28)'
  ctx.beginPath()
  ctx.ellipse(0, 0, 178, 86, 0, 0, Math.PI * 2)
  ctx.fill()

  // Ombre portée BD
  ctx.fillStyle = INK
  drawRoundedRect(ctx, -154, -50, 314, 106, 18)
  ctx.fill()

  // Cartouche lien cliquable
  const grad = ctx.createLinearGradient(-158, -54, 158, 54)
  grad.addColorStop(0, '#0284c7')
  grad.addColorStop(1, '#2563eb')
  ctx.fillStyle = grad
  ctx.strokeStyle = INK
  ctx.lineWidth = 4.5
  drawRoundedRect(ctx, -158, -54, 316, 108, 18)
  ctx.fill()
  ctx.stroke()

  // Liseré jaune interne
  ctx.strokeStyle = '#fde047'
  ctx.lineWidth = 3
  drawRoundedRect(ctx, -150, -46, 300, 92, 13)
  ctx.stroke()

  // Texte lien hypertexte
  ctx.fillStyle = '#fde047'
  ctx.font = '900 13px monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('https://internet.local', 0, -24)

  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = INK
  ctx.lineWidth = 4
  ctx.font = '900 20px "Arial Black", Impact, sans-serif'
  ctx.strokeText('🌐 CASSER INTERNET !', 0, 6)
  ctx.fillText('🌐 CASSER INTERNET !', 0, 6)

  ctx.fillStyle = '#bae6fd'
  ctx.font = '800 12px system-ui, sans-serif'
  ctx.fillText('TIREZ OU CLIQUEZ POUR ENTRER →', 0, 31)

  ctx.restore()
}

export function drawInternetDesktop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  flags: BreakageFlags,
  parallaxX: number,
  parallaxY: number,
  time: number,
): void {
  // Fond OS ou vide si DOM cassé
  if (flags.domBroken) {
    ctx.fillStyle = '#09090b'
    ctx.fillRect(0, 0, width, height)

    // Quelques lignes wireframe fissurées restantes
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.16)'
    ctx.lineWidth = 1.5
    ctx.setLineDash([8, 12])
    ctx.strokeRect(
      width * 0.1 + parallaxX * 0.4,
      height * 0.1 + parallaxY * 0.4,
      width * 0.8,
      height * 0.72,
    )
    ctx.setLineDash([])
    return
  }

  // Wallpaper OS
  if (flags.cssBroken) {
    ctx.fillStyle = '#d4d4d8'
  } else {
    const bg = ctx.createLinearGradient(0, 0, width, height)
    bg.addColorStop(0, '#0ea5e9')
    bg.addColorStop(0.55, '#6366f1')
    bg.addColorStop(1, '#312e81')
    ctx.fillStyle = bg
  }
  ctx.fillRect(0, 0, width, height)

  // Grille rétro discrète
  ctx.strokeStyle = flags.cssBroken ? 'rgba(20,16,19,0.08)' : 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1
  for (let gx = 0; gx < width; gx += 48) {
    ctx.beginPath()
    ctx.moveTo(gx, 0)
    ctx.lineTo(gx, height)
    ctx.stroke()
  }
  for (let gy = 0; gy < height; gy += 48) {
    ctx.beginPath()
    ctx.moveTo(0, gy)
    ctx.lineTo(width, gy)
    ctx.stroke()
  }

  // Fenêtre navigateur centrale en légère parallaxe
  const winW = Math.min(980, width * 0.84)
  const winH = height * 0.74
  const winX = (width - winW) / 2 + parallaxX * 0.45
  const winY = height * 0.08 + parallaxY * 0.45

  ctx.save()
  // Ombre fenêtre
  ctx.fillStyle = INK
  drawRoundedRect(ctx, winX + 8, winY + 8, winW, winH, 12)
  ctx.fill()

  // Corps fenêtre
  ctx.fillStyle = flags.cssBroken ? '#ffffff' : '#f8fafc'
  ctx.strokeStyle = INK
  ctx.lineWidth = 4
  drawRoundedRect(ctx, winX, winY, winW, winH, 12)
  ctx.fill()
  ctx.stroke()

  // Barre d'adresse navigateur
  ctx.fillStyle = flags.cssBroken ? '#e4e4e7' : '#e2e8f0'
  ctx.fillRect(winX + 4, winY + 4, winW - 8, 44)
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(winX, winY + 48)
  ctx.lineTo(winX + winW, winY + 48)
  ctx.stroke()

  // Boutons fenêtre
  const dotColors = flags.cssBroken ? ['#71717a', '#a1a1aa', '#d4d4d8'] : ['#ef4444', '#facc15', '#22c55e']
  dotColors.forEach((col, i) => {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(winX + 24 + i * 20, winY + 26, 6.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  })

  // Champ URL
  ctx.fillStyle = '#ffffff'
  drawRoundedRect(ctx, winX + 88, winY + 13, winW - 110, 26, 8)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = INK
  ctx.font = '800 13px monospace'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  const urlText = flags.fontsBroken
    ? '█▓▒░://████████.░░░/root'
    : 'https://internet.local/system-core'
  ctx.fillText(urlText, winX + 100, winY + 26)

  // Barre des tâches en bas de l'OS
  const barY = height - 42
  ctx.fillStyle = flags.cssBroken ? '#52525b' : '#1e293b'
  ctx.fillRect(0, barY, width, 42)
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, barY)
  ctx.lineTo(width, barY)
  ctx.stroke()

  ctx.fillStyle = flags.cssBroken ? '#d4d4d8' : '#38bdf8'
  ctx.fillRect(14, barY + 7, 94, 28)
  ctx.strokeRect(14, barY + 7, 94, 28)
  ctx.fillStyle = INK
  ctx.font = '900 12px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(flags.fontsBroken ? '▓▒░' : 'WEB OS', 61, barY + 21)

  // Petit indicateur glitch si CSS/assets/fonts déjà endommagés
  if (flags.cssBroken || flags.assetsBroken || flags.fontsBroken) {
    const blink = Math.sin(time * 16) > 0
    ctx.fillStyle = blink ? '#ef4444' : '#fde047'
    ctx.textAlign = 'right'
    ctx.font = '900 12px monospace'
    ctx.fillText(
      flags.fontsBroken ? 'ERR_▓▒░_CORRUPT' : '⚠ INTEGRITÉ SYSTÈME CRITIQUE',
      width - 18,
      barY + 21,
    )
  }

  ctx.restore()
}

export function drawInternetNode(
  ctx: CanvasRenderingContext2D,
  node: InternetNode,
  width: number,
  height: number,
  flags: BreakageFlags,
  parallaxX: number,
  parallaxY: number,
  time: number,
): void {
  if (node.state === 'destroyed') return

  const cx = node.nx * width + parallaxX * 0.55 + node.driftX
  const cy = node.ny * height + parallaxY * 0.55 + node.driftY
  const w = node.width
  const h = node.height
  const hw = w / 2
  const hh = h / 2

  ctx.save()
  ctx.translate(cx, cy)
  const wobble = flags.physicsBroken ? Math.sin(time * 4 + node.id) * 0.14 : 0
  ctx.rotate(node.rot + wobble)

  // Ombre portée BD (disparaît si CSS cassé)
  if (!flags.cssBroken) {
    ctx.fillStyle = INK
    drawRoundedRect(ctx, -hw + 5, -hh + 5, w, h, 10)
    ctx.fill()
  }

  const palette: Record<InternetNode['kind'], { bg: string; icon: string }> = {
    css: { bg: '#ec4899', icon: '🎨' },
    assets: { bg: '#f59e0b', icon: '🖼️' },
    fonts: { bg: '#8b5cf6', icon: '🔤' },
    audio: { bg: '#10b981', icon: '🔊' },
    physics: { bg: '#3b82f6', icon: '⚛️' },
    dom: { bg: '#f97316', icon: '🧱' },
    kernel: { bg: '#ef4444', icon: '💀' },
  }

  const info = palette[node.kind]
  ctx.fillStyle = flags.cssBroken ? '#e4e4e7' : info.bg
  ctx.strokeStyle = INK
  ctx.lineWidth = flags.cssBroken ? 2 : 3.5
  if (flags.cssBroken) {
    ctx.fillRect(-hw, -hh, w, h)
    ctx.strokeRect(-hw, -hh, w, h)
  } else {
    drawRoundedRect(ctx, -hw, -hh, w, h, 10)
    ctx.fill()
    ctx.stroke()
  }

  // Icône ou placeholder cassé si assetsBroken
  if (flags.assetsBroken) {
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2
    ctx.fillRect(-16, -hh + 10, 32, 26)
    ctx.strokeRect(-16, -hh + 10, 32, 26)
    ctx.strokeStyle = '#ef4444'
    ctx.beginPath()
    ctx.moveTo(-14, -hh + 12)
    ctx.lineTo(14, -hh + 34)
    ctx.moveTo(14, -hh + 12)
    ctx.lineTo(-14, -hh + 34)
    ctx.stroke()
  } else {
    ctx.font = '26px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(info.icon, 0, -10)
  }

  // Nom du fichier/dossier (brouillé si fontsBroken)
  ctx.fillStyle = flags.cssBroken ? INK : '#ffffff'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.font = '900 13px monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const text = flags.fontsBroken ? node.glitchLabel : node.label
  if (!flags.cssBroken) {
    ctx.strokeText(text, 0, hh - 18)
  }
  ctx.fillText(text, 0, hh - 18)

  if (node.flashTimer > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)'
    ctx.fillRect(-hw, -hh, w, h)
  }

  ctx.restore()
}

export function drawVoidScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  voidBricks: VoidBrick[],
  halfBricksLeft: number,
  aimX: number,
  aimY: number,
  chargeRatio: number,
  throwRecoil: number,
  caption: string,
): void {
  // Écran noir total
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, width, height)

  // Briques lancées qui rétrécissent à l'infini dans le vide noir
  for (const vb of voidBricks) {
    const u = Math.min(1, vb.t / vb.duration)
    const x = vb.startX + (vb.targetX - vb.startX) * u
    const y = vb.startY + (vb.targetY - vb.startY) * u - Math.sin(u * Math.PI) * 90
    const scale = Math.max(0.02, (1 - u) * 1.25)
    const alpha = Math.max(0, 1 - u * 0.95)

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y)
    ctx.rotate(vb.rotation)
    ctx.scale(scale, scale)

    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2.5
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.fillRect(-22, -12, 44, 24)
    ctx.strokeRect(-22, -12, 44, 24)
    ctx.restore()
  }

  // Légende minimaliste blanche au centre haut
  if (caption) {
    ctx.save()
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
    ctx.font = '700 18px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(caption, width / 2, height * 0.24)
    ctx.restore()
  }

  // Compteur minimaliste en bas à gauche (filaire blanc)
  ctx.save()
  ctx.translate(20, height - 20)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)'
  ctx.lineWidth = 2
  ctx.strokeRect(0, -34, 108, 34)
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 16px monospace'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(`🧱½ x${halfBricksLeft}`, 12, -17)
  ctx.restore()

  // Main filaire blanche + demi-brique en bas à droite
  if (halfBricksLeft > 0) {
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

    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2.5
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
    ctx.fillRect(-18, 22, 54, 110)
    ctx.strokeRect(-18, 22, 54, 110)

    ctx.fillRect(-38, -28, 72, 38)
    ctx.strokeRect(-38, -28, 72, 38)

    ctx.fillRect(-22, 0, 56, 36)
    ctx.strokeRect(-22, 0, 56, 36)
    ctx.restore()
  }

  // Réticule blanc minimaliste dans le vide
  ctx.save()
  ctx.translate(aimX, aimY)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, 14, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-20, 0)
  ctx.lineTo(-8, 0)
  ctx.moveTo(8, 0)
  ctx.lineTo(20, 0)
  ctx.moveTo(0, -20)
  ctx.lineTo(0, -8)
  ctx.moveTo(0, 8)
  ctx.lineTo(0, 20)
  ctx.stroke()
  ctx.restore()
}
