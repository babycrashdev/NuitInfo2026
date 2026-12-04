<script setup lang="ts">
import { BreakoutAudio } from '~/utils/casse-briques/audio'
import {
  createHalftonePattern,
  drawArenaBackground,
  drawFloatingTexts,
  drawParticles,
  drawShockwaves,
} from '~/utils/casse-briques/renderer'
import type {
  CollectedBrick,
  FloatingText,
  HalfBrickPiece,
  Particle,
  Phase2CompletePayload,
  Shockwave,
  SliceTarget,
  SliceTrailPoint,
} from '~/utils/casse-briques/types'

const props = defineProps<{
  totalBricks: number
  bricksList?: CollectedBrick[]
  muted?: boolean
}>()

const emit = defineEmits<{
  complete: [payload: Phase2CompletePayload]
  toggleMute: []
}>()

const INK = '#141013'
const LOGICAL_H = 720
const GRAVITY = 700
const MIN_GUARANTEED_HALF_BRICKS = 10

type SlicePhase = 'playing' | 'celebration'

const stageRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const slicePhase = ref<SlicePhase>('playing')
const localMuted = ref(false)
const isMuted = computed(() => (props.muted !== undefined ? props.muted : localMuted.value))

const remainingToLaunch = ref(0)
const halfBricksCount = ref(0)
const elapsedSec = ref(0)
const finalHalfBricks = ref(0)

const audio = new BreakoutAudio()

watch(
  isMuted,
  (val) => {
    audio.setMuted(val)
  },
  { immediate: true },
)

let logicalW = 1280
let resizeObserver: ResizeObserver | null = null
let halftonePattern: CanvasPattern | null = null
let rafId: number | null = null
let lastTimestamp = 0
let simTime = 0
let startTimeMs = 0

let launchQueue: CollectedBrick[] = []
let targets: SliceTarget[] = []
let halfPieces: HalfBrickPiece[] = []
let settledHalfCount = 0
let trail: SliceTrailPoint[] = []
let particles: Particle[] = []
let shockwaves: Shockwave[] = []
let floatingTexts: FloatingText[] = []

let waveTimer = 0.4
let waveNumber = 0
let hitStopTimer = 0
let shakeTime = 0
let shakeMagnitude = 0
let celebrationTimer = 0
let hasEmittedComplete = false
let nextId = 1

let pointerX = 640
let pointerY = 360
let prevPointerX = 640
let prevPointerY = 360
let pointerActive = false
let isSlashing = false
let slashWhooshCooldown = 0

// Fenêtre de combo (3+ briques tranchées en un seul geste rapide)
let comboCount = 0
let comboWindowTimer = 0
let maxCombo = 0
let slicedTotal = 0
let missedTotal = 0
let bombsHit = 0

const DEFAULT_COLORS = [
  { color: '#d9532f', shade: '#b53f20' },
  { color: '#e06436', shade: '#bc4921' },
  { color: '#c84b2c', shade: '#9e351c' },
  { color: '#9a3412', shade: '#7c2d12' },
]

function buildLaunchQueue(): void {
  const source = props.bricksList ?? []
  const count = Math.max(10, props.totalBricks || source.length || 30)
  const queue: CollectedBrick[] = []

  for (let i = 0; i < count; i++) {
    const src = source[i]
    if (src) {
      queue.push({ ...src })
    } else {
      const tone = DEFAULT_COLORS[i % DEFAULT_COLORS.length]!
      queue.push({
        id: i + 1,
        kind: 'standard',
        color: tone.color,
        shadeColor: tone.shade,
      })
    }
  }
  launchQueue = queue
  remainingToLaunch.value = launchQueue.length
}

