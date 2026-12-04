<script setup lang="ts">
import { BreakoutAudio } from '~/utils/casse-briques/audio'
import {
  drawInternetDesktop,
  drawInternetNode,
  drawVoidScene,
} from '~/utils/casse-briques/internetRenderer'
import {
  createHalftonePattern,
  drawFloatingTexts,
  drawParticles,
  drawShockwaves,
} from '~/utils/casse-briques/renderer'
import {
  drawComicReticle,
  drawFpsForeground,
  drawRoom25D,
  drawRoomProp,
  drawThrownHalfBrick,
  drawWallHoles,
  getPropScreenPosition,
} from '~/utils/casse-briques/roomRenderer'
import type {
  BreakageFlags,
  FloatingText,
  InternetNode,
  InternetNodeKind,
  Particle,
  Phase3CompletePayload,
  RoomProp,
  RoomPropKind,
  Shockwave,
  ThrownHalfBrick,
  VoidBrick,
  WallHole,
} from '~/utils/casse-briques/types'

const props = defineProps<{
  halfBricks: number
  muted?: boolean
}>()

const emit = defineEmits<{
  complete: [payload: Phase3CompletePayload]
  toggleMute: []
}>()

const INK = '#141013'
const LOGICAL_H = 720
const MAX_CHARGE_SEC = 0.5

type FpsStage = 'room' | 'diving' | 'internet' | 'void' | 'finishing'

interface PropBlueprint {
  kind: RoomPropKind
  label: string
  nx: number
  ny: number
  width: number
  height: number
  depth: number
  hp: number
  points: number
  isExplosive?: boolean
  explosionRadius?: number
  webTag?: string
}

const ROOM_BLUEPRINTS: PropBlueprint[] = [
  { kind: 'window', label: 'Baie vitrée gauche', nx: 0.27, ny: 0.34, width: 132, height: 146, depth: 0.1, hp: 1, points: 150 },
  { kind: 'window', label: 'Baie vitrée droite', nx: 0.73, ny: 0.34, width: 132, height: 146, depth: 0.1, hp: 1, points: 150 },
  { kind: 'chandelier', label: 'Lustre', nx: 0.5, ny: 0.16, width: 88, height: 42, depth: 0.25, hp: 1, points: 180 },
  { kind: 'painting', label: 'Tableau abstrait', nx: 0.42, ny: 0.31, width: 82, height: 64, depth: 0.15, hp: 2, points: 220 },
  { kind: 'painting', label: 'Tableau paysage', nx: 0.58, ny: 0.31, width: 82, height: 64, depth: 0.15, hp: 2, points: 220 },
  { kind: 'bookshelf', label: 'Bibliothèque', nx: 0.23, ny: 0.55, width: 134, height: 164, depth: 0.38, hp: 2, points: 280 },
  { kind: 'tv-stand', label: 'Meuble TV', nx: 0.69, ny: 0.62, width: 174, height: 84, depth: 0.42, hp: 2, points: 260 },
  { kind: 'tv', label: 'Télévision Web', nx: 0.69, ny: 0.49, width: 124, height: 78, depth: 0.52, hp: 1, points: 240, webTag: 'COOKIE CRUSHED!' },
  { kind: 'pc', label: 'Écran PC', nx: 0.48, ny: 0.54, width: 92, height: 68, depth: 0.5, hp: 1, points: 240, webTag: '404!' },
  { kind: 'router', label: 'Routeur Wi-Fi', nx: 0.6, ny: 0.53, width: 52, height: 34, depth: 0.56, hp: 1, points: 200, webTag: 'NO SIGNAL!' },
  { kind: 'vase', label: 'Vase céramique', nx: 0.35, ny: 0.57, width: 34, height: 52, depth: 0.55, hp: 1, points: 160 },
  { kind: 'mug', label: 'Tasse café', nx: 0.55, ny: 0.57, width: 32, height: 30, depth: 0.6, hp: 1, points: 140 },
  { kind: 'tnt-crate', label: 'Caisse TNT', nx: 0.37, ny: 0.67, width: 66, height: 62, depth: 0.62, hp: 1, points: 320, isExplosive: true, explosionRadius: 235 },
  { kind: 'power-strip', label: 'Multiprise surchargée', nx: 0.79, ny: 0.66, width: 64, height: 28, depth: 0.64, hp: 1, points: 300, isExplosive: true, explosionRadius: 215 },
]

