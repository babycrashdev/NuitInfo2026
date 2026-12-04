<script setup lang="ts">
import type { CroupierMood } from '~/components/games/CasinoCroupier.vue'
import type { PlayingCard } from '~/utils/casinoCards'
import { createShuffledDeck, isRedSuit, scoreBlackjackHand } from '~/utils/casinoCards'

const props = defineProps<{
  coins: number
}>()

const emit = defineEmits<{
  back: []
  updateCoins: [delta: number]
}>()

type Phase = 'betting' | 'insurance' | 'playing' | 'dealer' | 'finished'

interface PlayerHandState {
  cards: PlayingCard[]
  bet: number
  doubled: boolean
  surrendered: boolean
  fromSplit: boolean
  outcome?: 'blackjack' | 'win' | 'loss' | 'push' | 'surrender'
  outcomeLabel?: string
}

const CHIP_VALUES = [5, 10, 25, 50, 100]

const shoe = ref<PlayingCard[]>(createShuffledDeck(6))
const phase = ref<Phase>('betting')
const baseBet = ref(10)
const hands = ref<PlayerHandState[]>([])
const activeHandIndex = ref(0)
const dealerCards = ref<PlayingCard[]>([])
const insuranceBet = ref(0)
const croupierMessage = ref('Bienvenue à la table de Blackjack ! Place ta mise.')
const croupierMood = ref<CroupierMood>('neutral')

const activeHand = computed(() => hands.value[activeHandIndex.value] ?? null)
const dealerScore = computed(() => scoreBlackjackHand(dealerCards.value).total)

function bjCardValue(card: PlayingCard): number {
  if (card.rank === 'A') return 11
  if (card.rank === 'K' || card.rank === 'Q' || card.rank === 'J') return 10
  return Number(card.rank)
}

const canDouble = computed(() => {
  const h = activeHand.value
  return Boolean(
    phase.value === 'playing'
    && h
    && h.cards.length === 2
    && props.coins >= h.bet,
  )
})

const canSplit = computed(() => {
  const h = activeHand.value
  return Boolean(
    phase.value === 'playing'
    && hands.value.length === 1
    && h
    && h.cards.length === 2
    && bjCardValue(h.cards[0]!) === bjCardValue(h.cards[1]!)
    && props.coins >= h.bet,
  )
})

const canSurrender = computed(() => {
  const h = activeHand.value
  return Boolean(
    phase.value === 'playing'
    && hands.value.length === 1
    && h
    && h.cards.length === 2
    && !h.fromSplit,
  )
})

function drawCard(hidden = false): PlayingCard {
  if (shoe.value.length < 52) {
    shoe.value = createShuffledDeck(6)
    croupierMessage.value = 'Carte de coupe atteinte — nouveau sabot de 6 jeux mélangé !'
  }
  const card = shoe.value.pop()!
  return { ...card, hidden }
}

function startRound() {
  if (props.coins < baseBet.value) return
  emit('updateCoins', -baseBet.value)
  insuranceBet.value = 0
  activeHandIndex.value = 0

  const pHand: PlayerHandState = {
    cards: [drawCard(), drawCard()],
    bet: baseBet.value,
    doubled: false,
    surrendered: false,
    fromSplit: false,
  }
  hands.value = [pHand]
  dealerCards.value = [drawCard(), drawCard(true)]
  croupierMood.value = 'dealing'

  const playerTotal = scoreBlackjackHand(pHand.cards).total
  const dealerUp = dealerCards.value[0]!

  // Si le croupier montre un As, proposer l'Assurance (paie 2:1)
  if (dealerUp.rank === 'A' && props.coins >= Math.ceil(baseBet.value / 2)) {
    phase.value = 'insurance'
    croupierMessage.value = `J'ai un As visible. Veux-tu prendre l'assurance (${Math.ceil(baseBet.value / 2)} C, paie 2:1) ?`
    return
  }

  checkInitialBlackjacks(playerTotal)
}

