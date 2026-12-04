<script setup lang="ts">
import type { PrizeValue, ScratchTicketConfig } from '~/utils/scratchTickets'
import { TOP_SHELF_TICKETS } from '~/utils/scratchTickets'

definePageMeta({
  alias: ['/casino'],
  layout: false,
})

type EntranceState = 'closed' | 'opening' | 'entered'
type CasinoZone = 'accueil' | 'tickets' | 'jeux'

interface CasinoGameStation {
  id: 'blackjack' | 'roulette' | 'poker' | 'slots'
  name: string
  icon: string
  tagline: string
  left: string
  top: string
  width: string
  height: string
}

const CASINO_GAME_STATIONS: CasinoGameStation[] = [
  {
    id: 'blackjack',
    name: 'Blackjack',
    icon: '♠',
    tagline: 'Approche-toi de 21 sans dépasser pour battre le croupier.',
    left: '0.5%',
    top: '63%',
    width: '23.5%',
    height: '35%',
  },
  {
    id: 'roulette',
    name: 'Roulette',
    icon: '◎',
    tagline: 'Rouge, noir ou numéro plein : fais tes jeux !',
    left: '28%',
    top: '61%',
    width: '21.5%',
    height: '30%',
  },
  {
    id: 'poker',
    name: 'Poker',
    icon: '♦',
    tagline: 'Bluffe, mise et compose la meilleure main de la table.',
    left: '52%',
    top: '61%',
    width: '20.5%',
    height: '30%',
  },
  {
    id: 'slots',
    name: 'Machines à sous',
    icon: '777',
    tagline: 'Tire le levier et aligne les 777 pour le jackpot.',
    left: '79.5%',
    top: '46%',
    width: '20%',
    height: '49%',
  },
]

const state = ref<EntranceState>('closed')
const zone = ref<CasinoZone>('accueil')
const isPressing = ref(false)
const coins = ref(100)
const coinDelta = ref<number | null>(null)
const hoveredTicket = ref<ScratchTicketConfig | null>(null)
const activeTicket = ref<ScratchTicketConfig | null>(null)
const hoveredGame = ref<CasinoGameStation | null>(null)
const activeGame = ref<CasinoGameStation['id'] | null>(null)
const toastMessage = ref<string | null>(null)
const pointerX = ref(0)
const pointerY = ref(0)
let openTimer: ReturnType<typeof setTimeout> | null = null
let deltaTimer: ReturnType<typeof setTimeout> | null = null
let toastTimer: ReturnType<typeof setTimeout> | null = null

const formattedCoins = computed(() =>
  new Intl.NumberFormat('fr-FR').format(coins.value),
)

function flashCoinDelta(amount: number) {
  coinDelta.value = amount
  if (deltaTimer) clearTimeout(deltaTimer)
  deltaTimer = setTimeout(() => {
    coinDelta.value = null
  }, 1500)
}

function showToast(message: string) {
  toastMessage.value = message
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 2600)
}

function goToZone(target: CasinoZone) {
  if (state.value !== 'entered') return
  activeTicket.value = null
  hoveredTicket.value = null
  hoveredGame.value = null
  activeGame.value = null
  zone.value = target
}

function selectGameStation(game: CasinoGameStation) {
  hoveredGame.value = null
  activeGame.value = game.id
}

function handleGameCoinsUpdate(delta: number) {
  if (delta === 0) return
  coins.value = Math.max(0, coins.value + delta)
  flashCoinDelta(delta)
}

function selectTicket(ticket: ScratchTicketConfig) {
  if (ticket.price > 0) {
    if (coins.value < ticket.price) {
      showToast(`Il te faut ${ticket.price} coins ! Les 2 premiers tickets à gauche sont gratuits.`)
      return
    }
    coins.value -= ticket.price
    flashCoinDelta(-ticket.price)
  }
  activeTicket.value = ticket
}

function handleTicketWin(amount: PrizeValue) {
  if (amount <= 0) return
  coins.value += amount
  flashCoinDelta(amount)
}

function handleBuyAnother(ticket: ScratchTicketConfig) {
  if (ticket.price <= 0 || coins.value < ticket.price) return
  coins.value -= ticket.price
  flashCoinDelta(-ticket.price)
}

const parallaxStyle = computed(() => ({
  '--px': `${pointerX.value}`,
  '--py': `${pointerY.value}`,
}))

function handlePointerMove(event: MouseEvent) {
  if (state.value !== 'closed') return
  const nx = (event.clientX / window.innerWidth - 0.5) * 2
  const ny = (event.clientY / window.innerHeight - 0.5) * 2
  pointerX.value = Number(nx.toFixed(3))
  pointerY.value = Number(ny.toFixed(3))
}

function openDoors() {
  if (state.value !== 'closed') return
  isPressing.value = false
  pointerX.value = 0
  pointerY.value = 0
  state.value = 'opening'
  openTimer = setTimeout(() => {
    state.value = 'entered'
  }, 1500)
}

function replayEntrance() {
  if (openTimer) {
    clearTimeout(openTimer)
    openTimer = null
  }
  activeTicket.value = null
  activeGame.value = null
  zone.value = 'accueil'
  state.value = 'closed'
}

function handleKeydown(event: KeyboardEvent) {
  if (state.value === 'closed' && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    openDoors()
  }
}

let prevHtmlOverflow = ''
let prevBodyOverflow = ''
let prevBodyMargin = ''

