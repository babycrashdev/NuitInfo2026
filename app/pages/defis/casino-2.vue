<script setup lang="ts">
import type * as THREE from 'three'
import type { PlayingCard } from '~/utils/casinoCards'
import type { Hand3DController } from '~/utils/casino3d/hand3d'
import type { Casino3DWorld } from '~/utils/casino3d/worldBuilder'
import type { ScratchCardRound, ScratchTicketConfig } from '~/utils/scratchTickets'
import {
  comparePokerEvaluations,
  createShuffledDeck,
  evaluateBestPokerHand,
  scoreBlackjackHand,
} from '~/utils/casinoCards'
import { createFirstPersonHand } from '~/utils/casino3d/hand3d'
import {
  EUROPEAN_WHEEL_ORDER,
  getPlayingCardTexture,
  ROULETTE_REDS,
} from '~/utils/casino3d/textures'
import { buildCasino3DWorld, SLOT_GLYPHS } from '~/utils/casino3d/worldBuilder'
import { generateScratchRound } from '~/utils/scratchTickets'

definePageMeta({
  alias: ['/casino/2', '/caisno/2'],
  layout: false,
})

type FocusMode = 'explore' | 'vitrine' | 'scratching' | 'blackjack' | 'roulette' | 'poker' | 'slots'

type NearbyPrompt =
  | { kind: 'doors'; label: string }
  | { kind: 'accueil'; label: string }
  | { kind: 'vitrine'; label: string }
  | { kind: 'blackjack'; label: string }
  | { kind: 'roulette'; label: string }
  | { kind: 'poker'; label: string }
  | { kind: 'slots'; label: string }

const containerRef = ref<HTMLDivElement | null>(null)
const hasEntered = ref(false)
const isLocked = ref(false)
const isDraggingLook = ref(false)
const focusMode = ref<FocusMode>('explore')

const coins = ref(100)
const coinDelta = ref<number | null>(null)
const doorsOpen = ref(false)
const showWelcomeDialog = ref(false)
const nearbyPrompt = ref<NearbyPrompt | null>(null)
const statusToast = ref<string | null>(null)

// --- Vitrine & Ticket 3D ---
const hoveredVitrineTicket = ref<ScratchTicketConfig | null>(null)
const activeScratchTicket = ref<ScratchTicketConfig | null>(null)
const activeScratchRound = ref<ScratchCardRound | null>(null)
const scratchRevealed = ref(false)
const scratchPercent = ref(0)

// --- Blackjack 3D ---
const bjBet = ref(10)
const bjPhase = ref<'betting' | 'playing' | 'dealer' | 'finished'>('betting')
const bjShoe = ref<PlayingCard[]>(createShuffledDeck(6))
const bjPlayer = ref<PlayingCard[]>([])
const bjDealer = ref<PlayingCard[]>([])
const bjMessage = ref('Choisis ta mise et distribue.')

// --- Roulette 3D (panel complet multi-mises + TV 3D) ---
const rlSelectedChip = ref(5)
const rlBets = ref<Record<string, number>>({})
const rlHistory = ref<number[]>([])
const rlSpinning = ref(false)
const rlMessage = ref('Pose un ou plusieurs jetons sur le tapis, puis lance !')

const rlTotalStake = computed(() => Object.values(rlBets.value).reduce((s, v) => s + v, 0))
const rlAvailableCoins = computed(() => coins.value - rlTotalStake.value)

const RL_DOZEN_COL = [
  { key: 'dozen1', label: '1–12' },
  { key: 'dozen2', label: '13–24' },
  { key: 'dozen3', label: '25–36' },
  { key: 'col1', label: 'Col 1' },
  { key: 'col2', label: 'Col 2' },
  { key: 'col3', label: 'Col 3' },
]

const RL_EVEN = [
  { key: 'low', label: '1–18', cls: '' },
  { key: 'even', label: 'Pair', cls: '' },
  { key: 'red', label: 'Rouge', cls: 'is-red' },
  { key: 'black', label: 'Noir', cls: 'is-black' },
  { key: 'odd', label: 'Impair', cls: '' },
  { key: 'high', label: '19–36', cls: '' },
]

// --- Poker 3D (avec avancement physique de jetons 3D) ---
const pkBlind = ref(10)
const pkStreet = ref<'idle' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown'>('idle')
const pkDeck = ref<PlayingCard[]>([])
const pkPlayer = ref<PlayingCard[]>([])
const pkDealer = ref<PlayingCard[]>([])
const pkBoard = ref<PlayingCard[]>([])
const pkPot = ref(0)
const pkMessage = ref('Avance tes jetons pour lancer la main.')

// --- Machine à sous 777 3D ---
const slotBet = ref(10)
const slotSpinning = ref(false)
const isHoveringLever = ref(false)
const isDraggingLeverUi = ref(false)
const slotMessage = ref('Attrape le levier rouge à droite et tire-le vers le bas !')

const formattedCoins = computed(() => new Intl.NumberFormat('fr-FR').format(coins.value))
const bjPlayerTotal = computed(() => scoreBlackjackHand(bjPlayer.value).total)
const bjDealerTotal = computed(() => scoreBlackjackHand(bjDealer.value).total)
const pkHandLabel = computed(() =>
  pkPlayer.value.length ? evaluateBestPokerHand([...pkPlayer.value, ...pkBoard.value]).label : '',
)

let deltaTimer: ReturnType<typeof setTimeout> | null = null
let toastTimer: ReturnType<typeof setTimeout> | null = null

function updateCoins(delta: number) {
  if (delta === 0) return
  coins.value = Math.max(0, coins.value + delta)
  coinDelta.value = delta
  if (deltaTimer) clearTimeout(deltaTimer)
  deltaTimer = setTimeout(() => (coinDelta.value = null), 1500)
}

function showToast(msg: string) {
  statusToast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (statusToast.value = null), 2400)
}

// Ponts vers la scène Three.js
let cleanupScene: (() => void) | null = null
let requestLockFn: (() => void) | null = null
let exitLockFn: (() => void) | null = null
let syncBjCards3D: (() => void) | null = null
let syncPokerCards3D: (() => void) | null = null
let slidePokerChip3D: ((amount: number) => void) | null = null
let triggerRouletteSpin3D: ((winIdx: number) => void) | null = null
let updateRouletteTv3D: ((history: number[], text?: string) => void) | null = null
let triggerSlotSpin3D: ((targets: [number, number, number], isWin: boolean) => void) | null = null
let mountScratchTicket3D: ((ticket: ScratchTicketConfig, round: ScratchCardRound) => void) | null = null
let revealScratchTicket3D: (() => void) | null = null
let unmountScratchTicket3D: (() => void) | null = null
let triggerHandPose: ((pose: 'idle' | 'point' | 'push' | 'grab' | 'scratch', durationMs?: number) => void) | null = null

// ==================== BLACKJACK 3D ====================
function bjDraw(hidden = false): PlayingCard {
  if (bjShoe.value.length < 36) bjShoe.value = createShuffledDeck(6)
  return { ...bjShoe.value.pop()!, hidden }
}

function bjStart() {
  if (coins.value < bjBet.value) return
  updateCoins(-bjBet.value)
  triggerHandPose?.('grab', 420)
  bjPlayer.value = [bjDraw(), bjDraw()]
  bjDealer.value = [bjDraw(), bjDraw(true)]
  bjPhase.value = 'playing'
  bjMessage.value = 'Tirer, Rester, Doubler ou Abandon ?'
  syncBjCards3D?.()

  if (scoreBlackjackHand(bjPlayer.value).total === 21) {
    bjDealer.value[1]!.hidden = false
    bjPhase.value = 'finished'
    syncBjCards3D?.()
    if (scoreBlackjackHand(bjDealer.value).total === 21) {
      updateCoins(bjBet.value)
      bjMessage.value = 'Double Blackjack — mise rendue.'
    }
    else {
      const payout = Math.round(bjBet.value * 2.5)
      updateCoins(payout)
      bjMessage.value = `BLACKJACK 3:2 ! +${payout - bjBet.value} C !`
    }
  }
}

function bjHit() {
  if (bjPhase.value !== 'playing') return
  triggerHandPose?.('point', 260)
  bjPlayer.value.push(bjDraw())
  syncBjCards3D?.()
  if (bjPlayerTotal.value > 21) {
    bjDealer.value[1]!.hidden = false
    bjPhase.value = 'finished'
    bjMessage.value = `Dépassé (${bjPlayerTotal.value}) — la banque gagne.`
    syncBjCards3D?.()
  }
  else if (bjPlayerTotal.value === 21) {
    bjStand()
  }
}

function bjDouble() {
  if (bjPhase.value !== 'playing' || bjPlayer.value.length !== 2 || coins.value < bjBet.value) return
  updateCoins(-bjBet.value)
  bjBet.value *= 2
  triggerHandPose?.('push', 320)
  bjPlayer.value.push(bjDraw())
  syncBjCards3D?.()
  if (bjPlayerTotal.value > 21) {
    bjDealer.value[1]!.hidden = false
    bjPhase.value = 'finished'
    bjMessage.value = `Doublé et dépassé (${bjPlayerTotal.value}).`
    syncBjCards3D?.()
  }
  else {
    bjStand()
  }
}