function takeInsurance(accept: boolean) {
  if (phase.value !== 'insurance') return
  const insCost = Math.ceil(baseBet.value / 2)
  if (accept && props.coins >= insCost) {
    insuranceBet.value = insCost
    emit('updateCoins', -insCost)
  }

  const pHand = hands.value[0]!
  const playerTotal = scoreBlackjackHand(pHand.cards).total
  checkInitialBlackjacks(playerTotal)
}

function checkInitialBlackjacks(playerTotal: number) {
  const dealerFullTotal = scoreBlackjackHand(
    dealerCards.value.map(c => ({ ...c, hidden: false })),
  ).total

  // Le croupier vérifie son Blackjack naturel
  if (dealerFullTotal === 21) {
    dealerCards.value[1]!.hidden = false
    phase.value = 'finished'
    let insPayout = 0
    if (insuranceBet.value > 0) {
      insPayout = insuranceBet.value * 3 // mise assurance rendue + gain 2:1
      emit('updateCoins', insPayout)
    }

    const h = hands.value[0]!
    if (playerTotal === 21) {
      h.outcome = 'push'
      h.outcomeLabel = 'Égalité (double Blackjack)'
      emit('updateCoins', h.bet)
      croupierMood.value = 'neutral'
      croupierMessage.value = insPayout
        ? `Double Blackjack ! Mise rendue + assurance payée (+${insPayout} C).`
        : 'Double Blackjack ! Ta mise est remboursée.'
    }
    else {
      h.outcome = 'loss'
      h.outcomeLabel = 'Blackjack Croupier'
      croupierMood.value = 'loss'
      croupierMessage.value = insPayout
        ? `Blackjack pour la banque — ton assurance te rapporte ${insPayout} C !`
        : 'Blackjack naturel pour la banque.'
    }
    return
  }

  if (playerTotal === 21) {
    dealerCards.value[1]!.hidden = false
    phase.value = 'finished'
    const h = hands.value[0]!
    const payout = Math.round(h.bet * 2.5)
    h.outcome = 'blackjack'
    h.outcomeLabel = `BLACKJACK 3:2 (+${payout - h.bet} C)`
    emit('updateCoins', payout)
    croupierMood.value = 'win'
    croupierMessage.value = `Superbe Blackjack naturel ! Tu remportes +${payout - h.bet} coins (3:2).`
    return
  }

  phase.value = 'playing'
  croupierMood.value = 'neutral'
  croupierMessage.value =
    insuranceBet.value > 0
      ? 'Pas de Blackjack banque (assurance perdue). À toi de jouer !'
      : 'À toi de jouer : Tirer, Rester, Doubler…'
}

function advanceToNextHandOrDealer() {
  if (activeHandIndex.value < hands.value.length - 1) {
    activeHandIndex.value++
    croupierMessage.value = `On passe à ta Main ${activeHandIndex.value + 1}.`
    return
  }

  // Si toutes les mains sont déjà bust ou abandonnées, pas besoin de tirer pour le croupier
  const hasLiveHand = hands.value.some(
    h => !h.surrendered && scoreBlackjackHand(h.cards).total <= 21,
  )
  if (!hasLiveHand) {
    dealerCards.value[1]!.hidden = false
    resolveAllHands()
    return
  }

  phase.value = 'dealer'
  dealerCards.value[1]!.hidden = false
  croupierMood.value = 'dealing'
  croupierMessage.value = 'Je retourne ma carte et je tire jusqu’à 17…'

  const stepDealer = () => {
    if (scoreBlackjackHand(dealerCards.value).total < 17) {
      dealerCards.value.push(drawCard())
      setTimeout(stepDealer, 460)
      return
    }
    resolveAllHands()
  }
  setTimeout(stepDealer, 420)
}

function hit() {
  const h = activeHand.value
  if (phase.value !== 'playing' || !h) return
  h.cards.push(drawCard())
  const total = scoreBlackjackHand(h.cards).total
  if (total > 21) {
    h.outcome = 'loss'
    h.outcomeLabel = `Dépassé (${total})`
    advanceToNextHandOrDealer()
  }
  else if (total === 21) {
    advanceToNextHandOrDealer()
  }
}