onMounted(() => {
  prevHtmlOverflow = document.documentElement.style.overflow
  prevBodyOverflow = document.body.style.overflow
  prevBodyMargin = document.body.style.margin
  document.documentElement.style.overflow = 'hidden'
  document.body.style.overflow = 'hidden'
  document.body.style.margin = '0'
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.documentElement.style.overflow = prevHtmlOverflow
  document.body.style.overflow = prevBodyOverflow
  document.body.style.margin = prevBodyMargin
  window.removeEventListener('keydown', handleKeydown)
  if (openTimer) clearTimeout(openTimer)
  if (deltaTimer) clearTimeout(deltaTimer)
  if (toastTimer) clearTimeout(toastTimer)
})
</script>

<template>
  <main class="casino-page" :style="parallaxStyle" @mousemove="handlePointerMove">
    <!-- Intérieur : hall d'accueil + zone tickets à gratter -->
    <section
      class="interior-backdrop"
      :class="{
        'is-opening': state === 'opening',
        'is-entered': state === 'entered',
      }"
    >
      <img
        src="/images/casino-lobby.png"
        alt="Rotonde d'accueil du casino avec un agent d'accueil derrière son comptoir"
        class="lobby-photo"
        :class="{ 'is-hidden': zone !== 'accueil' }"
        draggable="false"
      >

      <Transition name="zone-slide-left">
        <div v-if="state === 'entered' && zone === 'tickets'" class="zone-scene">
          <div class="scene-canvas">
            <img
              src="/images/casino-tickets.png"
              alt="Vitrine illuminée remplie de tickets à gratter"
              class="zone-photo"
              draggable="false"
            >

            <!-- Repère visuel clair indiquant la zone cliquable (rangée du haut) -->
            <div class="shelf-zone-cue" :class="{ 'is-muted': Boolean(hoveredTicket) }">
              <span>↓ Choisis un ticket ici (rangée du haut) ↓</span>
            </div>

            <!-- Cartes fidèles aux tickets de la vitrine qui ressortent au survol -->
            <div
              class="top-shelf-overlay"
              :class="{ 'has-hover': Boolean(hoveredTicket) }"
              aria-label="Sélection des tickets à gratter"
            >
              <button
                v-for="ticket in TOP_SHELF_TICKETS"
                :key="ticket.id"
                type="button"
                class="shelf-card"
                :style="{
                  '--card-accent': ticket.accentColor,
                  '--card-primary': ticket.primaryColor,
                  '--card-secondary': ticket.secondaryColor,
                }"
                :aria-label="`Gratter ${ticket.name} (${ticket.price === 0 ? 'gratuit' : `${ticket.price} coins`}, gain max ${ticket.maxWin} coins)`"
                @mouseenter="hoveredTicket = ticket"
                @mouseleave="hoveredTicket = null"
                @focus="hoveredTicket = ticket"
                @blur="hoveredTicket = null"
                @click="selectTicket(ticket)"
              >
                <span class="mini-ticket-face" :class="`foil-${ticket.foilStyle}`">
                  <span class="mini-ticket-top">{{ ticket.badge }}</span>
                  <span class="mini-ticket-foil" />
                  <span class="mini-ticket-cost">
                    {{ ticket.price === 0 ? 'FREE' : `${ticket.price}C` }}
                  </span>
                </span>
              </button>
            </div>
          </div>

          <!-- Infobulle détaillée au survol d'un ticket -->
          <Transition name="hud-rise">
            <div
              v-if="hoveredTicket && !activeTicket"
              class="ticket-hover-bar"
              :style="{ '--card-accent': hoveredTicket.accentColor }"
            >
              <span class="hover-badge">{{ hoveredTicket.badge }}</span>
              <div class="hover-info">
                <strong>{{ hoveredTicket.name }}</strong>
                <span>{{ hoveredTicket.subtitle }} · {{ hoveredTicket.rule }}</span>
              </div>
              <div class="hover-stats">
                <span class="hover-price">
                  {{ hoveredTicket.price === 0 ? 'Gratuit' : `Mise : ${hoveredTicket.price} C` }}
                </span>
                <span class="hover-max">Gain max : {{ hoveredTicket.maxWin }} C</span>
              </div>
            </div>
          </Transition>

          <!-- Message si pas assez de coins -->
          <Transition name="hud-rise">
            <div v-if="toastMessage" class="casino-toast" role="alert">
              {{ toastMessage }}
            </div>
          </Transition>
        </div>
      </Transition>

      <!-- Zone droite : salle des jeux d'argent avec 4 pôles sélectionnables -->
      <Transition name="zone-slide-right">
        <div v-if="state === 'entered' && zone === 'jeux'" class="zone-scene">
          <div class="scene-canvas">
            <img
              src="/images/casino-games.png"
              alt="Salle des jeux d'argent : Blackjack, Roulette, Poker et Machines à sous"
              class="zone-photo"
              draggable="false"
            >

            <!-- 4 zones interactives sélectionnables (Blackjack, Roulette, Poker, Machines à sous) -->
            <button
              v-for="game in CASINO_GAME_STATIONS"
              :key="game.id"
              type="button"
              class="game-hotspot"
              :style="{
                left: game.left,
                top: game.top,
                width: game.width,
                height: game.height,
              }"
              :aria-label="`Sélectionner ${game.name}`"
              @mouseenter="hoveredGame = game"
              @mouseleave="hoveredGame = null"
              @focus="hoveredGame = game"
              @blur="hoveredGame = null"
              @click="selectGameStation(game)"
            >
              <span class="game-pin">
                <span class="game-pin-icon">{{ game.icon }}</span>
                <span class="game-pin-name">{{ game.name }}</span>
              </span>
            </button>
          </div>

          <!-- Aperçu du jeu survolé -->
          <Transition name="hud-rise">
            <div v-if="hoveredGame" class="game-hover-bar">
              <span class="game-hover-icon">{{ hoveredGame.icon }}</span>
              <div class="hover-info">
                <strong>{{ hoveredGame.name }}</strong>
                <span>{{ hoveredGame.tagline }}</span>
              </div>
              <span class="game-hover-cta">Cliquer pour jouer →</span>
            </div>
          </Transition>

          <Transition name="hud-rise">
            <div v-if="toastMessage" class="casino-toast" role="alert">
              {{ toastMessage }}
            </div>
          </Transition>
        </div>
      </Transition>

      <div class="lobby-vignette" />

      <!-- Flèches de navigation sur l'accueil -->
      <Transition name="nav-left">
        <button
          v-if="state === 'entered' && zone === 'accueil'"
          type="button"
          class="side-nav side-nav-left"
          aria-label="Aller vers Tickets à gratter"
          @click="goToZone('tickets')"
        >
          <span class="side-nav-arrow" aria-hidden="true">←</span>
          <span class="side-nav-label">Tickets à gratter</span>
        </button>
      </Transition>

      <Transition name="nav-right">
        <button
          v-if="state === 'entered' && zone === 'accueil'"
          type="button"
          class="side-nav side-nav-right"
          aria-label="Aller vers Jeux d'argent"
          @click="goToZone('jeux')"
        >
          <span class="side-nav-label">Jeux d'argent</span>
          <span class="side-nav-arrow" aria-hidden="true">→</span>
        </button>
      </Transition>

      <!-- Flèche de retour vers l'accueil depuis Tickets à gratter -->
      <Transition name="nav-right">
        <button
          v-if="state === 'entered' && zone === 'tickets'"
          type="button"
          class="side-nav side-nav-right"
          aria-label="Retourner à l'accueil"
          @click="goToZone('accueil')"
        >
          <span class="side-nav-label">Accueil</span>
          <span class="side-nav-arrow" aria-hidden="true">→</span>
        </button>
      </Transition>

      <!-- Flèche de retour vers l'accueil depuis Jeux d'argent -->
      <Transition name="nav-left">
        <button
          v-if="state === 'entered' && zone === 'jeux' && !activeGame"
          type="button"
          class="side-nav side-nav-left"
          aria-label="Retourner à l'accueil"
          @click="goToZone('accueil')"
        >
          <span class="side-nav-arrow" aria-hidden="true">←</span>
          <span class="side-nav-label">Accueil</span>
        </button>
      </Transition>

      <!-- Les 4 jeux d'argent jouables (ClientOnly pour garantir 0 crash SSR) -->
      <ClientOnly>
        <GamesBlackjackGame
          v-if="activeGame === 'blackjack'"
          :coins="coins"
          @back="activeGame = null"
          @update-coins="handleGameCoinsUpdate"
        />
        <GamesRouletteGame
          v-else-if="activeGame === 'roulette'"
          :coins="coins"
          @back="activeGame = null"
          @update-coins="handleGameCoinsUpdate"
        />
        <GamesPokerGame
          v-else-if="activeGame === 'poker'"
          :coins="coins"
          @back="activeGame = null"
          @update-coins="handleGameCoinsUpdate"
        />
        <GamesSlotMachineGame
          v-else-if="activeGame === 'slots'"
          :coins="coins"
          @back="activeGame = null"
          @update-coins="handleGameCoinsUpdate"
        />
      </ClientOnly>

      <!-- Boîte de dialogue de l'agent d'accueil (uniquement sur l'accueil) -->
      <Transition name="hud-rise">
        <div v-if="state === 'entered' && zone === 'accueil'" class="welcome-dialog" role="status">
          <div class="dialog-speaker">Agent d'accueil</div>
          <p class="dialog-text">
            Bienvenue dans le casino de la Nuit de l'Info<br>
            Pour gagner de l'argent, les tickets à gratter sont à gauche.<br>
            Pour les récompenses du musée, à droite.
          </p>
        </div>
      </Transition>

      <!-- Compteur de coins affiché en bas une fois entré -->
      <Transition name="hud-rise">
        <div v-if="state === 'entered'" class="coin-hud" aria-live="polite">
          <svg class="coin-icon" viewBox="0 0 40 40" aria-hidden="true">
            <defs>
              <radialGradient id="coinGold" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stop-color="#fff4c4" />
                <stop offset="45%" stop-color="#e5b84c" />
                <stop offset="85%" stop-color="#a87620" />
                <stop offset="100%" stop-color="#6e4a10" />
              </radialGradient>
            </defs>
            <circle cx="20" cy="20" r="18" fill="url(#coinGold)" stroke="#fae29e" stroke-width="1.5" />
            <circle cx="20" cy="20" r="13.5" fill="none" stroke="#6b470f" stroke-width="1.4" stroke-dasharray="3 2.5" />
            <text
              x="20"
              y="25.5"
              text-anchor="middle"
              font-family="Georgia, serif"
              font-size="16"
              font-weight="700"
              fill="#4d3108"
            >
              C
            </text>
          </svg>
          <div class="coin-meta">
            <span class="coin-label">COINS</span>
            <span class="coin-value">{{ formattedCoins }}</span>
          </div>
          <Transition name="delta-pop">
            <span
              v-if="coinDelta !== null"
              class="coin-delta"
              :class="coinDelta > 0 ? 'is-plus' : 'is-minus'"
            >
              {{ coinDelta > 0 ? `+${coinDelta}` : coinDelta }}
            </span>
          </Transition>
        </div>
      </Transition>

      <!-- Modale de ticket à gratter interactive (ClientOnly pour <canvas> SSR-safe) -->
      <ClientOnly>
        <ScratchTicketModal
          v-if="activeTicket"
          :ticket="activeTicket"
          :coins="coins"
          @close="activeTicket = null"
          @win="handleTicketWin"
          @buy-another="handleBuyAnother"
        />
      </ClientOnly>

      <button
        v-if="state === 'entered'"
        type="button"
        class="replay-btn"
        @click="replayEntrance"
      >
        ↻ Rejouer l'entrée
      </button>
    </section>

    <!-- Scène extérieure illustrée + grande double porte vitrée floue 3D -->
    <div
      v-if="state !== 'entered'"
      class="entrance-viewport"
      :class="{
        'is-opening': state === 'opening',
        'is-pressing': isPressing && state === 'closed',
      }"
    >
      <div class="corridor-rig">
        <div class="scene-canvas">
          <!-- Illustration extérieure découpée exactement sur l'ouverture de la porte -->
          <img
            src="/images/casino-exterior.png"
            alt="Entrée extérieure du casino de nuit avec un vigile devant les marches"
            class="exterior-photo"
            draggable="false"
          >

          <!-- Double porte vitrée dépolie interactive alignée au pixel dans l'encadrement -->
          <div
            class="doorway"
            role="button"
            tabindex="0"
            aria-label="Pousser les portes du casino"
            @mousedown="isPressing = true"
            @mouseup="isPressing = false"
            @mouseleave="isPressing = false"
            @click="openDoors"
          >
            <div class="door-surround">
              <div class="doors-container">
                <!-- Battant gauche -->
                <div class="door-leaf door-left">
                  <div class="door-body">
                    <div class="door-rail rail-top" />
                    <div class="door-glass">
                      <div class="glass-reflection" />
                      <div class="glass-frost-grain" />
                      <svg class="push-bar push-bar-left" viewBox="0 0 220 180" aria-hidden="true">
                        <defs>
                          <linearGradient id="brassBarL" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#f7e3a8" />
                            <stop offset="45%" stop-color="#c99b42" />
                            <stop offset="100%" stop-color="#7c591a" />
                          </linearGradient>
                        </defs>
                        <circle cx="192" cy="24" r="6" fill="#2b080e" stroke="url(#brassBarL)" stroke-width="2" />
                        <circle cx="30" cy="144" r="6" fill="#2b080e" stroke="url(#brassBarL)" stroke-width="2" />
                        <path
                          d="M 192 26 L 192 122 Q 192 148 166 148 L 30 148"
                          fill="none"
                          stroke="rgba(0,0,0,0.5)"
                          stroke-width="15"
                          stroke-linecap="round"
                          transform="translate(0, 5)"
                        />
                        <path
                          d="M 192 24 L 192 118 Q 192 144 166 144 L 30 144"
                          fill="none"
                          stroke="url(#brassBarL)"
                          stroke-width="12"
                          stroke-linecap="round"
                        />
                        <path
                          d="M 190 26 L 190 116 Q 190 140 166 140 L 34 140"
                          fill="none"
                          stroke="rgba(255,248,225,0.7)"
                          stroke-width="2.4"
                          stroke-linecap="round"
                        />
                      </svg>
                    </div>
                    <div class="door-rail rail-bottom" />
                  </div>
                  <div class="door-thickness" />
                </div>

                <!-- Battant droit -->
                <div class="door-leaf door-right">
                  <div class="door-body">
                    <div class="door-rail rail-top" />
                    <div class="door-glass">
                      <div class="glass-reflection" />
                      <div class="glass-frost-grain" />
                      <svg class="push-bar push-bar-right" viewBox="0 0 220 180" aria-hidden="true">
                        <defs>
                          <linearGradient id="brassBarR" x1="100%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stop-color="#f7e3a8" />
                            <stop offset="45%" stop-color="#c99b42" />
                            <stop offset="100%" stop-color="#7c591a" />
                          </linearGradient>
                        </defs>
                        <circle cx="28" cy="24" r="6" fill="#2b080e" stroke="url(#brassBarR)" stroke-width="2" />
                        <circle cx="190" cy="144" r="6" fill="#2b080e" stroke="url(#brassBarR)" stroke-width="2" />
                        <path
                          d="M 28 26 L 28 122 Q 28 148 54 148 L 190 148"
                          fill="none"
                          stroke="rgba(0,0,0,0.5)"
                          stroke-width="15"
                          stroke-linecap="round"
                          transform="translate(0, 5)"
                        />
                        <path
                          d="M 28 24 L 28 118 Q 28 144 54 144 L 190 144"
                          fill="none"
                          stroke="url(#brassBarR)"
                          stroke-width="12"
                          stroke-linecap="round"
                        />
                        <path
                          d="M 30 26 L 30 116 Q 30 140 54 140 L 186 140"
                          fill="none"
                          stroke="rgba(255,248,225,0.7)"
                          stroke-width="2.4"
                          stroke-linecap="round"
                        />
                      </svg>
                    </div>
                    <div class="door-rail rail-bottom" />
                  </div>
                  <div class="door-thickness" />
                </div>
              </div>
            </div>

            <div class="push-hint">Pousser pour entrer</div>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.casino-page {
  --px: 0;
  --py: 0;
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #060407;
  color: #f4e6c8;
  font-family: 'Georgia', 'Times New Roman', serif;
  user-select: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* =========================================================
   INTÉRIEUR : HALL D'ACCUEIL + AVANCÉE NETTE SUR LE COMPTOIR
   ========================================================= */
.interior-backdrop {
  position: absolute;
  inset: 0;
  background: #080507;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.lobby-photo {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  object-position: center 50%;
  pointer-events: none;
  transform-origin: 50% 62%;
  transform: scale(1);
  filter: brightness(0.76) contrast(1.04);
  transition:
    transform 1.8s cubic-bezier(0.22, 0.82, 0.28, 1) 0.9s,
    filter 1.2s ease 0.35s;
  will-change: transform, filter;
}

/* Une fois les portes franchies, on s'avance franchement jusqu'au comptoir ACCUEIL */
.interior-backdrop.is-opening .lobby-photo,
.interior-backdrop.is-entered .lobby-photo {
  transform: scale(1.28);
  filter: brightness(1) contrast(1.04);
}

.lobby-photo.is-hidden {
  opacity: 0;
  transition: opacity 0.45s ease;
}

.zone-scene {
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.zone-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  object-position: center 50%;
  filter: contrast(1.04);
  pointer-events: none;
}

/* Repère visuel au-dessus de l'étagère cliquable */
.shelf-zone-cue {
  position: absolute;
  left: 50%;
  top: 32.8%;
  transform: translateX(-50%);
  z-index: 12;
  padding: 0.32rem 0.95rem;
  border-radius: 999px;
  background: rgba(20, 7, 11, 0.86);
  border: 1.5px solid rgba(246, 214, 126, 0.78);
  color: #fae4a8;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: clamp(0.68rem, 0.95vw, 0.84rem);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55), 0 0 18px rgba(242, 194, 88, 0.3);
  animation: cueFloat 2.4s ease-in-out infinite;
  transition: opacity 0.2s ease;
}

.shelf-zone-cue.is-muted {
  opacity: 0.25;
}

@keyframes cueFloat {
  0%, 100% {
    transform: translate(-50%, 0);
  }
  50% {
    transform: translate(-50%, -4px);
  }
}

/* Rangée des 8 tickets du haut fidèles à l'image qui ressortent au survol */
.top-shelf-overlay {
  position: absolute;
  left: 34.5%;
  top: 38.4%;
  width: 31%;
  height: 8.7%;
  z-index: 10;
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 0.65%;
  align-items: stretch;
  perspective: 700px;
  padding: 3px;
  border-radius: 9px;
  box-shadow:
    0 0 0 1.5px rgba(248, 218, 134, 0.55),
    0 0 22px rgba(246, 200, 96, 0.25);
  transition: box-shadow 0.25s ease;
}

.top-shelf-overlay.has-hover {
  box-shadow: 0 0 0 1.5px rgba(248, 218, 134, 0.2);
}

.shelf-card {
  position: relative;
  border: none;
  border-radius: 5px;
  background: transparent;
  cursor: pointer;
  padding: 0;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), filter 0.24s ease;
}