function bjSurrender() {
  if (bjPhase.value !== 'playing' || bjPlayer.value.length !== 2) return
  const refund = Math.floor(bjBet.value / 2)
  updateCoins(refund)
  bjDealer.value[1]!.hidden = false
  bjPhase.value = 'finished'
  bjMessage.value = `Abandon — ${refund} C rendus (50 %).`
  syncBjCards3D?.()
}

function bjStand() {
  if (bjPhase.value !== 'playing') return
  bjPhase.value = 'dealer'
  bjDealer.value[1]!.hidden = false
  syncBjCards3D?.()

  const step = () => {
    if (scoreBlackjackHand(bjDealer.value).total < 17) {
      bjDealer.value.push(bjDraw())
      syncBjCards3D?.()
      setTimeout(step, 460)
      return
    }
    bjPhase.value = 'finished'
    const p = bjPlayerTotal.value
    const d = bjDealerTotal.value
    if (d > 21 || p > d) {
      updateCoins(bjBet.value * 2)
      bjMessage.value = d > 21 ? `Banque dépassée (${d}) ! +${bjBet.value} C !` : `${p} bat ${d} ! +${bjBet.value} C !`
    }
    else if (p === d) {
      updateCoins(bjBet.value)
      bjMessage.value = `Égalité (${p}) — mise rendue.`
    }
    else {
      bjMessage.value = `La banque gagne (${d} contre ${p}).`
    }
  }
  setTimeout(step, 420)
}

function bjReset() {
  bjPlayer.value = []
  bjDealer.value = []
  bjPhase.value = 'betting'
  bjMessage.value = 'Choisis ta mise et distribue.'
  syncBjCards3D?.()
}

// ==================== ROULETTE 3D (MULTI-MISES + TV) ====================
function rlColor(n: number): 'green' | 'red' | 'black' {
  if (n === 0) return 'green'
  return ROULETTE_REDS.has(n) ? 'red' : 'black'
}

function rlAddBet(key: string) {
  if (rlSpinning.value || rlAvailableCoins.value < rlSelectedChip.value) return
  rlBets.value[key] = (rlBets.value[key] ?? 0) + rlSelectedChip.value
}

function rlClearBets() {
  if (rlSpinning.value) return
  rlBets.value = {}
}

function rlDoubleBets() {
  if (rlSpinning.value || rlTotalStake.value === 0 || rlTotalStake.value * 2 > coins.value) return
  const next: Record<string, number> = {}
  for (const [k, v] of Object.entries(rlBets.value)) next[k] = v * 2
  rlBets.value = next
}

function rlMultiplier(key: string, n: number): number {
  if (key.startsWith('n-')) return Number(key.slice(2)) === n ? 36 : 0
  if (n === 0) return 0
  if (key === 'red') return ROULETTE_REDS.has(n) ? 2 : 0
  if (key === 'black') return !ROULETTE_REDS.has(n) ? 2 : 0
  if (key === 'even') return n % 2 === 0 ? 2 : 0
  if (key === 'odd') return n % 2 === 1 ? 2 : 0
  if (key === 'low') return n <= 18 ? 2 : 0
  if (key === 'high') return n >= 19 ? 2 : 0
  if (key === 'dozen1') return n <= 12 ? 3 : 0
  if (key === 'dozen2') return n >= 13 && n <= 24 ? 3 : 0
  if (key === 'dozen3') return n >= 25 ? 3 : 0
  if (key === 'col1') return n % 3 === 1 ? 3 : 0
  if (key === 'col2') return n % 3 === 2 ? 3 : 0
  if (key === 'col3') return n % 3 === 0 ? 3 : 0
  return 0
}

function rlSpin() {
  if (rlSpinning.value || rlTotalStake.value === 0 || rlTotalStake.value > coins.value) return
  const stake = rlTotalStake.value
  const activeBets = { ...rlBets.value }
  updateCoins(-stake)
  triggerHandPose?.('push', 380)

  rlSpinning.value = true
  rlMessage.value = 'Rien ne va plus ! La roue 3D tourne…'
  const winIdx = Math.floor(Math.random() * EUROPEAN_WHEEL_ORDER.length)
  const winNum = EUROPEAN_WHEEL_ORDER[winIdx]!
  triggerRouletteSpin3D?.(winIdx)

  setTimeout(() => {
    rlSpinning.value = false
    rlHistory.value = [winNum, ...rlHistory.value].slice(0, 12)
    let totalReturn = 0
    for (const [k, amt] of Object.entries(activeBets)) {
      totalReturn += amt * rlMultiplier(k, winNum)
    }

    const col = winNum === 0 ? 'Vert' : ROULETTE_REDS.has(winNum) ? 'Rouge' : 'Noir'
    if (totalReturn > 0) {
      updateCoins(totalReturn)
      rlMessage.value = `N° ${winNum} (${col}) ! Tu encaisses +${totalReturn} C !`
      updateRouletteTv3D?.(rlHistory.value, `GAIN +${totalReturn} C !`)
    }
    else {
      rlMessage.value = `N° ${winNum} (${col}) — la table encaisse.`
      updateRouletteTv3D?.(rlHistory.value, `${winNum} ${col.toUpperCase()}`)
    }
    rlBets.value = {}
  }, 3400)
}

// ==================== POKER 3D (AVEC JETONS QUI GLISSENT) ====================
function pkStart() {
  if (coins.value < pkBlind.value) return
  updateCoins(-pkBlind.value)
  triggerHandPose?.('push', 360)
  slidePokerChip3D?.(pkBlind.value)

  pkDeck.value = createShuffledDeck(1)
  pkPlayer.value = [pkDeck.value.pop()!, pkDeck.value.pop()!]
  pkDealer.value = [
    { ...pkDeck.value.pop()!, hidden: true },
    { ...pkDeck.value.pop()!, hidden: true },
  ]
  pkBoard.value = []
  pkPot.value = pkBlind.value * 2
  pkStreet.value = 'preflop'
  pkMessage.value = `Preflop · Pot ${pkPot.value} C — Avance des jetons ou Parole.`
  syncPokerCards3D?.()
}

function pkAdvance(raiseExtra = 0) {
  if (pkStreet.value === 'idle' || pkStreet.value === 'showdown') return
  if (raiseExtra > 0) {
    if (coins.value < raiseExtra) return
    updateCoins(-raiseExtra)
    pkPot.value += raiseExtra * 2
    triggerHandPose?.('push', 380)
    slidePokerChip3D?.(raiseExtra)
  }

  if (pkStreet.value === 'preflop') {
    pkBoard.value = [pkDeck.value.pop()!, pkDeck.value.pop()!, pkDeck.value.pop()!]
    pkStreet.value = 'flop'
  }
  else if (pkStreet.value === 'flop') {
    pkBoard.value.push(pkDeck.value.pop()!)
    pkStreet.value = 'turn'
  }
  else if (pkStreet.value === 'turn') {
    pkBoard.value.push(pkDeck.value.pop()!)
    pkStreet.value = 'river'
  }
  else if (pkStreet.value === 'river') {
    pkDealer.value.forEach(c => (c.hidden = false))
    pkStreet.value = 'showdown'
    const pEv = evaluateBestPokerHand([...pkPlayer.value, ...pkBoard.value])
    const dEv = evaluateBestPokerHand([...pkDealer.value, ...pkBoard.value])
    const cmp = comparePokerEvaluations(pEv, dEv)
    if (cmp > 0) {
      updateCoins(pkPot.value)
      pkMessage.value = `Victoire ! ${pEv.label} bat ${dEv.label} (+${pkPot.value} C) !`
    }
    else if (cmp < 0) {
      pkMessage.value = `Le Croupier gagne (${dEv.label} contre ${pEv.label}).`
    }
    else {
      const half = Math.floor(pkPot.value / 2)
      updateCoins(half)
      pkMessage.value = `Égalité (${pEv.label}) — pot partagé (+${half} C).`
    }
    syncPokerCards3D?.()
    return
  }

  pkMessage.value = `${pkStreet.value.toUpperCase()} · Pot ${pkPot.value} C.`
  syncPokerCards3D?.()
}

function pkFold() {
  if (pkStreet.value === 'idle' || pkStreet.value === 'showdown') return
  pkDealer.value.forEach(c => (c.hidden = false))
  pkStreet.value = 'showdown'
  pkMessage.value = 'Tu te couches — le Croupier prend le pot.'
  syncPokerCards3D?.()
}

function pkReset() {
  pkPlayer.value = []
  pkDealer.value = []
  pkBoard.value = []
  pkPot.value = 0
  pkStreet.value = 'idle'
  pkMessage.value = 'Avance tes jetons pour lancer la main.'
  syncPokerCards3D?.()
}

// ==================== MACHINE À SOUS 777 3D CALIBRÉE ====================
const SLOT_WEIGHTS = [2, 3, 5, 7, 7, 10]
const SLOT_MULTS = [50, 25, 12, 8, 5, 3]

function pickSlotIndex(): number {
  const total = SLOT_WEIGHTS.reduce((a, b) => a + b, 0)
  let r = Math.random() * total
  for (let i = 0; i < SLOT_WEIGHTS.length; i++) {
    r -= SLOT_WEIGHTS[i]!
    if (r <= 0) return i
  }
  return SLOT_WEIGHTS.length - 1
}