function stand() {
  if (phase.value !== 'playing') return
  advanceToNextHandOrDealer()
}

function doubleDown() {
  const h = activeHand.value
  if (!canDouble.value || !h) return
  emit('updateCoins', -h.bet)
  h.bet *= 2
  h.doubled = true
  h.cards.push(drawCard())
  const total = scoreBlackjackHand(h.cards).total
  if (total > 21) {
    h.outcome = 'loss'
    h.outcomeLabel = `Doublé & dépassé (${total})`
  }
  advanceToNextHandOrDealer()
}

function splitPair() {
  const h = activeHand.value
  if (!canSplit.value || !h) return
  emit('updateCoins', -h.bet)
  const [c1, c2] = h.cards
  hands.value = [
    { cards: [c1!, drawCard()], bet: h.bet, doubled: false, surrendered: false, fromSplit: true },
    { cards: [c2!, drawCard()], bet: h.bet, doubled: false, surrendered: false, fromSplit: true },
  ]
  activeHandIndex.value = 0
  croupierMessage.value = 'Paire séparée ! Joue d’abord la Main 1.'
}

function surrender() {
  const h = activeHand.value
  if (!canSurrender.value || !h) return
  const refund = Math.floor(h.bet / 2)
  h.surrendered = true
  h.outcome = 'surrender'
  h.outcomeLabel = `Abandon (+${refund} C rendus)`
  emit('updateCoins', refund)
  dealerCards.value[1]!.hidden = false
  phase.value = 'finished'
  croupierMood.value = 'neutral'
  croupierMessage.value = `Abandon accepté — je te rends ${refund} coins (50 %).`
}

function resolveAllHands() {
  const dTotal = scoreBlackjackHand(dealerCards.value).total
  phase.value = 'finished'
  let netWins = 0
  let totalReturned = 0

  for (const h of hands.value) {
    if (h.surrendered) continue
    const pTotal = scoreBlackjackHand(h.cards).total
    if (pTotal > 21) {
      h.outcome = 'loss'
      h.outcomeLabel = `Dépassé (${pTotal})`
      netWins--
    }
    else if (dTotal > 21 || pTotal > dTotal) {
      h.outcome = 'win'
      h.outcomeLabel = `Gagné (+${h.bet} C)`
      totalReturned += h.bet * 2
      netWins++
    }
    else if (pTotal === dTotal) {
      h.outcome = 'push'
      h.outcomeLabel = `Égalité (${pTotal})`
      totalReturned += h.bet
    }
    else {
      h.outcome = 'loss'
      h.outcomeLabel = `Perdu (${pTotal} vs ${dTotal})`
      netWins--
    }
  }

  if (totalReturned > 0) {
    emit('updateCoins', totalReturned)
  }

  if (netWins > 0) {
    croupierMood.value = 'win'
    croupierMessage.value = dTotal > 21
      ? `Je dépasse à ${dTotal} ! Bien joué !`
      : `Bravo, tu bats ma main de ${dTotal} !`
  }
  else if (netWins < 0) {
    croupierMood.value = 'loss'
    croupierMessage.value = `La banque l'emporte avec ${dTotal}. Retente ta chance !`
  }
  else {
    croupierMood.value = 'neutral'
    croupierMessage.value = `Égalité parfaite (${dTotal}) — mise remboursée.`
  }
}

function nextRound() {
  hands.value = []
  dealerCards.value = []
  activeHandIndex.value = 0
  insuranceBet.value = 0
  phase.value = 'betting'
  croupierMood.value = 'neutral'
  croupierMessage.value = 'Faites vos jeux pour la prochaine manche !'
}
</script>