.mini-ticket-face {
  position: absolute;
  inset: 0;
  border-radius: 5px;
  padding: 8% 10% 7%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 5%;
  background: linear-gradient(160deg, var(--card-primary) 0%, var(--card-secondary) 100%);
  border: 1.5px solid color-mix(in srgb, var(--card-accent) 85%, #fff 15%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.38),
    0 12px 24px rgba(0, 0, 0, 0.65),
    0 0 18px color-mix(in srgb, var(--card-accent) 65%, transparent);
  opacity: 0;
  transform: scale(0.96);
  transition: opacity 0.2s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  overflow: hidden;
}

.mini-ticket-top {
  font-family: system-ui, -apple-system, sans-serif;
  font-size: clamp(0.5rem, 0.85vw, 0.82rem);
  font-weight: 900;
  line-height: 1;
  color: var(--card-accent);
  text-align: center;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.55);
}

.mini-ticket-foil {
  flex: 1;
  border-radius: 3px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  background: linear-gradient(135deg, #edf2f7 0%, #9faab6 48%, #e2e8f0 100%);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.35);
}

.mini-ticket-face.foil-gold .mini-ticket-foil {
  background: linear-gradient(135deg, #faf0c2 0%, #c89738 48%, #f5df96 100%);
}

.mini-ticket-cost {
  font-family: system-ui, -apple-system, sans-serif;
  font-size: clamp(0.42rem, 0.58vw, 0.58rem);
  font-weight: 800;
  letter-spacing: 0.04em;
  text-align: center;
  color: #fff6db;
  background: rgba(14, 5, 9, 0.55);
  border-radius: 3px;
  padding: 1px 0;
}

.shelf-card:hover,
.shelf-card:focus-visible {
  outline: none;
  transform: translateY(-10px) scale(1.24) rotateX(6deg);
  z-index: 8;
}

.shelf-card:hover .mini-ticket-face,
.shelf-card:focus-visible .mini-ticket-face {
  opacity: 1;
  transform: scale(1);
}

/* Barre d'aperçu du ticket survolé */
.ticket-hover-bar {
  position: fixed;
  bottom: 5.9rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 39;
  width: min(640px, calc(100vw - 2rem));
  padding: 0.8rem 1.2rem;
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(32, 10, 16, 0.94) 0%, rgba(15, 6, 10, 0.96) 100%);
  border: 1.5px solid var(--card-accent);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  gap: 0.9rem;
  font-family: system-ui, -apple-system, sans-serif;
  pointer-events: none;
}

.hover-badge {
  width: 42px;
  height: 42px;
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid var(--card-accent);
  color: var(--card-accent);
  font-size: 1.25rem;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.hover-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.12rem;
}

.hover-info strong {
  color: #fff6e0;
  font-size: 0.98rem;
}

.hover-info span {
  color: rgba(248, 234, 204, 0.8);
  font-size: 0.78rem;
  line-height: 1.35;
}

.hover-stats {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.2rem;
  flex-shrink: 0;
  font-size: 0.76rem;
  font-weight: 700;
}

.hover-price {
  color: #f6e1ad;
}

.hover-max {
  color: var(--card-accent);
}

.casino-toast {
  position: fixed;
  top: 1.5rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 50;
  padding: 0.65rem 1.2rem;
  border-radius: 999px;
  background: rgba(95, 16, 26, 0.94);
  border: 1px solid rgba(252, 165, 165, 0.65);
  color: #ffe4e6;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.86rem;
  font-weight: 600;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
}

.coin-delta {
  position: absolute;
  top: -14px;
  right: 12px;
  padding: 0.14rem 0.5rem;
  border-radius: 999px;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.76rem;
  font-weight: 800;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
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

.zone-slide-left-enter-active,
.zone-slide-left-leave-active {
  transition: opacity 0.45s ease, transform 0.55s cubic-bezier(0.22, 0.85, 0.28, 1);
}

.zone-slide-left-enter-from,
.zone-slide-left-leave-to {
  opacity: 0;
  transform: translateX(-4%);
}

.zone-slide-right-enter-active,
.zone-slide-right-leave-active {
  transition: opacity 0.45s ease, transform 0.55s cubic-bezier(0.22, 0.85, 0.28, 1);
}

.zone-slide-right-enter-from,
.zone-slide-right-leave-to {
  opacity: 0;
  transform: translateX(4%);
}

/* Hotspots sélectionnables des 4 jeux dans la salle */
.game-hotspot {
  position: absolute;
  z-index: 10;
  border-radius: 18px;
  border: 2px solid transparent;
  background: transparent;
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  transition: border-color 0.24s ease, background 0.24s ease, box-shadow 0.24s ease;
}

.game-hotspot:hover,
.game-hotspot:focus-visible {
  outline: none;
  border-color: rgba(246, 212, 122, 0.85);
  background: radial-gradient(circle at 50% 50%, rgba(255, 224, 138, 0.14), rgba(24, 8, 12, 0.18));
  box-shadow:
    inset 0 0 28px rgba(246, 206, 108, 0.22),
    0 0 28px rgba(242, 194, 88, 0.35);
}

.game-pin {
  margin-top: -16px;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.36rem 0.85rem;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(36, 11, 17, 0.92) 0%, rgba(16, 6, 10, 0.95) 100%);
  border: 1.5px solid rgba(232, 188, 96, 0.72);
  color: #fae5ae;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: clamp(0.72rem, 0.95vw, 0.86rem);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.58), 0 0 16px rgba(240, 192, 86, 0.2);
  transition: transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
}

.game-pin-icon {
  color: #f6c95e;
  font-weight: 900;
}

.game-hotspot:hover .game-pin,
.game-hotspot:focus-visible .game-pin {
  transform: translateY(-4px) scale(1.06);
  border-color: #fff0bd;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.68), 0 0 24px rgba(246, 204, 104, 0.45);
}

.game-hover-bar {
  position: fixed;
  bottom: 5.9rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 39;
  width: min(620px, calc(100vw - 2rem));
  padding: 0.8rem 1.25rem;
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(32, 10, 16, 0.94) 0%, rgba(15, 6, 10, 0.96) 100%);
  border: 1.5px solid rgba(235, 192, 98, 0.72);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  gap: 0.9rem;
  font-family: system-ui, -apple-system, sans-serif;
  pointer-events: none;
}

