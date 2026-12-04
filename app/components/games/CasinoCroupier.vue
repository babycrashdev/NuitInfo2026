<script setup lang="ts">
export type CroupierMood = 'neutral' | 'dealing' | 'win' | 'loss' | 'bluff'

withDefaults(
  defineProps<{
    name?: string
    message: string
    mood?: CroupierMood
    imageSrc?: string
  }>(),
  {
    name: 'Croupier',
    mood: 'neutral',
    imageSrc: '/images/croupier-character.svg',
  },
)

const moodBadge: Record<CroupierMood, string> = {
  neutral: 'À la table',
  dealing: 'Distribution…',
  win: 'Bien joué !',
  loss: 'Banque',
  bluff: 'Sûr de lui…',
}
</script>

<template>
  <div class="croupier-presence" :class="`mood-${mood}`">
    <!-- Le Croupier debout en personne (détouré sans cadre ni icône) -->
    <div class="croupier-figure">
      <img
        :src="imageSrc"
        :alt="name"
        class="croupier-person-img"
        draggable="false"
      >
    </div>

    <!-- Bulle de dialogue à côté du personnage -->
    <div class="croupier-speech">
      <div class="croupier-meta">
        <span class="croupier-name">{{ name }}</span>
        <span class="croupier-mood-pill">{{ moodBadge[mood] }}</span>
      </div>
      <p class="croupier-text">{{ message }}</p>
    </div>
  </div>
</template>

<style scoped>
.croupier-presence {
  display: inline-flex;
  align-items: flex-end;
  justify-content: center;
  gap: 0.65rem;
  max-width: min(680px, calc(100vw - 2rem));
  pointer-events: none;
}

.croupier-figure {
  position: relative;
  width: clamp(135px, 14vw, 185px);
  height: clamp(135px, 14vw, 185px);
  flex-shrink: 0;
  margin-bottom: -14px;
  transform-origin: center bottom;
  animation: croupierBreathe 4s ease-in-out infinite;
  filter: drop-shadow(0 12px 22px rgba(0, 0, 0, 0.72));
}

.croupier-person-img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
  object-position: center bottom;
}

.mood-dealing .croupier-figure {
  animation: croupierDeal 1.1s ease-in-out infinite;
}

@keyframes croupierBreathe {
  0%, 100% {
    transform: translateY(0) scaleY(1);
  }
  50% {
    transform: translateY(-2px) scaleY(1.012);
  }
}

@keyframes croupierDeal {
  0%, 100% {
    transform: translateY(0) rotate(0deg);
  }
  50% {
    transform: translateY(-3px) rotate(-1.2deg);
  }
}

.croupier-speech {
  position: relative;
  margin-bottom: 24px;
  padding: 0.7rem 1.15rem;
  border-radius: 16px 16px 16px 4px;
  background: linear-gradient(180deg, rgba(30, 10, 15, 0.92) 0%, rgba(14, 5, 9, 0.96) 100%);
  border: 1.5px solid rgba(226, 182, 92, 0.62);
  box-shadow:
    0 12px 28px rgba(0, 0, 0, 0.62),
    inset 0 1px 0 rgba(255, 240, 200, 0.18);
  backdrop-filter: blur(10px);
  pointer-events: auto;
  transition: border-color 0.25s ease, box-shadow 0.25s ease;
}

.croupier-speech::before {
  content: '';
  position: absolute;
  left: -8px;
  bottom: 16px;
  width: 12px;
  height: 12px;
  background: rgba(18, 6, 10, 0.96);
  border-left: 1.5px solid rgba(226, 182, 92, 0.62);
  border-bottom: 1.5px solid rgba(226, 182, 92, 0.62);
  transform: rotate(45deg);
}

.mood-win .croupier-speech {
  border-color: rgba(134, 239, 172, 0.74);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.62), 0 0 22px rgba(74, 222, 128, 0.18);
}

.mood-bluff .croupier-speech {
  border-color: rgba(251, 191, 36, 0.8);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.62), 0 0 22px rgba(251, 191, 36, 0.2);
}

.mood-loss .croupier-speech {
  border-color: rgba(248, 113, 113, 0.58);
}

.croupier-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.22rem;
}

.croupier-name {
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #f4ce74;
}

.croupier-mood-pill {
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: rgba(226, 182, 92, 0.14);
  border: 1px solid rgba(226, 182, 92, 0.35);
  color: rgba(250, 232, 192, 0.85);
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  white-space: nowrap;
}

.croupier-text {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.38;
  color: #fff6e0;
}

@media (max-width: 640px) {
  .croupier-figure {
    width: 105px;
    height: 105px;
  }

  .croupier-speech {
    margin-bottom: 10px;
    padding: 0.55rem 0.85rem;
  }

  .croupier-text {
    font-size: 0.8rem;
  }
}
</style>