<template>
  <div class="game-room">
    <img src="/images/game-blackjack.png" alt="Table de Blackjack" class="room-bg" draggable="false">
    <div class="room-vignette" />

    <header class="game-topbar">
      <button type="button" class="back-btn" @click="emit('back')">
        ← Salle de jeux
      </button>
      <div class="game-title-pill">
        <span>♠ BLACKJACK</span>
        <small>Sabot 6 jeux ({{ shoe.length }} cartes) · 3:2 · Split · Assurance · Abandon</small>
      </div>
    </header>

    <div class="table-stage">
      <GamesCasinoCroupier name="Croupier Blackjack" :message="croupierMessage" :mood="croupierMood" />

      <!-- Main du croupier -->
      <div class="hand-zone">
        <div class="hand-label">
          Banque
          <span v-if="dealerCards.length" class="score-badge">{{ dealerScore }}</span>
        </div>
        <div class="cards-row">
          <div
            v-for="card in dealerCards"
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
          <div v-if="!dealerCards.length" class="card-slot-hint">Place ta mise ci-dessous</div>
        </div>
      </div>

      <!-- Main(s) du joueur (1 ou 2 en cas de Split) -->
      <div class="player-hands-grid" :class="{ 'is-split': hands.length > 1 }">
        <div
          v-for="(h, idx) in hands"
          :key="idx"
          class="hand-zone player-hand-box"
          :class="{ 'is-active': phase === 'playing' && idx === activeHandIndex && hands.length > 1 }"
        >
          <div class="hand-label">
            {{ hands.length > 1 ? `Main ${idx + 1}` : 'Ta main' }}
            <span class="score-badge player">{{ scoreBlackjackHand(h.cards).total }}</span>
            <span class="bet-badge">{{ h.bet }} C</span>
          </div>
          <div class="cards-row">
            <div
              v-for="card in h.cards"
              :key="card.id"
              class="playing-card"
              :class="{ 'is-red': isRedSuit(card.suit) }"
            >
              <span class="card-corner top">{{ card.rank }}{{ card.suit }}</span>
              <span class="card-center">{{ card.suit }}</span>
              <span class="card-corner bottom">{{ card.rank }}{{ card.suit }}</span>
            </div>
          </div>
          <div v-if="h.outcomeLabel" class="hand-outcome" :class="`is-${h.outcome}`">
            {{ h.outcomeLabel }}
          </div>
        </div>
      </div>

      <!-- Contrôles -->
      <div class="controls-bar">
        <template v-if="phase === 'betting'">
          <div class="chips-picker">
            <button
              v-for="chip in CHIP_VALUES"
              :key="chip"
              type="button"
              class="chip-btn"
              :class="{ 'is-active': baseBet === chip }"
              :disabled="coins < chip"
              @click="baseBet = chip"
            >
              {{ chip }} C
            </button>
          </div>
          <button type="button" class="primary-btn" :disabled="coins < baseBet" @click="startRound">
            Distribuer ({{ baseBet }} C)
          </button>
        </template>

        <template v-else-if="phase === 'insurance'">
          <button type="button" class="primary-btn" @click="takeInsurance(true)">
            Prendre l'assurance ({{ Math.ceil(baseBet / 2) }} C)
          </button>
          <button type="button" class="secondary-btn" @click="takeInsurance(false)">
            Refuser
          </button>
        </template>

        <template v-else-if="phase === 'playing'">
          <button type="button" class="primary-btn" @click="hit">Tirer</button>
          <button type="button" class="secondary-btn" @click="stand">Rester</button>
          <button type="button" class="gold-btn" :disabled="!canDouble" @click="doubleDown">
            Doubler (×2)
          </button>
          <button v-if="canSplit" type="button" class="gold-btn" @click="splitPair">
            Séparer (Split)
          </button>
          <button v-if="canSurrender" type="button" class="ghost-btn" @click="surrender">
            Abandon (50 %)
          </button>
        </template>

        <template v-else-if="phase === 'dealer'">
          <span class="dealer-wait">La banque joue…</span>
        </template>

        <template v-else>
          <button type="button" class="primary-btn" @click="nextRound">
            Nouvelle manche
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

.room-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 50% 52%, rgba(8, 12, 10, 0.24) 25%, rgba(6, 4, 8, 0.76) 100%);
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

