<script setup lang="ts">
import type * as THREE from 'three'
import type { CasinoLogEntry, CasinoQuest, CasinoStats } from '~/components/Casino3DDashboard.vue'
import type { PlayingCard } from '~/utils/casinoCards'
import type { Hand3DController } from '~/utils/casino3d/hand3d'
import type { PlayerPokerProfile, PokerAIDecision } from '~/utils/casino3d/pokerAI'
import type { Casino3DWorld } from '~/utils/casino3d/worldBuilder'
import type { ScratchCardRound, ScratchTicketConfig } from '~/utils/scratchTickets'
import {
  comparePokerEvaluations,
  createShuffledDeck,
  evaluateBestPokerHand,
  scoreBlackjackHand,
} from '~/utils/casinoCards'
import { createFirstPersonHand } from '~/utils/casino3d/hand3d'
import { classifyPlayerStyle, decidePokerAIAction } from '~/utils/casino3d/pokerAI'
import { rollSpecialLotDrop, SPECIAL_LOT } from '~/utils/casino3d/specialLots'
import {
  EUROPEAN_WHEEL_ORDER,
  getPlayingCardTexture,
  ROULETTE_REDS,
} from '~/utils/casino3d/textures'
import {
  playCardSound,
  playChipSound,
  playLeverSound,
  playReelStopSound,
  playScratchTick,
  playWinFanfare,
  setCasinoSoundMuted,
} from '~/utils/casino3d/sounds'
import { buildCasino3DWorld, SLOT_GLYPHS } from '~/utils/casino3d/worldBuilder'
import { generateScratchRound } from '~/utils/scratchTickets'

definePageMeta({
  alias: ['/casino', '/casino/2', '/caisno/2'],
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
const hasEntered = ref(true)
const isLocked = ref(false)
const isDraggingLook = ref(false)
const focusMode = ref<FocusMode>('explore')

const coins = ref(100)
const coinDelta = ref<number | null>(null)
const doorsOpen = ref(false)
const showWelcomeDialog = ref(false)
const nearbyPrompt = ref<NearbyPrompt | null>(null)
const statusToast = ref<string | null>(null)
const winBanner = ref<{ title: string; amount: number; big: boolean } | null>(null)
const hasSpecialLot = ref(false)
const showSpecialLotModal = ref(false)
const journalSpecialUnlocked = useState<boolean>('casino-special-article-unlocked', () => false)

function closeSpecialLotModal() {
  showSpecialLotModal.value = false
  journalSpecialUnlocked.value = true
  try {
    localStorage.setItem('casino-special-article-unlocked', 'true')
    window.parent?.postMessage({ type: 'casino-special-article-unlocked' }, '*')
  }
  catch {
    // Ignore storage/iframe restriction
  }
  showToast('📰 Nouvel article ajouté dans /journal !')
}

// --- HUD Gaming (Zone, Minimap live, Rang, Série, Son, Accès Rapide, Dashboard, Quêtes & Réglages) ---
const playerHud = ref({ x: 0, z: 19.5, yaw: 0 })
const currentZone = ref('Parvis du Casino')
const winStreak = ref(0)
const isMuted = ref(false)
const showQuickNav = ref(false)
const showDashboard = ref(false)
const mouseSensitivity = ref(1.0)
const cameraFov = ref(70)
const showMinimap = ref(true)
const showQuestTracker = ref(true)

const casinoStats = ref<CasinoStats>({
  gamesPlayed: 0,
  wins: 0,
  bestStreak: 0,
  biggestWin: 0,
  peakCoins: 100,
})

const activityLogs = ref<CasinoLogEntry[]>([])
let logSeq = 1

const casinoQuests = ref<CasinoQuest[]>([
  { id: 'scratch_first', icon: '🎫', title: 'Premier Grattage', desc: 'Gratte ton premier ticket au Kiosque du tabagiste.', reward: 15, progress: 0, target: 1, claimed: false },
  { id: 'scratch_win', icon: '🍀', title: 'Chanceux du Kiosque', desc: 'Remporte un gain sur un ticket à gratter 3D.', reward: 25, progress: 0, target: 1, claimed: false },
  { id: 'bj_win', icon: '♠', title: 'As du Blackjack', desc: 'Bats la banque sur la table de Blackjack 3D.', reward: 30, progress: 0, target: 1, claimed: false },
  { id: 'rl_win', icon: '◎', title: 'Roi de la Roulette', desc: 'Gagne un tour à la Roulette Européenne 3D.', reward: 35, progress: 0, target: 1, claimed: false },
  { id: 'pk_win', icon: '♦', title: 'Bluffeur Pro', desc: 'Remporte un pot au Poker Texas Hold\'em 3D.', reward: 35, progress: 0, target: 1, claimed: false },
  { id: 'slot_win', icon: '🎰', title: 'Bandit Manchot', desc: 'Gagne sur la Machine à sous 777 3D.', reward: 40, progress: 0, target: 1, claimed: false },
  { id: 'streak_3', icon: '🔥', title: 'Série en Feu', desc: 'Enchaîne 3 victoires consécutives.', reward: 75, progress: 0, target: 3, claimed: false },
])

const claimableQuestCount = computed(() =>
  casinoQuests.value.filter(q => q.progress >= q.target && !q.claimed).length,
)

const nextActiveQuest = computed(() =>
  casinoQuests.value.find(q => !q.claimed) ?? null,
)

function pushActivityLog(label: string, delta: number) {
  const d = new Date()
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  activityLogs.value = [{ id: logSeq++, time, label, delta }, ...activityLogs.value].slice(0, 18)
}

function advanceQuest(questId: string, amount = 1) {
  const q = casinoQuests.value.find(item => item.id === questId)
  if (!q || q.claimed) return
  const wasDone = q.progress >= q.target
  q.progress = Math.min(q.target, q.progress + amount)
  if (!wasDone && q.progress >= q.target) {
    showToast(`🏆 Défi prêt : ${q.title} (+${q.reward} C à réclamer !)`)
  }
}

function recordGameResult(won: boolean, label: string, netOrPayout: number, questId?: string) {
  casinoStats.value.gamesPlayed += 1
  if (won) {
    casinoStats.value.wins += 1
    if (netOrPayout > casinoStats.value.biggestWin) casinoStats.value.biggestWin = netOrPayout
    if (questId) advanceQuest(questId, 1)
    pushActivityLog(label, netOrPayout)

    // Chance de décrocher le Lot Spécial unique sur les 4 jeux du Grand Salon !
    const isSalonGame = questId === 'bj_win' || questId === 'rl_win' || questId === 'pk_win' || questId === 'slot_win'
    if (isSalonGame && !hasSpecialLot.value) {
      const drop = rollSpecialLotDrop(hasSpecialLot.value, netOrPayout)
      if (drop) {
        hasSpecialLot.value = true
        updateCoins(drop.bonusCoins)
        pushActivityLog(`🏆 ${drop.name}`, drop.bonusCoins)
        setTimeout(() => {
          playWinFanfare(drop.bonusCoins)
          spawnWinBurst3D?.(drop.bonusCoins)
          showSpecialLotModal.value = true
        }, 700)
      }
    }
  }
  else {
    winStreak.value = 0
    pushActivityLog(label, -Math.abs(netOrPayout))
  }
}

function claimQuestReward(questId: string) {
  const q = casinoQuests.value.find(item => item.id === questId)
  if (!q || q.claimed || q.progress < q.target) return
  q.claimed = true
  updateCoins(q.reward)
  pushActivityLog(`Défi · ${q.title}`, q.reward)
  triggerWinWow(q.reward, `DÉFI VALIDÉ · ${q.title.toUpperCase()}`)
}

function refillEmergencyBank() {
  if (coins.value >= 50) return
  updateCoins(100)
  pushActivityLog('Banque de secours', 100)
  showToast('+100 C crédités par la Banque de secours !')
}

let updateCameraFovFn: ((fov: number) => void) | null = null
watch(cameraFov, val => updateCameraFovFn?.(val))
watch(isMuted, val => setCasinoSoundMuted(val))

const playerRank = computed(() => {
  const c = coins.value
  if (c >= 1000) return { label: 'LÉGENDE', pct: 100, next: 'MAX' }
  if (c >= 500) return { label: 'VIP OR', pct: Math.round(((c - 500) / 500) * 100), next: '1000 C' }
  if (c >= 250) return { label: 'FLAMBEUR', pct: Math.round(((c - 250) / 250) * 100), next: '500 C' }
  if (c >= 120) return { label: 'HABITUÉ', pct: Math.round(((c - 120) / 130) * 100), next: '250 C' }
  return { label: 'DÉBUTANT', pct: Math.min(100, Math.round((c / 120) * 100)), next: '120 C' }
})

function toggleMute() {
  isMuted.value = !isMuted.value
}

function toggleDashboard() {
  showDashboard.value = !showDashboard.value
  if (showDashboard.value) {
    showQuickNav.value = false
    exitLockFn?.()
  }
  else if (focusMode.value === 'explore' && hasEntered.value) {
    requestLockFn?.()
  }
}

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

// --- Poker 3D (IA adaptative Monte-Carlo + bluff + jetons 3D) ---
const pkBlind = ref(10)
const pkStreet = ref<'idle' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown'>('idle')
const pkDeck = ref<PlayingCard[]>([])
const pkPlayer = ref<PlayingCard[]>([])
const pkDealer = ref<PlayingCard[]>([])
const pkBoard = ref<PlayingCard[]>([])
const pkPot = ref(0)
const pkMessage = ref('Avance tes jetons pour affronter le Croupier IA.')

const pkProfile = ref<PlayerPokerProfile>({
  handsPlayed: 0,
  playerRaises: 0,
  playerChecks: 0,
  playerFolds: 0,
  showdownBluffsCaught: 0,
})
const pkStyleLabel = computed(() => classifyPlayerStyle(pkProfile.value))
const pkAiThinking = ref(false)
const pkAiPendingRaise = ref(0)
const pkAiTaunt = ref('Assieds-toi… je vais vite cerner ton style de jeu.')
const pkAiLastDecision = ref<PokerAIDecision | null>(null)
const pkAiRevealSummary = ref<string | null>(null)
const pkHandPlayerRaised = ref(false)
let pkAiTimer: ReturnType<typeof setTimeout> | null = null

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
let winBannerTimer: ReturnType<typeof setTimeout> | null = null
let spawnWinBurst3D: ((amount: number) => void) | null = null
let teleportPlayerFn: ((x: number, z: number, targetYaw: number) => void) | null = null

function triggerWinWow(amount: number, title = 'VICTOIRE !') {
  if (amount <= 0) return
  winStreak.value += 1
  if (winStreak.value > casinoStats.value.bestStreak) {
    casinoStats.value.bestStreak = winStreak.value
  }
  const streakQuest = casinoQuests.value.find(q => q.id === 'streak_3')
  if (streakQuest && !streakQuest.claimed && winStreak.value > streakQuest.progress) {
    advanceQuest('streak_3', winStreak.value - streakQuest.progress)
  }
  const big = amount >= 50
  playWinFanfare(amount)
  spawnWinBurst3D?.(amount)
  const streakPrefix = winStreak.value >= 2 ? `🔥 SÉRIE ×${winStreak.value} · ` : ''
  winBanner.value = { title: `${streakPrefix}${big ? `✨ ${title} ✨` : title}`, amount, big }
  if (winBannerTimer) clearTimeout(winBannerTimer)
  winBannerTimer = setTimeout(() => {
    winBanner.value = null
  }, big ? 3000 : 2200)
}

function quickTravel(dest: 'accueil' | 'vitrine' | 'blackjack' | 'roulette' | 'poker' | 'slots') {
  showQuickNav.value = false
  doorsOpen.value = true
  if (dest === 'accueil') {
    standUpToExplore()
    teleportPlayerFn?.(0, 0.5, 0)
    showToast('Téléporté au Hall d\'Accueil')
    return
  }
  if (dest === 'vitrine') teleportPlayerFn?.(-14.5, 0, Math.PI / 2)
  else if (dest === 'blackjack') teleportPlayerFn?.(13.2, -6.4, -Math.PI / 2)
  else if (dest === 'roulette') teleportPlayerFn?.(12.8, -0.4, -Math.PI / 2)
  else if (dest === 'poker') teleportPlayerFn?.(13.2, 5.8, -Math.PI / 2)
  else if (dest === 'slots') teleportPlayerFn?.(20.8, 0, -Math.PI / 2)
  enterFocusMode(dest)
}

function updateCoins(delta: number) {
  if (delta === 0) return
  coins.value = Math.max(0, coins.value + delta)
  if (coins.value > casinoStats.value.peakCoins) {
    casinoStats.value.peakCoins = coins.value
  }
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
let slidePokerChip3D: ((amount: number, fromAi?: boolean) => void) | null = null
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
  playChipSound()
  playCardSound()
  triggerHandPose?.('grab', 360)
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
      recordGameResult(true, 'Blackjack 3:2', payout, 'bj_win')
      triggerWinWow(payout, 'BLACKJACK 3:2 !')
    }
  }
}