.game-hover-icon {
  width: 42px;
  height: 42px;
  border-radius: 11px;
  background: rgba(246, 204, 104, 0.14);
  border: 1px solid rgba(246, 204, 104, 0.55);
  color: #fae098;
  font-size: 1.05rem;
  font-weight: 900;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.game-hover-cta {
  color: #f6cf6b;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.lobby-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    ellipse at 50% 46%,
    transparent 52%,
    rgba(6, 3, 5, 0.42) 100%
  );
}

.replay-btn {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  z-index: 40;
  padding: 0.65rem 1.15rem;
  border-radius: 999px;
  border: 1px solid rgba(214, 168, 84, 0.45);
  background: rgba(20, 10, 14, 0.82);
  color: #f3dba2;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.85rem;
  letter-spacing: 0.04em;
  cursor: pointer;
  backdrop-filter: blur(8px);
  transition: border-color 0.2s, background 0.2s, transform 0.2s;
}

.replay-btn:hover {
  border-color: #f7e1a0;
  background: rgba(45, 14, 22, 0.92);
  transform: translateY(-1px);
}

/* Boîte de dialogue de l'agent d'accueil (au-dessus du compteur de coins) */
.welcome-dialog {
  position: fixed;
  bottom: 5.9rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 39;
  width: min(620px, calc(100vw - 2rem));
  padding: 1rem 1.5rem 1.15rem;
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(32, 10, 15, 0.92) 0%, rgba(16, 6, 9, 0.95) 100%);
  border: 1.5px solid rgba(226, 182, 92, 0.65);
  box-shadow:
    0 14px 36px rgba(0, 0, 0, 0.62),
    inset 0 1px 0 rgba(255, 240, 200, 0.2),
    0 0 26px rgba(235, 185, 82, 0.14);
  backdrop-filter: blur(10px);
  text-align: center;
}

