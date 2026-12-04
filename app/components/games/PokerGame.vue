<script setup lang="ts">
import type { CroupierMood } from '~/components/games/CasinoCroupier.vue'
import type { PlayingCard } from '~/utils/casinoCards'
import {
  comparePokerEvaluations,
  createShuffledDeck,
  evaluateBestPokerHand,
  isRedSuit,
  RANK_VALUE,
} from '~/utils/casinoCards'

const props = defineProps<{
  coins: number
}>()

const emit = defineEmits<{
  back: []
  updateCoins: [delta: number]
}>()

type Street = 'idle' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown'

const BLIND_LEVELS = [
  { sb: 5, bb: 10 },
  { sb: 10, bb: 20 },
  { sb: 25, bb: 50 },
]

const blindLevel = ref(BLIND_LEVELS[0]!)
const street = ref<Street>('idle')
const playerIsButton = ref(true)
const deck = ref<PlayingCard[]>([])
const playerHand = ref<PlayingCard[]>([])
const dealerHand = ref<PlayingCard[]>([])
const community = ref<PlayingCard[]>([])
const pot = ref(0)
const playerStreetBet = ref(0)
const dealerStreetBet = ref(0)
const croupierMessage = ref('Bienvenue au Texas Hold’em ! Choisis tes blinds pour lancer la main.')
const croupierMood = ref<CroupierMood>('neutral')

const toCall = computed(() => Math.max(0, dealerStreetBet.value - playerStreetBet.value))
const raiseAmount = computed(() => blindLevel.value.bb)

const currentBestLabel = computed(() => {
  if (!playerHand.value.length) return ''
  return evaluateBestPokerHand([...playerHand.value, ...community.value]).label
})

/** Score heuristique de la force réelle de la main du Croupier (0..1) */
function evaluateDealerStrength(): number {
  const hole = dealerHand.value
  if (hole.length < 2) return 0.4
  if (community.value.length === 0) {
    const v1 = RANK_VALUE[hole[0]!.rank]
    const v2 = RANK_VALUE[hole[1]!.rank]
    const high = Math.max(v1, v2)
    const low = Math.min(v1, v2)
    let score = (high + low) / 28
    if (v1 === v2) score += 0.34
    if (hole[0]!.suit === hole[1]!.suit) score += 0.08
    if (high - low <= 2) score += 0.06
    return Math.min(1, score)
  }
  const ev = evaluateBestPokerHand([...hole, ...community.value])
  return Math.min(1, 0.22 + ev.category * 0.14 + ((ev.tiebreakers[0] ?? 7) / 14) * 0.14)
}

function startHand() {
  const { sb, bb } = blindLevel.value
  const playerBlind = playerIsButton.value ? sb : bb
  const dealerBlind = playerIsButton.value ? bb : sb
  if (props.coins < bb) return

  emit('updateCoins', -playerBlind)
  deck.value = createShuffledDeck(1)
  playerHand.value = [deck.value.pop()!, deck.value.pop()!]
  dealerHand.value = [
    { ...deck.value.pop()!, hidden: true },
    { ...deck.value.pop()!, hidden: true },
  ]
  community.value = []
  pot.value = sb + bb
  playerStreetBet.value = playerBlind
  dealerStreetBet.value = dealerBlind
  street.value = 'preflop'
  croupierMood.value = 'dealing'

  if (playerIsButton.value) {
    croupierMessage.value = `Tu es au Bouton (SB ${sb} C). J'ai posé la BB (${bb} C) — à toi de parler !`
  }
  else {
    croupierMessage.value = `Je suis au Bouton (SB ${sb} C) et je complète à ${bb} C. À toi !`
    dealerStreetBet.value = bb
    pot.value += bb - sb
  }
}

function dealNextStreet() {
  playerStreetBet.value = 0
  dealerStreetBet.value = 0

  if (street.value === 'preflop') {
    community.value = [deck.value.pop()!, deck.value.pop()!, deck.value.pop()!]
    street.value = 'flop'
  }
  else if (street.value === 'flop') {
    community.value.push(deck.value.pop()!)
    street.value = 'turn'
  }
  else if (street.value === 'turn') {
    community.value.push(deck.value.pop()!)
    street.value = 'river'
  }
  else if (street.value === 'river') {
    resolveShowdown()
    return
  }

  // Le Croupier agit en premier ou répond avec une vraie logique de force + léger bluff
  const strength = evaluateDealerStrength()
  const roll = Math.random()
  if (strength > 0.68 || (strength > 0.45 && roll < 0.28) || roll < 0.12) {
    const betSize = blindLevel.value.bb
    dealerStreetBet.value = betSize
    pot.value += betSize
    croupierMood.value = strength > 0.65 ? 'dealing' : 'bluff'
    croupierMessage.value = `Nouvelle carte (${street.value.toUpperCase()}). Je mise ${betSize} C !`
  }
  else {
    croupierMood.value = 'neutral'
    croupierMessage.value = `${street.value.toUpperCase()} dévoilé — je checke. À toi !`
  }
}