interface InternetBlueprint {
  kind: InternetNodeKind
  label: string
  glitchLabel: string
  nx: number
  ny: number
}

const INTERNET_BLUEPRINTS: InternetBlueprint[] = [
  { kind: 'css', label: 'styles.css', glitchLabel: '▓▒░.css', nx: 0.25, ny: 0.28 },
  { kind: 'assets', label: 'assets/', glitchLabel: '███/', nx: 0.5, ny: 0.27 },
  { kind: 'fonts', label: 'fonts.ttf', glitchLabel: '???_░░░', nx: 0.75, ny: 0.28 },
  { kind: 'audio', label: 'audio.dll', glitchLabel: 'MUTE_▓▒', nx: 0.32, ny: 0.51 },
  { kind: 'physics', label: 'physics.js', glitchLabel: 'NaN.js', nx: 0.56, ny: 0.51 },
  { kind: 'dom', label: 'index.html', glitchLabel: '404.██', nx: 0.78, ny: 0.5 },
  { kind: 'kernel', label: 'system32/', glitchLabel: 'PANIC!/', nx: 0.44, ny: 0.68 },
]

const VOID_CAPTIONS = [
  '...',
  'PLUS RIEN À CASSER.',
  'MÊME INTERNET EST CASSÉ.',
  'JUSTE DES BRIQUES DANS LE VIDE...',
  'REBOOT...',
]

const stageRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const stage = ref<FpsStage>('room')
const localMuted = ref(false)
const isMuted = computed(() => (props.muted !== undefined ? props.muted : localMuted.value))

const initialHalfBricks = computed(() => Math.max(10, props.halfBricks || 10))
const halfBricksLeft = ref(initialHalfBricks.value)
const destroyedCount = ref(0)
const totalProps = ref(ROOM_BLUEPRINTS.length)

const audio = new BreakoutAudio()

let logicalW = 1280
let resizeObserver: ResizeObserver | null = null
let halftonePattern: CanvasPattern | null = null
let rafId: number | null = null
let lastTimestamp = 0
let simTime = 0
let startTimeMs = 0

let roomProps: RoomProp[] = []
let wallHoles: WallHole[] = []
let internetNodes: InternetNode[] = []
let breakageFlags: BreakageFlags = createFreshFlags()
let thrownBricks: ThrownHalfBrick[] = []
let voidBricks: VoidBrick[] = []
let particles: Particle[] = []
let shockwaves: Shockwave[] = []
let floatingTexts: FloatingText[] = []

let aimX = 640
let aimY = 360
let parallaxX = 0
let parallaxY = 0
let isCharging = false
let chargeDuration = 0
let throwRecoil = 0
let shakeTime = 0
let shakeMagnitude = 0
let diveTimer = 0
let bsodFlashTimer = 0
let finishTimer = 0
let hasEmittedComplete = false
let scoreTotal = 0
let voidThrowsMade = 0
let nextId = 1

function createFreshFlags(): BreakageFlags {
  return {
    cssBroken: false,
    assetsBroken: false,
    fontsBroken: false,
    audioBroken: false,
    physicsBroken: false,
    domBroken: false,
  }
}

watch(
  isMuted,
  (val) => {
    audio.setMuted(val || breakageFlags.audioBroken)
  },
  { immediate: true },
)

function syncAudioMute(): void {
  audio.setMuted(isMuted.value || breakageFlags.audioBroken)
}

function buildRoomProps(): void {
  roomProps = ROOM_BLUEPRINTS.map((bp, idx) => ({
    id: idx + 1,
    kind: bp.kind,
    label: bp.label,
    x: bp.nx * logicalW,
    y: bp.ny * LOGICAL_H,
    width: bp.width,
    height: bp.height,
    depth: bp.depth,
    hp: bp.hp,
    maxHp: bp.hp,
    tiltAngle: 0,
    state: 'intact',
    flashTimer: 0,
    points: bp.points,
    isExplosive: bp.isExplosive,
    explosionRadius: bp.explosionRadius,
    webTag: bp.webTag,
  }))
  totalProps.value = roomProps.length
  destroyedCount.value = 0
}

