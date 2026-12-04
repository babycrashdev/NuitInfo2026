<script setup lang="ts">
import { BreakoutAudio } from '~/utils/casse-briques/audio'
import {
  createHalftonePattern,
  drawArenaBackground,
  drawBall,
  drawBrick,
  drawBrickPile,
  drawFloatingTexts,
  drawFlyingBrick,
  drawGrenade,
  drawPaddle,
  drawParticles,
  drawPowerUpCapsule,
  drawRocket,
  drawShockwaves,
} from '~/utils/casse-briques/renderer'
import type {
  Ball,
  Brick,
  BrickKind,
  CollectedBrick,
  FloatingText,
  FlyingBrick,
  Grenade,
  Paddle,
  Particle,
  Phase1CompletePayload,
  PiledBrick,
  PowerUpCapsule,
  PowerUpType,
  Rocket,
  Shockwave,
} from '~/utils/casse-briques/types'

const props = defineProps<{
  muted?: boolean
}>()

const emit = defineEmits<{
  complete: [payload: Phase1CompletePayload]
  toggleMute: []
}>()

const LOGICAL_H = 720
const PADDLE_Y = LOGICAL_H - 54
const PADDLE_BASE_W = 140
const PADDLE_XXL_W = 230
const PADDLE_H = 20
const BALL_RADIUS = 11
const CRUISE_SPEED = 490
const MAX_SPEED = 660
const ROWS = 7
const COLS = 6
const BRICK_H = 32
const BRICK_GAP_Y = 10

type GamePhase = 'playing' | 'shaking' | 'collapsing' | 'celebration'

const stageRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const gamePhase = ref<GamePhase>('playing')
const localMuted = ref(false)
const isMuted = computed(() => (props.muted !== undefined ? props.muted : localMuted.value))
const remainingBricksCount = ref(0)
const totalWallBricks = ref(ROWS * COLS)
const collectedCount = ref(0)
const wideTimerDisplay = ref(0)
const elapsedSec = ref(0)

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

// État mutable de la simulation (hors réactivité Vue pour garder 60+ FPS fluides)
let bricks: Brick[] = []
let ball: Ball = createInitialBall()
let paddle: Paddle = createInitialPaddle()
let capsules: PowerUpCapsule[] = []
let grenades: Grenade[] = []
let rockets: Rocket[] = []
let flyingBricks: FlyingBrick[] = []
let piledBricks: PiledBrick[] = []
let collectedList: CollectedBrick[] = []
let particles: Particle[] = []
let shockwaves: Shockwave[] = []
let floatingTexts: FloatingText[] = []
let powerUpBag: PowerUpType[] = []

let halftonePattern: CanvasPattern | null = null
let rafId: number | null = null
let lastTimestamp = 0
let simTime = 0
let startTimeMs = 0
let wideTimer = 0
let shakeTime = 0
let shakeMagnitude = 0
let collapseShakeTimer = 0
let celebrationTimer = 0
let hasEmittedComplete = false
let counterPulse = 0
let nextEntityId = 1

const keysPressed = {
  left: false,
  right: false,
}

const TERRACOTTA_PALETTE = [
  { color: '#d9532f', shade: '#b53f20' },
  { color: '#e06436', shade: '#bc4921' },
  { color: '#c84b2c', shade: '#9e351c' },
  { color: '#eb7a3c', shade: '#c45b23' },
]

function createInitialBall(): Ball {
  const angle = -Math.PI / 2 + (Math.random() * 0.44 - 0.22)
  return {
    x: logicalW / 2,
    y: PADDLE_Y - BALL_RADIUS - 4,
    vx: Math.cos(angle) * CRUISE_SPEED,
    vy: Math.sin(angle) * CRUISE_SPEED,
    radius: BALL_RADIUS,
    speed: CRUISE_SPEED,
    trail: [],
  }
}

function createInitialPaddle(): Paddle {
  return {
    x: logicalW / 2,
    y: PADDLE_Y,
    width: PADDLE_BASE_W,
    targetWidth: PADDLE_BASE_W,
    baseWidth: PADDLE_BASE_W,
    height: PADDLE_H,
    hitSquash: 0,
  }
}