function playerCheckOrCall() {
  if (street.value === 'idle' || street.value === 'showdown') return
  const callCost = Math.min(toCall.value, props.coins)
  if (callCost > 0) {
    emit('updateCoins', -callCost)
    playerStreetBet.value += callCost
    pot.value += callCost
  }
  dealNextStreet()
}

function playerRaise(amount: number) {
  if (street.value === 'idle' || street.value === 'showdown') return
  const totalNeeded = toCall.value + amount
  const actual = Math.min(totalNeeded, props.coins)
  if (actual <= 0) return

  emit('updateCoins', -actual)
  playerStreetBet.value += actual
  pot.value += actual

  const dealerToCall = Math.max(0, playerStreetBet.value - dealerStreetBet.value)
  const strength = evaluateDealerStrength()
  const foldChance = dealerToCall > blindLevel.value.bb * 1.5 ? 0.52 : 0.3

  // Le Croupier peut vraiment se coucher face à une relance s'il a une main faible !
  if (strength < 0.46 && Math.random() < foldChance) {
    dealerHand.value.forEach(c => (c.hidden = false))
    street.value = 'showdown'
    emit('updateCoins', pot.value)
    croupierMood.value = 'win'
    croupierMessage.value = `Trop cher pour ma main… je me couche ! Tu remportes le pot de ${pot.value} C.`
    return
  }

  // Sinon le Croupier suit la relance
  dealerStreetBet.value += dealerToCall
  pot.value += dealerToCall
  croupierMood.value = 'bluff'
  croupierMessage.value = `Je suis ta relance (+${dealerToCall} C). Voyons la suite !`
  dealNextStreet()
}

function playerAllIn() {
  if (props.coins <= 0) return
  playerRaise(Math.max(0, props.coins - toCall.value))
}

function fold() {
  if (street.value === 'idle' || street.value === 'showdown') return
  dealerHand.value.forEach(c => (c.hidden = false))
  street.value = 'showdown'
  croupierMood.value = 'loss'
  croupierMessage.value = `Tu te couches — j'encaisse le pot de ${pot.value} C.`
}

function resolveShowdown() {
  dealerHand.value.forEach(c => (c.hidden = false))
  street.value = 'showdown'

  const pEval = evaluateBestPokerHand([...playerHand.value, ...community.value])
  const dEval = evaluateBestPokerHand([...dealerHand.value, ...community.value])
  const cmp = comparePokerEvaluations(pEval, dEval)

  if (cmp > 0) {
    emit('updateCoins', pot.value)
    croupierMood.value = 'win'
    croupierMessage.value = `Bravo ! ${pEval.label} bat ${dEval.label} — tu gagnes +${pot.value} C !`
  }
  else if (cmp < 0) {
    croupierMood.value = 'loss'
    croupierMessage.value = `J'emporte le pot avec ${dEval.label} contre ${pEval.label}.`
  }
  else {
    const half = Math.floor(pot.value / 2)
    emit('updateCoins', half)
    croupierMood.value = 'neutral'
    croupierMessage.value = `Égalité (${pEval.label}) — pot partagé (+${half} C).`
  }
}

function nextHand() {
  playerIsButton.value = !playerIsButton.value
  street.value = 'idle'
  playerHand.value = []
  dealerHand.value = []
  community.value = []
  pot.value = 0
  playerStreetBet.value = 0
  dealerStreetBet.value = 0
  croupierMood.value = 'neutral'
  croupierMessage.value = 'Nouvelle donne ! Le bouton tourne.'
}
</script>