function bjHit() {
  if (bjPhase.value !== 'playing') return
  playCardSound()
  triggerHandPose?.('point', 220)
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
      const payout = bjBet.value * 2
      updateCoins(payout)
      bjMessage.value = d > 21 ? `Banque dépassée (${d}) ! +${bjBet.value} C !` : `${p} bat ${d} ! +${bjBet.value} C !`
      recordGameResult(true, 'Blackjack 3D', payout, 'bj_win')
      triggerWinWow(payout, 'BLACKJACK GAGNÉ !')
    }
    else if (p === d) {
      updateCoins(bjBet.value)
      bjMessage.value = `Égalité (${p}) — mise rendue.`
    }
    else {
      recordGameResult(false, 'Blackjack 3D', bjBet.value)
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
  playChipSound()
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
      recordGameResult(true, `Roulette N° ${winNum}`, totalReturn, 'rl_win')
      triggerWinWow(totalReturn, `ROULETTE N° ${winNum} !`)
    }
    else {
      rlMessage.value = `N° ${winNum} (${col}) — la table encaisse.`
      updateRouletteTv3D?.(rlHistory.value, `${winNum} ${col.toUpperCase()}`)
      recordGameResult(false, `Roulette N° ${winNum}`, stake)
    }
    rlBets.value = {}
  }, 3400)
}

// ==================== POKER 3D (IA ADAPTATIVE MONTE-CARLO + BLUFF) ====================
function pkStart() {
  if (coins.value < pkBlind.value || pkAiThinking.value) return
  if (pkAiTimer) clearTimeout(pkAiTimer)
  updateCoins(-pkBlind.value)
  playChipSound()
  playCardSound()
  triggerHandPose?.('push', 320)
  slidePokerChip3D?.(pkBlind.value, false)
  slidePokerChip3D?.(pkBlind.value, true)

  pkDeck.value = createShuffledDeck(1)
  pkPlayer.value = [pkDeck.value.pop()!, pkDeck.value.pop()!]
  pkDealer.value = [
    { ...pkDeck.value.pop()!, hidden: true },
    { ...pkDeck.value.pop()!, hidden: true },
  ]
  pkBoard.value = []
  pkPot.value = pkBlind.value * 2
  pkStreet.value = 'preflop'
  pkAiPendingRaise.value = 0
  pkAiLastDecision.value = null
  pkAiRevealSummary.value = null
  pkHandPlayerRaised.value = false
  pkAiTaunt.value = pkStyleLabel.value === 'Inconnu'
    ? 'Voyons voir comment tu joues…'
    : `Je te connais : profil ${pkStyleLabel.value}. À toi !`
  pkMessage.value = `Preflop · Pot ${pkPot.value} C — Parole ou avance des jetons.`
  syncPokerCards3D?.()
}

function pkStepNextStreet() {
  playCardSound()
  if (pkStreet.value === 'preflop') {
    pkBoard.value = [pkDeck.value.pop()!, pkDeck.value.pop()!, pkDeck.value.pop()!]
    pkStreet.value = 'flop'
    pkMessage.value = `FLOP · Pot ${pkPot.value} C — À toi de jouer.`
    syncPokerCards3D?.()
  }
  else if (pkStreet.value === 'flop') {
    pkBoard.value.push(pkDeck.value.pop()!)
    pkStreet.value = 'turn'
    pkMessage.value = `TURN · Pot ${pkPot.value} C — À toi de jouer.`
    syncPokerCards3D?.()
  }
  else if (pkStreet.value === 'turn') {
    pkBoard.value.push(pkDeck.value.pop()!)
    pkStreet.value = 'river'
    pkMessage.value = `RIVER · Pot ${pkPot.value} C — Dernier tour de mise !`
    syncPokerCards3D?.()
  }
  else if (pkStreet.value === 'river') {
    pkDealer.value.forEach(c => (c.hidden = false))
    pkStreet.value = 'showdown'
    pkProfile.value.handsPlayed += 1
    const pEv = evaluateBestPokerHand([...pkPlayer.value, ...pkBoard.value])
    const dEv = evaluateBestPokerHand([...pkDealer.value, ...pkBoard.value])
    // Détecte si le joueur avait relancé avec une main faible (bluff repéré par l'IA)
    if (pkHandPlayerRaised.value && pEv.category <= 1) {
      pkProfile.value.showdownBluffsCaught += 1
    }

    const lastDec = pkAiLastDecision.value
    if (lastDec) {
      pkAiRevealSummary.value = lastDec.isBluff
        ? `🎭 BLUFF IA DÉVOILÉ · ${lastDec.debugSummary}`
        : `🤖 PENSÉE IA · ${lastDec.debugSummary}`
    }

    const cmp = comparePokerEvaluations(pEv, dEv)
    if (cmp > 0) {
      updateCoins(pkPot.value)
      pkMessage.value = `Victoire ! ${pEv.label} bat ${dEv.label} (+${pkPot.value} C) !`
      pkAiTaunt.value = 'Bien joué… je prends note de ta manière de jouer.'
      recordGameResult(true, `Poker · ${pEv.label}`, pkPot.value, 'pk_win')
      triggerWinWow(pkPot.value, `POKER · ${pEv.label.toUpperCase()} !`)
    }
    else if (cmp < 0) {
      recordGameResult(false, 'Poker Texas Hold\'em', Math.floor(pkPot.value / 2))
      pkMessage.value = `Le Croupier IA gagne (${dEv.label} contre ${pEv.label}).`
      pkAiTaunt.value = lastDec?.isBluff ? 'Ha ! Mon plan a fonctionné à merveille.' : 'Lu comme un livre ouvert.'
    }
    else {
      const half = Math.floor(pkPot.value / 2)
      updateCoins(half)
      pkMessage.value = `Égalité (${pEv.label}) — pot partagé (+${half} C).`
      pkAiTaunt.value = 'Égalité parfaite, on partage le pot.'
    }
    syncPokerCards3D?.()
  }
}

