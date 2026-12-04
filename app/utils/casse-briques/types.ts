export type BrickKind = 'standard' | 'reinforced' | 'tnt' | 'bonus'

export interface CollectedBrick {
  id: number
  kind: BrickKind
  color: string
  shadeColor: string
}

export interface Phase1CompletePayload {
  totalBricks: number
  bricksList: CollectedBrick[]
  durationMs: number
}

export type PowerUpType = 'grenades' | 'rocket' | 'wide-paddle'

export interface Brick {
  id: number
  row: number
  col: number
  x: number
  y: number
  width: number
  height: number
  kind: BrickKind
  hp: number
  maxHp: number
  color: string
  shadeColor: string
  yieldCount: number
  flashTimer: number
  alive: boolean
}

export interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  speed: number
  trail: Array<{ x: number; y: number }>
}

export interface Paddle {
  x: number
  y: number
  width: number
  targetWidth: number
  baseWidth: number
  height: number
  hitSquash: number
}

export interface PowerUpCapsule {
  id: number
  x: number
  y: number
  vy: number
  width: number
  height: number
  type: PowerUpType
  wobblePhase: number
}

export interface Grenade {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  rotation: number
  vRot: number
  bouncesLeft: number
  fuseTimer: number
}

export interface Rocket {
  id: number
  x: number
  y: number
  vy: number
  width: number
  height: number
  smokeTimer: number
}

export interface FlyingBrick {
  id: number
  kind: BrickKind
  color: string
  shadeColor: string
  startX: number
  startY: number
  ctrlX: number
  ctrlY: number
  targetX: number
  targetY: number
  t: number
  duration: number
  rotation: number
  vRot: number
  width: number
  height: number
}

export interface PiledBrick {
  x: number
  y: number
  width: number
  height: number
  rotation: number
  color: string
  shadeColor: string
  kind: BrickKind
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  strokeColor: string
  life: number
  maxLife: number
  gravity: number
  shape: 'circle' | 'shard' | 'smoke'
}

export interface Shockwave {
  x: number
  y: number
  radius: number
  maxRadius: number
  life: number
  maxLife: number
  color: string
}

export interface FloatingText {
  text: string
  x: number
  y: number
  vy: number
  life: number
  maxLife: number
  color: string
  scale: number
  angle: number
}

// --- Phase 2 : Tranchage Ninja ---

export interface Phase2CompletePayload {
  halfBricks: number
  slicedCount: number
  missedCount: number
  bombsHit: number
  maxCombo: number
  durationMs: number
}

export type SliceItemKind = 'brick' | 'bomb'

export interface SliceTarget {
  id: number
  kind: SliceItemKind
  x: number
  y: number
  vx: number
  vy: number
  width: number
  height: number
  radius: number
  rotation: number
  vRot: number
  color: string
  shadeColor: string
  sliced: boolean
  missed: boolean
}

export interface HalfBrickPiece {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  width: number
  height: number
  rotation: number
  vRot: number
  color: string
  shadeColor: string
  side: 'left' | 'right'
  settled: boolean
}

export interface SliceTrailPoint {
  x: number
  y: number
  life: number
  maxLife: number
}

// --- Phase 3 : Vue FPS 2.5D ---

export interface Phase3CompletePayload {
  destructionPercent: number
  destroyedCount: number
  totalProps: number
  halfBricksUsed: number
  halfBricksRemaining: number
  score: number
  rank: string
  durationMs: number
}

export type RoomPropKind =
  | 'window'
  | 'vase'
  | 'mug'
  | 'chandelier'
  | 'pc'
  | 'tv'
  | 'router'
  | 'painting'
  | 'bookshelf'
  | 'tv-stand'
  | 'tnt-crate'
  | 'power-strip'

export interface RoomProp {
  id: number
  kind: RoomPropKind
  label: string
  x: number
  y: number
  width: number
  height: number
  depth: number
  hp: number
  maxHp: number
  tiltAngle: number
  state: 'intact' | 'damaged' | 'destroyed'
  flashTimer: number
  points: number
  isExplosive?: boolean
  explosionRadius?: number
  webTag?: string
}

export interface ThrownHalfBrick {
  id: number
  startX: number
  startY: number
  targetX: number
  targetY: number
  t: number
  duration: number
  power: number
  rotation: number
  vRot: number
  piercing: boolean
  hitIds: number[]
  done: boolean
}

export interface WallHole {
  id: number
  nx: number
  ny: number
  radius: number
  spikes: number[]
  showExterior: boolean
  cracks: Array<{ angle: number; len: number }>
}

// --- Phase 3 suite : Casser Internet & Le Vide ---

export type InternetNodeKind = 'css' | 'assets' | 'fonts' | 'audio' | 'physics' | 'dom' | 'kernel'

export interface InternetNode {
  id: number
  kind: InternetNodeKind
  label: string
  glitchLabel: string
  nx: number
  ny: number
  width: number
  height: number
  state: 'intact' | 'destroyed'
  flashTimer: number
  driftX: number
  driftY: number
  rot: number
}

export interface BreakageFlags {
  cssBroken: boolean
  assetsBroken: boolean
  fontsBroken: boolean
  audioBroken: boolean
  physicsBroken: boolean
  domBroken: boolean
}

export interface VoidBrick {
  id: number
  startX: number
  startY: number
  targetX: number
  targetY: number
  t: number
  duration: number
  rotation: number
  vRot: number
}