function syncStageDimensions(): void {
  const stage = stageRef.value
  if (!stage) return
  const rect = stage.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return

  const nextW = Math.max(460, Math.round(LOGICAL_H * (rect.width / Math.max(1, rect.height))))
  if (nextW === logicalW) return

  const deltaHalf = (nextW - logicalW) / 2
  logicalW = nextW

  for (const b of bricks) {
    if (!b.alive) continue
    b.x += deltaHalf
  }

  const minPaddleX = 10 + paddle.width / 2
  const maxPaddleX = logicalW - 10 - paddle.width / 2
  paddle.x = Math.max(minPaddleX, Math.min(maxPaddleX, paddle.x + deltaHalf))

  const padBorder = 8 + ball.radius
  ball.x = Math.max(padBorder, Math.min(logicalW - padBorder, ball.x + deltaHalf))

  for (const cap of capsules) {
    cap.x = Math.max(10 + cap.width / 2, Math.min(logicalW - 10 - cap.width / 2, cap.x + deltaHalf))
  }
  for (const g of grenades) {
    g.x = Math.max(8 + g.radius, Math.min(logicalW - 8 - g.radius, g.x + deltaHalf))
  }
  for (const r of rockets) {
    r.x = Math.max(10 + r.width / 2, Math.min(logicalW - 10 - r.width / 2, r.x + deltaHalf))
  }
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  return arr
}

function refillPowerUpBag(): void {
  powerUpBag = shuffleInPlace<PowerUpType>(['grenades', 'rocket', 'wide-paddle', 'grenades', 'rocket'])
}

function nextPowerUpType(): PowerUpType {
  if (powerUpBag.length === 0) {
    refillPowerUpBag()
  }
  return powerUpBag.pop() ?? 'grenades'
}

function buildWall(): void {
  bricks = []
  const totalSlots = ROWS * COLS // 42 briques

  // Répartition équilibrée : 4 TNT, 5 Bonus, 8 Renforcées, 25 Standard
  const kinds: BrickKind[] = []
  for (let i = 0; i < 4; i++) kinds.push('tnt')
  for (let i = 0; i < 5; i++) kinds.push('bonus')
  for (let i = 0; i < 8; i++) kinds.push('reinforced')
  while (kinds.length < totalSlots) kinds.push('standard')
  shuffleInPlace(kinds)

  // Centrage global du mur en quinconce dans la moitié supérieure
  const brickW = Math.min(116, Math.max(54, Math.floor((logicalW * 0.72) / (COLS + 0.6))))
  const brickGapX = Math.max(8, Math.round(brickW * 0.12))
  const rowSpan = COLS * brickW + (COLS - 1) * brickGapX
  const halfShift = (brickW + brickGapX) * 0.5
  const baseStartX = (logicalW - (rowSpan + halfShift)) / 2
  const startY = 48

  let idx = 0
  for (let row = 0; row < ROWS; row++) {
    const rowOffset = row % 2 === 1 ? halfShift : 0
    for (let col = 0; col < COLS; col++) {
      const kind = kinds[idx++] ?? 'standard'
      const x = baseStartX + rowOffset + col * (brickW + brickGapX)
      const y = startY + row * (BRICK_H + BRICK_GAP_Y)
      const baseTone = TERRACOTTA_PALETTE[(row + col) % TERRACOTTA_PALETTE.length]!

      let color = baseTone.color
      let shadeColor = baseTone.shade
      let hp = 1
      let yieldCount = 1

      if (kind === 'reinforced') {
        color = '#9a3412'
        shadeColor = '#7c2d12'
        hp = 2
        yieldCount = 2
      } else if (kind === 'tnt') {
        color = '#dc2626'
        shadeColor = '#991b1b'
      } else if (kind === 'bonus') {
        color = '#f59e0b'
        shadeColor = '#d97706'
      }

      bricks.push({
        id: nextEntityId++,
        row,
        col,
        x,
        y,
        width: brickW,
        height: BRICK_H,
        kind,
        hp,
        maxHp: hp,
        color,
        shadeColor,
        yieldCount,
        flashTimer: 0,
        alive: true,
      })
    }
  }

  totalWallBricks.value = bricks.length
  remainingBricksCount.value = bricks.length
}