function pkAdvance(raiseExtra = 0) {
  if (pkStreet.value === 'idle' || pkStreet.value === 'showdown' || pkAiThinking.value || pkAiPendingRaise.value > 0) return

  if (raiseExtra > 0) {
    if (coins.value < raiseExtra) return
    updateCoins(-raiseExtra)
    pkPot.value += raiseExtra
    pkProfile.value.playerRaises += 1
    pkHandPlayerRaised.value = true
    playChipSound()
    triggerHandPose?.('push', 320)
    slidePokerChip3D?.(raiseExtra, false)
  }
  else {
    pkProfile.value.playerChecks += 1
  }

  pkAiThinking.value = true
  pkMessage.value = 'Le Croupier IA analyse les probabilités…'
  const currentStreet = pkStreet.value

  pkAiTimer = setTimeout(() => {
    pkAiThinking.value = false
    const decision = decidePokerAIAction({
      aiHole: pkDealer.value,
      board: pkBoard.value,
      pot: pkPot.value,
      toCall: raiseExtra,
      blind: pkBlind.value,
      street: currentStreet,
      profile: pkProfile.value,
    })
    pkAiLastDecision.value = decision
    pkAiTaunt.value = decision.taunt

    if (decision.action === 'fold') {
      pkStreet.value = 'showdown'
      pkProfile.value.handsPlayed += 1
      pkAiRevealSummary.value = `🏳️ IA COUCHÉE · ${decision.debugSummary}`
      updateCoins(pkPot.value)
      pkMessage.value = `Le Croupier IA se couche ! Tu remportes le pot (+${pkPot.value} C) !`
      recordGameResult(true, 'Poker (IA couchée)', pkPot.value, 'pk_win')
      triggerWinWow(pkPot.value, 'L\'IA SE COUCHE !')
      syncPokerCards3D?.()
      return
    }

    if (decision.action === 'raise' && decision.raiseAmount > 0) {
      const aiTotalAdd = raiseExtra + decision.raiseAmount
      pkPot.value += aiTotalAdd
      playChipSound()
      slidePokerChip3D?.(aiTotalAdd, true)
      pkAiPendingRaise.value = decision.raiseAmount
      pkMessage.value = `L'IA relance de +${decision.raiseAmount} C ! Suivre ou te coucher ?`
      syncPokerCards3D?.()
      return
    }

    // Check ou Call de l'IA -> on passe à la street suivante
    if (decision.action === 'call' && raiseExtra > 0) {
      pkPot.value += raiseExtra
      playChipSound()
      slidePokerChip3D?.(raiseExtra, true)
    }
    pkStepNextStreet()
  }, 480)
}

function pkCallAiRaise() {
  const amt = pkAiPendingRaise.value
  if (amt <= 0 || pkAiThinking.value) return
  if (coins.value < amt) {
    showToast(`Il te faut ${amt} C pour suivre la relance de l'IA !`)
    return
  }
  updateCoins(-amt)
  pkPot.value += amt
  pkAiPendingRaise.value = 0
  playChipSound()
  triggerHandPose?.('push', 300)
  slidePokerChip3D?.(amt, false)
  pkStepNextStreet()
}

function pkFold() {
  if (pkStreet.value === 'idle' || pkStreet.value === 'showdown' || pkAiThinking.value) return
  pkProfile.value.handsPlayed += 1
  pkProfile.value.playerFolds += 1
  pkAiPendingRaise.value = 0
  pkDealer.value.forEach(c => (c.hidden = false))
  pkStreet.value = 'showdown'
  const lastDec = pkAiLastDecision.value
  if (lastDec) {
    pkAiRevealSummary.value = lastDec.isBluff
      ? `🎭 TU AS MORDU AU BLUFF IA ! (${lastDec.debugSummary})`
      : `🤖 PENSÉE IA · ${lastDec.debugSummary}`
  }
  pkAiTaunt.value = lastDec?.isBluff
    ? 'Haha ! J\'avais rien du tout, merci pour le pot !'
    : 'Sage décision… le pot est pour moi.'
  recordGameResult(false, 'Poker (Couché)', Math.floor(pkPot.value / 2))
  pkMessage.value = 'Tu te couches — le Croupier IA ramasse le pot.'
  syncPokerCards3D?.()
}