function buildInternetNodes(): void {
  internetNodes = INTERNET_BLUEPRINTS.map((bp, idx) => ({
    id: 100 + idx + 1,
    kind: bp.kind,
    label: bp.label,
    glitchLabel: bp.glitchLabel,
    nx: bp.nx,
    ny: bp.ny,
    width: 136,
    height: 90,
    state: 'intact',
    flashTimer: 0,
    driftX: 0,
    driftY: 0,
    rot: 0,
  }))
}

function repositionRoomProps(): void {
  for (let i = 0; i < roomProps.length; i++) {
    const prop = roomProps[i]
    const bp = ROOM_BLUEPRINTS[i]
    if (!prop || !bp) continue
    prop.x = bp.nx * logicalW
    prop.y = bp.ny * LOGICAL_H
  }
}

function resetPhase(): void {
  nextId = 1
  halfBricksLeft.value = initialHalfBricks.value
  buildRoomProps()
  wallHoles = []
  internetNodes = []
  breakageFlags = createFreshFlags()
  syncAudioMute()
  thrownBricks = []
  voidBricks = []
  particles = []
  shockwaves = []
  floatingTexts = []
  aimX = logicalW / 2
  aimY = LOGICAL_H * 0.45
  parallaxX = 0
  parallaxY = 0
  isCharging = false
  chargeDuration = 0
  throwRecoil = 0
  shakeTime = 0
  shakeMagnitude = 0
  diveTimer = 0
  bsodFlashTimer = 0
  finishTimer = 0
  hasEmittedComplete = false
  scoreTotal = 0
  voidThrowsMade = 0
  startTimeMs = performance.now()
  stage.value = 'room'
}

function syncStageDimensions(): void {
  const stageEl = stageRef.value
  if (!stageEl) return
  const rect = stageEl.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
  const nextW = Math.max(460, Math.round(LOGICAL_H * (rect.width / Math.max(1, rect.height))))
  if (nextW !== logicalW) {
    logicalW = nextW
    repositionRoomProps()
  }
}

function addFloatingText(text: string, x: number, y: number, color = '#fde047', scale = 1): void {
  floatingTexts.push({
    text,
    x: Math.max(80, Math.min(logicalW - 80, x)),
    y: Math.max(60, Math.min(LOGICAL_H - 70, y)),
    vy: -48,
    life: 0.85,
    maxLife: 0.85,
    color,
    scale,
    angle: (Math.random() - 0.5) * 0.22,
  })
}

function spawnDebris(
  x: number,
  y: number,
  color: string,
  count: number,
  shape: 'shard' | 'circle' | 'smoke' = 'shard',
): void {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2
    const spd = 70 + Math.random() * 250
    particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 70,
      size: 4 + Math.random() * 6,
      color: i % 3 === 0 ? '#ffffff' : color,
      strokeColor: INK,
      life: 0.35 + Math.random() * 0.4,
      maxLife: 0.75,
      gravity: 520,
      shape,
    })
  }
}

