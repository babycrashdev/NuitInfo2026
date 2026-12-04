<script setup lang="ts">
import type { CroupierMood } from '~/components/games/CasinoCroupier.vue'

const props = defineProps<{
  coins: number
}>()

const emit = defineEmits<{
  back: []
  updateCoins: [delta: number]
}>()

const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
]

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
])

const CHIP_VALUES = [1, 5, 10, 25, 50]

interface OutsideOption {
  key: string
  label: string
  ratio: string
  style?: 'red' | 'black'
}

const DOZEN_COL_BETS: OutsideOption[] = [
  { key: 'dozen1', label: '1–12', ratio: '2:1' },
  { key: 'dozen2', label: '13–24', ratio: '2:1' },
  { key: 'dozen3', label: '25–36', ratio: '2:1' },
  { key: 'col1', label: 'Col 1', ratio: '2:1' },
  { key: 'col2', label: 'Col 2', ratio: '2:1' },
  { key: 'col3', label: 'Col 3', ratio: '2:1' },
]

const EVEN_MONEY_BETS: OutsideOption[] = [
  { key: 'low', label: '1–18', ratio: '1:1' },
  { key: 'even', label: 'Pair', ratio: '1:1' },
  { key: 'red', label: 'Rouge', ratio: '1:1', style: 'red' },
  { key: 'black', label: 'Noir', ratio: '1:1', style: 'black' },
  { key: 'odd', label: 'Impair', ratio: '1:1' },
  { key: 'high', label: '19–36', ratio: '1:1' },
]

const selectedChip = ref(5)
const bets = ref<Record<string, number>>({})
const lastBetsSnapshot = ref<Record<string, number>>({})
const isSpinning = ref(false)
const wheelAngle = ref(0)
const ballAngle = ref(0)
const history = ref<number[]>([])
const croupierMessage = ref('Messieurs-dames, faites vos jeux ! Pose un ou plusieurs jetons sur le tapis.')
const croupierMood = ref<CroupierMood>('neutral')

const sectorDeg = 360 / WHEEL_ORDER.length

const totalStake = computed(() =>
  Object.values(bets.value).reduce((sum, v) => sum + v, 0),
)

const availableCoins = computed(() => props.coins - totalStake.value)

function getColor(n: number): 'green' | 'red' | 'black' {
  if (n === 0) return 'green'
  return RED_NUMBERS.has(n) ? 'red' : 'black'
}

function addBet(key: string) {
  if (isSpinning.value) return
  if (availableCoins.value < selectedChip.value) return
  bets.value[key] = (bets.value[key] ?? 0) + selectedChip.value
}

function clearBets() {
  if (isSpinning.value) return
  bets.value = {}
}

function repeatLastBets() {
  if (isSpinning.value) return
  const entries = Object.entries(lastBetsSnapshot.value)
  const needed = entries.reduce((sum, [, v]) => sum + v, 0)
  if (needed === 0 || needed > props.coins) return
  bets.value = { ...lastBetsSnapshot.value }
}

function doubleBets() {
  if (isSpinning.value || totalStake.value === 0) return
  if (totalStake.value * 2 > props.coins) return
  const next: Record<string, number> = {}
  for (const [k, v] of Object.entries(bets.value)) {
    next[k] = v * 2
  }
  bets.value = next
}

function multiplierForKey(key: string, n: number): number {
  if (key.startsWith('n-')) {
    return Number(key.slice(2)) === n ? 36 : 0
  }
  if (n === 0) return 0
  switch (key) {
    case 'red':
      return RED_NUMBERS.has(n) ? 2 : 0
    case 'black':
      return !RED_NUMBERS.has(n) ? 2 : 0
    case 'even':
      return n % 2 === 0 ? 2 : 0
    case 'odd':
      return n % 2 === 1 ? 2 : 0
    case 'low':
      return n >= 1 && n <= 18 ? 2 : 0
    case 'high':
      return n >= 19 && n <= 36 ? 2 : 0
    case 'dozen1':
      return n >= 1 && n <= 12 ? 3 : 0
    case 'dozen2':
      return n >= 13 && n <= 24 ? 3 : 0
    case 'dozen3':
      return n >= 25 && n <= 36 ? 3 : 0
    case 'col1':
      return n % 3 === 1 ? 3 : 0
    case 'col2':
      return n % 3 === 2 ? 3 : 0
    case 'col3':
      return n % 3 === 0 ? 3 : 0
    default:
      return 0
  }
}