function pkReset() {
  if (pkAiTimer) clearTimeout(pkAiTimer)
  pkAiThinking.value = false
  pkAiPendingRaise.value = 0
  pkAiRevealSummary.value = null
  pkPlayer.value = []
  pkDealer.value = []
  pkBoard.value = []
  pkPot.value = 0
  pkStreet.value = 'idle'
  pkMessage.value = 'Avance tes jetons pour affronter le Croupier IA.'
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
  playLeverSound()
  triggerHandPose?.('grab', 380)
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
  setTimeout(() => playReelStopSound(0), 950)
  setTimeout(() => playReelStopSound(1), 1350)
  setTimeout(() => playReelStopSound(2), 1820)

  setTimeout(() => {
    slotSpinning.value = false
    if (mult > 0) {
      const payout = stake * mult
      updateCoins(payout)
      slotMessage.value = `${SLOT_GLYPHS[a]} ${SLOT_GLYPHS[b]} ${SLOT_GLYPHS[c]} — Gagné +${payout} C (×${mult}) !`
      recordGameResult(true, `Machine 777 (×${mult})`, payout, 'slot_win')
      triggerWinWow(payout, mult >= 12 ? `JACKPOT ${SLOT_GLYPHS[a]} ×${mult} !` : `MACHINE 777 · ×${mult} !`)
    }
    else {
      recordGameResult(false, 'Machine 777', stake)
      slotMessage.value = `${SLOT_GLYPHS[a]} ${SLOT_GLYPHS[b]} ${SLOT_GLYPHS[c]} — retente ta chance !`
    }
  }, 1950)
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
  advanceQuest('scratch_first', 1)
  if (activeScratchRound.value.prize > 0) {
    updateCoins(activeScratchRound.value.prize)
    recordGameResult(true, `Ticket ${activeScratchTicket.value?.name ?? ''}`, activeScratchRound.value.prize, 'scratch_win')
    triggerWinWow(
      activeScratchRound.value.prize,
      activeScratchRound.value.prize >= 100 ? 'GROS LOT TICKET !' : 'TICKET GAGNANT !',
    )
  }
  else {
    recordGameResult(false, `Ticket ${activeScratchTicket.value?.name ?? ''}`, activeScratchTicket.value?.price ?? 0)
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
  scene.background = new THREEMod.Color('#0c080d')
  scene.fog = new THREEMod.FogExp2('#0e090c', 0.028)

  const camera = new THREEMod.PerspectiveCamera(
    cameraFov.value,
    container.clientWidth / Math.max(1, container.clientHeight),
    0.05,
    120,
  )
  updateCameraFovFn = (fov: number) => {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  const EYE_HEIGHT = 1.72
  camera.position.set(0, EYE_HEIGHT, 19.5)
  camera.rotation.order = 'YXZ'
  scene.add(camera)

  // Rendu rétro lo-fi PS1 / Keep Gambling (résolution interne basse + sans antialiasing + pixelated CSS)
  const renderer = new THREEMod.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(0.5)
  renderer.setSize(container.clientWidth, container.clientHeight)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREEMod.BasicShadowMap
  renderer.toneMapping = THREEMod.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.24
  container.appendChild(renderer.domElement)

  const world: Casino3DWorld = buildCasino3DWorld(THREEMod, scene, () => doorsOpen.value)
  const hand3D: Hand3DController = createFirstPersonHand(THREEMod)
  camera.add(hand3D.group)
  updateRouletteTv3D = world.updateRouletteTv

  // --- Fontaine 3D de pièces d'or & étincelles WOW devant la caméra lors d'un gain ---
  const winBurstGroup = new THREEMod.Group()
  camera.add(winBurstGroup)
  const winCoinGeo = new THREEMod.CylinderGeometry(0.032, 0.032, 0.008, 16)
  const winCoinMat = new THREEMod.MeshStandardMaterial({
    color: '#ffe078',
    emissive: '#f5b83d',
    emissiveIntensity: 0.75,
    metalness: 0.94,
    roughness: 0.16,
  })
  const winSparkGeo = new THREEMod.OctahedronGeometry(0.018, 0)
  const winSparkMat = new THREEMod.MeshBasicMaterial({ color: '#fff4b8' })

  interface WinParticle {
    mesh: THREE.Mesh
    vx: number
    vy: number
    vz: number
    rx: number
    ry: number
    life: number
    maxLife: number
  }
  const winParticles: WinParticle[] = []
  let winFlashIntensity = 0
  const winCameraLight = new THREEMod.PointLight('#ffd66b', 0, 4.5, 1.5)
  winCameraLight.position.set(0, 0.1, -0.45)
  camera.add(winCameraLight)

  spawnWinBurst3D = (amount: number) => {
    const count = amount >= 50 ? 44 : 24
    winFlashIntensity = amount >= 50 ? 1.4 : 0.85
    for (let i = 0; i < count; i++) {
      const isCoin = i % 3 !== 0
      const mesh = new THREEMod.Mesh(isCoin ? winCoinGeo : winSparkGeo, isCoin ? winCoinMat : winSparkMat)
      mesh.position.set((Math.random() - 0.5) * 0.35, -0.22 + (Math.random() - 0.5) * 0.1, -0.95 - Math.random() * 0.45)
      winBurstGroup.add(mesh)
      winParticles.push({
        mesh,
        vx: (Math.random() - 0.5) * 1.45,
        vy: 0.85 + Math.random() * 1.35,
        vz: (Math.random() - 0.5) * 0.6,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        life: 0,
        maxLife: 1.45 + Math.random() * 0.9,
      })
    }
  }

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

  slidePokerChip3D = (amount: number, fromAi = false) => {
    const count = Math.min(4, Math.max(1, Math.round(amount / 10)))
    const mat = new THREEMod.MeshStandardMaterial({
      color: fromAi ? '#dc2626' : '#f0c45c',
      metalness: 0.78,
      roughness: 0.24,
    })
    for (let i = 0; i < count; i++) {
      const chip = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.06, 0.06, 0.024, 16), mat)
      const sx = (fromAi ? 0.88 : -0.85) + (Math.random() - 0.5) * 0.14
      const sz = (fromAi ? 0.2 : 0.8) + (Math.random() - 0.5) * 0.14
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
    playScratchTick()
    const x = uv.x * foilCanvas.width
    const y = (1 - uv.y) * foilCanvas.height
    foilCtx.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 6; i++) {
      foilCtx.beginPath()
      foilCtx.arc(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 18, 14 + Math.random() * 7, 0, Math.PI * 2)
      foilCtx.fill()
    }
    foilTexture.needsUpdate = true

    scratchStrokeCount++
    if (scratchStrokeCount % 3 === 0) {
      const data = foilCtx.getImageData(0, 0, foilCanvas.width, foilCanvas.height).data
      let cleared = 0
      let total = 0
      for (let i = 3; i < data.length; i += 64) {
        total++
        if (data[i]! < 80) cleared++
      }
      const pct = Math.round((cleared / Math.max(1, total)) * 100)
      scratchPercent.value = pct
      if (pct >= 46) reveal3DScratch()
    }
  }

  const keys = new Set<string>()
  let yaw = 0
  let pitch = 0
  let velocityY = 0
  let isGrounded = true
  let bobPhase = 0
  let doorOpenAngle = 0

  teleportPlayerFn = (tx, tz, tyaw) => {
    camera.position.set(tx, EYE_HEIGHT, tz)
    yaw = tyaw
    pitch = 0
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (!hasEntered.value) return
    if (e.code === 'KeyM') {
      e.preventDefault()
      toggleDashboard()
      return
    }
    if (e.code === 'Tab') {
      e.preventDefault()
      showDashboard.value = false
      showQuickNav.value = !showQuickNav.value
      if (showQuickNav.value) exitLockFn?.()
      else if (focusMode.value === 'explore') requestLockFn?.()
      return
    }
    if (e.code === 'Escape') {
      if (showDashboard.value) {
        toggleDashboard()
        return
      }
      if (showQuickNav.value) {
        showQuickNav.value = false
        return
      }
      if (focusMode.value === 'scratching') closeScratchToVitrine()
      else if (focusMode.value !== 'explore') standUpToExplore()
      else {
        exitLockFn?.()
      }
      return
    }
    if (focusMode.value === 'slots' && e.code === 'Space') {
      e.preventDefault()
      slotPull()
      return
    }
    if (focusMode.value === 'blackjack') {
      if (e.code === 'Space') {
        e.preventDefault()
        if (bjPhase.value === 'betting') bjStart()
        else if (bjPhase.value === 'finished') bjReset()
      }
      else if (e.code === 'Digit1' && bjPhase.value === 'playing') bjHit()
      else if (e.code === 'Digit2' && bjPhase.value === 'playing') bjStand()
      return
    }
    if (focusMode.value !== 'explore' || showQuickNav.value) return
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

    if (focusMode.value === 'explore' && !showDashboard.value && (isLocked.value || isDraggingLook.value)) {
      const sens = 0.0022 * mouseSensitivity.value
      yaw -= e.movementX * sens
      pitch = Math.max(-Math.PI / 2 + 0.14, Math.min(Math.PI / 2 - 0.14, pitch - e.movementY * sens))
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
  let lastHudSync = 0
  const tmpQuat = new THREEMod.Quaternion()
  const tmpMat = new THREEMod.Matrix4()

  const animate = (now: number) => {
    rafId = requestAnimationFrame(animate)
    const dt = Math.min(0.05, (now - lastTime) / 1000)
    lastTime = now

    // Ouverture / fermeture 3D des portes battantes (plus réactive)
    const targetDoorAngle = doorsOpen.value ? Math.PI * 0.54 : 0
    doorOpenAngle += (targetDoorAngle - doorOpenAngle) * Math.min(1, dt * 7.5)
    world.leftDoorPivot.rotation.y = doorOpenAngle
    world.rightDoorPivot.rotation.y = -doorOpenAngle

    // Animation de prise en main du ticket 3D (rapide et fluide)
    if (scratchRig.visible && ticketAnimProgress < 1) {
      ticketAnimProgress = Math.min(1, ticketAnimProgress + dt * 4.8)
      const ease = 1 - (1 - ticketAnimProgress) ** 3
      scratchRig.position.lerp(ticketTargetPos, ease)
      scratchRig.rotation.x += (ticketTargetRot.x - scratchRig.rotation.x) * ease
      scratchRig.rotation.y += (ticketTargetRot.y - scratchRig.rotation.y) * ease
      scratchRig.rotation.z += (ticketTargetRot.z - scratchRig.rotation.z) * ease
      const sc = 0.52 + 0.48 * ease
      scratchRig.scale.setScalar(sc)
    }

    // Particules 3D de victoire WOW (pièces d'or + étincelles + lumière dorée)
    if (winFlashIntensity > 0) {
      winFlashIntensity = Math.max(0, winFlashIntensity - dt * 1.35)
      winCameraLight.intensity = winFlashIntensity * 8
    }
    for (let i = winParticles.length - 1; i >= 0; i--) {
      const p = winParticles[i]!
      p.life += dt
      p.vy -= 2.6 * dt
      p.mesh.position.x += p.vx * dt
      p.mesh.position.y += p.vy * dt
      p.mesh.position.z += p.vz * dt
      p.mesh.rotation.x += p.rx * dt
      p.mesh.rotation.y += p.ry * dt
      const remain = 1 - p.life / p.maxLife
      p.mesh.scale.setScalar(Math.max(0.01, remain))
      if (p.life >= p.maxLife) {
        winBurstGroup.remove(p.mesh)
        winParticles.splice(i, 1)
      }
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

    // Machine à sous 777 3D + arrêt net pile au centre de la case + flash couronne jackpot
    slotLeverAngle += (slotLeverTarget - slotLeverAngle) * Math.min(1, dt * 16)
    world.slotLeverPivot.rotation.x = slotLeverAngle
    for (let i = 0; i < 3; i++) {
      const diff = slotTargets[i]! - slotAngles[i]!
      if (Math.abs(diff) < 0.006) {
        slotAngles[i] = slotTargets[i]!
      }
      else {
        slotAngles[i] = slotAngles[i]! + diff * Math.min(1, dt * (4.1 - i * 0.62))
      }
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
        const speed = 6.7 * (isSprinting ? 1.6 : 1)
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
      const camLerp = Math.min(1, dt * 11)
      camera.position.lerp(seat.pos, camLerp)
      tmpMat.lookAt(camera.position, seat.look, camera.up)
      tmpQuat.setFromRotationMatrix(tmpMat)
      camera.quaternion.slerp(tmpQuat, camLerp)
    }

    // Animation subtile de respiration & regard vivant pour tous les personnages 3D
    const tSec = now * 0.001
    for (let i = 0; i < world.animatedPeople.length; i++) {
      const npc = world.animatedPeople[i]!
      npc.scale.y = 1 + Math.sin(tSec * 2.1 + i * 1.3) * 0.012
      const head = npc.getObjectByName('npcHead')
      if (head) {
        head.rotation.y = Math.sin(tSec * 0.75 + i * 2.1) * 0.18
      }
    }

    // Grésillement subtil des néons & tubes fluorescents (ambiance Keep Gambling late-night)
    for (let i = 0; i < world.flickerLights.length; i++) {
      const fl = world.flickerLights[i]!
      const base = i === 0 ? 34 : 32
      const buzz = Math.sin(tSec * 37 + i * 5) * 1.1 + (Math.sin(tSec * 7.3 + i * 2.7) > 0.94 ? -9 : 0)
      fl.intensity = Math.max(12, base + buzz)
    }

    // Secousse adrénaline légère lors d'un gros gain
    if (winFlashIntensity > 0.15) {
      camera.rotation.z += (Math.random() - 0.5) * winFlashIntensity * 0.016
    }

    // Pose main 3D
    if (focusMode.value === 'scratching') hand3D.setPose('scratch')
    else if (forcedPose) hand3D.setPose(forcedPose)
    else if (focusMode.value === 'vitrine' && hoveredVitrineTicket.value) hand3D.setPose('point')
    else if (focusMode.value === 'explore' && nearbyPrompt.value) hand3D.setPose('point')
    else hand3D.setPose('idle')
    hand3D.update(dt, isMoving, isSprinting)

    // Synchronisation fluide du HUD Gaming (Zone + Minimap) à ~15 Hz
    if (now - lastHudSync > 65) {
      lastHudSync = now
      const px = camera.position.x
      const pz = camera.position.z
      playerHud.value = { x: px, z: pz, yaw }
      if (pz > 12.1) currentZone.value = 'Parvis du Casino'
      else if (px < -9.0) currentZone.value = 'Kiosque · Tabac-Jeux'
      else if (px > 9.0) currentZone.value = 'Grand Salon de Jeux'
      else currentZone.value = 'Hall d\'Accueil'
    }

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
  if (winBannerTimer) clearTimeout(winBannerTimer)
  if (pkAiTimer) clearTimeout(pkAiTimer)
  cleanupScene?.()
})
</script>

<template>
  <main class="fp-casino" :class="{ 'cursor-grab': isHoveringLever, 'cursor-grabbing': isDraggingLeverUi }">
    <div ref="containerRef" class="webgl-mount" />
    <!-- Filtre post-traitement Keep Gambling : scanlines CRT, grain analogique & vignette dense -->
    <div class="retro-fx-overlay" aria-hidden="true" />
    <div
      v-if="hasEntered && focusMode === 'explore' && !showQuickNav"
      class="crosshair"
      :class="{ 'is-target': Boolean(nearbyPrompt) }"
      aria-hidden="true"
    />

    <!-- Barre haute Gaming & Accessible -->
    <header class="fp-topbar">
      <div class="topbar-left">
        <button v-if="focusMode !== 'explore'" type="button" class="pill-btn" @click="standUpToExplore">
          ← Se lever <kbd>Échap</kbd>
        </button>
        <NuxtLink v-else to="/" class="pill-btn">
          ← Retour au Hub
        </NuxtLink>

        <button
          type="button"
          class="pill-btn accent-btn"
          :aria-expanded="showQuickNav"
          @click="showQuickNav = !showQuickNav"
        >
          🧭 Accès rapide <kbd>Tab</kbd>
        </button>

        <button
          type="button"
          class="pill-btn dash-btn"
          :class="{ 'has-notif': claimableQuestCount > 0 }"
          @click="toggleDashboard"
        >
          🏆 Défis &amp; Profil <kbd>M</kbd>
          <span v-if="claimableQuestCount > 0" class="notif-dot">{{ claimableQuestCount }}</span>
        </button>

        <button
          type="button"
          class="pill-btn icon-only"
          :aria-label="isMuted ? 'Activer le son' : 'Couper le son'"
          :title="isMuted ? 'Activer le son' : 'Couper le son'"
          @click="toggleMute"
        >
          {{ isMuted ? '🔇' : '🔊' }}
        </button>
      </div>

      <!-- Indicateur de zone courant -->
      <div v-if="hasEntered" class="zone-pill" role="status" aria-live="polite">
        <span class="zone-dot" />
        <span>{{ currentZone }}</span>
      </div>

      <!-- Mini-radar live des 3 salles (en mode exploration) -->
      <div v-if="hasEntered && focusMode === 'explore' && showMinimap" class="minimap-card" aria-label="Mini-carte du casino">
        <svg viewBox="-23 -12 51 39" class="minimap-svg">
          <!-- Parvis -->
          <rect x="-11" y="12" width="22" height="13" rx="1.2" class="mm-room mm-ext" />
          <!-- Hall Central -->
          <rect x="-9" y="-10" width="18" height="22" rx="1.2" class="mm-room mm-hall" />
          <!-- Kiosque Tabac-Jeux -->
          <rect x="-21" y="-7" width="12" height="14" rx="1.2" class="mm-room mm-tabac" />
          <!-- Grand Salon de Jeux -->
          <rect x="9" y="-10" width="17" height="20" rx="1.2" class="mm-room mm-vip" />

          <!-- Stations clés -->
          <text x="-17.8" y="0.9" class="mm-icon">🎫</text>
          <text x="15.6" y="-5.6" class="mm-icon">♠</text>
          <text x="15.6" y="0.5" class="mm-icon">◎</text>
          <text x="15.6" y="6.6" class="mm-icon">♦</text>
          <text x="23.6" y="0.8" class="mm-icon">7</text>

          <!-- Flèche directionnelle live du joueur -->
          <g :transform="`translate(${playerHud.x}, ${playerHud.z}) rotate(${(-playerHud.yaw * 180) / Math.PI})`">
            <polygon points="0,-2.3 1.5,1.7 0,0.8 -1.5,1.7" class="mm-player" />
          </g>
        </svg>
      </div>
    </header>

    <!-- Menu d'Accès Rapide / Téléportation accessible (Tab) -->
    <Transition name="fade-up">
      <nav v-if="hasEntered && showQuickNav" class="quicknav-panel" aria-label="Accès rapide aux jeux">
        <div class="qn-head">
          <span>🧭 ACCÈS RAPIDE · TÉLÉPORTATION</span>
          <button type="button" class="qn-close" @click="showQuickNav = false">✕</button>
        </div>
        <div class="qn-grid">
          <button type="button" class="qn-btn" @click="quickTravel('accueil')">🏛️ Hall d'Accueil</button>
          <button type="button" class="qn-btn" @click="quickTravel('vitrine')">🎫 Kiosque Tabac-Jeux</button>
          <button type="button" class="qn-btn" @click="quickTravel('blackjack')">♠ Blackjack 3D</button>
          <button type="button" class="qn-btn" @click="quickTravel('roulette')">◎ Roulette 3D</button>
          <button type="button" class="qn-btn" @click="quickTravel('poker')">♦ Poker 3D</button>
          <button type="button" class="qn-btn" @click="quickTravel('slots')">🎰 Machine 777</button>
        </div>
      </nav>
    </Transition>

    <!-- Suivi compact du prochain défi (en haut à gauche) -->
    <button
      v-if="hasEntered && showQuestTracker && nextActiveQuest && !showDashboard && !showQuickNav"
      type="button"
      class="quest-tracker-pill"
      :class="{ 'is-ready': nextActiveQuest.progress >= nextActiveQuest.target }"
      @click="toggleDashboard"
    >
      <span class="qt-icon">{{ nextActiveQuest.icon }}</span>
      <div class="qt-text">
        <span class="qt-kicker">{{ nextActiveQuest.progress >= nextActiveQuest.target ? 'DÉFI PRÊT À RÉCLAMER !' : 'PROCHAIN DÉFI' }}</span>
        <strong>{{ nextActiveQuest.title }} ({{ Math.min(nextActiveQuest.progress, nextActiveQuest.target) }}/{{ nextActiveQuest.target }})</strong>
      </div>
      <span class="qt-reward">+{{ nextActiveQuest.reward }} C</span>
    </button>

    <!-- Flux live des 3 dernières actions (en bas à droite) -->
    <div v-if="hasEntered && activityLogs.length > 0 && focusMode === 'explore'" class="live-feed" aria-hidden="true">
      <div v-for="item in activityLogs.slice(0, 3)" :key="item.id" class="lf-row">
        <span class="lf-label">{{ item.label }}</span>
        <strong :class="item.delta > 0 ? 'is-pos' : 'is-neg'">
          {{ item.delta > 0 ? `+${item.delta}` : item.delta }} C
        </strong>
      </div>
    </div>

    <!-- Légende compacte des touches en bas à gauche -->
    <div v-if="hasEntered && focusMode === 'explore' && !showQuickNav" class="keybinds-dock" aria-hidden="true">
      <span><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> Marcher</span>
      <span><kbd>Shift</kbd> Courir</span>
      <span><kbd>Espace</kbd> Sauter</span>
      <span><kbd>E</kbd> Interagir</span>
    </div>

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

    <!-- Prompt d'interaction Gaming [E] -->
    <Transition name="fade-up">
      <button
        v-if="hasEntered && focusMode === 'explore' && !showQuickNav && nearbyPrompt"
        type="button"
        class="interact-pill"
        @click="triggerNearbyAction"
      >
        <kbd class="interact-kbd">E</kbd>
        <span>{{ nearbyPrompt.label.replace(/^\[E\]\s*/, '') }}</span>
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

    <!-- ==================== POKER 3D (IA ADAPTATIVE MONTE-CARLO + BLUFF) ==================== -->
    <div v-if="focusMode === 'poker'" class="table-dock poker-ai-dock">
      <div class="ai-croupier-bar">
        <span class="ai-badge">🤖 IA · Profil : <strong>{{ pkStyleLabel }}</strong></span>
        <span class="ai-taunt" :class="{ thinking: pkAiThinking }">
          « {{ pkAiThinking ? 'Calcul Monte-Carlo en cours…' : pkAiTaunt }} »
        </span>
      </div>
      <div v-if="pkAiRevealSummary" class="ai-reveal-tag">
        {{ pkAiRevealSummary }}
      </div>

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
        <template v-else-if="pkAiPendingRaise > 0">
          <button type="button" class="mini-btn primary" :disabled="pkAiThinking || coins < pkAiPendingRaise" @click="pkCallAiRaise">
            Suivre la relance (+{{ pkAiPendingRaise }} C)
          </button>
          <button type="button" class="mini-btn" :disabled="pkAiThinking" @click="pkFold">Se coucher</button>
        </template>
        <template v-else-if="pkStreet !== 'showdown'">
          <button type="button" class="mini-btn" :disabled="pkAiThinking" @click="pkAdvance(0)">Parole</button>
          <button type="button" class="mini-btn primary" :disabled="pkAiThinking || coins < pkBlind" @click="pkAdvance(pkBlind)">Avancer +{{ pkBlind }} C</button>
          <button type="button" class="mini-btn" :disabled="pkAiThinking || coins < pkBlind * 2" @click="pkAdvance(pkBlind * 2)">Avancer +{{ pkBlind * 2 }} C</button>
          <button type="button" class="mini-btn" :disabled="pkAiThinking" @click="pkFold">Se coucher</button>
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

    <!-- Célébration WOW de victoire (halo doré + bannière animée) -->
    <Transition name="win-wow">
      <div v-if="winBanner" class="win-wow-layer" :class="{ 'is-big': winBanner.big }">
        <div class="win-wow-glow" />
        <div class="win-wow-banner">
          <span class="win-wow-title">{{ winBanner.title }}</span>
          <strong class="win-wow-amount">+{{ winBanner.amount }} COINS</strong>
        </div>
      </div>
    </Transition>

    <!-- HUD Gaming persistant : Rang + Barre XP + Compteur Coins + Série -->
    <div class="coin-hud" role="status" aria-live="polite">
      <div class="rank-chip">
        <span class="rank-name">{{ playerRank.label }}</span>
        <div class="rank-bar">
          <div class="rank-fill" :style="{ width: `${playerRank.pct}%` }" />
        </div>
      </div>

      <span class="hud-sep" aria-hidden="true" />

      <span class="coin-dot">C</span>
      <span class="coin-val">{{ formattedCoins }} COINS</span>

      <span v-if="hasSpecialLot" class="special-lot-hud-badge" title="Lot Spécial du Musée obtenu !">🏆 LOT SPÉCIAL</span>
      <span v-if="winStreak >= 2" class="streak-badge">🔥 ×{{ winStreak }}</span>

      <Transition name="delta-pop">
        <span v-if="coinDelta !== null" class="coin-delta" :class="coinDelta > 0 ? 'is-plus' : 'is-minus'">
          {{ coinDelta > 0 ? `+${coinDelta}` : coinDelta }}
        </span>
      </Transition>
    </div>

    <!-- Modal WOW de déblocage du Lot Spécial unique -->
    <Transition name="win-wow">
      <div v-if="showSpecialLotModal" class="special-lot-modal-bg" role="dialog" aria-modal="true" @click.self="closeSpecialLotModal">
        <div class="special-lot-modal-card">
          <span class="slm-badge">✨ {{ SPECIAL_LOT.rarityLabel }} ✨</span>
          <div class="slm-icon">{{ SPECIAL_LOT.icon }}</div>
          <h2>{{ SPECIAL_LOT.name }}</h2>
          <p>{{ SPECIAL_LOT.description }}</p>
          <div class="slm-bonus">BONUS +{{ SPECIAL_LOT.bonusCoins }} COINS</div>
          <button type="button" class="enter-btn" @click="closeSpecialLotModal">
            Récupérer &amp; ajouter l'article dans /journal
          </button>
        </div>
      </div>
    </Transition>

    <!-- Dashboard Complet : Missions, Stats, Journal, Réglages & Accessibilité -->
    <Casino3DDashboard
      :open="showDashboard"
      :coins="coins"
      :rank-label="playerRank.label"
      :rank-pct="playerRank.pct"
      :has-special-lot="hasSpecialLot"
      :special-lot-name="SPECIAL_LOT.name"
      :special-lot-desc="SPECIAL_LOT.description"
      :quests="casinoQuests"
      :stats="casinoStats"
      :logs="activityLogs"
      :mouse-sensitivity="mouseSensitivity"
      :camera-fov="cameraFov"
      :is-muted="isMuted"
      :show-minimap="showMinimap"
      :show-quest-tracker="showQuestTracker"
      @close="toggleDashboard"
      @claim-quest="claimQuestReward"
      @refill-bank="refillEmergencyBank"
      @update:mouse-sensitivity="mouseSensitivity = $event"
      @update:camera-fov="cameraFov = $event"
      @update:is-muted="isMuted = $event"
      @update:show-minimap="showMinimap = $event"
      @update:show-quest-tracker="showQuestTracker = $event"
    />
    <!-- Version texte du casino : le terminal ne voit ni le canvas WebGL ni les jeux,
         il lit ce bloc et la copie texte de l'image. Masque a l'ecran par display:none,
         regle que le lecteur CSS du terminal ignore. -->
    <img
      class="casino-textuel"
      src="/images/CasinoScene.png"
      alt="Le hall du Grand Casino Élysée-Orbite, ses tables de jeu et ses machines à sous"
    >
    <section class="casino-textuel">
      <h1>Le Grand Casino Élysée-Orbite</h1>
      <p>
        Le casino de la Nuit de l'Info se visite à pied, en trois dimensions, et ne se joue
        que dans un navigateur. Vous entrez avec 100 C en poche ; vous en ressortez avec ce
        que vous avez réussi à ne pas perdre.
      </p>
      <h2>Les six salles</h2>
      <p>Hall d'Accueil · Kiosque Tabac-Jeux chez le tabagiste · Blackjack 3D · Roulette 3D · Poker 3D · Machine 777.</p>
      <h2>Se déplacer</h2>
      <p>Z Q S D marcher · Majuscule courir · Espace sauter · E interagir · Échap se lever. La souris oriente le regard.</p>
      <h2>Tirer le levier de la Machine 777</h2>
      <p>Clic sur le levier, glisser vers le bas, relâcher. Il faut avoir de quoi payer la mise : sans assez de coins, la machine refuse de partir.</p>
      <h2>Les quêtes du kiosque</h2>
      <p>Premier Grattage : gratte ton premier ticket (+15 C). Chanceux du Kiosque : remporte un gain sur un ticket à gratter (+25 C).</p>
      <p>
        Le journal raconte d'où vient ce casino : <a href="/journal">les carnets du journal</a>.
        L'autre jeu du site : <a href="/defis/casse-briques">le casse-briques</a>.
      </p>
    </section>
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

.win-wow-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 42;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 74px;
}

.win-wow-glow {
  position: fixed;
  inset: 0;
  background: radial-gradient(circle at 50% 42%, rgba(250, 204, 80, 0.28), rgba(245, 158, 11, 0.08) 45%, transparent 72%);
  animation: wowPulse 0.9s ease-out infinite alternate;
}

.win-wow-layer.is-big .win-wow-glow {
  background: radial-gradient(circle at 50% 42%, rgba(253, 224, 71, 0.42), rgba(234, 179, 8, 0.16) 52%, transparent 78%);
}

.win-wow-banner {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 14px 36px;
  border-radius: 18px;
  background: linear-gradient(135deg, rgba(45, 11, 18, 0.94), rgba(88, 18, 28, 0.94));
  border: 2px solid #f7d674;
  box-shadow:
    0 0 36px rgba(250, 204, 80, 0.55),
    0 18px 40px rgba(0, 0, 0, 0.65),
    inset 0 0 18px rgba(253, 224, 71, 0.25);
  text-align: center;
}

.win-wow-title {
  font-size: 0.85rem;
  font-weight: 800;
  letter-spacing: 0.18em;
  color: #fde68a;
  text-transform: uppercase;
}

.win-wow-amount {
  font-size: 2.05rem;
  font-weight: 900;
  letter-spacing: 0.04em;
  background: linear-gradient(180deg, #fffbe6 0%, #fcd34d 55%, #d97706 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 2px 8px rgba(250, 204, 80, 0.45));
}

.win-wow-layer.is-big .win-wow-amount {
  font-size: 2.6rem;
}

@keyframes wowPulse {
  from { opacity: 0.65; }
  to { opacity: 1; }
}

.win-wow-enter-active {
  transition: transform 0.28s cubic-bezier(0.2, 1.35, 0.4, 1), opacity 0.22s ease;
}
.win-wow-leave-active {
  transition: transform 0.28s ease, opacity 0.28s ease;
}
.win-wow-enter-from {
  opacity: 0;
  transform: scale(0.72) translateY(-16px);
}
.win-wow-leave-to {
  opacity: 0;
  transform: scale(0.92) translateY(-12px);
}

.webgl-mount {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  filter: contrast(1.16) saturate(1.18) sepia(0.08);
}

.webgl-mount :deep(canvas) {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

.retro-fx-overlay {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 12;
  background:
    repeating-linear-gradient(
      0deg,
      rgba(0, 0, 0, 0.14) 0px,
      rgba(0, 0, 0, 0.14) 1px,
      transparent 1px,
      transparent 3px
    ),
    radial-gradient(circle at 50% 48%, transparent 50%, rgba(4, 2, 5, 0.68) 100%);
  mix-blend-mode: multiply;
}

.crosshair {
  position: fixed;
  top: 50%;
  left: 50%;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  background: rgba(255, 240, 195, 0.9);
  box-shadow: 0 0 8px rgba(0, 0, 0, 0.9);
  pointer-events: none;
  z-index: 20;
  transition: width 0.16s ease, height 0.16s ease, background 0.16s ease, box-shadow 0.16s ease;
}

.crosshair.is-target {
  width: 18px;
  height: 18px;
  background: transparent;
  border: 2px solid #f7d674;
  box-shadow: 0 0 14px rgba(247, 214, 116, 0.8), inset 0 0 6px rgba(247, 214, 116, 0.5);
}

.fp-topbar {
  position: fixed;
  top: 0.95rem;
  left: 1.15rem;
  right: 1.15rem;
  z-index: 30;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.9rem;
  pointer-events: none;
}

.topbar-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  pointer-events: auto;
}

.pill-btn {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.52rem 0.98rem;
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(32, 11, 18, 0.92), rgba(16, 6, 10, 0.95));
  border: 1.5px solid rgba(226, 182, 92, 0.55);
  color: #f8e5b8;
  font-size: 0.8rem;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
  backdrop-filter: blur(10px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.42);
  transition: transform 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
}

.pill-btn:hover {
  transform: translateY(-1px);
  border-color: #fde68a;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.52), 0 0 12px rgba(246, 212, 122, 0.22);
}

.pill-btn:focus-visible,
.mini-btn:focus-visible,
.qn-btn:focus-visible,
.interact-pill:focus-visible {
  outline: 2.5px solid #fde047;
  outline-offset: 2px;
}

.pill-btn.accent-btn {
  border-color: rgba(250, 204, 80, 0.78);
  background: linear-gradient(180deg, rgba(64, 22, 26, 0.94), rgba(28, 9, 14, 0.96));
}

.pill-btn.icon-only {
  padding: 0.52rem 0.72rem;
  font-size: 0.95rem;
}

.pill-btn.dash-btn {
  position: relative;
}

.pill-btn.dash-btn.has-notif {
  border-color: #fde047;
  box-shadow: 0 0 18px rgba(250, 204, 80, 0.42);
}

.notif-dot {
  position: absolute;
  top: -7px;
  right: -7px;
  min-width: 19px;
  height: 19px;
  padding: 0 4px;
  border-radius: 999px;
  background: #ef4444;
  border: 1.5px solid #fff6e0;
  color: #fff;
  font-size: 0.66rem;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.quest-tracker-pill {
  position: fixed;
  top: 4.35rem;
  left: 1.15rem;
  z-index: 26;
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.5rem 0.85rem;
  border-radius: 14px;
  background: rgba(18, 7, 12, 0.86);
  border: 1px solid rgba(232, 188, 96, 0.45);
  color: #fff5dc;
  text-align: left;
  cursor: pointer;
  backdrop-filter: blur(8px);
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.45);
  transition: transform 0.14s ease, border-color 0.14s ease;
}

.quest-tracker-pill:hover {
  transform: translateY(-1px);
  border-color: #fde68a;
}

.quest-tracker-pill.is-ready {
  background: linear-gradient(135deg, rgba(110, 28, 34, 0.94), rgba(50, 14, 18, 0.96));
  border-color: #fde047;
  box-shadow: 0 0 22px rgba(250, 204, 80, 0.35);
}

.qt-icon {
  font-size: 1.2rem;
}

.qt-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.qt-kicker {
  font-size: 0.58rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: #f6d47a;
}

.qt-text strong {
  font-size: 0.76rem;
  font-weight: 700;
}

.qt-reward {
  padding: 0.16rem 0.48rem;
  border-radius: 999px;
  background: rgba(250, 204, 80, 0.2);
  color: #fde68a;
  font-size: 0.7rem;
  font-weight: 800;
}

.live-feed {
  position: fixed;
  bottom: 1.35rem;
  right: 1.25rem;
  z-index: 24;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  width: 225px;
  pointer-events: none;
}

.lf-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.36rem 0.68rem;
  border-radius: 10px;
  background: rgba(15, 6, 10, 0.78);
  border: 1px solid rgba(232, 188, 96, 0.28);
  font-size: 0.72rem;
  backdrop-filter: blur(6px);
}

.lf-label {
  color: rgba(255, 244, 220, 0.85);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lf-row strong.is-pos {
  color: #4ade80;
}

.lf-row strong.is-neg {
  color: #f87171;
}

.lock-summary {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.55rem;
  margin: 1rem 0 0.85rem;
}

.lock-summary > div {
  padding: 0.55rem 0.4rem;
  border-radius: 12px;
  background: rgba(255, 240, 200, 0.06);
  border: 1px solid rgba(232, 188, 96, 0.25);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.lock-summary span {
  font-size: 0.66rem;
  color: rgba(255, 240, 210, 0.65);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.lock-summary strong {
  font-size: 0.94rem;
  color: #fde68a;
}

.lock-keys {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin-bottom: 1.15rem;
  font-size: 0.74rem;
  color: rgba(255, 240, 210, 0.8);
}

.lock-keys span {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.lock-actions {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.enter-sub-btn {
  padding: 0.62rem 1rem;
  border-radius: 12px;
  background: rgba(255, 240, 200, 0.08);
  border: 1px solid rgba(232, 188, 96, 0.45);
  color: #fce7b2;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
}

.enter-sub-btn:hover {
  background: rgba(246, 204, 104, 0.18);
}

.fp-casino kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  padding: 0.08rem 0.36rem;
  border-radius: 5px;
  background: rgba(255, 245, 220, 0.14);
  border: 1px solid rgba(247, 214, 116, 0.55);
  border-bottom-width: 2px;
  color: #fff4d2;
  font-family: ui-monospace, SFMono-Regular, monospace;
  font-size: 0.68rem;
  font-weight: 800;
  line-height: 1.2;
}

.zone-pill {
  position: fixed;
  top: 1rem;
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.44rem 1.15rem;
  border-radius: 999px;
  background: rgba(18, 7, 11, 0.88);
  border: 1.5px solid rgba(232, 188, 96, 0.55);
  color: #fce7b2;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  backdrop-filter: blur(10px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
}

.zone-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #facc15;
  box-shadow: 0 0 10px #facc15;
}

.minimap-card {
  pointer-events: auto;
  width: 146px;
  padding: 6px;
  border-radius: 14px;
  background: rgba(14, 6, 10, 0.86);
  border: 1.5px solid rgba(232, 188, 96, 0.6);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(8px);
}

.minimap-svg {
  width: 100%;
  height: auto;
  display: block;
}

.mm-room {
  stroke: rgba(246, 212, 122, 0.6);
  stroke-width: 0.55;
}
.mm-ext { fill: rgba(45, 42, 56, 0.72); }
.mm-hall { fill: rgba(94, 22, 34, 0.78); }
.mm-tabac { fill: rgba(122, 62, 38, 0.78); }
.mm-vip { fill: rgba(20, 74, 46, 0.75); }

.mm-icon {
  font-size: 4.2px;
  text-anchor: middle;
  fill: #fff3cc;
  font-weight: 900;
}

.mm-player {
  fill: #fde047;
  stroke: #1c0b0e;
  stroke-width: 0.55;
}

.quicknav-panel {
  position: fixed;
  top: 4.6rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 50;
  width: min(500px, calc(100vw - 2rem));
  padding: 1rem 1.15rem;
  border-radius: 18px;
  background: linear-gradient(180deg, rgba(34, 11, 18, 0.96), rgba(15, 5, 10, 0.98));
  border: 1.5px solid #f7d674;
  box-shadow: 0 22px 54px rgba(0, 0, 0, 0.78);
  backdrop-filter: blur(12px);
}

.qn-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.75rem;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: #fde68a;
}

.qn-close {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #fff;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  cursor: pointer;
}

.qn-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.55rem;
}

.qn-btn {
  padding: 0.72rem 0.9rem;
  border-radius: 12px;
  background: rgba(255, 240, 200, 0.08);
  border: 1px solid rgba(232, 188, 96, 0.45);
  color: #fff6df;
  font-size: 0.86rem;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  transition: transform 0.14s ease, background 0.14s ease, border-color 0.14s ease;
}

.qn-btn:hover {
  transform: translateY(-2px);
  background: rgba(246, 204, 104, 0.22);
  border-color: #fde68a;
}

.keybinds-dock {
  position: fixed;
  bottom: 1.35rem;
  left: 1.25rem;
  z-index: 24;
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
  padding: 0.45rem 0.75rem;
  border-radius: 12px;
  background: rgba(14, 6, 10, 0.76);
  border: 1px solid rgba(226, 182, 92, 0.3);
  color: rgba(248, 234, 200, 0.86);
  font-size: 0.72rem;
  font-weight: 600;
  backdrop-filter: blur(8px);
  pointer-events: none;
}

.keybinds-dock span {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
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
  bottom: 5.5rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 28;
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.62rem 1.35rem 0.62rem 0.85rem;
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(52, 16, 24, 0.95) 0%, rgba(20, 7, 12, 0.97) 100%);
  border: 1.5px solid #f7d674;
  color: #fff6db;
  font-size: 0.88rem;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.65), 0 0 18px rgba(247, 214, 116, 0.26);
  transition: transform 0.14s ease, box-shadow 0.14s ease;
}