<template>
  <div class="game-room">
    <img src="/images/casino-games.png" alt="Table de Poker Texas Hold'em" class="room-bg poker-focus" draggable="false">
    <div class="room-vignette" />

    <header class="game-topbar">
      <button type="button" class="back-btn" @click="emit('back')">
        ← Salle de jeux
      </button>
      <div class="game-title-pill">
        <span>♦ POKER TEXAS HOLD'EM</span>
        <small>Heads-Up réel · Blinds {{ blindLevel.sb }}/{{ blindLevel.bb }} C · Croupier IA</small>
      </div>
    </header>

    <div class="poker-stage">
      <GamesCasinoCroupier name="Croupier Poker" :message="croupierMessage" :mood="croupierMood" />

      <!-- Main du Croupier -->
      <div class="hand-zone">
        <div class="hand-label">
          Croupier
          <span v-if="!playerIsButton && street !== 'idle'" class="dealer-btn-tag">D</span>
          <span v-if="dealerStreetBet > 0" class="street-bet-tag">Mise : {{ dealerStreetBet }} C</span>
        </div>
        <div class="cards-row">
          <div
            v-for="card in dealerHand"
            :key="card.id"
            class="playing-card"
            :class="{ 'is-back': card.hidden, 'is-red': !card.hidden && isRedSuit(card.suit) }"
          >
            <template v-if="!card.hidden">
              <span class="card-corner top">{{ card.rank }}{{ card.suit }}</span>
              <span class="card-center">{{ card.suit }}</span>
              <span class="card-corner bottom">{{ card.rank }}{{ card.suit }}</span>
            </template>
          </div>
          <div v-if="!dealerHand.length" class="empty-hint">Choisis un niveau de blinds et distribue</div>
        </div>
      </div>

      <!-- Board + Pot -->
      <div class="board-zone">
        <div class="pot-pill">
          POT : <strong>{{ pot }} C</strong>
          <span v-if="street !== 'idle'" class="street-tag">{{ street.toUpperCase() }}</span>
        </div>
        <div class="cards-row">
          <div
            v-for="card in community"
            :key="card.id"
            class="playing-card"
            :class="{ 'is-red': isRedSuit(card.suit) }"
          >
            <span class="card-corner top">{{ card.rank }}{{ card.suit }}</span>
            <span class="card-center">{{ card.suit }}</span>
            <span class="card-corner bottom">{{ card.rank }}{{ card.suit }}</span>
          </div>
          <div v-for="i in Math.max(0, 5 - community.length)" :key="`slot-${i}`" class="board-slot" />
        </div>
      </div>

      <!-- Main du joueur -->
      <div class="hand-zone">
        <div class="hand-label">
          Ta main
          <span v-if="playerIsButton && street !== 'idle'" class="dealer-btn-tag">D</span>
          <span v-if="currentBestLabel" class="hand-rank-tag">{{ currentBestLabel }}</span>
          <span v-if="playerStreetBet > 0" class="street-bet-tag">Mise : {{ playerStreetBet }} C</span>
        </div>
        <div class="cards-row">
          <div
            v-for="card in playerHand"
            :key="card.id"
            class="playing-card"
            :class="{ 'is-red': isRedSuit(card.suit) }"
          >
            <span class="card-corner top">{{ card.rank }}{{ card.suit }}</span>
            <span class="card-center">{{ card.suit }}</span>
            <span class="card-corner bottom">{{ card.rank }}{{ card.suit }}</span>
          </div>
        </div>
      </div>

      <!-- Contrôles -->
      <div class="controls-bar">
        <template v-if="street === 'idle'">
          <div class="chips-picker">
            <button
              v-for="lvl in BLIND_LEVELS"
              :key="lvl.bb"
              type="button"
              class="chip-btn"
              :class="{ 'is-active': blindLevel.bb === lvl.bb }"
              :disabled="coins < lvl.bb"
              @click="blindLevel = lvl"
            >
              Blinds {{ lvl.sb }}/{{ lvl.bb }}
            </button>
          </div>
          <button type="button" class="primary-btn" :disabled="coins < blindLevel.bb" @click="startHand">
            Distribuer
          </button>
        </template>

        <template v-else-if="street !== 'showdown'">
          <button type="button" class="secondary-btn" @click="playerCheckOrCall">
            {{ toCall > 0 ? `Suivre (${Math.min(toCall, coins)} C)` : (street === 'river' ? 'Abattage (Check)' : 'Parole (Check)') }}
          </button>
          <button
            type="button"
            class="primary-btn"
            :disabled="coins <= toCall"
            @click="playerRaise(raiseAmount)"
          >
            {{ toCall > 0 ? `Relancer (+${raiseAmount} C)` : `Miser (${raiseAmount} C)` }}
          </button>
          <button
            v-if="coins > toCall + raiseAmount"
            type="button"
            class="gold-btn"
            @click="playerAllIn"
          >
            Tapis ({{ coins }} C)
          </button>
          <button type="button" class="danger-btn" @click="fold">
            Se coucher
          </button>
        </template>

        <template v-else>
          <button type="button" class="primary-btn" @click="nextHand">
            Main suivante
          </button>
        </template>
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