function spin() {
  if (isSpinning.value || totalStake.value === 0 || totalStake.value > props.coins) return
  const stake = totalStake.value
  const activeBets = { ...bets.value }
  lastBetsSnapshot.value = activeBets

  emit('updateCoins', -stake)
  isSpinning.value = true
  croupierMood.value = 'dealing'
  croupierMessage.value = 'Rien ne va plus ! La bille est lancée…'

  // Tirage uniforme 1/37 (avantage maison européen : 2,70 %)
  const winningIndex = Math.floor(Math.random() * WHEEL_ORDER.length)
  const winningNumber = WHEEL_ORDER[winningIndex]!

  const targetMod = (360 - winningIndex * sectorDeg) % 360
  const currentMod = ((wheelAngle.value % 360) + 360) % 360
  const delta = (targetMod - currentMod + 360) % 360
  wheelAngle.value += 360 * 5 + delta
  ballAngle.value -= 360 * 7

  setTimeout(() => {
    isSpinning.value = false
    history.value = [winningNumber, ...history.value].slice(0, 10)

    let totalReturn = 0
    for (const [key, amount] of Object.entries(activeBets)) {
      totalReturn += amount * multiplierForKey(key, winningNumber)
    }

    const colName = getColor(winningNumber) === 'green' ? 'Vert' : getColor(winningNumber) === 'red' ? 'Rouge' : 'Noir'
    const parity = winningNumber === 0 ? 'Zéro' : winningNumber % 2 === 0 ? 'Pair' : 'Impair'

    if (totalReturn > 0) {
      emit('updateCoins', totalReturn)
      croupierMood.value = 'win'
      croupierMessage.value = `${winningNumber} ${colName}, ${parity} ! Tu encaisses +${totalReturn} C (net ${totalReturn - stake >= 0 ? '+' : ''}${totalReturn - stake} C).`
    }
    else {
      croupierMood.value = 'loss'
      croupierMessage.value = `${winningNumber} ${colName}, ${parity} — la table encaisse les mises.`
    }
    bets.value = {}
  }, 3650)
}
</script>

