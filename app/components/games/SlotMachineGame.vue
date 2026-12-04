<script setup lang="ts">
import type { CroupierMood } from '~/components/games/CasinoCroupier.vue'

const props = defineProps<{
  coins: number
}>()

const emit = defineEmits<{
  back: []
  updateCoins: [delta: number]
}>()

interface SlotSymbol {
  id: string
  glyph: string
  tripleMult: number
}

const SYMBOLS: Record<string, SlotSymbol> = {
  '777': { id: '777', glyph: '777', tripleMult: 50 },
  diamond: { id: 'diamond', glyph: '💎', tripleMult: 25 },
  bell: { id: 'bell', glyph: '🔔', tripleMult: 12 },
  clover: { id: 'clover', glyph: '🍀', tripleMult: 8 },
  cherry: { id: 'cherry', glyph: '🍒', tripleMult: 5 },
  lemon: { id: 'lemon', glyph: '🍋', tripleMult: 3 },
}

// 3 bandes mécaniques circulaires réelles (20 crans par rouleau)
const REEL_STRIPS: [string[], string[], string[]] = [
  ['777', 'lemon', 'cherry', 'clover', 'lemon', 'bell', 'cherry', 'lemon', 'diamond', 'clover', 'lemon', 'cherry', 'bell', 'lemon', 'clover', 'cherry', 'lemon', 'bell', 'diamond', 'clover'],
  ['lemon', '777', 'clover', 'cherry', 'lemon', 'diamond', 'lemon', 'bell', 'cherry', 'clover', 'lemon', 'bell', 'cherry', 'lemon', 'clover', 'diamond', 'lemon', 'cherry', 'bell', 'clover'],
  ['clover', 'lemon', '777', 'lemon', 'cherry', 'bell', 'lemon', 'clover', 'diamond', 'cherry', 'lemon', 'bell', 'clover', 'lemon', 'cherry', 'lemon', 'bell', 'clover', 'diamond', 'cherry'],
]

// 5 lignes de paiement classiques : Centre, Haut, Bas, Diagonale ↘, Diagonale ↗
const PAYLINES: Array<{ name: string; rows: [number, number, number] }> = [
  { name: 'Centre', rows: [1, 1, 1] },
  { name: 'Haut', rows: [0, 0, 0] },
  { name: 'Bas', rows: [2, 2, 2] },
  { name: 'Diag ↘', rows: [0, 1, 2] },
  { name: 'Diag ↗', rows: [2, 1, 0] },
]

const LINE_BET_OPTIONS = [2, 5, 10]
const LINE_COUNT_OPTIONS = [1, 3, 5] as const

const lineBet = ref(5)
const activeLines = ref<1 | 3 | 5>(3)
const reelPositions = ref<[number, number, number]>([0, 1, 2])
const spinning = ref<[boolean, boolean, boolean]>([false, false, false])
const leverPulled = ref(false)
const winningCells = ref<Set<string>>(new Set())
const croupierMessage = ref('Choisis tes lignes actives (1, 3 ou 5) et tire le levier !')
const croupierMood = ref<CroupierMood>('neutral')

const totalBet = computed(() => lineBet.value * activeLines.value)
const isAnySpinning = computed(() => spinning.value.some(Boolean))

function symbolAt(reelIndex: number, offset: number): SlotSymbol {
  const strip = REEL_STRIPS[reelIndex]!
  const pos = (reelPositions.value[reelIndex]! + offset + strip.length) % strip.length
  return SYMBOLS[strip[pos]!]!
}

const visibleGrid = computed(() =>
  [0, 1, 2].map(row => [0, 1, 2].map(col => symbolAt(col, row - 1))),
)