function resetPhase(): void {
  nextId = 1
  buildLaunchQueue()
  targets = []
  halfPieces = []
  settledHalfCount = 0
  trail = []
  particles = []
  shockwaves = []
  floatingTexts = []

  waveTimer = 0.35
  waveNumber = 0
  hitStopTimer = 0
  shakeTime = 0
  shakeMagnitude = 0
  celebrationTimer = 0
  hasEmittedComplete = false

  comboCount = 0
  comboWindowTimer = 0
  maxCombo = 0
  slicedTotal = 0
  missedTotal = 0
  bombsHit = 0

  halfBricksCount.value = 0
  finalHalfBricks.value = 0
  elapsedSec.value = 0
  startTimeMs = performance.now()
  slicePhase.value = 'playing'
}

function syncStageDimensions(): void {
  const stage = stageRef.value
  if (!stage) return
  const rect = stage.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
  const nextW = Math.max(460, Math.round(LOGICAL_H * (rect.width / Math.max(1, rect.height))))
  if (nextW !== logicalW) {
    logicalW = nextW
  }
}

function addFloatingText(text: string, x: number, y: number, color = '#fde047', scale = 1): void {
  floatingTexts.push({
    text,
    x: Math.max(80, Math.min(logicalW - 80, x)),
    y: Math.max(60, Math.min(LOGICAL_H - 70, y)),
    vy: -54,
    life: 0.78,
    maxLife: 0.78,
    color,
    scale,
    angle: (Math.random() - 0.5) * 0.25,
  })
}

function spawnParticles(x: number, y: number, color: string, count: number, burst = 220): void {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2
    const spd = 60 + Math.random() * burst
    particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 50,
      size: 4 + Math.random() * 6,
      color: i % 3 === 0 ? '#fef3c7' : color,
      strokeColor: INK,
      life: 0.32 + Math.random() * 0.35,
      maxLife: 0.67,
      gravity: 480,
      shape: i % 2 === 0 ? 'shard' : 'circle',
    })
  }
}

function spawnWave(): void {
  if (launchQueue.length === 0) return
  waveNumber += 1

  const desiredBatch = Math.min(launchQueue.length, 3 + Math.floor(Math.random() * 4)) // 3 à 6 briques
  const spawnOriginX = Math.min(200, logicalW * 0.16)
  const spawnOriginY = LOGICAL_H - 42

  for (let i = 0; i < desiredBatch; i++) {
    const brick = launchQueue.shift()
    if (!brick) break

    // Trajectoire parabolique depuis le tas en bas à gauche vers la zone centrale/droite
    const targetPeakX = logicalW * (0.28 + Math.random() * 0.56)
    const peakHeight = LOGICAL_H * (0.56 + Math.random() * 0.24)
    const vy = -Math.sqrt(2 * GRAVITY * peakHeight)
    const flightToPeak = Math.abs(vy) / GRAVITY
    const vx = (targetPeakX - spawnOriginX) / Math.max(0.55, flightToPeak * 1.15)

    targets.push({
      id: nextId++,
      kind: 'brick',
      x: spawnOriginX + (Math.random() - 0.5) * 32,
      y: spawnOriginY + i * 10,
      vx,
      vy: vy - i * 16,
      width: 82,
      height: 30,
      radius: 42,
      rotation: (Math.random() - 0.5) * 0.4,
      vRot: (Math.random() - 0.5) * 5.2,
      color: brick.color,
      shadeColor: brick.shadeColor,
      sliced: false,
      missed: false,
    })
  }

  remainingToLaunch.value = launchQueue.length

  // Bombe piège ponctuelle (~45 % des vagues à partir de la vague 2)
  if (waveNumber >= 2 && Math.random() < 0.45) {
    const bombPeakX = logicalW * (0.34 + Math.random() * 0.45)
    const bombPeakH = LOGICAL_H * (0.54 + Math.random() * 0.22)
    const bVy = -Math.sqrt(2 * GRAVITY * bombPeakH)
    const bFlight = Math.abs(bVy) / GRAVITY
    const bVx = (bombPeakX - spawnOriginX) / Math.max(0.55, bFlight * 1.1)

    targets.push({
      id: nextId++,
      kind: 'bomb',
      x: spawnOriginX + 20,
      y: spawnOriginY,
      vx: bVx,
      vy: bVy,
      width: 50,
      height: 50,
      radius: 28,
      rotation: 0,
      vRot: (Math.random() > 0.5 ? 1 : -1) * 4,
      color: '#1e293b',
      shadeColor: '#0f172a',
      sliced: false,
      missed: false,
    })
  }
}