function slotPull() {
  if (slotSpinning.value || coins.value < slotBet.value) return
  const stake = slotBet.value
  updateCoins(-stake)
  triggerHandPose?.('grab', 420)
  slotSpinning.value = true
  slotMessage.value = 'Les rouleaux 3D tournent…'

  const targets: [number, number, number] = [pickSlotIndex(), pickSlotIndex(), pickSlotIndex()]
  const [a, b, c] = targets
  let mult = 0
  if (a === b && b === c) mult = SLOT_MULTS[a]!
  else {
    const cherries = targets.filter(i => i === 4).length
    if (cherries === 2) mult = 2
    else if (cherries === 1) mult = 1
  }

  triggerSlotSpin3D?.(targets, mult > 0)

  setTimeout(() => {
    slotSpinning.value = false
    if (mult > 0) {
      const payout = stake * mult
      updateCoins(payout)
      slotMessage.value = `${SLOT_GLYPHS[a]} ${SLOT_GLYPHS[b]} ${SLOT_GLYPHS[c]} — Gagné +${payout} C (×${mult}) !`
    }
    else {
      slotMessage.value = `${SLOT_GLYPHS[a]} ${SLOT_GLYPHS[b]} ${SLOT_GLYPHS[c]} — retente ta chance !`
    }
  }, 2150)
}

// ==================== TICKETS 3D ====================
function start3DScratch(ticket: ScratchTicketConfig) {
  if (ticket.price > 0) {
    if (coins.value < ticket.price) {
      showToast(`Il te faut ${ticket.price} C ! Les 2 premiers tickets sont gratuits.`)
      return
    }
    updateCoins(-ticket.price)
  }
  const round = generateScratchRound(ticket)
  activeScratchTicket.value = ticket
  activeScratchRound.value = round
  scratchRevealed.value = false
  scratchPercent.value = 0
  focusMode.value = 'scratching'
  mountScratchTicket3D?.(ticket, round)
}

function reveal3DScratch() {
  if (!activeScratchRound.value || scratchRevealed.value) return
  scratchRevealed.value = true
  scratchPercent.value = 100
  revealScratchTicket3D?.()
  if (activeScratchRound.value.prize > 0) {
    updateCoins(activeScratchRound.value.prize)
  }
}

function closeScratchToVitrine() {
  unmountScratchTicket3D?.()
  activeScratchTicket.value = null
  activeScratchRound.value = null
  scratchRevealed.value = false
  focusMode.value = 'vitrine'
}

function standUpToExplore() {
  unmountScratchTicket3D?.()
  activeScratchTicket.value = null
  activeScratchRound.value = null
  hoveredVitrineTicket.value = null
  isHoveringLever.value = false
  isDraggingLeverUi.value = false
  focusMode.value = 'explore'
  requestLockFn?.()
}

function enterFocusMode(mode: Exclude<FocusMode, 'explore' | 'scratching'>) {
  showWelcomeDialog.value = false
  exitLockFn?.()
  focusMode.value = mode
}

function triggerNearbyAction() {
  const p = nearbyPrompt.value
  if (!p) return
  if (p.kind === 'doors') {
    triggerHandPose?.('push', 600)
    doorsOpen.value = !doorsOpen.value
  }
  else if (p.kind === 'accueil') {
    showWelcomeDialog.value = !showWelcomeDialog.value
  }
  else {
    enterFocusMode(p.kind)
  }
}

// ==================== INITIALISATION THREE.JS ====================
let prevHtmlOverflow = ''
let prevBodyOverflow = ''
let prevBodyMargin = ''