function spin() {
  if (isAnySpinning.value || props.coins < totalBet.value) return
  const stake = totalBet.value
  const perLine = lineBet.value
  const linesCount = activeLines.value

  emit('updateCoins', -stake)
  leverPulled.value = true
  setTimeout(() => (leverPulled.value = false), 360)

  winningCells.value = new Set()
  spinning.value = [true, true, true]
  croupierMood.value = 'dealing'
  croupierMessage.value = `Rouleaux lancés (${linesCount} ligne${linesCount > 1 ? 's' : ''}, ${stake} C)…`

  const finalPositions: [number, number, number] = [
    Math.floor(Math.random() * REEL_STRIPS[0].length),
    Math.floor(Math.random() * REEL_STRIPS[1].length),
    Math.floor(Math.random() * REEL_STRIPS[2].length),
  ]

  const timers = [0, 1, 2].map(idx =>
    setInterval(() => {
      if (spinning.value[idx]) {
        reelPositions.value[idx] = (reelPositions.value[idx]! + 1) % REEL_STRIPS[idx]!.length
      }
    }, 70),
  )

  const stopTimes = [880, 1420, 1960]
  stopTimes.forEach((ms, idx) => {
    setTimeout(() => {
      clearInterval(timers[idx])
      reelPositions.value[idx] = finalPositions[idx]!
      spinning.value[idx] = false
      if (idx === 2) {
        resolveSpin(perLine, linesCount)
      }
    }, ms)
  })
}

function resolveSpin(perLine: number, linesCount: number) {
  let totalWin = 0
  const hits: string[] = []
  const cells = new Set<string>()

  for (let i = 0; i < linesCount; i++) {
    const line = PAYLINES[i]!
    const s0 = symbolAt(0, line.rows[0] - 1)
    const s1 = symbolAt(1, line.rows[1] - 1)
    const s2 = symbolAt(2, line.rows[2] - 1)

    let mult = 0
    if (s0.id === s1.id && s1.id === s2.id) {
      mult = s0.tripleMult
      hits.push(`${line.name} : 3×${s0.glyph} (×${mult})`)
    }
    else {
      const cherries = [s0, s1, s2].filter(s => s.id === 'cherry').length
      if (cherries === 2) {
        mult = 2
        hits.push(`${line.name} : 2×🍒 (×2)`)
      }
      else if (cherries === 1 && i === 0) {
        mult = 1
        hits.push(`${line.name} : 1×🍒 (×1)`)
      }
    }

    if (mult > 0) {
      totalWin += perLine * mult
      cells.add(`${line.rows[0]}-0`)
      cells.add(`${line.rows[1]}-1`)
      cells.add(`${line.rows[2]}-2`)
    }
  }

  winningCells.value = cells

  if (totalWin > 0) {
    emit('updateCoins', totalWin)
    croupierMood.value = 'win'
    croupierMessage.value = `Gagné +${totalWin} C ! (${hits.join(' · ')})`
  }
  else {
    croupierMood.value = 'loss'
    croupierMessage.value = 'Aucune ligne gagnante sur ce tour — retente ta chance !'
  }
}
</script>