function segmentIntersectsCircle(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  r: number,
): boolean {
  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy
  if (lenSq < 0.0001) {
    return Math.hypot(cx - x1, cy - y1) <= r
  }
  const t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / lenSq))
  const projX = x1 + t * dx
  const projY = y1 + t * dy
  return Math.hypot(cx - projX, cy - projY) <= r
}

function handleBrickSliced(target: SliceTarget): void {
  target.sliced = true
  slicedTotal += 1
  halfBricksCount.value += 2

  comboCount += 1
  comboWindowTimer = 0.22
  if (comboCount > maxCombo) maxCombo = comboCount

  audio.playBrickSlice(comboCount)
  spawnParticles(target.x, target.y, target.color, 10, 240)

  // Séparation en 2 demi-briques qui tombent s'empiler en bas de la page
  const halfW = target.width * 0.48
  const halfH = target.height
  for (const side of ['left', 'right'] as const) {
    const dir = side === 'left' ? -1 : 1
    halfPieces.push({
      id: nextId++,
      x: target.x + dir * 14,
      y: target.y,
      vx: target.vx * 0.35 + dir * (120 + Math.random() * 80),
      vy: Math.min(target.vy * 0.35, -90),
      width: halfW,
      height: halfH,
      rotation: target.rotation,
      vRot: dir * (5 + Math.random() * 5),
      color: target.color,
      shadeColor: target.shadeColor,
      side,
      settled: false,
    })
  }

  // Déclenchement Combo dès 3+ briques en un seul mouvement
  if (comboCount >= 3 && comboCount % 3 === 0) {
    halfBricksCount.value += 2
    hitStopTimer = 0.12
    audio.playComboFanfare()
    addFloatingText(`SLASH x${comboCount}! +2`, target.x, target.y - 24, '#38bdf8', 1.25)
  }
}

function handleBombSliced(bomb: SliceTarget): void {
  bomb.sliced = true
  bombsHit += 1
  comboCount = 0
  comboWindowTimer = 0

  audio.playExplosion(1.3)
  shakeTime = 0.38
  shakeMagnitude = 12
  hitStopTimer = 0.14
  addFloatingText('KABOOM!', bomb.x, bomb.y - 16, '#ef4444', 1.4)

  shockwaves.push({
    x: bomb.x,
    y: bomb.y,
    radius: 20,
    maxRadius: 240,
    life: 0.35,
    maxLife: 0.35,
    color: '#ef4444',
  })
  spawnParticles(bomb.x, bomb.y, '#f97316', 24, 340)

  // Détruit les briques actuellement en vol dans la vague
  for (const t of targets) {
    if (!t.sliced && !t.missed && t.kind === 'brick') {
      t.sliced = true
      missedTotal += 1
      spawnParticles(t.x, t.y, t.color, 8, 220)
    }
  }

  // Retire quelques demi-briques sans jamais descendre sous le minimum garanti (si atteint)
  const floor = Math.min(halfBricksCount.value, MIN_GUARANTEED_HALF_BRICKS)
  halfBricksCount.value = Math.max(floor, halfBricksCount.value - 4)
}

function checkSlashHits(x1: number, y1: number, x2: number, y2: number): void {
  const swipeDist = Math.hypot(x2 - x1, y2 - y1)
  if (swipeDist < 3) return

  if (slashWhooshCooldown <= 0 && swipeDist > 16) {
    audio.playTrowelSlash()
    slashWhooshCooldown = 0.11
  }

  for (const t of targets) {
    if (t.sliced || t.missed) continue
    if (segmentIntersectsCircle(x1, y1, x2, y2, t.x, t.y, t.radius + 10)) {
      if (t.kind === 'bomb') {
        handleBombSliced(t)
      } else {
        handleBrickSliced(t)
      }
    }
  }
}