async function initScene() {
  const container = containerRef.value
  if (!container) return

  const THREEMod = await import('three')

  const scene = new THREEMod.Scene()
  scene.background = new THREEMod.Color('#18111a')
  scene.fog = new THREEMod.FogExp2('#1b0f14', 0.015)

  const camera = new THREEMod.PerspectiveCamera(
    70,
    container.clientWidth / Math.max(1, container.clientHeight),
    0.05,
    120,
  )
  const EYE_HEIGHT = 1.72
  camera.position.set(0, EYE_HEIGHT, 19.5)
  camera.rotation.order = 'YXZ'
  scene.add(camera)

  const renderer = new THREEMod.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(container.clientWidth, container.clientHeight)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREEMod.PCFSoftShadowMap
  renderer.toneMapping = THREEMod.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
  container.appendChild(renderer.domElement)

  const world: Casino3DWorld = buildCasino3DWorld(THREEMod, scene, () => doorsOpen.value)
  const hand3D: Hand3DController = createFirstPersonHand(THREEMod)
  camera.add(hand3D.group)
  updateRouletteTv3D = world.updateRouletteTv

  // --- Ticket 3D avec animation d'arrivée en main ---
  const scratchRig = new THREEMod.Group()
  scratchRig.visible = false
  camera.add(scratchRig)

  const ticketTargetPos = new THREEMod.Vector3(0, 0.02, -0.76)
  const ticketTargetRot = new THREEMod.Euler(0, 0, 0)
  let ticketAnimProgress = 1

  let foilCanvas: HTMLCanvasElement | null = null
  let foilCtx: CanvasRenderingContext2D | null = null
  let foilTexture: THREE.CanvasTexture | null = null
  let foilMesh: THREE.Mesh | null = null
  let isScratching3D = false
  let scratchStrokeCount = 0

  mountScratchTicket3D = (ticket, round) => {
    while (scratchRig.children.length) scratchRig.remove(scratchRig.children[0]!)

    const baseCanvas = document.createElement('canvas')
    baseCanvas.width = 512
    baseCanvas.height = 360
    const bctx = baseCanvas.getContext('2d')!
    const grad = bctx.createLinearGradient(0, 0, 512, 360)
    grad.addColorStop(0, ticket.primaryColor)
    grad.addColorStop(1, ticket.secondaryColor)
    bctx.fillStyle = grad
    bctx.fillRect(0, 0, 512, 360)
    bctx.strokeStyle = ticket.accentColor
    bctx.lineWidth = 10
    bctx.strokeRect(10, 10, 492, 340)

    bctx.fillStyle = ticket.accentColor
    bctx.font = '900 30px Georgia, serif'
    bctx.textAlign = 'center'
    bctx.fillText(`${ticket.badge}  ${ticket.name.toUpperCase()}  ${ticket.badge}`, 256, 52)
    bctx.fillStyle = 'rgba(255,248,232,0.92)'
    bctx.font = '600 16px system-ui, sans-serif'
    bctx.fillText(round.headerLabel ? `${round.headerLabel} : ${round.headerValue}` : ticket.subtitle, 256, 84)

    bctx.fillStyle = '#140c10'
    bctx.fillRect(36, 106, 440, 214)

    const cols = round.cells.length <= 4 ? 2 : 3
    const rows = Math.ceil(round.cells.length / cols)
    const cw = 420 / cols
    const ch = 196 / rows
    round.cells.forEach((cell, idx) => {
      const col = idx % cols
      const row = Math.floor(idx / cols)
      const cx = 46 + col * cw + cw / 2
      const cy = 115 + row * ch + ch / 2
      bctx.fillStyle = cell.highlight ? 'rgba(246, 204, 104, 0.28)' : 'rgba(255,255,255,0.06)'
      bctx.fillRect(46 + col * cw + 6, 115 + row * ch + 6, cw - 12, ch - 12)
      bctx.fillStyle = '#fff8e8'
      bctx.font = '800 34px system-ui, sans-serif'
      bctx.fillText(cell.main, cx, cy + (cell.sub ? -4 : 10))
      if (cell.sub) {
        bctx.fillStyle = ticket.accentColor
        bctx.font = '700 16px system-ui, sans-serif'
        bctx.fillText(cell.sub, cx, cy + 24)
      }
    })

    const baseTex = new THREEMod.CanvasTexture(baseCanvas)
    baseTex.colorSpace = THREEMod.SRGBColorSpace
    const cardBody = new THREEMod.Mesh(
      new THREEMod.BoxGeometry(0.62, 0.44, 0.014),
      [
        new THREEMod.MeshStandardMaterial({ color: ticket.secondaryColor }),
        new THREEMod.MeshStandardMaterial({ color: ticket.secondaryColor }),
        new THREEMod.MeshStandardMaterial({ color: ticket.secondaryColor }),
        new THREEMod.MeshStandardMaterial({ color: ticket.secondaryColor }),
        new THREEMod.MeshStandardMaterial({ map: baseTex, roughness: 0.35 }),
        new THREEMod.MeshStandardMaterial({ color: ticket.secondaryColor }),
      ],
    )
    scratchRig.add(cardBody)

    foilCanvas = document.createElement('canvas')
    foilCanvas.width = 440
    foilCanvas.height = 214
    foilCtx = foilCanvas.getContext('2d', { willReadFrequently: true })!
    const fGrad = foilCtx.createLinearGradient(0, 0, 440, 214)
    if (ticket.foilStyle === 'gold') {
      fGrad.addColorStop(0, '#f5e0a0')
      fGrad.addColorStop(0.5, '#c99738')
      fGrad.addColorStop(1, '#f2d57c')
    }
    else {
      fGrad.addColorStop(0, '#e8edf3')
      fGrad.addColorStop(0.5, '#9ba6b4')
      fGrad.addColorStop(1, '#dce3ec')
    }
    foilCtx.fillStyle = fGrad
    foilCtx.fillRect(0, 0, 440, 214)
    foilCtx.fillStyle = 'rgba(30,22,14,0.75)'
    foilCtx.font = '800 22px system-ui, sans-serif'
    foilCtx.textAlign = 'center'
    foilCtx.fillText('GRATTEZ ICI EN 3D', 220, 114)

    foilTexture = new THREEMod.CanvasTexture(foilCanvas)
    foilTexture.colorSpace = THREEMod.SRGBColorSpace
    foilMesh = new THREEMod.Mesh(
      new THREEMod.PlaneGeometry(0.532, 0.26),
      new THREEMod.MeshStandardMaterial({ map: foilTexture, transparent: true, roughness: 0.28, metalness: 0.6 }),
    )
    foilMesh.position.set(0, -0.04, 0.011)
    scratchRig.add(foilMesh)

    // Démarre loin/incliné pour l'animation de prise en main depuis la vitrine !
    scratchRig.position.set(-0.25, -0.26, -1.38)
    scratchRig.rotation.set(0.35, 0.65, -0.18)
    scratchRig.scale.setScalar(0.52)
    scratchRig.visible = true
    ticketAnimProgress = 0
    scratchStrokeCount = 0
  }

  revealScratchTicket3D = () => {
    if (foilMesh) foilMesh.visible = false
  }

  unmountScratchTicket3D = () => {
    scratchRig.visible = false
    foilMesh = null
    foilCanvas = null
    foilCtx = null
    foilTexture = null
    isScratching3D = false
  }

  // --- Cartes 3D agrandies et inclinées pour une lisibilité parfaite ---
  function renderCardsOnGroup(
    group: THREE.Group,
    rows: Array<{ cards: PlayingCard[]; xOffset: number; tilt?: number; scale?: number }>,
  ) {
    while (group.children.length) group.remove(group.children[0]!)
    const sideMat = new THREEMod.MeshStandardMaterial({ color: '#ece6da' })
    for (const row of rows) {
      const sc = row.scale ?? 1
      const cardGeo = new THREEMod.BoxGeometry(0.32 * sc, 0.01, 0.44 * sc)
      const count = row.cards.length
      row.cards.forEach((c, idx) => {
        const tex = getPlayingCardTexture(THREEMod, c)
        const topMat = new THREEMod.MeshStandardMaterial({ map: tex, roughness: 0.32 })
        const mesh = new THREEMod.Mesh(cardGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat])
        const zOff = (idx - (count - 1) / 2) * (0.37 * sc)
        mesh.position.set(row.xOffset, 0.04 + idx * 0.004, zOff)
        mesh.rotation.y = Math.PI / 2
        if (row.tilt) mesh.rotation.z = row.tilt
        group.add(mesh)
      })
    }
  }

  syncBjCards3D = () => {
    renderCardsOnGroup(world.bjCardsGroup, [
      { cards: bjDealer.value, xOffset: 0.42, tilt: 0.14, scale: 1.08 },
      { cards: bjPlayer.value, xOffset: -0.44, tilt: 0.24, scale: 1.12 },
    ])
  }

  syncPokerCards3D = () => {
    renderCardsOnGroup(world.pokerCardsGroup, [
      { cards: pkDealer.value, xOffset: 0.62, tilt: 0.12, scale: 0.96 },
      { cards: pkBoard.value, xOffset: 0.02, tilt: 0.14, scale: 0.94 },
      { cards: pkPlayer.value, xOffset: -0.62, tilt: 0.42, scale: 1.06 },
    ])
    while (world.pokerPotGroup.children.length) world.pokerPotGroup.remove(world.pokerPotGroup.children[0]!)
    const stacks = Math.min(10, Math.ceil(pkPot.value / 10))
    const chipMat = new THREEMod.MeshStandardMaterial({ color: '#e5b84c', metalness: 0.82, roughness: 0.25 })
    for (let i = 0; i < stacks; i++) {
      const chip = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.06, 0.06, 0.024, 16), chipMat)
      chip.position.set(0.32, 0.015 + i * 0.026, 0.85)
      world.pokerPotGroup.add(chip)
    }
  }

  // Jetons 3D qui glissent physiquement sur le tapis de Poker vers le pot !
  interface SlidingChip {
    mesh: THREE.Mesh
    t: number
    startX: number
    startZ: number
    endX: number
    endZ: number
  }
  const slidingChips: SlidingChip[] = []

  slidePokerChip3D = (amount: number) => {
    const count = Math.min(4, Math.max(1, Math.round(amount / 10)))
    const mat = new THREEMod.MeshStandardMaterial({ color: '#f0c45c', metalness: 0.85, roughness: 0.22 })
    for (let i = 0; i < count; i++) {
      const chip = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.06, 0.06, 0.024, 16), mat)
      const sx = -0.85 + (Math.random() - 0.5) * 0.14
      const sz = 0.8 + (Math.random() - 0.5) * 0.14
      chip.position.set(sx, 0.02 + i * 0.025, sz)
      world.pokerSlidingChipsGroup.add(chip)
      slidingChips.push({
        mesh: chip,
        t: 0,
        startX: sx,
        startZ: sz,
        endX: 0.32 + (Math.random() - 0.5) * 0.08,
        endZ: 0.85 + (Math.random() - 0.5) * 0.08,
      })
    }
  }

  // --- Animations 3D Roulette & Machine à sous 777 calibrée ---
  let rlWheelAngle = 0
  let rlWheelTarget = 0
  let rlBallAngle = 0
  let rlBallTarget = 0
  let rlBallRadius = 0.58

  triggerRouletteSpin3D = (winIdx) => {
    const step = (Math.PI * 2) / EUROPEAN_WHEEL_ORDER.length
    rlWheelTarget = rlWheelAngle + Math.PI * 10 + winIdx * step
    rlBallTarget = rlBallAngle - Math.PI * 14
    rlBallRadius = 0.66
  }

  // Calibrage exact des 6 faces du prisme hexagonal (chaque cran = 2*PI / 6 = 60°)
  const slotAngles: [number, number, number] = [0, 0, 0]
  const slotTargets: [number, number, number] = [0, 0, 0]
  let slotLeverAngle = 0
  let slotLeverTarget = 0
  let slotWinFlashTimer = 0
  let isDraggingLever = false
  let leverDragStartY = 0
  let leverFiredThisDrag = false

  triggerSlotSpin3D = (targets, isWin) => {
    slotLeverTarget = 1.08
    setTimeout(() => (slotLeverTarget = 0), 360)
    const step = (Math.PI * 2) / SLOT_GLYPHS.length
    targets.forEach((symIdx, r) => {
      const currentTurns = Math.ceil(slotAngles[r]! / (Math.PI * 2))
      // Aligne la face symIdx pile face à la fenêtre avant (+Z)
      slotTargets[r] = (currentTurns + 3 + r) * Math.PI * 2 + symIdx * step
    })
    if (isWin) {
      setTimeout(() => {
        slotWinFlashTimer = 2.4
      }, 2100)
    }
  }

  // --- Poses main 3D ---
  let forcedPoseTimer: ReturnType<typeof setTimeout> | null = null
  let forcedPose: 'idle' | 'point' | 'push' | 'grab' | 'scratch' | null = null
  triggerHandPose = (pose, durationMs = 450) => {
    forcedPose = pose
    if (forcedPoseTimer) clearTimeout(forcedPoseTimer)
    forcedPoseTimer = setTimeout(() => (forcedPose = null), durationMs)
  }

  // --- Caméras assises 3D (alignées sur les nouvelles salles réalistes + levier 777 bien cadré) ---
  const SEAT_VIEWS: Record<Exclude<FocusMode, 'explore' | 'scratching'>, { pos: THREE.Vector3; look: THREE.Vector3 }> = {
    vitrine: { pos: new THREEMod.Vector3(-15.5, 1.7, 0), look: new THREEMod.Vector3(-18.2, 1.44, 0) },
    blackjack: { pos: new THREEMod.Vector3(13.65, 2.32, -6.4), look: new THREEMod.Vector3(15.55, 1.02, -6.4) },
    roulette: { pos: new THREEMod.Vector3(13.2, 2.18, -0.35), look: new THREEMod.Vector3(15.85, 1.45, -0.65) },
    poker: { pos: new THREEMod.Vector3(13.55, 2.24, 5.8), look: new THREEMod.Vector3(15.6, 1.04, 5.8) },
    slots: { pos: new THREEMod.Vector3(21.25, 1.58, -0.22), look: new THREEMod.Vector3(24.0, 1.52, -0.14) },
  }

  const raycaster = new THREEMod.Raycaster()
  const pointerNdc = new THREEMod.Vector2()

  function updatePointerNdc(e: MouseEvent) {
    const rect = renderer.domElement.getBoundingClientRect()
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
  }

  function scratchFoilAtUv(uv: THREE.Vector2) {
    if (!foilCanvas || !foilCtx || !foilTexture || scratchRevealed.value) return
    const x = uv.x * foilCanvas.width
    const y = (1 - uv.y) * foilCanvas.height
    foilCtx.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 6; i++) {
      foilCtx.beginPath()
      foilCtx.arc(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 18, 13 + Math.random() * 7, 0, Math.PI * 2)
      foilCtx.fill()
    }
    foilTexture.needsUpdate = true

    scratchStrokeCount++
    if (scratchStrokeCount % 8 === 0) {
      const data = foilCtx.getImageData(0, 0, foilCanvas.width, foilCanvas.height).data
      let cleared = 0
      let total = 0
      for (let i = 3; i < data.length; i += 64) {
        total++
        if (data[i]! < 80) cleared++
      }
      const pct = Math.round((cleared / Math.max(1, total)) * 100)
      scratchPercent.value = pct
      if (pct >= 48) reveal3DScratch()
    }
  }

  const keys = new Set<string>()
  let yaw = 0
  let pitch = 0
  let velocityY = 0
  let isGrounded = true
  let bobPhase = 0
  let doorOpenAngle = 0

  function handleKeyDown(e: KeyboardEvent) {
    if (!hasEntered.value) return
    if (e.code === 'Escape') {
      if (focusMode.value === 'scratching') closeScratchToVitrine()
      else if (focusMode.value !== 'explore') standUpToExplore()
      else {
        hasEntered.value = false
        keys.clear()
      }
      return
    }
    if (focusMode.value !== 'explore') return
    keys.add(e.code)
    if (e.code === 'Space' && isGrounded) {
      e.preventDefault()
      velocityY = 6.3
      isGrounded = false
    }
    if (e.code === 'KeyE') {
      e.preventDefault()
      triggerNearbyAction()
    }
  }

  function handleKeyUp(e: KeyboardEvent) {
    keys.delete(e.code)
  }

  function handleMouseDown(e: MouseEvent) {
    if (!hasEntered.value) return
    updatePointerNdc(e)
    raycaster.setFromCamera(pointerNdc, camera)

    if (focusMode.value === 'vitrine') {
      const hits = raycaster.intersectObjects(world.vitrineTickets.map(v => v.mesh))
      if (hits.length > 0) {
        const hitId = hits[0]!.object.userData.vitrineTicketId as string
        const found = world.vitrineTickets.find(v => v.ticket.id === hitId)
        if (found) {
          triggerHandPose?.('grab', 420)
          start3DScratch(found.ticket)
        }
      }
      return
    }

    if (focusMode.value === 'scratching' && foilMesh) {
      isScratching3D = true
      hand3D.setScratchPointer(pointerNdc.x, pointerNdc.y, true)
      const hits = raycaster.intersectObject(foilMesh)
      if (hits.length > 0 && hits[0]!.uv) scratchFoilAtUv(hits[0]!.uv)
      return
    }

    if (focusMode.value === 'slots') {
      const hits = raycaster.intersectObject(world.slotLeverHitMesh)
      if (hits.length > 0 && !slotSpinning.value) {
        if (coins.value < slotBet.value) {
          showToast(`Il te faut ${slotBet.value} C pour tirer le levier !`)
          return
        }
        isDraggingLever = true
        isDraggingLeverUi.value = true
        leverDragStartY = e.clientY
        leverFiredThisDrag = false
        triggerHandPose?.('grab', 1200)
      }
      return
    }

    if (focusMode.value === 'explore') {
      isDraggingLook.value = true
      if (document.pointerLockElement !== renderer.domElement) {
        try {
          renderer.domElement.requestPointerLock?.()
        }
        catch {
          // Fallback clic-glisser
        }
      }
    }
  }

  function handleMouseUp(e: MouseEvent) {
    isDraggingLook.value = false
    if (isDraggingLever) {
      const dy = e.clientY - leverDragStartY
      isDraggingLever = false
      isDraggingLeverUi.value = false
      if (!leverFiredThisDrag) {
        // Un simple clic direct sur le levier déclenche aussi le tirage !
        if (dy < 16) slotPull()
        else slotLeverTarget = 0
      }
    }
    if (isScratching3D) {
      isScratching3D = false
      hand3D.setScratchPointer(pointerNdc.x, pointerNdc.y, false)
    }
  }

  function handleMouseMove(e: MouseEvent) {
    if (!hasEntered.value) return
    updatePointerNdc(e)

    if (focusMode.value === 'vitrine') {
      raycaster.setFromCamera(pointerNdc, camera)
      const hits = raycaster.intersectObjects(world.vitrineTickets.map(v => v.mesh))
      if (hits.length > 0) {
        const hitId = hits[0]!.object.userData.vitrineTicketId as string
        hoveredVitrineTicket.value = world.vitrineTickets.find(v => v.ticket.id === hitId)?.ticket ?? null
      }
      else {
        hoveredVitrineTicket.value = null
      }
      return
    }

    if (focusMode.value === 'scratching') {
      hand3D.setScratchPointer(pointerNdc.x, pointerNdc.y, isScratching3D)
      if (isScratching3D && foilMesh) {
        raycaster.setFromCamera(pointerNdc, camera)
        const hits = raycaster.intersectObject(foilMesh)
        if (hits.length > 0 && hits[0]!.uv) scratchFoilAtUv(hits[0]!.uv)
      }
      return
    }

    if (focusMode.value === 'slots') {
      if (isDraggingLever && !leverFiredThisDrag) {
        const dy = Math.max(0, e.clientY - leverDragStartY)
        slotLeverTarget = Math.min(1.15, dy * 0.009)
        if (slotLeverTarget >= 0.52) {
          leverFiredThisDrag = true
          slotPull()
        }
        return
      }
      raycaster.setFromCamera(pointerNdc, camera)
      const hits = raycaster.intersectObject(world.slotLeverHitMesh)
      isHoveringLever.value = hits.length > 0 && !slotSpinning.value
      return
    }

    if (focusMode.value === 'explore' && (isLocked.value || isDraggingLook.value)) {
      yaw -= e.movementX * 0.0022
      pitch = Math.max(-Math.PI / 2 + 0.14, Math.min(Math.PI / 2 - 0.14, pitch - e.movementY * 0.0022))
    }
  }

  function handlePointerLockChange() {
    isLocked.value = document.pointerLockElement === renderer.domElement
    if (!isLocked.value && !isDraggingLook.value) keys.clear()
  }

  function handleResize() {
    if (!container) return
    camera.aspect = container.clientWidth / Math.max(1, container.clientHeight)
    camera.updateProjectionMatrix()
    renderer.setSize(container.clientWidth, container.clientHeight)
  }

  requestLockFn = () => {
    try {
      renderer.domElement.requestPointerLock?.()
    }
    catch {
      // Fallback
    }
  }

  exitLockFn = () => {
    keys.clear()
    if (document.pointerLockElement === renderer.domElement) {
      document.exitPointerLock?.()
    }
  }

  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)
  renderer.domElement.addEventListener('mousedown', handleMouseDown)
  window.addEventListener('mouseup', handleMouseUp)
  window.addEventListener('mousemove', handleMouseMove)
  document.addEventListener('pointerlockchange', handlePointerLockChange)
  window.addEventListener('resize', handleResize)

  function collides(nx: number, nz: number): boolean {
    if (!world.isInsideWalkableArea(nx, nz)) return true
    for (const c of world.colliders) {
      if (c.active && !c.active()) continue
      if (nx > c.minX && nx < c.maxX && nz > c.minZ && nz < c.maxZ) return true
    }
    return false
  }

  let rafId = 0
  let lastTime = performance.now()
  const tmpQuat = new THREEMod.Quaternion()
  const tmpMat = new THREEMod.Matrix4()

  const animate = (now: number) => {
    rafId = requestAnimationFrame(animate)
    const dt = Math.min(0.05, (now - lastTime) / 1000)
    lastTime = now

    // Ouverture / fermeture 3D des portes battantes
    const targetDoorAngle = doorsOpen.value ? Math.PI * 0.54 : 0
    doorOpenAngle += (targetDoorAngle - doorOpenAngle) * Math.min(1, dt * 4.5)
    world.leftDoorPivot.rotation.y = doorOpenAngle
    world.rightDoorPivot.rotation.y = -doorOpenAngle

    // Animation de prise en main du ticket 3D (vol fluide vers la caméra)
    if (scratchRig.visible && ticketAnimProgress < 1) {
      ticketAnimProgress = Math.min(1, ticketAnimProgress + dt * 2.8)
      const ease = 1 - (1 - ticketAnimProgress) ** 3
      scratchRig.position.lerp(ticketTargetPos, ease)
      scratchRig.rotation.x += (ticketTargetRot.x - scratchRig.rotation.x) * ease
      scratchRig.rotation.y += (ticketTargetRot.y - scratchRig.rotation.y) * ease
      scratchRig.rotation.z += (ticketTargetRot.z - scratchRig.rotation.z) * ease
      const sc = 0.52 + 0.48 * ease
      scratchRig.scale.setScalar(sc)
    }

    // Survol 3D des tickets dans la vitrine
    for (const vt of world.vitrineTickets) {
      const isHovered = focusMode.value === 'vitrine' && hoveredVitrineTicket.value?.id === vt.ticket.id
      const targetX = isHovered ? vt.baseX + 0.26 : vt.baseX
      const targetY = isHovered ? vt.baseY + 0.08 : vt.baseY
      vt.mesh.position.x += (targetX - vt.mesh.position.x) * Math.min(1, dt * 12)
      vt.mesh.position.y += (targetY - vt.mesh.position.y) * Math.min(1, dt * 12)
    }

    // Glissement physique des jetons 3D sur la table de Poker
    for (let i = slidingChips.length - 1; i >= 0; i--) {
      const sc = slidingChips[i]!
      sc.t = Math.min(1, sc.t + dt * 2.4)
      const ease = 1 - (1 - sc.t) ** 3
      sc.mesh.position.x = sc.startX + (sc.endX - sc.startX) * ease
      sc.mesh.position.z = sc.startZ + (sc.endZ - sc.startZ) * ease
      if (sc.t >= 1) {
        world.pokerSlidingChipsGroup.remove(sc.mesh)
        slidingChips.splice(i, 1)
      }
    }

    // Roulette 3D
    if (rlSpinning.value || Math.abs(rlWheelTarget - rlWheelAngle) > 0.002) {
      rlWheelAngle += (rlWheelTarget - rlWheelAngle) * Math.min(1, dt * 1.45)
      rlBallAngle += (rlBallTarget - rlBallAngle) * Math.min(1, dt * 1.65)
      rlBallRadius += (0.52 - rlBallRadius) * Math.min(1, dt * 0.9)
      world.rouletteWheelMesh.rotation.y = rlWheelAngle
      world.rouletteBallPivot.rotation.y = rlBallAngle
      world.rouletteBallMesh.position.z = -rlBallRadius
    }
    else {
      world.rouletteWheelMesh.rotation.y += dt * 0.35
    }

    // Machine à sous 777 3D + flash couronne jackpot
    slotLeverAngle += (slotLeverTarget - slotLeverAngle) * Math.min(1, dt * 12)
    world.slotLeverPivot.rotation.x = slotLeverAngle
    for (let i = 0; i < 3; i++) {
      slotAngles[i] = slotAngles[i]! + (slotTargets[i]! - slotAngles[i]!) * Math.min(1, dt * (3.2 - i * 0.55))
      world.slotReels[i]!.rotation.x = slotAngles[i]!
    }
    if (slotWinFlashTimer > 0) {
      slotWinFlashTimer -= dt
      world.slotJackpotLight.emissiveIntensity = 1.2 + Math.sin(now * 0.025) * 1.1
    }
    else {
      world.slotJackpotLight.emissiveIntensity = 0.85
    }

    // Mode libre vs Caméra glissante assise
    let isMoving = false
    const isSprinting = keys.has('ShiftLeft') || keys.has('ShiftRight')

    if (focusMode.value === 'explore') {
      camera.rotation.order = 'YXZ'
      camera.rotation.y = yaw
      camera.rotation.x = pitch
      camera.rotation.z = 0

      let mf = 0
      let mr = 0
      if (hasEntered.value) {
        if (keys.has('KeyW') || keys.has('ArrowUp')) mf += 1
        if (keys.has('KeyS') || keys.has('ArrowDown')) mf -= 1
        if (keys.has('KeyD') || keys.has('ArrowRight')) mr += 1
        if (keys.has('KeyA') || keys.has('ArrowLeft')) mr -= 1
      }

      isMoving = mf !== 0 || mr !== 0
      if (isMoving) {
        const len = Math.hypot(mf, mr)
        mf /= len
        mr /= len
        const speed = 5.8 * (isSprinting ? 1.55 : 1)
        const dx = (-Math.sin(yaw) * mf + Math.cos(yaw) * mr) * speed * dt
        const dz = (-Math.cos(yaw) * mf - Math.sin(yaw) * mr) * speed * dt
        if (!collides(camera.position.x + dx, camera.position.z)) camera.position.x += dx
        if (!collides(camera.position.x, camera.position.z + dz)) camera.position.z += dz
      }

      if (!isGrounded) {
        velocityY -= 17.5 * dt
        camera.position.y += velocityY * dt
        if (camera.position.y <= EYE_HEIGHT) {
          camera.position.y = EYE_HEIGHT
          velocityY = 0
          isGrounded = true
        }
      }
      else if (isMoving) {
        bobPhase += dt * (isSprinting ? 13 : 9.5)
        camera.position.y = EYE_HEIGHT + Math.sin(bobPhase) * 0.045
      }
      else {
        camera.position.y += (EYE_HEIGHT - camera.position.y) * Math.min(1, dt * 10)
      }

      // Détection de proximité (y compris portes ouvrables & fermables des 2 côtés !)
      const { x, z } = camera.position
      let nextP: NearbyPrompt | null = null
      const nearDoorsOutside = Math.abs(x) < 2.6 && z > 12.6 && z < 15.8
      const nearDoorsInside = Math.abs(x) < 2.6 && z > 8.6 && z < 11.4
      if (nearDoorsOutside || nearDoorsInside) {
        nextP = {
          kind: 'doors',
          label: doorsOpen.value ? '[E] Fermer les portes du casino' : '[E] Pousser les portes du casino',
        }
      }
      else if (Math.hypot(x, z + 3.2) < 3.0) {
        nextP = { kind: 'accueil', label: '[E] Parler à l’agent d’accueil' }
        if (!showWelcomeDialog.value && z < 11.5 && Math.hypot(x, z + 3.2) < 2.2) {
          showWelcomeDialog.value = true
        }
      }
      else if (x < -14.8 && z > -4.2 && z < 4.2) {
        nextP = { kind: 'vitrine', label: '[E] Comptoir du tabagiste · Tickets à gratter' }
      }
      else if (Math.hypot(x - 15.4, z + 6.4) < 3.2) {
        nextP = { kind: 'blackjack', label: '[E] S’asseoir au Blackjack 3D (♠)' }
      }
      else if (Math.hypot(x - 15.4, z + 0.4) < 3.2) {
        nextP = { kind: 'roulette', label: '[E] S’asseoir à la Roulette 3D (◎)' }
      }
      else if (Math.hypot(x - 15.4, z - 5.8) < 3.3) {
        nextP = { kind: 'poker', label: '[E] S’asseoir au Poker 3D (♦)' }
      }
      else if (x > 20.6 && Math.abs(z) < 2.6) {
        nextP = { kind: 'slots', label: '[E] Jouer à la Machine à sous 777 3D' }
      }

      if (showWelcomeDialog.value && Math.hypot(x, z + 3.2) > 5.0) {
        showWelcomeDialog.value = false
      }
      nearbyPrompt.value = nextP
    }
    else {
      const seatKey = focusMode.value === 'scratching' ? 'vitrine' : focusMode.value
      const seat = SEAT_VIEWS[seatKey]
      camera.position.lerp(seat.pos, Math.min(1, dt * 6))
      tmpMat.lookAt(camera.position, seat.look, camera.up)
      tmpQuat.setFromRotationMatrix(tmpMat)
      camera.quaternion.slerp(tmpQuat, Math.min(1, dt * 6))
    }

    // Pose main 3D
    if (focusMode.value === 'scratching') hand3D.setPose('scratch')
    else if (forcedPose) hand3D.setPose(forcedPose)
    else if (focusMode.value === 'vitrine' && hoveredVitrineTicket.value) hand3D.setPose('point')
    else if (focusMode.value === 'explore' && nearbyPrompt.value) hand3D.setPose('point')
    else hand3D.setPose('idle')
    hand3D.update(dt, isMoving, isSprinting)

    renderer.render(scene, camera)
  }

  rafId = requestAnimationFrame(animate)

  cleanupScene = () => {
    cancelAnimationFrame(rafId)
    window.removeEventListener('keydown', handleKeyDown)
    window.removeEventListener('keyup', handleKeyUp)
    renderer.domElement.removeEventListener('mousedown', handleMouseDown)
    window.removeEventListener('mouseup', handleMouseUp)
    window.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('pointerlockchange', handlePointerLockChange)
    window.removeEventListener('resize', handleResize)
    exitLockFn?.()
    renderer.dispose()
    renderer.domElement.remove()
  }
}