<template>
  <div class="game-room">
    <img src="/images/casino-games.png" alt="Machines à sous 777" class="room-bg slots-focus" draggable="false">
    <div class="room-vignette" />

    <header class="game-topbar">
      <button type="button" class="back-btn" @click="emit('back')">
        ← Salle de jeux
      </button>
      <div class="game-title-pill">
        <span>777 MACHINES À SOUS</span>
        <small>3 rouleaux mécaniques 20 crans · 1 / 3 / 5 lignes · Jackpot ×50</small>
      </div>
    </header>

    <div class="slot-stage">
      <GamesCasinoCroupier name="Hôte Jackpot" :message="croupierMessage" :mood="croupierMood" />

      <div class="paytable">
        <span>777×3 = <strong>50×</strong></span>
        <span>💎×3 = <strong>25×</strong></span>
        <span>🔔×3 = <strong>12×</strong></span>
        <span>🍀×3 = <strong>8×</strong></span>
        <span>🍒×3 = <strong>5×</strong></span>
        <span>🍋×3 = <strong>3×</strong></span>
        <span>🍒×2 = <strong>2×</strong></span>
      </div>

      <div class="cabinet-wrap">
        <div class="slot-cabinet">
          <div class="cabinet-crown">👑 JACKPOT 777 · {{ activeLines }} LIGNE{{ activeLines > 1 ? 'S' : '' }} 👑</div>

          <!-- Fenêtre 3x3 des 3 rouleaux mécaniques -->
          <div class="reels-grid-3x3">
            <template v-for="(row, rIdx) in visibleGrid" :key="rIdx">
              <div
                v-for="(sym, cIdx) in row"
                :key="`${rIdx}-${cIdx}`"
                class="reel-cell"
                :class="{
                  'is-center-row': rIdx === 1,
                  'is-spinning': spinning[cIdx],
                  'is-777': sym.id === '777',
                  'is-win-cell': winningCells.has(`${rIdx}-${cIdx}`),
                }"
              >
                <span>{{ sym.glyph }}</span>
              </div>
            </template>
          </div>

          <div class="controls-bar">
            <div class="chips-picker">
              <button
                v-for="lc in LINE_COUNT_OPTIONS"
                :key="lc"
                type="button"
                class="chip-btn"
                :class="{ 'is-active': activeLines === lc }"
                :disabled="isAnySpinning"
                @click="activeLines = lc"
              >
                {{ lc }}L
              </button>
              <button
                v-for="b in LINE_BET_OPTIONS"
                :key="b"
                type="button"
                class="chip-btn"
                :class="{ 'is-active': lineBet === b }"
                :disabled="isAnySpinning"
                @click="lineBet = b"
              >
                {{ b }}C/L
              </button>
            </div>
            <button
              type="button"
              class="primary-btn"
              :disabled="isAnySpinning || coins < totalBet"
              @click="spin"
            >
              {{ isAnySpinning ? 'En cours…' : `Tirer (${totalBet} C)` }}
            </button>
          </div>
        </div>

        <button
          type="button"
          class="slot-lever"
          :class="{ 'is-pulled': leverPulled }"
          :disabled="isAnySpinning || coins < totalBet"
          aria-label="Tirer le levier"
          @click="spin"
        >
          <span class="lever-shaft" />
          <span class="lever-knob" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.game-room {
  position: fixed;
  inset: 0;
  z-index: 30;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-family: system-ui, -apple-system, sans-serif;
  color: #fff6e0;
}

.room-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}

.slots-focus {
  transform-origin: 88% 62%;
  transform: scale(1.45);
  filter: blur(3px) brightness(0.5);
}

.room-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 50% 50%, rgba(44, 12, 18, 0.35), rgba(6, 4, 8, 0.88) 100%);
  pointer-events: none;
}

