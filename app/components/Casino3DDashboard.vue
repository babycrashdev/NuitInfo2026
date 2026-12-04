<script setup lang="ts">
export interface CasinoQuest {
  id: string
  icon: string
  title: string
  desc: string
  reward: number
  progress: number
  target: number
  claimed: boolean
}

export interface CasinoLogEntry {
  id: number
  time: string
  label: string
  delta: number
}

export interface CasinoStats {
  gamesPlayed: number
  wins: number
  bestStreak: number
  biggestWin: number
  peakCoins: number
}

const props = defineProps<{
  open: boolean
  coins: number
  rankLabel: string
  rankPct: number
  hasSpecialLot: boolean
  specialLotName: string
  specialLotDesc: string
  quests: CasinoQuest[]
  stats: CasinoStats
  logs: CasinoLogEntry[]
  mouseSensitivity: number
  cameraFov: number
  isMuted: boolean
  showMinimap: boolean
  showQuestTracker: boolean
}>()

const emit = defineEmits<{
  close: []
  claimQuest: [questId: string]
  refillBank: []
  'update:mouseSensitivity': [val: number]
  'update:cameraFov': [val: number]
  'update:isMuted': [val: boolean]
  'update:showMinimap': [val: boolean]
  'update:showQuestTracker': [val: boolean]
}>()

const activeTab = ref<'quests' | 'stats' | 'settings'>('quests')

const winRate = computed(() =>
  props.stats.gamesPlayed > 0
    ? Math.round((props.stats.wins / props.stats.gamesPlayed) * 100)
    : 0,
)

const completedCount = computed(() => props.quests.filter(q => q.progress >= q.target).length)
</script>