.dialog-speaker {
  display: inline-block;
  margin-bottom: 0.45rem;
  padding: 0.15rem 0.7rem;
  border-radius: 999px;
  background: rgba(226, 182, 92, 0.14);
  border: 1px solid rgba(226, 182, 92, 0.45);
  color: #f3cc70;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.dialog-text {
  margin: 0;
  color: #f8ebd0;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.98rem;
  line-height: 1.55;
}

/* Compteur de coins centré en bas */
.coin-hud {
  position: fixed;
  bottom: 1.5rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.6rem 1.35rem 0.6rem 0.85rem;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(38, 12, 18, 0.92) 0%, rgba(18, 7, 11, 0.94) 100%);
  border: 1.5px solid rgba(226, 182, 92, 0.65);
  box-shadow:
    0 12px 32px rgba(0, 0, 0, 0.6),
    inset 0 1px 0 rgba(255, 240, 200, 0.22),
    0 0 24px rgba(235, 185, 82, 0.18);
  backdrop-filter: blur(10px);
}

.coin-icon {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.5));
}

.coin-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}

.coin-label {
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  color: rgba(235, 198, 124, 0.78);
}

.coin-value {
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 1.3rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  background: linear-gradient(180deg, #fff5d2 0%, #e4b550 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hud-rise-enter-active {
  transition: opacity 0.45s ease 0.25s, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.25s;
}

.hud-rise-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.hud-rise-enter-from,
.hud-rise-leave-to {
  opacity: 0;
  transform: translate(-50%, 16px);
}

/* Flèches directionnelles gauche / droite */
.side-nav {
  position: fixed;
  top: 50%;
  transform: translateY(-50%);
  z-index: 40;
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.85rem 1.3rem;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(38, 12, 18, 0.9) 0%, rgba(18, 7, 11, 0.94) 100%);
  border: 1.5px solid rgba(226, 182, 92, 0.62);
  color: #f6e1ad;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.92rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
  backdrop-filter: blur(10px);
  box-shadow:
    0 12px 30px rgba(0, 0, 0, 0.55),
    inset 0 1px 0 rgba(255, 240, 200, 0.2),
    0 0 20px rgba(235, 185, 82, 0.14);
  transition: border-color 0.22s ease, background 0.22s ease, box-shadow 0.22s ease, transform 0.22s ease;
}