function enterFirstPerson() {
  hasEntered.value = true
  requestLockFn?.()
}

onMounted(async () => {
  prevHtmlOverflow = document.documentElement.style.overflow
  prevBodyOverflow = document.body.style.overflow
  prevBodyMargin = document.body.style.margin
  document.documentElement.style.overflow = 'hidden'
  document.body.style.overflow = 'hidden'
  document.body.style.margin = '0'
  await nextTick()
  await initScene()
})

onUnmounted(() => {
  document.documentElement.style.overflow = prevHtmlOverflow
  document.body.style.overflow = prevBodyOverflow
  document.body.style.margin = prevBodyMargin
  if (deltaTimer) clearTimeout(deltaTimer)
  if (toastTimer) clearTimeout(toastTimer)
  cleanupScene?.()
})
</script>

<template>
  <main class="fp-casino" :class="{ 'cursor-grab': isHoveringLever, 'cursor-grabbing': isDraggingLeverUi }">
    <div ref="containerRef" class="webgl-mount" />
    <div v-if="hasEntered && focusMode === 'explore'" class="crosshair" aria-hidden="true" />

    <!-- Barre haute -->
    <header class="fp-topbar">
      <button v-if="focusMode !== 'explore'" type="button" class="pill-btn" @click="standUpToExplore">
        ← Se lever (Échap)
      </button>
      <NuxtLink v-else to="/casino" class="pill-btn">
        ← Version 2D (/casino)
      </NuxtLink>

      <div v-if="focusMode === 'explore'" class="controls-pill">
        <span>ZQSD : Marcher</span>
        <span>·</span>
        <span>Espace : Sauter</span>
        <span>·</span>
        <span>E : Interagir</span>
        <span>·</span>
        <span>Shift : Courir</span>
      </div>
    </header>

    <!-- Message de bienvenue -->
    <Transition name="fade-up">
      <div v-if="hasEntered && focusMode === 'explore' && showWelcomeDialog" class="welcome-dialog">
        <div class="dialog-speaker">Agent d'accueil</div>
        <p class="dialog-text">
          Bienvenue dans le casino de la Nuit de l'Info<br>
          Pour gagner de l'argent, les tickets à gratter sont à gauche.<br>
          Pour les récompenses du musée, à droite.
        </p>
      </div>
    </Transition>

    <!-- Prompt [E] -->
    <Transition name="fade-up">
      <button
        v-if="hasEntered && focusMode === 'explore' && nearbyPrompt"
        type="button"
        class="interact-pill"
        @click="triggerNearbyAction"
      >
        {{ nearbyPrompt.label }}
      </button>
    </Transition>

    <!-- ==================== VITRINE 3D (COMPTOIR DU TABAGISTE) ==================== -->
    <div v-if="focusMode === 'vitrine'" class="diegetic-bar">
      <template v-if="hoveredVitrineTicket">
        <strong>{{ hoveredVitrineTicket.badge }} {{ hoveredVitrineTicket.name }}</strong>
        <span>
          {{ hoveredVitrineTicket.price === 0 ? 'Gratuit' : `Mise ${hoveredVitrineTicket.price} C` }} · Max {{ hoveredVitrineTicket.maxWin }} C — Clique sur le ticket 3D pour le prendre !
        </span>
      </template>
      <span v-else>Le tabagiste : « Bonjour ! Choisis un ticket à gratter sur le comptoir, les deux premiers sont offerts ! »</span>
    </div>

    <!-- ==================== GRATTAGE 3D ==================== -->
    <div v-if="focusMode === 'scratching' && activeScratchTicket && activeScratchRound" class="diegetic-bar">
      <template v-if="!scratchRevealed">
        <span>Maintiens le clic sur le ticket 3D pour gratter avec ta pièce ({{ scratchPercent }} %)</span>
        <button type="button" class="mini-btn" @click="reveal3DScratch">Tout révéler</button>
      </template>
      <template v-else>
        <strong>{{ activeScratchRound.prize > 0 ? `+${activeScratchRound.prize} COINS !` : 'PERDU' }}</strong>
        <span>{{ activeScratchRound.summary }}</span>
        <button type="button" class="mini-btn primary" @click="closeScratchToVitrine">
          Choisir un autre ticket
        </button>
      </template>
    </div>

    <!-- ==================== BLACKJACK 3D (BOUTONS NATURELS EN BORD DE TABLE) ==================== -->
    <div v-if="focusMode === 'blackjack'" class="table-dock">
      <div class="dock-scores">
        <span class="score-pill">Banque : <strong>{{ bjDealerTotal }}</strong></span>
        <span class="dock-msg">{{ bjMessage }}</span>
        <span class="score-pill player">Toi : <strong>{{ bjPlayerTotal }}</strong></span>
      </div>
      <div class="dock-actions">
        <template v-if="bjPhase === 'betting'">
          <button v-for="c in [5, 10, 25, 50]" :key="c" type="button" class="mini-btn" :class="{ active: bjBet === c }" @click="bjBet = c">{{ c }} C</button>
          <button type="button" class="mini-btn primary" :disabled="coins < bjBet" @click="bjStart">Distribuer ({{ bjBet }} C)</button>
        </template>
        <template v-else-if="bjPhase === 'playing'">
          <button type="button" class="mini-btn primary" @click="bjHit">Tirer</button>
          <button type="button" class="mini-btn" @click="bjStand">Rester</button>
          <button type="button" class="mini-btn" :disabled="bjPlayer.length !== 2 || coins < bjBet" @click="bjDouble">Doubler (×2)</button>
          <button v-if="bjPlayer.length === 2" type="button" class="mini-btn" @click="bjSurrender">Abandon (50 %)</button>
        </template>
        <template v-else-if="bjPhase === 'finished'">
          <button type="button" class="mini-btn primary" @click="bjReset">Nouvelle manche</button>
        </template>
      </div>
    </div>

    <!-- ==================== ROULETTE 3D (PANEL COMPLET 0-36 + MULTI-MISES + TV 3D) ==================== -->
    <div v-if="focusMode === 'roulette'" class="roulette-dock">
      <div class="rl-head">
        <strong>◎ Roulette Européenne 3D</strong>
        <span>{{ rlMessage }}</span>
      </div>

      <!-- Grille complète 0..36 -->
      <div class="rl-num-grid">
        <button
          v-for="n in 37"
          :key="n - 1"
          type="button"
          class="rl-num"
          :class="[`c-${rlColor(n - 1)}`, { 'has-chip': Boolean(rlBets[`n-${n - 1}`]) }]"
          @click="rlAddBet(`n-${n - 1}`)"
        >
          {{ n - 1 }}
          <em v-if="rlBets[`n-${n - 1}`]" class="rl-chip">{{ rlBets[`n-${n - 1}`] }}</em>
        </button>
      </div>

      <!-- Douzaines, Colonnes & Chances simples -->
      <div class="rl-outside-row">
        <button
          v-for="b in RL_DOZEN_COL"
          :key="b.key"
          type="button"
          class="rl-out"
          :class="{ 'has-chip': Boolean(rlBets[b.key]) }"
          @click="rlAddBet(b.key)"
        >
          {{ b.label }}
          <em v-if="rlBets[b.key]" class="rl-chip">{{ rlBets[b.key] }}</em>
        </button>
      </div>
      <div class="rl-outside-row">
        <button
          v-for="b in RL_EVEN"
          :key="b.key"
          type="button"
          class="rl-out"
          :class="[b.cls, { 'has-chip': Boolean(rlBets[b.key]) }]"
          @click="rlAddBet(b.key)"
        >
          {{ b.label }}
          <em v-if="rlBets[b.key]" class="rl-chip">{{ rlBets[b.key] }}</em>
        </button>
      </div>

      <div class="dock-actions">
        <button v-for="c in [1, 5, 10, 25]" :key="c" type="button" class="mini-btn" :class="{ active: rlSelectedChip === c }" @click="rlSelectedChip = c">+{{ c }} C</button>
        <button type="button" class="mini-btn" :disabled="rlSpinning || rlTotalStake === 0" @click="rlClearBets">Effacer</button>
        <button type="button" class="mini-btn" :disabled="rlSpinning || rlTotalStake === 0 || rlTotalStake * 2 > coins" @click="rlDoubleBets">×2</button>
        <button type="button" class="mini-btn primary" :disabled="rlSpinning || rlTotalStake === 0" @click="rlSpin">Lancer ({{ rlTotalStake }} C)</button>
      </div>
    </div>

    <!-- ==================== POKER 3D (AVANCÉE DE JETONS) ==================== -->
    <div v-if="focusMode === 'poker'" class="table-dock">
      <div class="dock-scores">
        <span class="score-pill">Pot : <strong>{{ pkPot }} C</strong></span>
        <span class="dock-msg">{{ pkMessage }}</span>
        <span v-if="pkHandLabel" class="score-pill player">{{ pkHandLabel }}</span>
      </div>
      <div class="dock-actions">
        <template v-if="pkStreet === 'idle'">
          <button v-for="b in [10, 20, 50]" :key="b" type="button" class="mini-btn" :class="{ active: pkBlind === b }" @click="pkBlind = b">Ante {{ b }} C</button>
          <button type="button" class="mini-btn primary" :disabled="coins < pkBlind" @click="pkStart">Avancer {{ pkBlind }} C &amp; Distribuer</button>
        </template>
        <template v-else-if="pkStreet !== 'showdown'">
          <button type="button" class="mini-btn" @click="pkAdvance(0)">Parole / Abattage</button>
          <button type="button" class="mini-btn primary" :disabled="coins < pkBlind" @click="pkAdvance(pkBlind)">Avancer +{{ pkBlind }} C</button>
          <button type="button" class="mini-btn" :disabled="coins < pkBlind * 2" @click="pkAdvance(pkBlind * 2)">Avancer +{{ pkBlind * 2 }} C</button>
          <button type="button" class="mini-btn" @click="pkFold">Se coucher</button>
        </template>
        <template v-else>
          <button type="button" class="mini-btn primary" @click="pkReset">Nouvelle main</button>
        </template>
      </div>
    </div>

    <!-- ==================== MACHINE À SOUS 777 3D ==================== -->
    <div v-if="focusMode === 'slots'" class="table-dock">
      <div class="dock-scores">
        <span class="score-pill">777×3 = <strong>50×</strong></span>
        <span class="dock-msg">{{ slotMessage }}</span>
        <span class="score-pill player">💎×3 = <strong>25×</strong></span>
      </div>
      <div class="dock-actions">
        <button v-for="b in [5, 10, 25, 50]" :key="b" type="button" class="mini-btn" :class="{ active: slotBet === b }" @click="slotBet = b">{{ b }} C</button>
        <button type="button" class="mini-btn primary" :disabled="slotSpinning || coins < slotBet" @click="slotPull">Tirer le levier ({{ slotBet }} C)</button>
      </div>
    </div>

    <Transition name="fade-up">
      <div v-if="statusToast" class="casino-toast">{{ statusToast }}</div>
    </Transition>

    <!-- Compteur de coins persistant -->
    <div class="coin-hud">
      <span class="coin-dot">C</span>
      <span class="coin-val">{{ formattedCoins }} COINS</span>
      <Transition name="delta-pop">
        <span v-if="coinDelta !== null" class="coin-delta" :class="coinDelta > 0 ? 'is-plus' : 'is-minus'">
          {{ coinDelta > 0 ? `+${coinDelta}` : coinDelta }}
        </span>
      </Transition>
    </div>

    <!-- Écran d'entrée / pause -->
    <div v-if="!hasEntered" class="lock-overlay" @click="enterFirstPerson">
      <div class="lock-card">
        <span class="lock-badge">CASINO 3D · MULTI-SALLES</span>
        <h1>Casino Première Personne</h1>
        <p>
          Ouvre ou ferme les portes avec <strong>E</strong>, passe au <strong>Kiosque Jeux à Gratter</strong> chez le tabagiste (à gauche) ou rejoins le <strong>Grand Salon de Jeux</strong> (à droite) !
        </p>
        <button type="button" class="enter-btn" @click.stop="enterFirstPerson">
          Entrer dans le Casino 3D
        </button>
      </div>
    </div>
  </main>