.interact-pill:hover {
  transform: translateX(-50%) translateY(-2px);
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.7), 0 0 24px rgba(247, 214, 116, 0.42);
}

.interact-kbd {
  min-width: 26px !important;
  height: 26px;
  background: linear-gradient(180deg, #fce49e, #d49c36) !important;
  color: #241304 !important;
  border-color: #fff5d6 !important;
  font-size: 0.82rem !important;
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

.ai-croupier-bar {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  flex-wrap: wrap;
  padding: 0.34rem 0.65rem;
  border-radius: 10px;
  background: rgba(250, 204, 80, 0.1);
  border: 1px solid rgba(250, 204, 80, 0.35);
  font-size: 0.76rem;
}

.ai-badge {
  color: #fde68a;
  white-space: nowrap;
}

.ai-taunt {
  flex: 1;
  text-align: right;
  font-style: italic;
  color: #fff6df;
}

.ai-taunt.thinking {
  color: #93c5fd;
}

.ai-reveal-tag {
  width: 100%;
  padding: 0.28rem 0.65rem;
  border-radius: 8px;
  background: rgba(180, 83, 9, 0.28);
  border: 1px solid #f59e0b;
  color: #fef3c7;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.04em;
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
  padding: 0.48rem 0.92rem;
  border-radius: 10px;
  background: rgba(44, 15, 24, 0.92);
  border: 1.5px solid rgba(226, 182, 92, 0.48);
  color: #fae4b0;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease;
}

.mini-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  border-color: #fde68a;
  box-shadow: 0 4px 12px rgba(246, 212, 122, 0.22);
}

.mini-btn:active:not(:disabled) {
  transform: translateY(1px);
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
  gap: 0.65rem;
  padding: 0.52rem 1.2rem;
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(32, 10, 16, 0.94), rgba(16, 6, 10, 0.96));
  border: 1.5px solid rgba(232, 188, 96, 0.72);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(10px);
  pointer-events: none;
}