function updateSimulation(dt: number): void {
  simTime += dt

  if (slicePhase.value === 'playing') {
    elapsedSec.value = Math.floor((performance.now() - startTimeMs) / 1000)
  }

  if (slashWhooshCooldown > 0) {
    slashWhooshCooldown = Math.max(0, slashWhooshCooldown - dt)
  }

  if (comboWindowTimer > 0) {
    comboWindowTimer = Math.max(0, comboWindowTimer - dt)
    if (comboWindowTimer === 0) {
      comboCount = 0
    }
  }

  // Hit-stop / léger ralenti sur combo ou bombe
  let simDt = dt
  if (hitStopTimer > 0) {
    hitStopTimer = Math.max(0, hitStopTimer - dt)
    simDt = dt * 0.28
  }

  // Vagues de briques
  if (slicePhase.value === 'playing') {
    if (launchQueue.length > 0) {
      waveTimer -= simDt
      const activeBricks = targets.filter((t) => !t.sliced && !t.missed && t.kind === 'brick').length
      if (waveTimer <= 0 || activeBricks === 0) {
        spawnWave()
        waveTimer = 1.55
      }
    } else if (targets.length === 0) {
      // Toutes les briques ont été lancées et traitées
      finalHalfBricks.value = Math.max(MIN_GUARANTEED_HALF_BRICKS, halfBricksCount.value)
      halfBricksCount.value = finalHalfBricks.value
      slicePhase.value = 'celebration'
      celebrationTimer = 0.85
      audio.playVictory()
      addFloatingText('STOCK PRÊT !', logicalW / 2, LOGICAL_H * 0.36, '#38bdf8', 1.4)
    }
  }

  if (slicePhase.value === 'celebration' && !hasEmittedComplete) {
    celebrationTimer -= dt
    if (celebrationTimer <= 0) {
      emitComplete()
    }
  }

  // Physique des cibles en vol
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i]!
    if (t.sliced) {
      targets.splice(i, 1)
      continue
    }

    t.vy += GRAVITY * simDt
    t.x += t.vx * simDt
    t.y += t.vy * simDt
    t.rotation += t.vRot * simDt

    // Rebond léger sur les bords latéraux pour ne jamais sortir hors champ
    if (t.x < 46) {
      t.x = 46
      t.vx = Math.abs(t.vx)
    } else if (t.x > logicalW - 46) {
      t.x = logicalW - 46
      t.vx = -Math.abs(t.vx)
    }

    // Brique / bombe tombée en bas
    if (t.vy > 0 && t.y > LOGICAL_H + 35) {
      if (t.kind === 'brick') {
        missedTotal += 1
        audio.playBrickMiss()
        spawnParticles(t.x, LOGICAL_H - 18, t.color, 6, 130)
      }
      targets.splice(i, 1)
    }
  }

  // Demi-briques tranchées qui s'empilent en bas de l'écran
  for (const hp of halfPieces) {
    if (hp.settled) continue
    hp.vy += GRAVITY * 1.15 * simDt
    hp.x += hp.vx * simDt
    hp.y += hp.vy * simDt
    hp.rotation += hp.vRot * simDt

    const colSlot = settledHalfCount % Math.max(8, Math.floor((logicalW - 120) / 40))
    const rowLayer = Math.floor(settledHalfCount / Math.max(8, Math.floor((logicalW - 120) / 40)))
    const floorY = LOGICAL_H - 22 - Math.min(72, rowLayer * 14)

    if (hp.y >= floorY && hp.vy > 0) {
      hp.y = floorY
      hp.x = Math.max(36, Math.min(logicalW - 36, 48 + colSlot * 38 + (Math.random() - 0.5) * 14))
      hp.rotation = (Math.random() - 0.5) * 0.25
      hp.settled = true
      settledHalfCount += 1
    }
  }

  // Garder un nombre raisonnable de pièces dessinées en bas
  if (halfPieces.length > 90) {
    halfPieces.splice(0, halfPieces.length - 90)
  }

  // Traînée de la truelle
  for (let i = trail.length - 1; i >= 0; i--) {
    const pt = trail[i]!
    pt.life -= dt
    if (pt.life <= 0) trail.splice(i, 1)
  }

  // Particules, ondes et textes
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]!
    p.vy += p.gravity * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.life -= dt
    if (p.life <= 0) particles.splice(i, 1)
  }

  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const w = shockwaves[i]!
    w.life -= dt
    const p = 1 - Math.max(0, w.life / w.maxLife)
    w.radius = 20 + (w.maxRadius - 20) * p
    if (w.life <= 0) shockwaves.splice(i, 1)
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i]!
    ft.y += ft.vy * dt
    ft.life -= dt
    if (ft.life <= 0) floatingTexts.splice(i, 1)
  }

  if (shakeTime > 0) {
    shakeTime = Math.max(0, shakeTime - dt)
    if (shakeTime === 0) shakeMagnitude = 0
  }
}