.side-nav-left {
  left: 1.5rem;
}

.side-nav-right {
  right: 1.5rem;
}

.side-nav-arrow {
  font-size: 1.25rem;
  line-height: 1;
  color: #f3c862;
  transition: transform 0.22s ease;
}

.side-nav:hover {
  border-color: #fae3a2;
  background: linear-gradient(180deg, rgba(58, 17, 26, 0.94) 0%, rgba(28, 9, 14, 0.96) 100%);
  box-shadow:
    0 14px 36px rgba(0, 0, 0, 0.65),
    0 0 28px rgba(242, 194, 92, 0.3);
}

.side-nav-left:hover {
  transform: translate(-4px, -50%);
}

.side-nav-left:hover .side-nav-arrow {
  transform: translateX(-3px);
}

.side-nav-right:hover {
  transform: translate(4px, -50%);
}

.side-nav-right:hover .side-nav-arrow {
  transform: translateX(3px);
}

.nav-left-enter-active,
.nav-right-enter-active {
  transition: opacity 0.45s ease 0.35s, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.35s;
}

.nav-left-leave-active,
.nav-right-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.nav-left-enter-from,
.nav-left-leave-to {
  opacity: 0;
  transform: translate(-22px, -50%);
}

.nav-right-enter-from,
.nav-right-leave-to {
  opacity: 0;
  transform: translate(22px, -50%);
}