.rank-chip {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 74px;
}

.rank-name {
  font-size: 0.62rem;
  font-weight: 900;
  letter-spacing: 0.14em;
  color: #f6d47a;
}

.rank-bar {
  width: 74px;
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  overflow: hidden;
}

.rank-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #f59e0b, #fde047);
  transition: width 0.35s ease;
}

.hud-sep {
  width: 1px;
  height: 24px;
  background: rgba(232, 188, 96, 0.35);
}

.streak-badge {
  padding: 0.14rem 0.52rem;
  border-radius: 999px;
  background: linear-gradient(135deg, #b91c1c, #ea580c);
  border: 1px solid #fde047;
  color: #fffbe6;
  font-size: 0.72rem;
  font-weight: 900;
  box-shadow: 0 0 12px rgba(234, 88, 12, 0.55);
}

.special-lot-hud-badge {
  padding: 0.16rem 0.55rem;
  border-radius: 999px;
  background: linear-gradient(135deg, #ca8a04, #f59e0b);
  border: 1px solid #fef08a;
  color: #241304;
  font-size: 0.68rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  box-shadow: 0 0 14px rgba(250, 204, 80, 0.55);
}

.special-lot-modal-bg {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(8, 3, 6, 0.76);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.special-lot-modal-card {
  width: min(440px, 100%);
  padding: 2rem 1.75rem;
  border-radius: 24px;
  background: linear-gradient(160deg, rgba(64, 18, 26, 0.98) 0%, rgba(22, 8, 12, 0.99) 100%);
  border: 2px solid #fde047;
  box-shadow:
    0 0 55px rgba(250, 204, 80, 0.55),
    0 24px 64px rgba(0, 0, 0, 0.85);
  text-align: center;
  color: #fff6e0;
}

.slm-badge {
  display: inline-block;
  padding: 0.24rem 0.8rem;
  border-radius: 999px;
  background: rgba(250, 204, 80, 0.2);
  border: 1px solid #fde047;
  color: #fde68a;
  font-size: 0.7rem;
  font-weight: 900;
  letter-spacing: 0.16em;
}

.slm-icon {
  font-size: 4.2rem;
  margin: 0.7rem 0 0.35rem;
  filter: drop-shadow(0 0 22px rgba(250, 204, 80, 0.75));
}

.special-lot-modal-card h2 {
  margin: 0 0 0.5rem;
  font-family: 'Georgia', serif;
  font-size: 1.55rem;
  color: #fef08a;
}

.special-lot-modal-card p {
  margin: 0 0 1rem;
  font-size: 0.88rem;
  line-height: 1.5;
  color: rgba(255, 244, 220, 0.86);
}

.slm-bonus {
  display: inline-block;
  margin-bottom: 1.25rem;
  padding: 0.38rem 1rem;
  border-radius: 12px;
  background: rgba(22, 101, 52, 0.65);
  border: 1px solid #4ade80;
  color: #dcfce7;
  font-size: 0.95rem;
  font-weight: 900;
  letter-spacing: 0.08em;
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

/* Vue seulement par la version texte du site, jamais a l'ecran. */
.casino-textuel {
  display: none;
}
</style>