.poker-focus {
  transform-origin: 62% 72%;
  transform: scale(1.45);
  filter: blur(3px) brightness(0.55);
}

.room-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 50% 50%, rgba(10, 32, 28, 0.38), rgba(6, 4, 8, 0.86) 100%);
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

.poker-stage {
  position: relative;
  z-index: 32;
  width: min(820px, calc(100vw - 2rem));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.72rem;
  padding-bottom: 4.5rem;
}

.hand-zone,
.board-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
}

.hand-label,
.pot-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.22rem 0.8rem;
  border-radius: 999px;
  background: rgba(12, 6, 9, 0.82);
  border: 1px solid rgba(226, 182, 92, 0.45);
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.pot-pill strong {
  color: #fae096;
  font-size: 0.88rem;
}

.dealer-btn-tag {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff2be;
  color: #201204;
  font-size: 0.68rem;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.street-tag,
.hand-rank-tag,
.street-bet-tag {
  padding: 0.08rem 0.45rem;
  border-radius: 999px;
  background: rgba(226, 182, 92, 0.2);
  color: #ffe39c;
  font-size: 0.66rem;
}

.cards-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 96px;
}

.board-slot {
  width: 68px;
  height: 94px;
  border-radius: 9px;
  border: 1.5px dashed rgba(246, 214, 128, 0.26);
  background: rgba(10, 28, 24, 0.35);
}

.empty-hint {
  padding: 0.8rem 1.3rem;
  border-radius: 12px;
  border: 1px dashed rgba(246, 214, 128, 0.32);
  background: rgba(10, 26, 22, 0.45);
  font-size: 0.82rem;
  color: rgba(248, 234, 198, 0.75);
}

.playing-card {
  position: relative;
  width: 68px;
  height: 94px;
  border-radius: 9px;
  background: linear-gradient(160deg, #ffffff 0%, #f1ede4 100%);
  color: #16181f;
  border: 1.5px solid #d6cbb8;
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.52);
  display: flex;
  align-items: center;
  justify-content: center;
}

.playing-card.is-red {
  color: #b91c1c;
}

.playing-card.is-back {
  background: repeating-linear-gradient(45deg, #6e1022 0 6px, #4b0916 6px 12px);
  border: 2px solid #e2b85e;
}

.card-corner {
  position: absolute;
  font-size: 0.74rem;
  font-weight: 800;
  line-height: 1;
}

.card-corner.top {
  top: 5px;
  left: 6px;
}

.card-corner.bottom {
  bottom: 5px;
  right: 6px;
  transform: rotate(180deg);
}

.card-center {
  font-size: 1.55rem;
}

.controls-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  padding: 0.75rem 1.1rem;
  border-radius: 18px;
  background: rgba(18, 7, 11, 0.88);
  border: 1.5px solid rgba(226, 182, 92, 0.55);
}

.chips-picker {
  display: flex;
  gap: 0.4rem;
}

.chip-btn {
  padding: 0.45rem 0.76rem;
  border-radius: 999px;
  border: 1.5px solid rgba(226, 182, 92, 0.45);
  background: rgba(42, 15, 22, 0.85);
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

.primary-btn,
.secondary-btn,
.gold-btn,
.danger-btn {
  padding: 0.58rem 1.05rem;
  border-radius: 11px;
  font-weight: 800;
  font-size: 0.82rem;
  cursor: pointer;
  border: 1.5px solid transparent;
}

.primary-btn {
  background: linear-gradient(180deg, #fce49e 0%, #d49c36 100%);
  color: #241304;
  border-color: #fff2c6;
}

.secondary-btn {
  background: rgba(34, 14, 20, 0.92);
  color: #fae4b0;
  border-color: rgba(226, 182, 92, 0.55);
}

.gold-btn {
  background: linear-gradient(180deg, #8b1d2e 0%, #560d19 100%);
  color: #ffe3a0;
  border-color: rgba(246, 204, 108, 0.65);
}

.danger-btn {
  background: rgba(127, 29, 29, 0.88);
  color: #fee2e2;
  border-color: rgba(252, 165, 165, 0.55);
}

.primary-btn:disabled,
.chip-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