function emitComplete(): void {
  if (hasEmittedComplete) return
  hasEmittedComplete = true
  const guaranteed = Math.max(MIN_GUARANTEED_HALF_BRICKS, halfBricksCount.value)
  emit('complete', {
    halfBricks: guaranteed,
    slicedCount: slicedTotal,
    missedCount: missedTotal,
    bombsHit,
    maxCombo,
    durationMs: Math.max(0, Math.round(performance.now() - startTimeMs)),
  })
}

function drawHalfBrick(ctx: CanvasRenderingContext2D, hp: HalfBrickPiece): void {
  ctx.save()
  ctx.translate(hp.x, hp.y)
  ctx.rotate(hp.rotation)
  const hw = hp.width / 2
  const hh = hp.height / 2

  ctx.fillStyle = hp.color
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.rect(-hw, -hh, hp.width, hp.height)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = hp.shadeColor
  ctx.fillRect(-hw + 2, 1, hp.width - 4, hh - 2)

  // Tranche nette de mortier gris sur le côté coupé
  ctx.fillStyle = '#e2e8f0'
  const cutX = hp.side === 'left' ? hw - 5 : -hw + 1
  ctx.fillRect(cutX, -hh + 2, 4, hp.height - 4)

  ctx.restore()
}

function drawTarget(ctx: CanvasRenderingContext2D, t: SliceTarget): void {
  ctx.save()
  ctx.translate(t.x, t.y)
  ctx.rotate(t.rotation)

  if (t.kind === 'bomb') {
    const r = t.radius
    // Ombre
    ctx.fillStyle = INK
    ctx.beginPath()
    ctx.arc(3, 4, r, 0, Math.PI * 2)
    ctx.fill()

    // Corps bombe cartoon
    ctx.fillStyle = '#1e293b'
    ctx.strokeStyle = INK
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Reflet
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.beginPath()
    ctx.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, Math.PI * 2)
    ctx.fill()

    // Symbole danger rouge
    ctx.fillStyle = '#ef4444'
    ctx.font = '900 20px "Arial Black", Impact, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('💣', 0, 2)

    // Mèche + étincelle
    ctx.strokeStyle = '#d97706'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(4, -r + 2)
    ctx.quadraticCurveTo(14, -r - 12, 22, -r - 6)
    ctx.stroke()

    const sparkR = 5 + Math.sin(simTime * 32 + t.id) * 2.5
    ctx.fillStyle = '#fde047'
    ctx.beginPath()
    ctx.arc(22, -r - 6, sparkR, 0, Math.PI * 2)
    ctx.fill()
  } else {
    const hw = t.width / 2
    const hh = t.height / 2

    ctx.fillStyle = INK
    ctx.fillRect(-hw + 4, -hh + 4, t.width, t.height)

    ctx.fillStyle = t.color
    ctx.strokeStyle = INK
    ctx.lineWidth = 3.2
    ctx.fillRect(-hw, -hh, t.width, t.height)

    ctx.fillStyle = t.shadeColor
    ctx.fillRect(-hw + 2, 2, t.width - 4, hh - 3)

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
    ctx.fillRect(-hw + 4, -hh + 3, t.width - 8, 5)

    // Ligne pointillée centrale indiquant la coupe
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)'
    ctx.lineWidth = 1.5
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    ctx.moveTo(0, -hh + 2)
    ctx.lineTo(0, hh - 2)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.strokeStyle = INK
    ctx.lineWidth = 3.2
    ctx.strokeRect(-hw, -hh, t.width, t.height)
  }

  ctx.restore()
}