.table-stage {
  position: relative;
  z-index: 32;
  width: min(860px, calc(100vw - 2rem));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.9rem;
  padding-bottom: 4.5rem;
}

.hand-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.45rem;
}

.player-hands-grid {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 1.25rem;
  flex-wrap: wrap;
}

.player-hand-box {
  padding: 0.5rem 0.75rem;
  border-radius: 14px;
  border: 1.5px solid transparent;
  transition: border-color 0.2s ease, background 0.2s ease;
}

.player-hand-box.is-active {
  border-color: #fae096;
  background: rgba(250, 224, 150, 0.08);
}

.hand-label {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.24rem 0.8rem;
  border-radius: 999px;
  background: rgba(12, 6, 9, 0.8);
  border: 1px solid rgba(226, 182, 92, 0.42);
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.score-badge {
  padding: 0.08rem 0.45rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
}

.score-badge.player {
  background: #c89632;
  color: #1c1003;
}

.bet-badge {
  color: #fae096;
}

.cards-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 108px;
  flex-wrap: wrap;
}

.card-slot-hint {
  padding: 0.95rem 1.5rem;
  border-radius: 14px;
  border: 1.5px dashed rgba(246, 214, 128, 0.35);
  background: rgba(10, 26, 18, 0.45);
  color: rgba(248, 234, 198, 0.72);
  font-size: 0.84rem;
}

.playing-card {
  position: relative;
  width: 76px;
  height: 108px;
  border-radius: 9px;
  background: linear-gradient(160deg, #ffffff 0%, #f1ede4 100%);
  color: #16181f;
  border: 1.5px solid #d6cbb8;
  box-shadow: 0 9px 20px rgba(0, 0, 0, 0.52);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: cardDeal 0.25s cubic-bezier(0.22, 1, 0.36, 1);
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
  font-size: 0.8rem;
  font-weight: 800;
  line-height: 1;
}

.card-corner.top {
  top: 6px;
  left: 6px;
}

.card-corner.bottom {
  bottom: 6px;
  right: 6px;
  transform: rotate(180deg);
}

.card-center {
  font-size: 1.85rem;
}

@keyframes cardDeal {
  from {
    opacity: 0;
    transform: translateY(-14px) scale(0.92);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.hand-outcome {
  padding: 0.28rem 0.75rem;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 800;
}

.hand-outcome.is-win,
.hand-outcome.is-blackjack {
  background: rgba(22, 101, 52, 0.9);
  border: 1px solid #86efac;
  color: #dcfce7;
}

.hand-outcome.is-loss {
  background: rgba(127, 29, 29, 0.9);
  border: 1px solid #fca5a5;
  color: #fee2e2;
}

.hand-outcome.is-push,
.hand-outcome.is-surrender {
  background: rgba(48, 36, 18, 0.9);
  border: 1px solid #fcd34d;
  color: #fef3c7;
}

.controls-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  flex-wrap: wrap;
  padding: 0.8rem 1.15rem;
  border-radius: 18px;
  background: rgba(18, 7, 11, 0.88);
  border: 1.5px solid rgba(226, 182, 92, 0.55);
  backdrop-filter: blur(10px);
}

.chips-picker {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
}

.chip-btn {
  padding: 0.48rem 0.78rem;
  border-radius: 999px;
  border: 1.5px solid rgba(226, 182, 92, 0.45);
  background: rgba(42, 15, 22, 0.85);
  color: #f6e1ad;
  font-weight: 700;
  font-size: 0.8rem;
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
.ghost-btn {
  padding: 0.6rem 1.1rem;
  border-radius: 12px;
  font-weight: 800;
  font-size: 0.84rem;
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

.ghost-btn {
  background: transparent;
  color: rgba(248, 228, 194, 0.8);
  border-color: rgba(255, 255, 255, 0.22);
}

.primary-btn:disabled,
.gold-btn:disabled,
.chip-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.dealer-wait {
  font-size: 0.86rem;
  color: #fae096;
  font-weight: 600;
}
</style>