<template>
  <Transition name="dash-fade">
    <div v-if="open" class="dash-backdrop" role="dialog" aria-modal="true" aria-label="Tableau de bord Casino 3D" @click.self="emit('close')">
      <section class="dash-shell">
        <header class="dash-header">
          <div class="dash-title-group">
            <span class="dash-kicker">GRAND CASINO 3D · PROFIL JOUEUR</span>
            <h2>Tableau de Bord &amp; Défis</h2>
          </div>

          <div class="dash-rank-pill">
            <span class="dr-label">{{ rankLabel }}</span>
            <span class="dr-coins">{{ coins }} C</span>
          </div>

          <button type="button" class="dash-close" aria-label="Fermer" @click="emit('close')">
            ✕
          </button>
        </header>

        <nav class="dash-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'quests'"
            class="dash-tab"
            :class="{ active: activeTab === 'quests' }"
            @click="activeTab = 'quests'"
          >
            🎯 Missions ({{ completedCount }}/{{ quests.length }})
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'stats'"
            class="dash-tab"
            :class="{ active: activeTab === 'stats' }"
            @click="activeTab = 'stats'"
          >
            📊 Statistiques &amp; Journal
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'settings'"
            class="dash-tab"
            :class="{ active: activeTab === 'settings' }"
            @click="activeTab = 'settings'"
          >
            ⚙️ Réglages &amp; Accessibilité
          </button>
        </nav>

        <!-- ONGLET 1 : MISSIONS & DÉFIS -->
        <div v-if="activeTab === 'quests'" class="dash-body">
          <div class="special-lot-showcase" :class="{ unlocked: hasSpecialLot }">
            <div class="sl-icon">{{ hasSpecialLot ? '🏆' : '🔒' }}</div>
            <div class="sl-text">
              <span class="sl-kicker">{{ hasSpecialLot ? '✨ LOT SPÉCIAL DÉBLOQUÉ !' : 'LOT SPÉCIAL UNIQUE À GAGNER' }}</span>
              <strong>{{ hasSpecialLot ? specialLotName : 'Un nouvel article ???!!!' }}</strong>
              <p>{{ hasSpecialLot ? specialLotDesc : 'Remporte des parties aux jeux (Blackjack, Roulette, Poker IA, 777) pour avoir une chance de le décrocher !' }}</p>
            </div>
            <span class="sl-status">{{ hasSpecialLot ? 'OBTENU' : 'EN JEU' }}</span>
          </div>

          <div class="quest-list">
            <article
              v-for="q in quests"
              :key="q.id"
              class="quest-card"
              :class="{
                'is-ready': q.progress >= q.target && !q.claimed,
                'is-claimed': q.claimed,
              }"
            >
              <div class="q-icon">{{ q.icon }}</div>
              <div class="q-info">
                <div class="q-top">
                  <strong>{{ q.title }}</strong>
                  <span class="q-reward">+{{ q.reward }} C</span>
                </div>
                <p>{{ q.desc }}</p>
                <div class="q-bar-wrap">
                  <div class="q-bar">
                    <div class="q-fill" :style="{ width: `${Math.min(100, Math.round((q.progress / q.target) * 100))}%` }" />
                  </div>
                  <span class="q-count">{{ Math.min(q.progress, q.target) }}/{{ q.target }}</span>
                </div>
              </div>
              <div class="q-action">
                <button
                  v-if="q.progress >= q.target && !q.claimed"
                  type="button"
                  class="claim-btn"
                  @click="emit('claimQuest', q.id)"
                >
                  Réclamer
                </button>
                <span v-else-if="q.claimed" class="claimed-tag">✓ Validé</span>
                <span v-else class="pending-tag">En cours</span>
              </div>
            </article>
          </div>
        </div>

        <!-- ONGLET 2 : STATISTIQUES & JOURNAL -->
        <div v-else-if="activeTab === 'stats'" class="dash-body">
          <div class="stats-grid">
            <div class="stat-box">
              <span>Parties jouées</span>
              <strong>{{ stats.gamesPlayed }}</strong>
            </div>
            <div class="stat-box">
              <span>Victoires</span>
              <strong>{{ stats.wins }} ({{ winRate }} %)</strong>
            </div>
            <div class="stat-box">
              <span>Plus gros gain</span>
              <strong class="gold">+{{ stats.biggestWin }} C</strong>
            </div>
            <div class="stat-box">
              <span>Record de solde</span>
              <strong class="gold">{{ stats.peakCoins }} C</strong>
            </div>
            <div class="stat-box">
              <span>Meilleure série</span>
              <strong>🔥 ×{{ stats.bestStreak }}</strong>
            </div>
            <div class="stat-box">
              <span>Progression rang</span>
              <strong>{{ rankLabel }} ({{ rankPct }} %)</strong>
            </div>
          </div>

          <div class="log-section">
            <h3>Journal d'activité récente</h3>
            <div v-if="logs.length === 0" class="log-empty">
              Aucune partie enregistrée pour l'instant — lance un jeu ou gratte un ticket !
            </div>
            <ul v-else class="log-list">
              <li v-for="entry in logs" :key="entry.id" class="log-item">
                <span class="log-time">{{ entry.time }}</span>
                <span class="log-label">{{ entry.label }}</span>
                <strong class="log-delta" :class="entry.delta > 0 ? 'is-pos' : 'is-neg'">
                  {{ entry.delta > 0 ? `+${entry.delta}` : entry.delta }} C
                </strong>
              </li>
            </ul>
          </div>
        </div>

        <!-- ONGLET 3 : RÉGLAGES & ACCESSIBILITÉ -->
        <div v-else class="dash-body settings-body">
          <label class="setting-row">
            <div>
              <strong>Sensibilité de la souris</strong>
              <small>Ajuste la vitesse de rotation de la caméra en vue libre</small>
            </div>
            <div class="setting-ctrl">
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                :value="mouseSensitivity"
                @input="emit('update:mouseSensitivity', Number(($event.target as HTMLInputElement).value))"
              >
              <span>{{ mouseSensitivity.toFixed(1) }}×</span>
            </div>
          </label>

          <label class="setting-row">
            <div>
              <strong>Champ de vision (FOV)</strong>
              <small>Élargit ou resserre l'angle de vue 3D</small>
            </div>
            <div class="setting-ctrl">
              <input
                type="range"
                min="60"
                max="90"
                step="2"
                :value="cameraFov"
                @input="emit('update:cameraFov', Number(($event.target as HTMLInputElement).value))"
              >
              <span>{{ cameraFov }}°</span>
            </div>
          </label>

          <div class="setting-row">
            <div>
              <strong>Effets sonores du casino</strong>
              <small>Cartes, jetons, levier 777, grattage et fanfare de gain</small>
            </div>
            <button type="button" class="toggle-btn" :class="{ on: !isMuted }" @click="emit('update:isMuted', !isMuted)">
              {{ isMuted ? '🔇 Coupé' : '🔊 Activé' }}
            </button>
          </div>

          <div class="setting-row">
            <div>
              <strong>Mini-carte radar 2D</strong>
              <small>Affiche le plan des 3 salles en haut à droite</small>
            </div>
            <button type="button" class="toggle-btn" :class="{ on: showMinimap }" @click="emit('update:showMinimap', !showMinimap)">
              {{ showMinimap ? 'Affichée' : 'Masquée' }}
            </button>
          </div>

          <div class="setting-row">
            <div>
              <strong>Suivi du prochain défi à l'écran</strong>
              <small>Affiche un rappel compact de mission en haut à gauche</small>
            </div>
            <button type="button" class="toggle-btn" :class="{ on: showQuestTracker }" @click="emit('update:showQuestTracker', !showQuestTracker)">
              {{ showQuestTracker ? 'Affiché' : 'Masqué' }}
            </button>
          </div>

          <div class="setting-row bank-row">
            <div>
              <strong>Banque de secours (Accessibilité)</strong>
              <small>À court de coins ? Recharge ton solde pour continuer à explorer tous les jeux</small>
            </div>
            <button type="button" class="claim-btn" :disabled="coins >= 50" @click="emit('refillBank')">
              +100 C gratuits
            </button>
          </div>
        </div>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