function drawTrowelAndTrail(ctx: CanvasRenderingContext2D): void {
  // Traînée lumineuse BD
  if (trail.length >= 2) {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (let i = 1; i < trail.length; i++) {
      const p0 = trail[i - 1]!
      const p1 = trail[i]!
      const ratio = Math.max(0, p1.life / p1.maxLife)

      ctx.strokeStyle = INK
      ctx.lineWidth = 14 * ratio + 2
      ctx.beginPath()
      ctx.moveTo(p0.x, p0.y)
      ctx.lineTo(p1.x, p1.y)
      ctx.stroke()

      ctx.strokeStyle = ratio > 0.5 ? '#fde047' : '#38bdf8'
      ctx.lineWidth = 8 * ratio + 1
      ctx.beginPath()
      ctx.moveTo(p0.x, p0.y)
      ctx.lineTo(p1.x, p1.y)
      ctx.stroke()
    }
    ctx.restore()
  }

  if (!pointerActive) return

  // Truelle de maçon façon ninja BD au bout du curseur
  ctx.save()
  ctx.translate(pointerX, pointerY)
  const dx = pointerX - prevPointerX
  const dy = pointerY - prevPointerY
  const angle = Math.hypot(dx, dy) > 2 ? Math.atan2(dy, dx) : -Math.PI / 4
  ctx.rotate(angle)

  // Lame acier triangulaire de truelle
  ctx.fillStyle = isSlashing ? '#f8fafc' : '#cbd5e1'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(26, 0)
  ctx.lineTo(-8, -12)
  ctx.lineTo(-12, 0)
  ctx.lineTo(-8, 12)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Reflet sur la lame
  ctx.fillStyle = '#38bdf8'
  ctx.beginPath()
  ctx.moveTo(19, 0)
  ctx.lineTo(-4, -6)
  ctx.lineTo(-6, 0)
  ctx.closePath()
  ctx.fill()

  // Manche bois BD
  ctx.fillStyle = '#b45309'
  ctx.fillRect(-30, -5, 19, 10)
  ctx.strokeRect(-30, -5, 19, 10)

  ctx.restore()
}