@media (max-width: 768px) {
  .side-nav {
    padding: 0.65rem 0.95rem;
    font-size: 0.78rem;
  }

  .side-nav-left {
    left: 0.75rem;
  }

  .side-nav-right {
    right: 0.75rem;
  }
}

/* =========================================================
   SCÈNE EXTÉRIEURE ILLUSTRÉE & TRAVERSÉE DE LA PORTE
   ========================================================= */
.entrance-viewport {
  position: absolute;
  inset: 0;
  z-index: 10;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.corridor-rig {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  transform-origin: 50% 57.68%;
  transform: scale(1);
  /* 1) Les portes s'ouvrent d'abord (0.28s), 2) On franchit le seuil rapidement */
  transition:
    transform 1.15s cubic-bezier(0.36, 0.04, 0.25, 1) 0.28s,
    opacity 0.45s ease 1s;
  will-change: transform, opacity;
}

.entrance-viewport.is-opening .corridor-rig {
  transform: scale(4.2);
  opacity: 0;
  pointer-events: none;
}

/* Ratio 16:9 exact (1376x768) ajusté au viewport sans aucun scroll */
.scene-canvas {
  position: relative;
  aspect-ratio: 1376 / 768;
  width: max(100%, calc(100vh * 1376 / 768));
  height: max(100%, calc(100vw * 768 / 1376));
  flex-shrink: 0;
}

/* Illustration extérieure avec découpe transparente exacte sur l'ouverture de la porte */
.exterior-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  filter: contrast(1.04);
  pointer-events: none;
  clip-path: polygon(
    evenodd,
    0% 0%,
    100% 0%,
    100% 100%,
    0% 100%,
    0% 0%,
    40.92% 34.44%,
    59.08% 34.44%,
    59.08% 81.18%,
    40.92% 81.18%,
    40.92% 34.44%
  );
}