function resetGame(): void {
  nextEntityId = 1
  buildWall()
  ball = createInitialBall()
  paddle = createInitialPaddle()
  capsules = []
  grenades = []
  rockets = []
  flyingBricks = []
  piledBricks = []
  collectedList = []
  particles = []
  shockwaves = []
  floatingTexts = []
  refillPowerUpBag()

  wideTimer = 0
  wideTimerDisplay.value = 0
  shakeTime = 0
  shakeMagnitude = 0
  collapseShakeTimer = 0
  celebrationTimer = 0
  hasEmittedComplete = false
  counterPulse = 0
  elapsedSec.value = 0
  collectedCount.value = 0
  startTimeMs = performance.now()
  gamePhase.value = 'playing'
}

function triggerScreenShake(duration: number, magnitude: number): void {
  shakeTime = Math.max(shakeTime, duration)
  shakeMagnitude = Math.max(shakeMagnitude, magnitude)
}

function addFloatingText(text: string, x: number, y: number, color = '#fde047', scale = 1): void {
  floatingTexts.push({
    text,
    x: Math.max(70, Math.min(logicalW - 70, x)),
    y: Math.max(40, Math.min(LOGICAL_H - 60, y)),
    vy: -48,
    life: 0.72,
    maxLife: 0.72,
    color,
    scale,
    angle: (Math.random() - 0.5) * 0.24,
  })
}

function spawnDebris(x: number, y: number, color: string, count: number): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const spd = 70 + Math.random() * 210
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 60,
      size: 4 + Math.random() * 5,
      color: i % 3 === 0 ? '#fef3c7' : color,
      strokeColor: '#141013',
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7,
      gravity: 480,
      shape: i % 2 === 0 ? 'shard' : 'circle',
    })
  }
}

function computePileTarget(slotIndex: number): { x: number; y: number } {
  const colsPerRow = 6
  const stepX = 30
  const stepY = 12
  const row = Math.floor(slotIndex / colsPerRow)
  const col = slotIndex % colsPerRow
  // Pyramide légère vers le bas à gauche
  const inset = Math.min(28, row * 3)
  const x = 32 + inset + col * (stepX - Math.min(6, row * 0.6)) + (Math.random() - 0.5) * 10
  const y = LOGICAL_H - 28 - row * stepY + (Math.random() - 0.5) * 3
  return {
    x: Math.max(24, Math.min(220, x)),
    y: Math.max(LOGICAL_H - 190, y),
  }
}

function launchBrickToPile(brick: Brick): void {
  const cx = brick.x + brick.width / 2
  const cy = brick.y + brick.height / 2

  for (let i = 0; i < brick.yieldCount; i++) {
    const slotIdx = piledBricks.length + flyingBricks.length
    const target = computePileTarget(slotIdx)
    const midX = (cx + target.x) * 0.5 - (30 + Math.random() * 55)
    const ctrlY = Math.min(cy, target.y) - (95 + Math.random() * 85)

    flyingBricks.push({
      id: nextEntityId++,
      kind: brick.kind,
      color: brick.color,
      shadeColor: brick.shadeColor,
      startX: cx + (i - (brick.yieldCount - 1) / 2) * 18,
      startY: cy,
      ctrlX: Math.max(30, midX),
      ctrlY: Math.max(30, ctrlY),
      targetX: target.x,
      targetY: target.y,
      t: 0,
      duration: 0.55 + Math.random() * 0.22 + i * 0.06,
      rotation: (Math.random() - 0.5) * 0.5,
      vRot: (Math.random() - 0.5) * 10,
      width: 44,
      height: 16,
    })
  }
}