.game-topbar {
  position: fixed;
  top: 1.25rem;
  left: 1.5rem;
  right: 1.5rem;
  z-index: 35;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.back-btn {
  padding: 0.65rem 1.15rem;
  border-radius: 999px;
  background: rgba(24, 9, 13, 0.9);
  border: 1.5px solid rgba(226, 182, 92, 0.62);
  color: #f6e1ad;
  font-size: 0.85rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  cursor: pointer;
}

.game-title-pill {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  padding: 0.45rem 1rem;
  border-radius: 14px;
  background: rgba(18, 7, 11, 0.86);
  border: 1px solid rgba(226, 182, 92, 0.48);
}

.game-title-pill span {
  font-weight: 800;
  letter-spacing: 0.12em;
  color: #fae096;
  font-size: 0.92rem;
}

.game-title-pill small {
  font-size: 0.7rem;
  color: rgba(248, 232, 198, 0.78);
}

.slot-stage {
  position: relative;
  z-index: 32;
  width: min(660px, calc(100vw - 2rem));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding-bottom: 4.5rem;
}

.paytable {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.45rem 0.85rem;
  padding: 0.45rem 0.95rem;
  border-radius: 12px;
  background: rgba(18, 7, 11, 0.86);
  border: 1px solid rgba(226, 182, 92, 0.42);
  font-size: 0.76rem;
}

.paytable strong {
  color: #fae096;
}

.cabinet-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.slot-cabinet {
  width: min(520px, calc(100vw - 4.5rem));
  padding: 1.05rem 1.2rem;
  border-radius: 22px;
  background: linear-gradient(160deg, #741220 0%, #3a070f 65%, #1d0408 100%);
  border: 2.5px solid #e2b85e;
  box-shadow:
    0 24px 56px rgba(0, 0, 0, 0.75),
    inset 0 1px 0 rgba(255, 240, 200, 0.35),
    0 0 36px rgba(226, 182, 92, 0.2);
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.cabinet-crown {
  text-align: center;
  font-weight: 900;
  font-size: 1rem;
  letter-spacing: 0.14em;
  color: #fff0b8;
  text-shadow: 0 0 14px rgba(255, 208, 102, 0.65);
}

.reels-grid-3x3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.45rem;
  padding: 0.65rem;
  border-radius: 14px;
  background: linear-gradient(180deg, #161218 0%, #2a222b 50%, #161218 100%);
  border: 2px solid #c99a3b;
  box-shadow: inset 0 8px 20px rgba(0, 0, 0, 0.78);
}

.reel-cell {
  height: 64px;
  border-radius: 8px;
  background: linear-gradient(180deg, #d8d1c2 0%, #f5f2ea 50%, #d2cbbd 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.95rem;
  font-weight: 900;
  color: #b91c1c;
  opacity: 0.76;
  transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
}

.reel-cell.is-center-row {
  opacity: 1;
  background: linear-gradient(180deg, #ece6da 0%, #ffffff 50%, #e5dfd2 100%);
}

.reel-cell.is-777 {
  font-size: 1.55rem;
  letter-spacing: -0.04em;
}

.reel-cell.is-spinning span {
  filter: blur(2px);
}

.reel-cell.is-win-cell {
  opacity: 1;
  box-shadow: 0 0 0 2.5px #f6c95e, 0 0 18px rgba(250, 204, 21, 0.75);
  transform: scale(1.03);
}

.slot-lever {
  width: 44px;
  height: 140px;
  background: transparent;
  border: none;
  cursor: pointer;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.lever-shaft {
  width: 10px;
  height: 92px;
  border-radius: 999px;
  background: linear-gradient(90deg, #7a838e, #f5f7fa 45%, #5d6670);
  transform-origin: bottom center;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.lever-knob {
  position: absolute;
  top: 10px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #ff9b9b, #b91c1c 58%, #58090c 100%);
  border: 1.5px solid #ffd596;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.6);
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.slot-lever.is-pulled .lever-shaft {
  transform: scaleY(0.55) translateY(34px);
}

.slot-lever.is-pulled .lever-knob {
  transform: translateY(58px);
}

.slot-lever:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.controls-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.55rem;
  flex-wrap: wrap;
}

.chips-picker {
  display: flex;
  gap: 0.35rem;
  flex-wrap: wrap;
}

.chip-btn {
  padding: 0.42rem 0.62rem;
  border-radius: 999px;
  border: 1.5px solid rgba(226, 182, 92, 0.45);
  background: rgba(24, 8, 12, 0.85);
  color: #f6e1ad;
  font-weight: 700;
  font-size: 0.74rem;
  cursor: pointer;
}

.chip-btn.is-active {
  background: linear-gradient(180deg, #fae29c 0%, #c99432 100%);
  color: #241304;
  border-color: #fff4cc;
}

.primary-btn {
  padding: 0.58rem 1.15rem;
  border-radius: 11px;
  background: linear-gradient(180deg, #fce49e 0%, #d49c36 100%);
  color: #241304;
  border: 1.5px solid #fff2c6;
  font-weight: 800;
  font-size: 0.84rem;
  cursor: pointer;
}

.primary-btn:disabled,
.chip-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