function punchWallHole(
  screenX: number,
  screenY: number,
  power: number,
  radiusOverride?: number,
): void {
  const px = parallaxX * 0.45
  const py = parallaxY * 0.45
  const nx = (screenX - px) / Math.max(1, logicalW)
  const ny = (screenY - py) / LOGICAL_H

  for (const existing of wallHoles) {
    const ex = existing.nx * logicalW + px
    const ey = existing.ny * LOGICAL_H + py
    if (Math.hypot(ex - screenX, ey - screenY) <= existing.radius + 24) {
      existing.radius = Math.min(72, existing.radius + 14 + power * 10)
      existing.showExterior = true
      return
    }
  }

  const baseRadius = radiusOverride ?? (power >= 0.75 ? 36 : 22 + power * 10)
  const spikeCount = 11
  const spikes: number[] = []
  for (let i = 0; i < spikeCount; i++) {
    spikes.push(0.82 + Math.random() * 0.36)
  }
  const cracks: Array<{ angle: number; len: number }> = []
  const crackCount = 4 + Math.floor(Math.random() * 3)
  for (let i = 0; i < crackCount; i++) {
    cracks.push({
      angle: (i / crackCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4,
      len: 14 + Math.random() * 24,
    })
  }

  wallHoles.push({
    id: nextId++,
    nx,
    ny,
    radius: baseRadius,
    spikes,
    showExterior: power >= 0.75,
    cracks,
  })
}

function triggerChainExplosion(cx: number, cy: number, radius: number, label: string): void {
  audio.playExplosion(1.35)
  shakeTime = 0.38
  shakeMagnitude = 12
  addFloatingText(label, cx, cy - 22, '#fb923c', 1.35)

  punchWallHole(cx, cy, 1, 52)

  shockwaves.push({
    x: cx,
    y: cy,
    radius: 22,
    maxRadius: radius,
    life: 0.35,
    maxLife: 0.35,
    color: '#fb923c',
  })
  spawnDebris(cx, cy, '#f97316', 20, 'circle')

  for (const p of roomProps) {
    if (p.state === 'destroyed') continue
    const pos = getPropScreenPosition(p, parallaxX, parallaxY)
    if (Math.hypot(pos.x - cx, pos.y - cy) <= radius) {
      damageProp(p, 2)
    }
  }
}

function damageProp(prop: RoomProp, damage: number): void {
  if (prop.state === 'destroyed') return

  const pos = getPropScreenPosition(prop, parallaxX, parallaxY)
  prop.hp = Math.max(0, prop.hp - damage)
  prop.flashTimer = 0.14

  if (prop.hp > 0) {
    prop.state = 'damaged'
    if (prop.kind === 'painting') {
      prop.tiltAngle = (Math.random() > 0.5 ? 1 : -1) * 0.24
    }
    audio.playWoodCrunch()
    spawnDebris(pos.x, pos.y, '#d97706', 7, 'shard')
    addFloatingText('CRACK!', pos.x, pos.y - 14, '#fef08a', 0.95)
    return
  }

  prop.state = 'destroyed'
  prop.tiltAngle = 0
  destroyedCount.value += 1
  scoreTotal += prop.points

  if (prop.isExplosive) {
    const label = prop.kind === 'power-strip' ? 'COURT-CIRCUIT!' : 'KABOOM!'
    if (prop.kind === 'power-strip') audio.playElectricZap()
    triggerChainExplosion(pos.x, pos.y, prop.explosionRadius ?? 210, label)
  } else if (prop.kind === 'window') {
    audio.playGlassBreak()
    shakeTime = Math.max(shakeTime, 0.16)
    shakeMagnitude = Math.max(shakeMagnitude, 5)
    spawnDebris(pos.x, pos.y, '#bae6fd', 18, 'shard')
    addFloatingText('CRASH!', pos.x, pos.y - 14, '#38bdf8', 1.2)
  } else if (prop.kind === 'pc' || prop.kind === 'tv' || prop.kind === 'router') {
    audio.playElectricZap()
    shakeTime = Math.max(shakeTime, 0.16)
    shakeMagnitude = Math.max(shakeMagnitude, 5.5)
    spawnDebris(pos.x, pos.y, '#fde047', 14, 'shard')
    const tag =
      prop.kind === 'pc' && Math.random() > 0.5 ? '500!' : prop.webTag || 'BZZT!'
    addFloatingText(tag, pos.x, pos.y - 16, '#fde047', 1.15)
  } else if (prop.kind === 'vase' || prop.kind === 'mug' || prop.kind === 'chandelier') {
    audio.playCeramicBreak()
    spawnDebris(pos.x, pos.y, prop.kind === 'chandelier' ? '#fef08a' : '#2dd4bf', 14, 'shard')
    addFloatingText(prop.kind === 'chandelier' ? 'KLING!' : 'CLASH!', pos.x, pos.y - 12, '#fef08a', 1.05)
  } else {
    audio.playWoodCrunch()
    shakeTime = Math.max(shakeTime, 0.2)
    shakeMagnitude = Math.max(shakeMagnitude, 6)
    spawnDebris(pos.x, pos.y, '#b45309', 15, 'shard')
    addFloatingText('BAM!', pos.x, pos.y - 16, '#fb923c', 1.15)
  }
}

function enterPortalDive(): void {
  if (stage.value !== 'room') return
  stage.value = 'diving'
  diveTimer = 0.55
  isCharging = false
  chargeDuration = 0
  thrownBricks = []
  audio.playElectricZap()
  shakeTime = 0.35
  shakeMagnitude = 10
  addFloatingText('CONNEXION...', logicalW / 2, LOGICAL_H * 0.38, '#38bdf8', 1.35)
}

function destroyInternetNode(node: InternetNode): void {
  if (node.state === 'destroyed') return
  node.state = 'destroyed'
  scoreTotal += 350

  const cx = node.nx * logicalW + parallaxX * 0.55 + node.driftX
  const cy = node.ny * LOGICAL_H + parallaxY * 0.55 + node.driftY
  spawnDebris(cx, cy, '#38bdf8', 16, 'shard')
  shakeTime = Math.max(shakeTime, 0.22)
  shakeMagnitude = Math.max(shakeMagnitude, 7)

  const messages: Record<InternetNodeKind, string> = {
    css: 'CSS NOT FOUND!',
    assets: 'IMG 404!',
    fonts: 'ERR_FONT!',
    audio: 'AUDIO DEAD!',
    physics: 'NaN GRAVITY!',
    dom: 'DOM DELETED!',
    kernel: 'KERNEL PANIC!',
  }
  addFloatingText(messages[node.kind], cx, cy - 16, '#fde047', 1.25)

  switch (node.kind) {
    case 'css':
      breakageFlags.cssBroken = true
      audio.playGlassBreak()
      break
    case 'assets':
      breakageFlags.assetsBroken = true
      audio.playElectricZap()
      break
    case 'fonts':
      breakageFlags.fontsBroken = true
      audio.playElectricZap()
      break
    case 'audio':
      audio.playExplosion(1.1)
      breakageFlags.audioBroken = true
      syncAudioMute()
      break
    case 'physics':
      breakageFlags.physicsBroken = true
      audio.playWoodCrunch()
      break
    case 'dom':
      breakageFlags.domBroken = true
      audio.playExplosion(1.2)
      break
    case 'kernel':
      audio.playExplosion(1.4)
      break
  }
}

function launchHalfBrick(power: number): void {
  if (halfBricksLeft.value <= 0) return

  if (stage.value === 'void') {
    halfBricksLeft.value -= 1
    throwRecoil = 1
    voidThrowsMade += 1
    voidBricks.push({
      id: nextId++,
      startX: logicalW * 0.76,
      startY: LOGICAL_H - 40,
      targetX: aimX,
      targetY: aimY,
      t: 0,
      duration: 0.75,
      rotation: 0,
      vRot: (Math.random() > 0.5 ? 1 : -1) * 7,
    })
    return
  }

  if (stage.value !== 'room' && stage.value !== 'internet') {
    return
  }

  halfBricksLeft.value -= 1
  throwRecoil = 1
  if (!breakageFlags.audioBroken) {
    audio.playThrow(power)
  }

  const clampedPower = Math.max(0.25, Math.min(1, power))
  const isStrong = clampedPower >= 0.75

  thrownBricks.push({
    id: nextId++,
    startX: logicalW * 0.76,
    startY: LOGICAL_H - 40,
    targetX: aimX,
    targetY: aimY,
    t: 0,
    duration: isStrong ? 0.24 : 0.34,
    power: clampedPower,
    rotation: 0,
    vRot: (Math.random() > 0.5 ? 1 : -1) * (12 + clampedPower * 10),
    piercing: isStrong,
    hitIds: [],
    done: false,
  })
}

function evaluateThrownCollisions(proj: ThrownHalfBrick, u: number): void {
  const x = proj.startX + (proj.targetX - proj.startX) * u
  const arcPeak = 130 * (1 - proj.power * 0.65)
  const y = proj.startY + (proj.targetY - proj.startY) * u - Math.sin(u * Math.PI) * arcPeak

  if (stage.value === 'internet') {
    if (u < 0.55) return
    for (const node of internetNodes) {
      if (node.state === 'destroyed') continue
      const nx = node.nx * logicalW + parallaxX * 0.55 + node.driftX
      const ny = node.ny * LOGICAL_H + parallaxY * 0.55 + node.driftY
      if (
        x >= nx - node.width / 2 - 14 &&
        x <= nx + node.width / 2 + 14 &&
        y >= ny - node.height / 2 - 14 &&
        y <= ny + node.height / 2 + 14
      ) {
        destroyInternetNode(node)
        proj.done = true
        return
      }
    }
    return
  }

  if (stage.value !== 'room') return

  const sorted = [...roomProps].sort((a, b) => b.depth - a.depth)
  for (const prop of sorted) {
    if (prop.state === 'destroyed') continue
    if (proj.hitIds.includes(prop.id)) continue

    const pos = getPropScreenPosition(prop, parallaxX, parallaxY)
    const hitMargin = 14
    const inside =
      x >= pos.x - prop.width / 2 - hitMargin &&
      x <= pos.x + prop.width / 2 + hitMargin &&
      y >= pos.y - prop.height / 2 - hitMargin &&
      y <= pos.y + prop.height / 2 + hitMargin

    if (!inside) continue

    const isWindowPierce = proj.piercing && prop.kind === 'window'
    if (u >= 0.68 || isWindowPierce) {
      proj.hitIds.push(prop.id)
      const dmg = proj.piercing ? 2 : 1
      damageProp(prop, dmg)

      if (!isWindowPierce) {
        proj.done = true
        return
      }
    }
  }
}

function emitComplete(): void {
  if (hasEmittedComplete) return
  hasEmittedComplete = true
  const pct = Math.round((destroyedCount.value / Math.max(1, totalProps.value)) * 100)
  emit('complete', {
    destructionPercent: pct,
    destroyedCount: destroyedCount.value,
    totalProps: totalProps.value,
    halfBricksUsed: initialHalfBricks.value - halfBricksLeft.value,
    halfBricksRemaining: halfBricksLeft.value,
    score: scoreTotal,
    rank: 'Légende du BTP',
    durationMs: Math.max(0, Math.round(performance.now() - startTimeMs)),
  })
}

function updateSimulation(dt: number): void {
  simTime += dt

  const targetPx = -((aimX - logicalW / 2) / Math.max(1, logicalW)) * 42
  const targetPy = -((aimY - LOGICAL_H / 2) / LOGICAL_H) * 24
  parallaxX += (targetPx - parallaxX) * Math.min(1, dt * 8)
  parallaxY += (targetPy - parallaxY) * Math.min(1, dt * 8)

  if (isCharging && halfBricksLeft.value > 0) {
    chargeDuration = Math.min(MAX_CHARGE_SEC, chargeDuration + dt)
  }
  throwRecoil = Math.max(0, throwRecoil - dt * 5.5)

  for (const p of roomProps) {
    if (p.flashTimer > 0) {
      p.flashTimer = Math.max(0, p.flashTimer - dt)
    }
  }

  for (const node of internetNodes) {
    if (node.flashTimer > 0) {
      node.flashTimer = Math.max(0, node.flashTimer - dt)
    }
    if (stage.value === 'internet' && breakageFlags.physicsBroken && node.state === 'intact') {
      node.driftX = Math.sin(simTime * 2.4 + node.id) * 26
      node.driftY = Math.cos(simTime * 1.9 + node.id * 1.7) * 18
      node.rot = Math.sin(simTime * 2.1 + node.id) * 0.12
    }
  }

  // Projectiles standards
  for (let i = thrownBricks.length - 1; i >= 0; i--) {
    const proj = thrownBricks[i]!
    proj.t += dt
    proj.rotation += proj.vRot * dt
    const u = Math.min(1, proj.t / proj.duration)

    evaluateThrownCollisions(proj, u)

    if (proj.done || u >= 1) {
      if (!proj.done && stage.value === 'room') {
        if (proj.targetY < LOGICAL_H * 0.72 && proj.targetY > LOGICAL_H * 0.08) {
          punchWallHole(proj.targetX, proj.targetY, proj.power)
          audio.playBrickBreak()
          shakeTime = Math.max(shakeTime, 0.12)
          shakeMagnitude = Math.max(shakeMagnitude, 4)
          spawnDebris(proj.targetX, proj.targetY, '#d9532f', 10, 'shard')
          addFloatingText(
            proj.power >= 0.75 ? 'PERCÉ!' : 'CRACK!',
            proj.targetX,
            proj.targetY - 12,
            '#fde047',
            0.9,
          )
        } else {
          spawnDebris(proj.targetX, proj.targetY, '#d9532f', 6, 'shard')
        }
      } else if (!proj.done && stage.value === 'internet') {
        spawnDebris(proj.targetX, proj.targetY, '#94a3b8', 5, 'shard')
      }
      thrownBricks.splice(i, 1)
    }
  }

  // Briques lancées dans le vide noir
  for (let i = voidBricks.length - 1; i >= 0; i--) {
    const vb = voidBricks[i]!
    vb.t += dt
    vb.rotation += vb.vRot * dt
    if (vb.t >= vb.duration) {
      voidBricks.splice(i, 1)
    }
  }

  // Machine à états de la Phase 3
  if (stage.value === 'room') {
    if (destroyedCount.value >= totalProps.value) {
      halfBricksLeft.value = Math.max(halfBricksLeft.value, 18)
      enterPortalDive()
    } else if (halfBricksLeft.value <= 0 && thrownBricks.length === 0) {
      isCharging = false
      chargeDuration = 0
      stage.value = 'finishing'
      finishTimer = 0.9
      addFloatingText('FINI !', logicalW / 2, LOGICAL_H * 0.36, '#fde047', 1.35)
    }
  } else if (stage.value === 'diving') {
    diveTimer -= dt
    if (diveTimer <= 0) {
      buildInternetNodes()
      breakageFlags = createFreshFlags()
      syncAudioMute()
      halfBricksLeft.value = Math.max(halfBricksLeft.value, 14)
      stage.value = 'internet'
      addFloatingText('CASSER INTERNET !', logicalW / 2, LOGICAL_H * 0.16, '#fde047', 1.3)
    }
  } else if (stage.value === 'internet') {
    if (bsodFlashTimer > 0) {
      bsodFlashTimer -= dt
      if (bsodFlashTimer <= 0) {
        stage.value = 'void'
        halfBricksLeft.value = 5
        voidThrowsMade = 0
        thrownBricks = []
        particles = []
        shockwaves = []
        floatingTexts = []
      }
    } else {
      const intactNodes = internetNodes.filter((n) => n.state === 'intact').length
      if (intactNodes === 0) {
        bsodFlashTimer = 0.35
        isCharging = false
        chargeDuration = 0
      } else if (halfBricksLeft.value <= 0 && thrownBricks.length === 0) {
        halfBricksLeft.value = 6
        addFloatingText('GLITCH +6!', logicalW * 0.25, LOGICAL_H * 0.8, '#38bdf8', 1.1)
      }
    }
  } else if (stage.value === 'void') {
    if (halfBricksLeft.value <= 0 && voidBricks.length === 0) {
      stage.value = 'finishing'
      finishTimer = 0.75
    }
  } else if (stage.value === 'finishing' && !hasEmittedComplete) {
    finishTimer -= dt
    if (finishTimer <= 0) {
      emitComplete()
    }
  }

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
    w.radius = 22 + (w.maxRadius - 22) * p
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

  const chargeRatio = Math.min(1, chargeDuration / MAX_CHARGE_SEC)

  if (stage.value === 'void' || (stage.value === 'finishing' && internetNodes.length > 0)) {
    const captionIdx = Math.min(VOID_CAPTIONS.length - 1, voidThrowsMade)
    const caption = VOID_CAPTIONS[captionIdx] ?? '...'
    drawVoidScene(
      ctx,
      logicalW,
      LOGICAL_H,
      voidBricks,
      halfBricksLeft.value,
      aimX,
      aimY,
      chargeRatio,
      throwRecoil,
      caption,
    )
    ctx.restore()
    return
  }

  const shakeX = shakeTime > 0 ? (Math.random() - 0.5) * 2 * shakeMagnitude : 0
  const shakeY = shakeTime > 0 ? (Math.random() - 0.5) * 2 * shakeMagnitude : 0
  ctx.translate(shakeX, shakeY)

  if (stage.value === 'internet') {
    drawInternetDesktop(
      ctx,
      logicalW,
      LOGICAL_H,
      breakageFlags,
      parallaxX,
      parallaxY,
      simTime,
    )

    for (const node of internetNodes) {
      drawInternetNode(
        ctx,
        node,
        logicalW,
        LOGICAL_H,
        breakageFlags,
        parallaxX,
        parallaxY,
        simTime,
      )
    }

    for (const proj of thrownBricks) {
      drawThrownHalfBrick(ctx, proj)
    }

    drawShockwaves(ctx, shockwaves)
    drawParticles(ctx, particles)
    drawFpsForeground(
      ctx,
      logicalW,
      LOGICAL_H,
      halfBricksLeft.value,
      aimX,
      aimY,
      chargeRatio,
      throwRecoil,
      parallaxX,
      parallaxY,
      breakageFlags,
    )
    drawFloatingTexts(ctx, floatingTexts)
    drawComicReticle(ctx, aimX, aimY, chargeRatio)

    // Flash BSOD juste avant le vide noir
    if (bsodFlashTimer > 0) {
      ctx.fillStyle = '#1d4ed8'
      ctx.fillRect(0, 0, logicalW, LOGICAL_H)
      ctx.fillStyle = '#ffffff'
      ctx.font = '900 48px monospace'
      ctx.textAlign = 'left'
      ctx.fillText(':(', logicalW * 0.14, LOGICAL_H * 0.32)
      ctx.font = '700 22px monospace'
      ctx.fillText('CRITICAL_INTERNET_DIED (0x00000404)', logicalW * 0.14, LOGICAL_H * 0.44)
    }

    ctx.restore()
    return
  }

  // Stages 'room', 'diving' (ou finishing anticipé)
  drawRoom25D(ctx, logicalW, LOGICAL_H, parallaxX, parallaxY, halftonePattern)
  drawWallHoles(ctx, wallHoles, logicalW, LOGICAL_H, parallaxX, parallaxY)

  const ordered = [...roomProps].sort((a, b) => a.depth - b.depth)
  for (const prop of ordered) {
    drawRoomProp(ctx, prop, parallaxX, parallaxY, simTime)
  }

  for (const proj of thrownBricks) {
    drawThrownHalfBrick(ctx, proj)
  }

  drawShockwaves(ctx, shockwaves)
  drawParticles(ctx, particles)

  drawFpsForeground(
    ctx,
    logicalW,
    LOGICAL_H,
    halfBricksLeft.value,
    aimX,
    aimY,
    chargeRatio,
    throwRecoil,
    parallaxX,
    parallaxY,
  )

  drawFloatingTexts(ctx, floatingTexts)
  drawComicReticle(ctx, aimX, aimY, chargeRatio)

  if (stage.value === 'diving') {
    const flashAlpha = Math.min(0.85, Math.max(0, (0.55 - diveTimer) * 1.4))
    ctx.fillStyle = `rgba(56, 189, 248, ${flashAlpha})`
    ctx.fillRect(0, 0, logicalW, LOGICAL_H)
  }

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
  if (!canvas) return { x: aimX, y: aimY }
  const rect = canvas.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return { x: aimX, y: aimY }
  return {
    x: ((clientX - rect.left) / rect.width) * logicalW,
    y: ((clientY - rect.top) / rect.height) * LOGICAL_H,
  }
}

function onPointerMove(e: PointerEvent): void {
  const pt = toLogicalCoords(e.clientX, e.clientY)
  aimX = pt.x
  aimY = pt.y
}

function onPointerDown(e: PointerEvent): void {
  audio.unlock()
  const pt = toLogicalCoords(e.clientX, e.clientY)
  aimX = pt.x
  aimY = pt.y

  if (halfBricksLeft.value > 0 && stage.value !== 'diving' && stage.value !== 'finishing') {
    isCharging = true
    chargeDuration = 0
  }
}

function onPointerRelease(): void {
  if (!isCharging) return
  isCharging = false
  const ratio = Math.min(1, chargeDuration / MAX_CHARGE_SEC)
  const power = ratio < 0.25 ? 0.25 : ratio
  chargeDuration = 0
  launchHalfBrick(power)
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

  window.addEventListener('pointerup', onPointerRelease)
  window.addEventListener('pointercancel', onPointerRelease)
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
  window.removeEventListener('pointerup', onPointerRelease)
  window.removeEventListener('pointercancel', onPointerRelease)
  audio.dispose()
})
</script>

<template>
  <div class="fps-shell">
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
.fps-shell {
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