function destroyBrick(brick: Brick, forceBreak = false): void {
  if (!brick.alive) return

  if (!forceBreak && brick.hp > 1) {
    brick.hp -= 1
    brick.flashTimer = 0.14
    audio.playBrickCrack()
    const cx = brick.x + brick.width / 2
    const cy = brick.y + brick.height / 2
    spawnDebris(cx, cy, brick.color, 6)
    addFloatingText('CRACK!', cx, cy - 10, '#fef08a', 0.9)
    return
  }

  brick.alive = false
  remainingBricksCount.value = Math.max(0, remainingBricksCount.value - 1)

  const cx = brick.x + brick.width / 2
  const cy = brick.y + brick.height / 2
  spawnDebris(cx, cy, brick.color, 9)
  launchBrickToPile(brick)

  if (brick.kind === 'bonus') {
    capsules.push({
      id: nextEntityId++,
      x: cx,
      y: cy,
      vy: 195,
      width: 108,
      height: 28,
      type: nextPowerUpType(),
      wobblePhase: Math.random() * Math.PI * 2,
    })
    addFloatingText('BONUS!', cx, cy - 12, '#facc15', 0.95)
    audio.playBrickBreak()
  } else if (brick.kind === 'tnt') {
    triggerExplosion(cx, cy, brick.width * 1.65, 'BOOM!', 1.25)
  } else {
    audio.playBrickBreak()
  }

  checkCollapseThreshold()
}

function triggerExplosion(
  cx: number,
  cy: number,
  radius: number,
  label: string,
  intensity = 1,
): void {
  audio.playExplosion(intensity)
  triggerScreenShake(0.24 * intensity, 7.5 * intensity)
  addFloatingText(label, cx, cy - 14, '#fb923c', 1.15)

  shockwaves.push({
    x: cx,
    y: cy,
    radius: 16,
    maxRadius: radius,
    life: 0.28,
    maxLife: 0.28,
    color: '#fb923c',
  })

  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2
    const spd = 80 + Math.random() * 260
    particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: 6 + Math.random() * 9,
      color: i % 2 === 0 ? '#f97316' : '#fde047',
      strokeColor: '#141013',
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6,
      gravity: 160,
      shape: i % 3 === 0 ? 'smoke' : 'circle',
    })
  }

  // Souffler toutes les briques dans le rayon
  const toBlast: Brick[] = []
  for (const b of bricks) {
    if (!b.alive) continue
    const bx = b.x + b.width / 2
    const by = b.y + b.height / 2
    const dist = Math.hypot(bx - cx, by - cy)
    if (dist <= radius + b.width * 0.32) {
      toBlast.push(b)
    }
  }

  for (const b of toBlast) {
    destroyBrick(b, true)
  }
}

function activatePowerUp(type: PowerUpType): void {
  audio.playPowerUp()

  if (type === 'grenades') {
    const angles = [-0.52, -0.18, 0.18, 0.52]
    for (const offset of angles) {
      const a = -Math.PI / 2 + offset
      const spd = 560 + Math.random() * 40
      grenades.push({
        id: nextEntityId++,
        x: paddle.x + offset * 48,
        y: paddle.y - 14,
        vx: Math.sin(offset) * spd * 0.85,
        vy: Math.sin(a) * spd,
        radius: 11,
        rotation: 0,
        vRot: (Math.random() > 0.5 ? 1 : -1) * 9,
        bouncesLeft: 1,
        fuseTimer: 2.2,
      })
    }
    audio.playGrenadeThrow()
    addFloatingText('GRENADES!', paddle.x, paddle.y - 36, '#a3e635', 1.05)
  } else if (type === 'rocket') {
    rockets.push({
      id: nextEntityId++,
      x: paddle.x,
      y: paddle.y - 26,
      vy: -760,
      width: 24,
      height: 52,
      smokeTimer: 0,
    })
    audio.playRocketLaunch()
    triggerScreenShake(0.18, 5)
    addFloatingText('ROQUETTE!', paddle.x, paddle.y - 40, '#f87171', 1.15)
  } else if (type === 'wide-paddle') {
    wideTimer = 8.0
    wideTimerDisplay.value = Math.ceil(wideTimer)
    paddle.targetWidth = PADDLE_XXL_W
    addFloatingText('XXL!', paddle.x, paddle.y - 34, '#60a5fa', 1.1)
  }
}