/* =========================================================
   DOUBLE PORTE VITRÉE FLOUE 3D (ALIGNÉE DANS L'ENCADREMENT)
   ========================================================= */
.doorway {
  position: absolute;
  left: 40.92%;
  top: 34.44%;
  width: 18.17%;
  height: 46.74%;
  cursor: pointer;
  outline: none;
  perspective: 950px;
  perspective-origin: 50% 50%;
}

.door-surround {
  width: 100%;
  height: 100%;
  padding: 5px 5px 0;
  background: transparent;
  box-shadow:
    inset 0 0 0 4px #56101b,
    inset 0 0 0 5px rgba(235, 190, 102, 0.32);
  transform-style: preserve-3d;
}

.doors-container {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  gap: 2px;
  transform-style: preserve-3d;
}

.door-leaf {
  position: relative;
  width: calc(50% - 1px);
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.95s cubic-bezier(0.22, 0.9, 0.28, 1);
  will-change: transform;
}

.door-left {
  transform-origin: left center;
}

.door-right {
  transform-origin: right center;
}

.doorway:hover .door-left {
  transform: rotateY(5deg);
}

.doorway:hover .door-right {
  transform: rotateY(-5deg);
}

.entrance-viewport.is-pressing .door-left {
  transform: rotateY(12deg);
  transition-duration: 0.16s;
}

.entrance-viewport.is-pressing .door-right {
  transform: rotateY(-12deg);
  transition-duration: 0.16s;
}

.entrance-viewport.is-opening .door-left {
  transform: rotateY(90deg);
  transition: transform 0.95s cubic-bezier(0.18, 0.88, 0.24, 1);
}

.entrance-viewport.is-opening .door-right {
  transform: rotateY(-90deg);
  transition: transform 0.95s cubic-bezier(0.18, 0.88, 0.24, 1);
}

.door-body {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  border: 3px solid #4e0b17;
  box-shadow:
    inset 0 0 0 1px rgba(226, 182, 94, 0.38),
    0 8px 22px rgba(0, 0, 0, 0.45);
}

.door-rail {
  flex-shrink: 0;
  background: linear-gradient(180deg, #5f101f 0%, #3d0812 60%, #27040b 100%);
}

.rail-top {
  height: 10%;
  border-bottom: 1px solid rgba(226, 182, 94, 0.35);
}

.rail-bottom {
  height: 16%;
  border-top: 1px solid rgba(226, 182, 94, 0.35);
}

.door-glass {
  position: relative;
  flex: 1;
  background: linear-gradient(
    155deg,
    rgba(255, 244, 228, 0.16) 0%,
    rgba(116, 26, 40, 0.14) 50%,
    rgba(18, 8, 12, 0.24) 100%
  );
  backdrop-filter: blur(22px) saturate(1.25);
  -webkit-backdrop-filter: blur(22px) saturate(1.25);
  overflow: hidden;
  box-shadow:
    inset 0 0 18px rgba(0, 0, 0, 0.38),
    inset 0 1px 0 rgba(255, 240, 210, 0.22);
}

.glass-reflection {
  position: absolute;
  inset: -25%;
  background: linear-gradient(
    118deg,
    transparent 30%,
    rgba(255, 246, 228, 0.16) 46%,
    rgba(255, 246, 228, 0.04) 53%,
    transparent 68%
  );
  pointer-events: none;
  transform: translateX(calc(var(--px) * 14px));
  transition: transform 0.35s ease-out;
}

.glass-frost-grain {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 0);
  background-size: 5px 5px;
  opacity: 0.45;
  pointer-events: none;
}

.push-bar {
  position: absolute;
  top: 54%;
  transform: translateY(-50%);
  width: 78%;
  height: auto;
  overflow: visible;
  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.55));
  transition: filter 0.25s ease;
}

.push-bar-left {
  right: 4px;
}

.push-bar-right {
  left: 4px;
}

.doorway:hover .push-bar {
  filter: drop-shadow(0 3px 12px rgba(240, 194, 96, 0.45));
}

.door-thickness {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 12px;
  background: linear-gradient(to bottom, #3a0710, #641120 45%, #2a040b 100%);
  border-left: 1px solid rgba(226, 182, 94, 0.35);
  border-right: 1px solid rgba(226, 182, 94, 0.35);
  pointer-events: none;
}

.door-left .door-thickness {
  right: 0;
  transform-origin: right center;
  transform: rotateY(90deg);
}

.door-right .door-thickness {
  left: 0;
  transform-origin: left center;
  transform: rotateY(-90deg);
}

.push-hint {
  position: absolute;
  bottom: -34px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 12;
  padding: 0.32rem 0.9rem;
  border-radius: 999px;
  background: rgba(16, 6, 9, 0.78);
  border: 1px solid rgba(224, 178, 88, 0.48);
  color: rgba(250, 232, 192, 0.95);
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.7rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.55);
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.entrance-viewport.is-opening .push-hint {
  opacity: 0;
  transform: translateX(-50%) translateY(6px);
}
</style>