<template>
  <div class="game-room">
    <img src="/images/casino-games.png" alt="Table de Roulette Européenne" class="room-bg roulette-focus" draggable="false">
    <div class="room-vignette" />

    <header class="game-topbar">
      <button type="button" class="back-btn" @click="emit('back')">
        ← Salle de jeux
      </button>
      <div class="game-title-pill">
        <span>◎ ROULETTE EUROPÉENNE</span>
        <small>37 cases (0–36) · Multi-mises · Plein 35:1 · Douzaine/Col 2:1 · Simple 1:1</small>
      </div>
    </header>

    <div class="roulette-stage">
      <GamesCasinoCroupier name="Croupier Roulette" :message="croupierMessage" :mood="croupierMood" />

      <div class="roulette-layout">
        <!-- Roue européenne + bille + historique -->
        <div class="wheel-column">
          <div class="wheel-frame">
            <div class="wheel-pointer" aria-hidden="true">▼</div>
            <svg
              class="wheel-svg"
              viewBox="-120 -120 240 240"
              :style="{ transform: `rotate(${wheelAngle}deg)` }"
            >
              <circle r="116" fill="#4a1d14" stroke="#e2b85e" stroke-width="4" />
              <g v-for="(num, idx) in WHEEL_ORDER" :key="num" :transform="`rotate(${idx * sectorDeg})`">
                <path
                  :d="`M 0 0 L ${Math.sin((-sectorDeg / 2) * Math.PI / 180) * 108} ${-Math.cos((-sectorDeg / 2) * Math.PI / 180) * 108} A 108 108 0 0 1 ${Math.sin((sectorDeg / 2) * Math.PI / 180) * 108} ${-Math.cos((sectorDeg / 2) * Math.PI / 180) * 108} Z`"
                  :fill="getColor(num) === 'green' ? '#15803d' : getColor(num) === 'red' ? '#b91c1c' : '#14151c'"
                  stroke="#d4a64a"
                  stroke-width="0.7"
                />
                <text x="0" y="-92" text-anchor="middle" fill="#fff6df" font-size="7.2" font-weight="700">
                  {{ num }}
                </text>
              </g>
              <circle r="72" fill="#2b0d12" stroke="#e2b85e" stroke-width="2.5" />
              <circle r="24" fill="url(#hubGold)" stroke="#fff0be" stroke-width="1.5" />
              <defs>
                <radialGradient id="hubGold" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stop-color="#fff4c4" />
                  <stop offset="60%" stop-color="#c99432" />
                  <stop offset="100%" stop-color="#6b470c" />
                </radialGradient>
              </defs>
            </svg>

            <!-- Bille ivoire en orbite inverse -->
            <div class="ball-orbit" :style="{ transform: `rotate(${ballAngle}deg)` }">
              <span class="ivory-ball" />
            </div>

            <div v-if="history.length" class="last-result-pill" :class="`c-${getColor(history[0]!)}`">
              {{ history[0] }}
            </div>
          </div>

          <div v-if="history.length" class="history-strip">
            <span
              v-for="(num, i) in history"
              :key="`${num}-${i}`"
              class="hist-dot"
              :class="`c-${getColor(num)}`"
            >
              {{ num }}
            </span>
          </div>
        </div>

        <!-- Tapis multi-mises -->
        <div class="betting-column">
          <!-- Grille 0 à 36 (Plein 35:1) -->
          <div class="numbers-grid">
            <button
              v-for="n in 37"
              :key="n - 1"
              type="button"
              class="num-btn"
              :class="[`c-${getColor(n - 1)}`, { 'has-chip': Boolean(bets[`n-${n - 1}`]) }]"
              @click="addBet(`n-${n - 1}`)"
            >
              <span>{{ n - 1 }}</span>
              <em v-if="bets[`n-${n - 1}`]" class="chip-tag">{{ bets[`n-${n - 1}`] }}</em>
            </button>
          </div>

          <!-- Douzaines & Colonnes (2:1) -->
          <div class="outside-grid cols-6">
            <button
              v-for="b in DOZEN_COL_BETS"
              :key="b.key"
              type="button"
              class="bet-btn"
              :class="{ 'has-chip': Boolean(bets[b.key]) }"
              @click="addBet(b.key)"
            >
              <span>{{ b.label }}</span>
              <em v-if="bets[b.key]" class="chip-tag">{{ bets[b.key] }}</em>
            </button>
          </div>

          <!-- Chances simples (1:1) -->
          <div class="outside-grid cols-6">
            <button
              v-for="b in EVEN_MONEY_BETS"
              :key="b.key"
              type="button"
              class="bet-btn"
              :class="[
                b.style ? `is-${b.style}` : '',
                { 'has-chip': Boolean(bets[b.key]) },
              ]"
              @click="addBet(b.key)"
            >
              <span>{{ b.label }}</span>
              <em v-if="bets[b.key]" class="chip-tag">{{ bets[b.key] }}</em>
            </button>
          </div>

          <!-- Sélection du jeton + actions -->
          <div class="controls-bar">
            <div class="chips-picker">
              <button
                v-for="chip in CHIP_VALUES"
                :key="chip"
                type="button"
                class="chip-btn"
                :class="{ 'is-active': selectedChip === chip }"
                :disabled="availableCoins < chip || isSpinning"
                @click="selectedChip = chip"
              >
                +{{ chip }} C
              </button>
            </div>

            <div class="action-group">
              <button type="button" class="ghost-btn" :disabled="isSpinning || totalStake === 0" @click="clearBets">
                Effacer
              </button>
              <button type="button" class="ghost-btn" :disabled="isSpinning || totalStake === 0 || totalStake * 2 > coins" @click="doubleBets">
                ×2
              </button>
              <button
                v-if="Object.keys(lastBetsSnapshot).length && totalStake === 0"
                type="button"
                class="ghost-btn"
                :disabled="isSpinning"
                @click="repeatLastBets"
              >
                Rejouer
              </button>
              <button
                type="button"
                class="primary-btn"
                :disabled="isSpinning || totalStake === 0"
                @click="spin"
              >
                {{ isSpinning ? 'En rotation…' : `Lancer (${totalStake} C)` }}
              </button>
            </div>
          </div>
        </div>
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

.roulette-focus {
  transform-origin: 38% 72%;
  transform: scale(1.45);
  filter: blur(3px) brightness(0.55);
}

.room-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 50% 50%, rgba(12, 26, 18, 0.35), rgba(6, 4, 8, 0.86) 100%);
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

.roulette-stage {
  position: relative;
  z-index: 32;
  width: min(1060px, calc(100vw - 2rem));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.9rem;
  padding-bottom: 4.5rem;
}

.roulette-layout {
  width: 100%;
  display: grid;
  grid-template-columns: 270px 1fr;
  gap: 1.25rem;
  align-items: center;
}