function checkCollapseThreshold(): void {
  if (gamePhase.value !== 'playing') return
  const threshold = Math.floor(totalWallBricks.value * 0.15)
  if (remainingBricksCount.value <= threshold) {
    if (remainingBricksCount.value === 0) {
      gamePhase.value = 'collapsing'
      return
    }
    gamePhase.value = 'shaking'
    collapseShakeTimer = 0.65
    audio.playCollapse()
    triggerScreenShake(0.65, 6)
    addFloatingText('EFFONDREMENT !', logicalW / 2, LOGICAL_H * 0.34, '#fde047', 1.25)
  }
}

function collapseRemainingBricks(): void {
  for (const b of bricks) {
    if (!b.alive) continue
    b.alive = false
    const cx = b.x + b.width / 2
    const cy = b.y + b.height / 2
    spawnDebris(cx, cy, b.color, 7)
    launchBrickToPile(b)
  }
  remainingBricksCount.value = 0
  gamePhase.value = 'collapsing'
}

function clampBallVelocity(): void {
  const mag = Math.hypot(ball.vx, ball.vy) || 1
  const minVy = ball.speed * 0.28
  const minVx = ball.speed * 0.14

  if (Math.abs(ball.vy) < minVy) {
    const signY = ball.vy >= 0 ? 1 : -1
    ball.vy = signY * minVy
    const signX = ball.vx >= 0 ? 1 : -1
    ball.vx = signX * Math.sqrt(Math.max(1, ball.speed * ball.speed - ball.vy * ball.vy))
  } else if (Math.abs(ball.vx) < minVx) {
    const signX = ball.vx >= 0 ? 1 : -1
    ball.vx = signX * minVx
    const signY = ball.vy >= 0 ? 1 : -1
    ball.vy = signY * Math.sqrt(Math.max(1, ball.speed * ball.speed - ball.vx * ball.vx))
  } else {
    ball.vx = (ball.vx / mag) * ball.speed
    ball.vy = (ball.vy / mag) * ball.speed
  }
}

function stepBallPhysics(dt: number): void {
  ball.x += ball.vx * dt
  ball.y += ball.vy * dt

  const padBorder = 8 + ball.radius

  // Rebond sur les 4 murs (zone fermée, pas de Game Over)
  if (ball.x <= padBorder) {
    ball.x = padBorder
    ball.vx = Math.abs(ball.vx)
    clampBallVelocity()
    audio.playWallBounce()
  } else if (ball.x >= logicalW - padBorder) {
    ball.x = logicalW - padBorder
    ball.vx = -Math.abs(ball.vx)
    clampBallVelocity()
    audio.playWallBounce()
  }

  if (ball.y <= padBorder) {
    ball.y = padBorder
    ball.vy = Math.abs(ball.vy)
    clampBallVelocity()
    audio.playWallBounce()
  } else if (ball.y >= LOGICAL_H - padBorder) {
    ball.y = LOGICAL_H - padBorder
    ball.vy = -Math.abs(ball.vy)
    clampBallVelocity()
    audio.playWallBounce()
  }

  // Collision raquette (uniquement quand la balle descend)
  const halfP = paddle.width / 2
  const pLeft = paddle.x - halfP
  const pRight = paddle.x + halfP
  const pTop = paddle.y
  const pBottom = paddle.y + paddle.height

  if (
    ball.vy > 0 &&
    ball.x + ball.radius >= pLeft &&
    ball.x - ball.radius <= pRight &&
    ball.y + ball.radius >= pTop &&
    ball.y - ball.radius <= pBottom
  ) {
    ball.y = pTop - ball.radius
    const hitOffset = Math.max(-1, Math.min(1, (ball.x - paddle.x) / halfP))
    const bounceAngle = -Math.PI / 2 + hitOffset * (Math.PI * 0.34)
    ball.speed = Math.min(MAX_SPEED, ball.speed + 35)
    ball.vx = Math.cos(bounceAngle) * ball.speed
    ball.vy = Math.sin(bounceAngle) * ball.speed
    paddle.hitSquash = 1
    audio.playPaddleHit()
    spawnDebris(ball.x, pTop, '#38bdf8', 4)
  }

  // Collision briques (cercle vs AABB)
  for (const brick of bricks) {
    if (!brick.alive) continue
    const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.width))
    const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.height))
    const dx = ball.x - closestX
    const dy = ball.y - closestY

    if (dx * dx + dy * dy <= ball.radius * ball.radius) {
      const brickCx = brick.x + brick.width / 2
      const brickCy = brick.y + brick.height / 2
      const overlapX = brick.width / 2 + ball.radius - Math.abs(ball.x - brickCx)
      const overlapY = brick.height / 2 + ball.radius - Math.abs(ball.y - brickCy)

      if (overlapX < overlapY) {
        ball.vx = ball.x < brickCx ? -Math.abs(ball.vx) : Math.abs(ball.vx)
      } else {
        ball.vy = ball.y < brickCy ? -Math.abs(ball.vy) : Math.abs(ball.vy)
      }
      clampBallVelocity()
      destroyBrick(brick, false)
      break
    }
  }
}