.dash-backdrop {
  position: fixed;
  inset: 0;
  z-index: 70;
  background: rgba(8, 3, 7, 0.72);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.dash-shell {
  width: min(760px, 100%);
  max-height: min(86vh, 690px);
  display: flex;
  flex-direction: column;
  border-radius: 22px;
  background: linear-gradient(180deg, rgba(36, 12, 19, 0.98) 0%, rgba(15, 5, 10, 0.99) 100%);
  border: 1.5px solid rgba(242, 200, 108, 0.75);
  box-shadow: 0 28px 70px rgba(0, 0, 0, 0.85), 0 0 40px rgba(246, 204, 104, 0.14);
  overflow: hidden;
  color: #fff6e0;
}

.dash-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.1rem 1.4rem;
  border-bottom: 1px solid rgba(232, 188, 96, 0.25);
  background: rgba(255, 240, 200, 0.03);
}

.dash-kicker {
  display: block;
  font-size: 0.64rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  color: #f3cc70;
}

.dash-title-group h2 {
  margin: 0.15rem 0 0;
  font-size: 1.25rem;
  font-weight: 800;
}

.dash-rank-pill {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.36rem 0.85rem;
  border-radius: 999px;
  background: rgba(246, 204, 104, 0.14);
  border: 1px solid rgba(246, 204, 104, 0.5);
  font-size: 0.78rem;
  font-weight: 800;
}

.dr-label {
  color: #fde68a;
  letter-spacing: 0.1em;
}

.dr-coins {
  color: #fff;
}

.dash-close {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  font-weight: 800;
  cursor: pointer;
}

.dash-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.45rem;
  padding: 0.7rem 1.2rem;
  border-bottom: 1px solid rgba(232, 188, 96, 0.2);
}

.dash-tab {
  padding: 0.58rem 0.75rem;
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid transparent;
  color: rgba(255, 240, 205, 0.78);
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;
}

.dash-tab.active {
  background: linear-gradient(180deg, rgba(246, 204, 104, 0.28), rgba(180, 118, 28, 0.22));
  border-color: #f7d674;
  color: #fff7dc;
}

.dash-body {
  padding: 1.1rem 1.35rem 1.35rem;
  overflow-y: auto;
  flex: 1;
}