function renderScene(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dpr = window.devicePixelRatio || 1
  const targetW = Math.round(logicalW * dpr)
  const targetH = Math.round(LOGICAL_H * dpr)
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW
    canvas.height = targetH
  }

  ctx.save()
  ctx.scale(dpr, dpr)

  const shakeX = shakeTime > 0 ? (Math.random() - 0.5) * 2 * shakeMagnitude : 0
  const shakeY = shakeTime > 0 ? (Math.random() - 0.5) * 2 * shakeMagnitude : 0
  ctx.translate(shakeX, shakeY)

  drawArenaBackground(ctx, logicalW, LOGICAL_H, halftonePattern)

  // Tas de demi-briques empilées en bas de la page
  for (const hp of halfPieces) {
    drawHalfBrick(ctx, hp)
  }

  // Briques et bombes en vol
  for (const t of targets) {
    drawTarget(ctx, t)
  }

  drawShockwaves(ctx, shockwaves)
  drawParticles(ctx, particles)
  drawTrowelAndTrail(ctx)
  drawFloatingTexts(ctx, floatingTexts)

  // Badge compteur BD en bas à gauche (stock de demi-briques)
  ctx.save()
  ctx.translate(20, LOGICAL_H - 22)
  const label = `🧱½ x${halfBricksCount.value}`
  ctx.font = '900 18px "Arial Black", Impact, system-ui, sans-serif'
  const boxW = Math.max(106, ctx.measureText(label).width + 24)
  const boxH = 36

  ctx.fillStyle = INK
  ctx.fillRect(3, -boxH + 3, boxW, boxH)
  ctx.fillStyle = '#38bdf8'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.fillRect(0, -boxH, boxW, boxH)
  ctx.strokeRect(0, -boxH, boxW, boxH)

  ctx.fillStyle = INK
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText(label, 12, -boxH / 2 + 1)
  ctx.restore()

  ctx.restore()
}

function loop(timestamp: number): void {
  if (!lastTimestamp) lastTimestamp = timestamp
  const rawDt = (timestamp - lastTimestamp) / 1000
  lastTimestamp = timestamp
  const dt = Math.min(0.033, Math.max(0.001, rawDt))

  updateSimulation(dt)
  renderScene()

  rafId = window.requestAnimationFrame(loop)
}

function toLogicalCoords(clientX: number, clientY: number): { x: number; y: number } {
  const canvas = canvasRef.value
  if (!canvas) return { x: pointerX, y: pointerY }
  const rect = canvas.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return { x: pointerX, y: pointerY }
  return {
    x: ((clientX - rect.left) / rect.width) * logicalW,
    y: ((clientY - rect.top) / rect.height) * LOGICAL_H,
  }
}

function onPointerDown(e: PointerEvent): void {
  audio.unlock()
  const pt = toLogicalCoords(e.clientX, e.clientY)
  prevPointerX = pt.x
  prevPointerY = pt.y
  pointerX = pt.x
  pointerY = pt.y
  pointerActive = true
}

function onPointerMove(e: PointerEvent): void {
  audio.unlock()
  const pt = toLogicalCoords(e.clientX, e.clientY)
  prevPointerX = pointerX
  prevPointerY = pointerY
  pointerX = pt.x
  pointerY = pt.y
  pointerActive = true

  const swipeDist = Math.hypot(pointerX - prevPointerX, pointerY - prevPointerY)
  isSlashing = swipeDist > 4

  if (slicePhase.value === 'playing') {
    trail.push({ x: pt.x, y: pt.y, life: 0.18, maxLife: 0.18 })
    if (trail.length > 22) trail.shift()
    checkSlashHits(prevPointerX, prevPointerY, pointerX, pointerY)
  }
}

function onPointerLeave(): void {
  isSlashing = false
  comboCount = 0
}

onMounted(() => {
  const canvas = canvasRef.value
  if (canvas) {
    const ctx = canvas.getContext('2d')
    if (ctx) {
      halftonePattern = createHalftonePattern(ctx)
    }
  }
  syncStageDimensions()
  resetPhase()

  if (stageRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      syncStageDimensions()
    })
    resizeObserver.observe(stageRef.value)
  }

  lastTimestamp = 0
  rafId = window.requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId)
    rafId = null
  }
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  audio.dispose()
})
</script>

<template>
  <div class="slice-shell">
    <div ref="stageRef" class="canvas-stage">
      <canvas
        ref="canvasRef"
        class="game-canvas"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerleave="onPointerLeave"
      />
    </div>
  </div>
</template>

<style scoped>
.slice-shell {
  width: 100%;
  height: 100%;
  display: flex;
}

.canvas-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.game-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: none;
}
</style>