.wheel-column {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.wheel-frame {
  position: relative;
  width: 256px;
  height: 256px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.wheel-pointer {
  position: absolute;
  top: -10px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 6;
  color: #fff0b8;
  font-size: 1.25rem;
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.85));
}

.wheel-svg {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 14px 28px rgba(0, 0, 0, 0.72));
  transition: transform 3.6s cubic-bezier(0.12, 0.88, 0.16, 1);
}

.ball-orbit {
  position: absolute;
  inset: 14px;
  pointer-events: none;
  z-index: 5;
  transition: transform 3.4s cubic-bezier(0.14, 0.82, 0.18, 1);
}

.ivory-ball {
  position: absolute;
  top: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #ffffff, #dcd5c5 75%, #8a8272 100%);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.85);
}

.last-result-pill {
  position: absolute;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 900;
  font-size: 1.05rem;
  border: 2px solid #fff2be;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.75);
}

.history-strip {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  justify-content: center;
}

.hist-dot {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.68rem;
  font-weight: 800;
  border: 1px solid rgba(255, 255, 255, 0.25);
}

.betting-column {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: 1rem 1.1rem;
  border-radius: 18px;
  background: rgba(12, 28, 19, 0.92);
  border: 1.5px solid rgba(226, 182, 92, 0.55);
  backdrop-filter: blur(10px);
}

.numbers-grid {
  display: grid;
  grid-template-columns: repeat(13, 1fr);
  gap: 4px;
}

.num-btn,
.bet-btn {
  position: relative;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  color: #fff;
  font-weight: 800;
  cursor: pointer;
  transition: transform 0.12s ease, border-color 0.12s ease;
}

.num-btn {
  padding: 0.42rem 0;
  font-size: 0.74rem;
}

.outside-grid.cols-6 {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 5px;
}

.bet-btn {
  padding: 0.48rem 0.3rem;
  background: rgba(16, 40, 27, 0.85);
  font-size: 0.76rem;
}

.bet-btn.is-red {
  background: rgba(153, 27, 27, 0.82);
}

.bet-btn.is-black {
  background: rgba(18, 20, 26, 0.9);
}

.num-btn.has-chip,
.bet-btn.has-chip {
  border-color: #fff0b8;
  box-shadow: inset 0 0 0 1px #f6c95e;
}

.chip-tag {
  position: absolute;
  top: -7px;
  right: -5px;
  min-width: 19px;
  height: 19px;
  padding: 0 4px;
  border-radius: 999px;
  background: linear-gradient(180deg, #fff1ba 0%, #d49c36 100%);
  color: #241203;
  font-style: normal;
  font-size: 0.62rem;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.65);
  z-index: 3;
}

.c-green {
  background: #15803d;
}

.c-red {
  background: #991b1b;
}

.c-black {
  background: #181920;
}

.controls-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  flex-wrap: wrap;
  margin-top: 0.2rem;
}

.chips-picker,
.action-group {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
}

.chip-btn {
  padding: 0.44rem 0.72rem;
  border-radius: 999px;
  border: 1.5px solid rgba(226, 182, 92, 0.45);
  background: rgba(38, 12, 18, 0.88);
  color: #f6e1ad;
  font-weight: 700;
  font-size: 0.78rem;
  cursor: pointer;
}

.chip-btn.is-active {
  background: linear-gradient(180deg, #fae29c 0%, #c99432 100%);
  color: #241304;
  border-color: #fff4cc;
}

.ghost-btn {
  padding: 0.52rem 0.85rem;
  border-radius: 10px;
  background: rgba(16, 8, 11, 0.65);
  color: #f4dfad;
  border: 1px solid rgba(226, 182, 92, 0.35);
  font-weight: 700;
  font-size: 0.78rem;
  cursor: pointer;
}

.primary-btn {
  padding: 0.56rem 1.15rem;
  border-radius: 11px;
  background: linear-gradient(180deg, #fce49e 0%, #d49c36 100%);
  color: #241304;
  border: 1.5px solid #fff2c6;
  font-weight: 800;
  font-size: 0.82rem;
  cursor: pointer;
}

.primary-btn:disabled,
.ghost-btn:disabled,
.chip-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

@media (max-width: 860px) {
  .roulette-layout {
    grid-template-columns: 1fr;
  }

  .wheel-frame {
    width: 175px;
    height: 175px;
  }
}
</style>