function updateSimulation(dt: number): void {
  simTime += dt

  if (gamePhase.value === 'playing' || gamePhase.value === 'shaking' || gamePhase.value === 'collapsing') {
    elapsedSec.value = Math.floor((performance.now() - startTimeMs) / 1000)
  }

  // Mouvement clavier de la raquette
  const keySpeed = 680
  if (keysPressed.left) paddle.x -= keySpeed * dt
  if (keysPressed.right) paddle.x += keySpeed * dt

  // Largeur raquette (animation douce + timer XXL)
  if (wideTimer > 0) {
    wideTimer = Math.max(0, wideTimer - dt)
    wideTimerDisplay.value = Math.ceil(wideTimer)
    if (wideTimer === 0) {
      paddle.targetWidth = paddle.baseWidth
    }
  }
  paddle.width += (paddle.targetWidth - paddle.width) * Math.min(1, dt * 10)
  paddle.hitSquash = Math.max(0, paddle.hitSquash - dt * 5.5)

  const minPaddleX = 10 + paddle.width / 2
  const maxPaddleX = logicalW - 10 - paddle.width / 2
  paddle.x = Math.max(minPaddleX, Math.min(maxPaddleX, paddle.x))

  // Décroissance progressive du boost de vitesse vers la vitesse de croisière
  if (ball.speed > CRUISE_SPEED) {
    ball.speed = Math.max(CRUISE_SPEED, ball.speed - dt * 65)
  }

  // Physique balle (2 sub-steps pour zéro tunneling)
  if (gamePhase.value === 'playing' || gamePhase.value === 'shaking') {
    const subDt = dt / 2
    stepBallPhysics(subDt)
    stepBallPhysics(subDt)

    ball.trail.push({ x: ball.x, y: ball.y })
    if (ball.trail.length > 8) {
      ball.trail.shift()
    }
  }

  // Mise à jour des flashs sur les briques
  for (const b of bricks) {
    if (b.flashTimer > 0) {
      b.flashTimer = Math.max(0, b.flashTimer - dt)
    }
  }

  // Capsules de power-ups
  for (let i = capsules.length - 1; i >= 0; i--) {
    const cap = capsules[i]!
    cap.y += cap.vy * dt

    const hitPaddle =
      cap.x + cap.width / 2 >= paddle.x - paddle.width / 2 &&
      cap.x - cap.width / 2 <= paddle.x + paddle.width / 2 &&
      cap.y + cap.height / 2 >= paddle.y &&
      cap.y - cap.height / 2 <= paddle.y + paddle.height

    if (hitPaddle) {
      activatePowerUp(cap.type)
      capsules.splice(i, 1)
      continue
    }

    if (cap.y - cap.height / 2 > LOGICAL_H) {
      capsules.splice(i, 1)
    }
  }

  // Grenades (rebondissent 1 fois sur les murs ou explosent au 1er contact brique)
  for (let i = grenades.length - 1; i >= 0; i--) {
    const g = grenades[i]!
    g.vy += 320 * dt
    g.x += g.vx * dt
    g.y += g.vy * dt
    g.rotation += g.vRot * dt
    g.fuseTimer -= dt

    let exploded = g.fuseTimer <= 0

    // Rebond murs
    if (g.x - g.radius <= 8 || g.x + g.radius >= logicalW - 8) {
      if (g.bouncesLeft > 0) {
        g.vx = -g.vx
        g.x = Math.max(8 + g.radius, Math.min(logicalW - 8 - g.radius, g.x))
        g.bouncesLeft -= 1
        audio.playWallBounce()
      } else {
        exploded = true
      }
    }

    if (g.y - g.radius <= 8) {
      if (g.bouncesLeft > 0) {
        g.vy = Math.abs(g.vy)
        g.y = 8 + g.radius
        g.bouncesLeft -= 1
        audio.playWallBounce()
      } else {
        exploded = true
      }
    }

    if (g.y - g.radius > LOGICAL_H) {
      grenades.splice(i, 1)
      continue
    }

    // Contact brique
    if (!exploded) {
      for (const b of bricks) {
        if (!b.alive) continue
        if (
          g.x + g.radius >= b.x &&
          g.x - g.radius <= b.x + b.width &&
          g.y + g.radius >= b.y &&
          g.y - g.radius <= b.y + b.height
        ) {
          exploded = true
          break
        }
      }
    }

    if (exploded) {
      triggerExplosion(g.x, g.y, 115, 'POW!', 0.95)
      grenades.splice(i, 1)
    }
  }

  // Roquette traversante
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]!
    r.y += r.vy * dt
    r.smokeTimer -= dt

    if (r.smokeTimer <= 0) {
      r.smokeTimer = 0.025
      particles.push({
        x: r.x + (Math.random() - 0.5) * 8,
        y: r.y + r.height / 2 + 8,
        vx: (Math.random() - 0.5) * 35,
        vy: 60 + Math.random() * 40,
        size: 7 + Math.random() * 6,
        color: Math.random() > 0.4 ? '#e2e8f0' : '#fb923c',
        strokeColor: '#141013',
        life: 0.35,
        maxLife: 0.35,
        gravity: -20,
        shape: 'smoke',
      })
    }

    const rLeft = r.x - 28
    const rRight = r.x + 28
    const rTop = r.y - r.height / 2
    const rBottom = r.y + r.height / 2

    for (const b of bricks) {
      if (!b.alive) continue
      if (b.x + b.width >= rLeft && b.x <= rRight && b.y + b.height >= rTop && b.y <= rBottom) {
        destroyBrick(b, true)
        triggerScreenShake(0.14, 5.5)
        addFloatingText('KABOOM!', b.x + b.width / 2, b.y + b.height / 2, '#f87171', 1.1)
      }
    }

    if (r.y + r.height < -30) {
      rockets.splice(i, 1)
    }
  }

  // Briques volantes vers le tas bas-gauche
  for (let i = flyingBricks.length - 1; i >= 0; i--) {
    const fb = flyingBricks[i]!
    fb.t += dt
    fb.rotation += fb.vRot * dt
    if (fb.t >= fb.duration) {
      piledBricks.push({
        x: fb.targetX,
        y: fb.targetY,
        width: 28,
        height: 11,
        rotation: (Math.random() - 0.5) * 0.28,
        color: fb.color,
        shadeColor: fb.shadeColor,
        kind: fb.kind,
      })
      collectedList.push({
        id: fb.id,
        kind: fb.kind,
        color: fb.color,
        shadeColor: fb.shadeColor,
      })
      collectedCount.value = collectedList.length
      counterPulse = 1
      flyingBricks.splice(i, 1)
    }
  }

  counterPulse = Math.max(0, counterPulse - dt * 5)

  // Phase de tremblement avant effondrement
  if (gamePhase.value === 'shaking') {
    collapseShakeTimer -= dt
    if (collapseShakeTimer <= 0) {
      collapseRemainingBricks()
    }
  }

  // Attente que les dernières briques rejoignent le tas
  if (gamePhase.value === 'collapsing' && flyingBricks.length === 0) {
    gamePhase.value = 'celebration'
    celebrationTimer = 0.75
    audio.playVictory()
    addFloatingText('MUR RASÉ !', logicalW / 2, LOGICAL_H * 0.36, '#fde047', 1.4)
  }

  if (gamePhase.value === 'celebration' && !hasEmittedComplete) {
    celebrationTimer -= dt
    if (celebrationTimer <= 0) {
      emitComplete()
    }
  }

  // Particules, ondes de choc et textes flottants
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
    const progress = 1 - Math.max(0, w.life / w.maxLife)
    w.radius = 16 + (w.maxRadius - 16) * progress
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
  emit('complete', {
    totalBricks: collectedList.length,
    bricksList: [...collectedList],
    durationMs: Math.max(0, Math.round(performance.now() - startTimeMs)),
  })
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

  // Le tas en bas à gauche est dessiné en arrière-plan (avant raquette/balle/capsules)
  drawBrickPile(ctx, piledBricks, collectedCount.value, counterPulse, LOGICAL_H)

  // Briques du mur (tremblement supplémentaire pendant 'shaking')
  const wallShakeX = gamePhase.value === 'shaking' ? (Math.random() - 0.5) * 6 : 0
  const wallShakeY = gamePhase.value === 'shaking' ? (Math.random() - 0.5) * 4 : 0
  for (const brick of bricks) {
    drawBrick(ctx, brick, wallShakeX, wallShakeY, simTime)
  }

  for (const cap of capsules) {
    drawPowerUpCapsule(ctx, cap, simTime)
  }

  for (const g of grenades) {
    drawGrenade(ctx, g, simTime)
  }

  for (const r of rockets) {
    drawRocket(ctx, r, simTime)
  }

  drawPaddle(ctx, paddle, wideTimer)
  drawBall(ctx, ball)

  for (const fb of flyingBricks) {
    drawFlyingBrick(ctx, fb)
  }

  drawShockwaves(ctx, shockwaves)
  drawParticles(ctx, particles)
  drawFloatingTexts(ctx, floatingTexts)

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