.quest-list {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.special-lot-showcase {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  padding: 0.9rem 1.05rem;
  margin-bottom: 0.95rem;
  border-radius: 16px;
  background: rgba(255, 240, 200, 0.05);
  border: 1.5px dashed rgba(246, 204, 104, 0.45);
}

.special-lot-showcase.unlocked {
  background: linear-gradient(135deg, rgba(250, 204, 80, 0.24), rgba(140, 32, 34, 0.32));
  border-style: solid;
  border-color: #fde047;
  box-shadow: 0 0 24px rgba(250, 204, 80, 0.26);
}

.sl-icon {
  font-size: 1.9rem;
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.sl-text {
  flex: 1;
}

.sl-kicker {
  display: block;
  font-size: 0.62rem;
  font-weight: 900;
  letter-spacing: 0.14em;
  color: #fde68a;
}

.sl-text p {
  margin: 0.2rem 0 0;
  font-size: 0.76rem;
  color: rgba(255, 244, 220, 0.78);
}

.sl-status {
  padding: 0.26rem 0.65rem;
  border-radius: 999px;
  background: rgba(250, 204, 80, 0.2);
  border: 1px solid rgba(250, 204, 80, 0.55);
  color: #fde68a;
  font-size: 0.7rem;
  font-weight: 900;
}

.quest-card {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  padding: 0.82rem 1rem;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(232, 188, 96, 0.24);
}

.quest-card.is-ready {
  background: linear-gradient(135deg, rgba(246, 204, 104, 0.18), rgba(120, 32, 36, 0.25));
  border-color: #fde047;
  box-shadow: 0 0 18px rgba(250, 204, 80, 0.22);
}

.quest-card.is-claimed {
  opacity: 0.65;
}

.q-icon {
  font-size: 1.55rem;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.q-info {
  flex: 1;
  min-width: 0;
}

.q-top {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.q-reward {
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: rgba(250, 204, 80, 0.2);
  color: #fde68a;
  font-size: 0.72rem;
  font-weight: 800;
}

.q-info p {
  margin: 0.2rem 0 0.45rem;
  font-size: 0.78rem;
  color: rgba(255, 240, 210, 0.76);
}

.q-bar-wrap {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.q-bar {
  flex: 1;
  height: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  overflow: hidden;
}

.q-fill {
  height: 100%;
  background: linear-gradient(90deg, #f59e0b, #fde047);
}

.q-count {
  font-size: 0.7rem;
  font-weight: 800;
  color: #fde68a;
}

.claim-btn {
  padding: 0.5rem 0.95rem;
  border-radius: 10px;
  background: linear-gradient(180deg, #fce49e 0%, #d49c36 100%);
  border: 1px solid #fff4cc;
  color: #241304;
  font-size: 0.78rem;
  font-weight: 900;
  cursor: pointer;
}

.claim-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.claimed-tag {
  font-size: 0.75rem;
  font-weight: 800;
  color: #86efac;
}

.pending-tag {
  font-size: 0.72rem;
  color: rgba(255, 240, 210, 0.55);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.65rem;
  margin-bottom: 1.15rem;
}

.stat-box {
  padding: 0.85rem 0.95rem;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(232, 188, 96, 0.24);
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.stat-box span {
  font-size: 0.72rem;
  color: rgba(255, 240, 210, 0.7);
}

.stat-box strong {
  font-size: 1.15rem;
  font-weight: 900;
}

.stat-box strong.gold {
  color: #fde047;
}

.log-section h3 {
  margin: 0 0 0.6rem;
  font-size: 0.88rem;
  color: #fde68a;
}

.log-empty {
  padding: 1rem;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  font-size: 0.8rem;
  color: rgba(255, 240, 210, 0.65);
  text-align: center;
}

.log-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.log-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.52rem 0.8rem;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
  font-size: 0.8rem;
}

.log-time {
  font-family: ui-monospace, monospace;
  font-size: 0.72rem;
  color: rgba(255, 240, 210, 0.55);
}

.log-label {
  flex: 1;
}

.log-delta.is-pos {
  color: #4ade80;
}

.log-delta.is-neg {
  color: #f87171;
}

.settings-body {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.82rem 1rem;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(232, 188, 96, 0.22);
}

.setting-row strong {
  display: block;
  font-size: 0.86rem;
}

.setting-row small {
  font-size: 0.74rem;
  color: rgba(255, 240, 210, 0.68);
}

.setting-ctrl {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 800;
  color: #fde68a;
  font-size: 0.82rem;
}

.setting-ctrl input[type='range'] {
  accent-color: #f6c95e;
  width: 120px;
}

.toggle-btn {
  padding: 0.45rem 0.9rem;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
}

.toggle-btn.on {
  background: rgba(22, 101, 52, 0.65);
  border-color: #4ade80;
  color: #dcfce7;
}

.bank-row {
  border-color: rgba(250, 204, 80, 0.48);
  background: rgba(246, 204, 104, 0.08);
}

.dash-fade-enter-active,
.dash-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.dash-fade-enter-from,
.dash-fade-leave-to {
  opacity: 0;
  transform: scale(0.96);
}
</style>