</template>

<style scoped>
.fp-casino {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #09050b;
  color: #fff6e0;
  font-family: system-ui, -apple-system, sans-serif;
  user-select: none;
}

.fp-casino.cursor-grab {
  cursor: grab;
}

.fp-casino.cursor-grabbing {
  cursor: grabbing;
}

.webgl-mount {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.crosshair {
  position: fixed;
  top: 50%;
  left: 50%;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  background: rgba(255, 240, 195, 0.88);
  box-shadow: 0 0 8px rgba(0, 0, 0, 0.85);
  pointer-events: none;
  z-index: 20;
}

.fp-topbar {
  position: fixed;
  top: 1.05rem;
  left: 1.25rem;
  right: 1.25rem;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  pointer-events: none;
}

.pill-btn {
  pointer-events: auto;
  padding: 0.55rem 1.05rem;
  border-radius: 999px;
  background: rgba(20, 7, 12, 0.9);
  border: 1.5px solid rgba(226, 182, 92, 0.6);
  color: #f6e1ad;
  font-size: 0.8rem;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
  backdrop-filter: blur(8px);
}

.controls-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.5rem 0.95rem;
  border-radius: 999px;
  background: rgba(16, 6, 10, 0.8);
  border: 1px solid rgba(226, 182, 92, 0.35);
  color: rgba(248, 234, 200, 0.86);
  font-size: 0.75rem;
  backdrop-filter: blur(8px);
}