function movePaddleToClientX(clientX: number): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  if (rect.width <= 0) return
  const relX = ((clientX - rect.left) / rect.width) * logicalW
  const minX = 10 + paddle.width / 2
  const maxX = logicalW - 10 - paddle.width / 2
  paddle.x = Math.max(minX, Math.min(maxX, relX))
}

function onPointerMove(e: PointerEvent): void {
  audio.unlock()
  movePaddleToClientX(e.clientX)
}

function onPointerDown(e: PointerEvent): void {
  audio.unlock()
  movePaddleToClientX(e.clientX)
}

function onKeyDown(e: KeyboardEvent): void {
  audio.unlock()
  if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyQ') {
    keysPressed.left = true
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    keysPressed.right = true
  }
}

function onKeyUp(e: KeyboardEvent): void {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyQ') {
    keysPressed.left = false
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    keysPressed.right = false
  }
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
  resetGame()

  if (stageRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      syncStageDimensions()
    })
    resizeObserver.observe(stageRef.value)
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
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
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  audio.dispose()
})
</script>

<template>
  <div class="breakout-shell">
    <div ref="stageRef" class="canvas-stage">
      <canvas
        ref="canvasRef"
        class="game-canvas"
        @pointermove="onPointerMove"
        @pointerdown="onPointerDown"
      />
    </div>
  </div>
</template>

<style scoped>
.breakout-shell {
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
  cursor: crosshair;
}
</style>