.welcome-dialog {
  position: fixed;
  bottom: 9.2rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 26;
  width: min(580px, calc(100vw - 2rem));
  padding: 0.9rem 1.35rem 1rem;
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(32, 10, 15, 0.92) 0%, rgba(16, 6, 9, 0.96) 100%);
  border: 1.5px solid rgba(226, 182, 92, 0.65);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(10px);
  text-align: center;
  pointer-events: none;
}

.dialog-speaker {
  display: inline-block;
  margin-bottom: 0.4rem;
  padding: 0.14rem 0.65rem;
  border-radius: 999px;
  background: rgba(226, 182, 92, 0.14);
  border: 1px solid rgba(226, 182, 92, 0.45);
  color: #f3cc70;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.dialog-text {
  margin: 0;
  color: #f8ebd0;
  font-size: 0.92rem;
  line-height: 1.5;
}

.interact-pill {
  position: fixed;
  bottom: 5.3rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 28;
  padding: 0.62rem 1.35rem;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(46, 14, 22, 0.94) 0%, rgba(20, 7, 12, 0.96) 100%);
  border: 1.5px solid #f6d47a;
  color: #fff3cc;
  font-size: 0.86rem;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.6);
}

.diegetic-bar,
.table-dock {
  position: fixed;
  bottom: 5.1rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 32;
  width: min(740px, calc(100vw - 2rem));
  padding: 0.65rem 1.1rem;
  border-radius: 16px;
  background: rgba(16, 6, 10, 0.88);
  border: 1.5px solid rgba(232, 188, 96, 0.6);
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  text-align: center;
  font-size: 0.84rem;
}

.dock-scores {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.score-pill {
  padding: 0.22rem 0.7rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(226, 182, 92, 0.35);
  font-size: 0.76rem;
}

.score-pill.player {
  background: rgba(226, 182, 92, 0.18);
  color: #fae096;
}

.dock-msg {
  flex: 1;
  font-weight: 600;
  color: #fff5dc;
}

.dock-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem;
}

/* Panel complet Roulette 3D en bas */
.roulette-dock {
  position: fixed;
  bottom: 4.9rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 32;
  width: min(820px, calc(100vw - 1.5rem));
  padding: 0.7rem 0.95rem;
  border-radius: 16px;
  background: rgba(12, 26, 18, 0.92);
  border: 1.5px solid rgba(232, 188, 96, 0.62);
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.rl-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.8rem;
}

.rl-head strong {
  color: #fae096;
}

.rl-num-grid {
  display: grid;
  grid-template-columns: repeat(19, 1fr);
  gap: 3px;
}

.rl-num,
.rl-out {
  position: relative;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #fff;
  font-weight: 800;
  cursor: pointer;
}

.rl-num {
  padding: 0.28rem 0;
  font-size: 0.68rem;
}

.rl-outside-row {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 4px;
}

.rl-out {
  padding: 0.36rem 0.2rem;
  background: rgba(18, 44, 30, 0.88);
  font-size: 0.72rem;
}

.rl-out.is-red,
.c-red {
  background: #991b1b;
}

.rl-out.is-black,
.c-black {
  background: #181a22;
}

.c-green {
  background: #15803d;
}

.rl-num.has-chip,
.rl-out.has-chip {
  border-color: #fff2be;
  box-shadow: inset 0 0 0 1px #f6c95e;
}

.rl-chip {
  position: absolute;
  top: -6px;
  right: -4px;
  min-width: 16px;
  height: 16px;
  padding: 0 3px;
  border-radius: 999px;
  background: #f6d47a;
  color: #241203;
  font-style: normal;
  font-size: 0.58rem;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.mini-btn {
  padding: 0.44rem 0.82rem;
  border-radius: 10px;
  background: rgba(40, 14, 22, 0.9);
  border: 1px solid rgba(226, 182, 92, 0.45);
  color: #fae4b0;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
}

.mini-btn.active {
  border-color: #fff0be;
  background: rgba(128, 86, 20, 0.88);
  color: #fff;
}

.mini-btn.primary {
  background: linear-gradient(180deg, #fce49e 0%, #d49c36 100%);
  color: #241304;
  border-color: #fff2c6;
}

.mini-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.casino-toast {
  position: fixed;
  top: 4.4rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 60;
  padding: 0.6rem 1.2rem;
  border-radius: 999px;
  background: rgba(95, 16, 26, 0.95);
  border: 1px solid rgba(252, 165, 165, 0.65);
  color: #ffe4e6;
  font-size: 0.84rem;
  font-weight: 600;
}

.coin-hud {
  position: fixed;
  bottom: 1.25rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.52rem 1.25rem;
  border-radius: 999px;
  background: rgba(24, 8, 13, 0.92);
  border: 1.5px solid rgba(226, 182, 92, 0.65);
  backdrop-filter: blur(8px);
  pointer-events: none;
}

.coin-dot {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #fff4c2, #d49c36 75%);
  color: #2b1604;
  font-weight: 900;
  font-size: 0.8rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.coin-val {
  font-weight: 800;
  font-size: 0.98rem;
  letter-spacing: 0.06em;
  color: #fae3a2;
}

.coin-delta {
  position: absolute;
  top: -14px;
  right: 10px;
  padding: 0.12rem 0.48rem;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 800;
}

.coin-delta.is-plus {
  background: #166534;
  color: #bbf7d0;
  border: 1px solid #4ade80;
}

.coin-delta.is-minus {
  background: #7f1d1d;
  color: #fecaca;
  border: 1px solid #f87171;
}

.lock-overlay {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(8, 4, 10, 0.64);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.lock-card {
  width: min(460px, calc(100vw - 2rem));
  padding: 2rem 1.8rem;
  border-radius: 22px;
  background: linear-gradient(180deg, rgba(34, 10, 18, 0.95) 0%, rgba(15, 5, 10, 0.97) 100%);
  border: 1.5px solid rgba(232, 188, 96, 0.68);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.75);
  text-align: center;
}

.lock-badge {
  display: inline-block;
  padding: 0.22rem 0.75rem;
  border-radius: 999px;
  background: rgba(232, 188, 96, 0.14);
  border: 1px solid rgba(232, 188, 96, 0.45);
  color: #f6d47a;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  margin-bottom: 0.85rem;
}

.lock-card h1 {
  margin: 0 0 0.65rem;
  font-family: 'Georgia', serif;
  font-size: 1.55rem;
  color: #fff5d6;
}

.lock-card p {
  margin: 0 0 1.35rem;
  font-size: 0.9rem;
  line-height: 1.55;
  color: rgba(248, 234, 204, 0.86);
}

.enter-btn {
  padding: 0.75rem 1.6rem;
  border-radius: 12px;
  background: linear-gradient(180deg, #fce49e 0%, #d49c36 100%);
  color: #241304;
  border: 1.5px solid #fff2c6;
  font-weight: 800;
  font-size: 0.92rem;
  cursor: pointer;
}

.fade-up-enter-active,
.fade-up-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.fade-up-enter-from,
.fade-up-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}

.delta-pop-enter-active,
.delta-pop-leave-active {
  transition: opacity 0.3s ease, transform 0.35s ease;
}

.delta-pop-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.delta-pop-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

@media (max-width: 768px) {
  .controls-pill {
    display: none;
  }

  .rl-num-grid {
    grid-template-columns: repeat(13, 1fr);
  }
}
</style>
