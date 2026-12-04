<script setup lang="ts">
import type { PrizeValue, ScratchCardRound, ScratchTicketConfig } from '~/utils/scratchTickets'
import { generateScratchRound } from '~/utils/scratchTickets'

const props = defineProps<{
  ticket: ScratchTicketConfig
  coins: number
}>()

const emit = defineEmits<{
  close: []
  win: [amount: PrizeValue]
  buyAnother: [ticket: ScratchTicketConfig]
}>()

interface FoilParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  rot: number
  vrot: number
  life: number
  maxLife: number
  color: string
}

const round = ref<ScratchCardRound>(generateScratchRound(props.ticket))
const canvasRef = ref<HTMLCanvasElement | null>(null)
const particlesCanvasRef = ref<HTMLCanvasElement | null>(null)
const isScratching = ref(false)
const isHoveringStage = ref(false)
const coinCursor = ref({ x: 0, y: 0 })
const scratchedPercent = ref(0)
const isRevealed = ref(false)

let hasPaidOut = false
let lastPoint: { x: number; y: number } | null = null
let strokeCounter = 0
let particles: FoilParticle[] = []
let rafId: number | null = null
let audioCtx: AudioContext | null = null
let lastSoundAt = 0

const gridColumnsClass = computed(() => {
  const count = round.value.cells.length
  if (count === 2 || count === 4) return 'cols-2'
  return 'cols-3'
})

function playScratchGrain() {
  const now = performance.now()
  if (now - lastSoundAt < 45) return
  lastSoundAt = now
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext()
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {})
    }
    const duration = 0.045
    const bufferSize = Math.floor(audioCtx.sampleRate * duration)
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
    }

    const src = audioCtx.createBufferSource()
    src.buffer = buffer

    const filter = audioCtx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 2800 + Math.random() * 900
    filter.Q.value = 1.6

    const gain = audioCtx.createGain()
    gain.gain.value = 0.045

    src.connect(filter)
    filter.connect(gain)
    gain.connect(audioCtx.destination)
    src.start()
  }
  catch {
    // Ignore si l'audio est bloqué par le navigateur
  }
}

function initFoilCanvas() {
  const canvas = canvasRef.value
  const pCanvas = particlesCanvasRef.value
  if (!canvas || !pCanvas) return

  const rect = canvas.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.max(1, Math.floor(rect.width * dpr))
  canvas.height = Math.max(1, Math.floor(rect.height * dpr))
  pCanvas.width = canvas.width
  pCanvas.height = canvas.height

  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.globalCompositeOperation = 'source-over'

  // Base métallique réaliste (latex argenté ou doré brillant)
  const grad = ctx.createLinearGradient(0, 0, rect.width, rect.height)
  if (props.ticket.foilStyle === 'gold') {
    grad.addColorStop(0, '#f3de9e')
    grad.addColorStop(0.24, '#c7973c')
    grad.addColorStop(0.5, '#fae9b4')
    grad.addColorStop(0.78, '#a67520')
    grad.addColorStop(1, '#e8c973')
  }
  else {
    grad.addColorStop(0, '#e8edf2')
    grad.addColorStop(0.26, '#a9b3bf')
    grad.addColorStop(0.52, '#f5f8fc')
    grad.addColorStop(0.78, '#85909e')
    grad.addColorStop(1, '#d3dbe3')
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, rect.width, rect.height)

  // Micro-grain métallique réaliste (texture pailletée fine)
  for (let i = 0; i < 1800; i++) {
    const gx = Math.random() * rect.width
    const gy = Math.random() * rect.height
    const alpha = 0.04 + Math.random() * 0.14
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(20,18,16,${alpha * 0.8})`
    ctx.fillRect(gx, gy, 1.5, 1.5)
  }

  // Fin motif guilloché / hologramme diagonal
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)'
  ctx.lineWidth = 1
  for (let i = -rect.height; i < rect.width + rect.height; i += 12) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i - rect.height * 0.45, rect.height)
    ctx.stroke()
  }

  // Motif embossé subtil (badges en filigrane)
  ctx.fillStyle = props.ticket.foilStyle === 'gold' ? 'rgba(92, 58, 12, 0.22)' : 'rgba(38, 46, 58, 0.18)'
  ctx.font = '700 20px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let row = 36; row < rect.height; row += 58) {
    for (let col = 40; col < rect.width; col += 74) {
      ctx.fillText(props.ticket.badge, col + (row % 116 === 36 ? 0 : 32), row)
    }
  }

  // Bandeau central d'invitation
  ctx.fillStyle = props.ticket.foilStyle === 'gold' ? 'rgba(66, 40, 6, 0.8)' : 'rgba(28, 36, 48, 0.78)'
  ctx.font = '800 14px system-ui, -apple-system, sans-serif'
  ctx.fillText('GRATTEZ AVEC LA PIÈCE', rect.width / 2, rect.height / 2 - 8)
  ctx.font = '600 11px system-ui, -apple-system, sans-serif'
  const priceTag = props.ticket.price === 0 ? 'GRATUIT' : `MISE ${props.ticket.price} C`
  ctx.fillText(`${props.ticket.name.toUpperCase()} · ${priceTag}`, rect.width / 2, rect.height / 2 + 12)
}

function spawnFoilFlakes(x: number, y: number, dx: number, dy: number) {
  const palette =
    props.ticket.foilStyle === 'gold'
      ? ['#fff2be', '#d8a642', '#9e6f1c', '#f5d47a']
      : ['#f7fafc', '#b7c2ce', '#7c8796', '#dce3ea']

  const count = 4 + Math.floor(Math.random() * 4)
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 18,
      y: y + (Math.random() - 0.5) * 18,
      vx: dx * 0.12 + (Math.random() - 0.5) * 2.8,
      vy: dy * 0.08 - 0.6 - Math.random() * 1.8,
      size: 2 + Math.random() * 3.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      life: 0,
      maxLife: 24 + Math.random() * 20,
      color: palette[Math.floor(Math.random() * palette.length)]!,
    })
  }
  if (!rafId) {
    rafId = requestAnimationFrame(tickParticles)
  }
}

function tickParticles() {
  const pCanvas = particlesCanvasRef.value
  if (!pCanvas) {
    rafId = null
    return
  }
  const rect = pCanvas.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const ctx = pCanvas.getContext('2d')
  if (!ctx) {
    rafId = null
    return
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, rect.width, rect.height)

  const alive: FoilParticle[] = []
  for (const p of particles) {
    p.life++
    if (p.life >= p.maxLife) continue
    p.x += p.vx
    p.y += p.vy
    p.vy += 0.16 // gravité réaliste des copeaux
    p.vx *= 0.96
    p.rot += p.vrot

    const alpha = 1 - p.life / p.maxLife
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    ctx.globalAlpha = alpha
    ctx.fillStyle = p.color
    ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7)
    ctx.restore()
    alive.push(p)
  }
  particles = alive

  if (particles.length > 0) {
    rafId = requestAnimationFrame(tickParticles)
  }
  else {
    rafId = null
  }
}

function getLocalCoords(event: PointerEvent) {
  const canvas = canvasRef.value
  if (!canvas) return null
  const rect = canvas.getBoundingClientRect()
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  }
}

/**
 * Grattage organique irrégulier (plusieurs micro-impacts le long du tracé)
 * au lieu d'un simple rond lisse façon gomme.
 */
function scratchAt(x: number, y: number) {
  const canvas = canvasRef.value
  if (!canvas || isRevealed.value) return
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return

  const from = lastPoint ?? { x, y }
  const dx = x - from.x
  const dy = y - from.y
  const dist = Math.hypot(dx, dy)
  const steps = Math.max(1, Math.ceil(dist / 4))

  ctx.globalCompositeOperation = 'destination-out'

  for (let s = 0; s <= steps; s++) {
    const t = s / steps
    const px = from.x + dx * t
    const py = from.y + dy * t

    // Cœur du grattage de la pièce
    ctx.beginPath()
    ctx.ellipse(px, py, 14 + Math.random() * 4, 11 + Math.random() * 4, Math.random() * Math.PI, 0, Math.PI * 2)
    ctx.fill()

    // Bords irréguliers (effet vernis gratté réel)
    for (let k = 0; k < 5; k++) {
      const angle = Math.random() * Math.PI * 2
      const r = 10 + Math.random() * 9
      const dab = 2.5 + Math.random() * 4.5
      ctx.beginPath()
      ctx.arc(px + Math.cos(angle) * r, py + Math.sin(angle) * r, dab, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  spawnFoilFlakes(x, y, dx, dy)
  playScratchGrain()
  lastPoint = { x, y }

  strokeCounter++
  if (strokeCounter % 6 === 0) {
    computeScratchedRatio()
  }
}

function computeScratchedRatio() {
  const canvas = canvasRef.value
  if (!canvas || isRevealed.value) return
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return

  const { width, height } = canvas
  const data = ctx.getImageData(0, 0, width, height).data
  let cleared = 0
  let total = 0
  for (let i = 3; i < data.length; i += 64) {
    total++
    if (data[i]! < 80) cleared++
  }
  const pct = total > 0 ? Math.round((cleared / total) * 100) : 0
  scratchedPercent.value = pct
  if (pct >= 55) {
    revealAll()
  }
}

function revealAll() {
  if (isRevealed.value) return
  isRevealed.value = true
  scratchedPercent.value = 100
  if (!hasPaidOut) {
    hasPaidOut = true
    emit('win', round.value.prize)
  }
}

function handlePointerDown(event: PointerEvent) {
  if (isRevealed.value) return
  const target = event.currentTarget as HTMLCanvasElement
  target.setPointerCapture(event.pointerId)
  isScratching.value = true
  lastPoint = null
  const pt = getLocalCoords(event)
  if (pt) {
    coinCursor.value = pt
    scratchAt(pt.x, pt.y)
  }
}

function handlePointerMove(event: PointerEvent) {
  const pt = getLocalCoords(event)
  if (pt) coinCursor.value = pt
  if (!isScratching.value || isRevealed.value) return
  if (pt) scratchAt(pt.x, pt.y)
}

function handlePointerUp() {
  if (!isScratching.value) return
  isScratching.value = false
  lastPoint = null
  computeScratchedRatio()
}

function resetTicketState() {
  round.value = generateScratchRound(props.ticket)
  scratchedPercent.value = 0
  isRevealed.value = false
  hasPaidOut = false
  lastPoint = null
  strokeCounter = 0
  particles = []
  nextTick(() => {
    initFoilCanvas()
  })
}

function playAgain() {
  if (props.coins < props.ticket.price) return
  if (props.ticket.price > 0) {
    emit('buyAnother', props.ticket)
  }
  resetTicketState()
}

watch(
  () => props.ticket.id,
  () => {
    resetTicketState()
  },
)

onMounted(() => {
  nextTick(() => initFoilCanvas())
})

onUnmounted(() => {
  if (rafId) cancelAnimationFrame(rafId)
  if (audioCtx) {
    audioCtx.close().catch(() => {})
    audioCtx = null
  }
})
</script>

<template>
  <div class="modal-backdrop" @click.self="emit('close')">
    <div
      class="ticket-shell"
      :style="{
        '--t-primary': ticket.primaryColor,
        '--t-secondary': ticket.secondaryColor,
        '--t-accent': ticket.accentColor,
      }"
    >
      <button type="button" class="close-btn" aria-label="Fermer le ticket" @click="emit('close')">
        ✕
      </button>

      <!-- En-tête stylisé du ticket -->
      <header class="ticket-header">
        <div class="ticket-badge">{{ ticket.badge }}</div>
        <div class="ticket-titles">
          <span class="ticket-style-tag">
            {{ ticket.subtitle }} · {{ ticket.price === 0 ? 'GRATUIT' : `MISE ${ticket.price} C` }}
          </span>
          <h2 class="ticket-name">{{ ticket.name }}</h2>
        </div>
        <div class="ticket-max">
          <span>MAX</span>
          <strong>{{ ticket.maxWin }} C</strong>
        </div>
      </header>

      <p class="ticket-rule">{{ ticket.rule }}</p>

      <!-- En-tête de jeu (Numéro Gagnant ou Score Banque) -->
      <div v-if="round.headerLabel" class="round-banner">
        <span class="round-banner-label">{{ round.headerLabel }}</span>
        <strong class="round-banner-value">{{ round.headerValue }}</strong>
      </div>

      <!-- Zone de grattage interactive -->
      <div
        class="scratch-stage"
        @pointerenter="isHoveringStage = true"
        @pointerleave="isHoveringStage = false"
      >
        <!-- Contenu révélé sous la pellicule métallique -->
        <div class="prize-grid" :class="gridColumnsClass">
          <div
            v-for="(cell, idx) in round.cells"
            :key="idx"
            class="prize-cell"
            :class="{ 'is-highlight': isRevealed && cell.highlight }"
          >
            <span v-if="cell.top" class="cell-top">{{ cell.top }}</span>
            <span class="cell-main">{{ cell.main }}</span>
            <span v-if="cell.sub" class="cell-sub">{{ cell.sub }}</span>
          </div>
        </div>

        <!-- Couche métallique grattable -->
        <canvas
          ref="canvasRef"
          class="scratch-canvas"
          :class="{ 'is-revealed': isRevealed }"
          @pointerdown="handlePointerDown"
          @pointermove="handlePointerMove"
          @pointerup="handlePointerUp"
          @pointercancel="handlePointerUp"
        />

        <!-- Couche particules de copeaux métalliques -->
        <canvas ref="particlesCanvasRef" class="particles-canvas" />

        <!-- Pièce dorée réaliste qui suit le curseur pour gratter -->
        <div
          v-if="isHoveringStage && !isRevealed"
          class="scratch-coin-cursor"
          :class="{ 'is-pressing': isScratching }"
          :style="{ left: `${coinCursor.x}px`, top: `${coinCursor.y}px` }"
          aria-hidden="true"
        />
      </div>

      <!-- Barre de progression + actions -->
      <footer class="ticket-footer">
        <template v-if="!isRevealed">
          <div class="progress-wrap">
            <div class="progress-track">
              <div class="progress-fill" :style="{ width: `${Math.min(100, scratchedPercent * 1.85)}%` }" />
            </div>
            <span class="progress-label">Maintiens le clic et frotte avec la pièce</span>
          </div>
          <button type="button" class="action-btn secondary" @click="revealAll">
            Tout révéler
          </button>
        </template>

        <template v-else>
          <div class="result-pill" :class="round.prize > 0 ? 'is-win' : 'is-loss'">
            <strong>{{ round.prize > 0 ? `+${round.prize} COINS !` : 'PERDU' }}</strong>
            <span>{{ round.summary }}</span>
          </div>
          <div class="result-actions">
            <button
              type="button"
              class="action-btn primary"
              :disabled="coins < ticket.price"
              @click="playAgain"
            >
              {{ ticket.price === 0 ? 'Gratter un autre (Gratuit)' : `Rejouer (${ticket.price} C)` }}
            </button>
            <button type="button" class="action-btn secondary" @click="emit('close')">
              Vitrine
            </button>
          </div>
        </template>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(6, 3, 7, 0.78);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.ticket-shell {
  position: relative;
  width: min(460px, 100%);
  border-radius: 22px;
  padding: 1.35rem 1.4rem 1.3rem;
  background:
    radial-gradient(circle at 20% 0%, color-mix(in srgb, var(--t-accent) 26%, transparent), transparent 55%),
    linear-gradient(155deg, var(--t-primary) 0%, var(--t-secondary) 100%);
  border: 2px solid color-mix(in srgb, var(--t-accent) 72%, #fff 10%);
  box-shadow:
    0 24px 64px rgba(0, 0, 0, 0.75),
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    0 0 40px color-mix(in srgb, var(--t-primary) 42%, transparent);
  color: #fff8ea;
  font-family: system-ui, -apple-system, sans-serif;
}

.close-btn {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(12, 6, 10, 0.45);
  color: #fff3d6;
  cursor: pointer;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.18s ease, transform 0.18s ease;
}

.close-btn:hover {
  background: rgba(12, 6, 10, 0.78);
  transform: scale(1.06);
}

.ticket-header {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  padding-right: 2rem;
}

.ticket-badge {
  width: 50px;
  height: 50px;
  border-radius: 14px;
  background: rgba(12, 6, 10, 0.42);
  border: 1.5px solid var(--t-accent);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.45rem;
  font-weight: 800;
  color: var(--t-accent);
  flex-shrink: 0;
  box-shadow: inset 0 0 12px rgba(0, 0, 0, 0.35);
}

.ticket-titles {
  flex: 1;
  min-width: 0;
}

.ticket-style-tag {
  display: block;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--t-accent);
  opacity: 0.92;
}

.ticket-name {
  margin: 0.1rem 0 0;
  font-family: 'Georgia', serif;
  font-size: 1.38rem;
  line-height: 1.15;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
}

.ticket-max {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.35rem 0.65rem;
  border-radius: 10px;
  background: rgba(12, 6, 10, 0.48);
  border: 1px solid rgba(255, 255, 255, 0.25);
  line-height: 1.1;
}

.ticket-max span {
  font-size: 0.6rem;
  letter-spacing: 0.14em;
  opacity: 0.78;
}

.ticket-max strong {
  font-size: 0.95rem;
  color: var(--t-accent);
}

.ticket-rule {
  margin: 0.75rem 0 0.85rem;
  font-size: 0.84rem;
  color: rgba(255, 248, 232, 0.9);
  line-height: 1.4;
}

.round-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0.9rem;
  margin-bottom: 0.75rem;
  border-radius: 12px;
  background: rgba(10, 5, 8, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.22);
}

.round-banner-label {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: var(--t-accent);
}

.round-banner-value {
  font-size: 1.25rem;
  letter-spacing: 0.06em;
  color: #ffffff;
}

/* Zone grattable */
.scratch-stage {
  position: relative;
  width: 100%;
  min-height: 224px;
  border-radius: 16px;
  overflow: hidden;
  background: linear-gradient(180deg, #1b1216 0%, #10090c 100%);
  border: 2px solid rgba(255, 240, 200, 0.35);
  box-shadow: inset 0 4px 16px rgba(0, 0, 0, 0.65);
  user-select: none;
  touch-action: none;
}

.prize-grid {
  width: 100%;
  min-height: 224px;
  padding: 0.9rem;
  display: grid;
  gap: 0.65rem;
  align-content: center;
}

.prize-grid.cols-2 {
  grid-template-columns: repeat(2, 1fr);
}

.prize-grid.cols-3 {
  grid-template-columns: repeat(3, 1fr);
}

.prize-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.15rem;
  padding: 0.65rem 0.45rem;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  text-align: center;
  transition: border-color 0.3s ease, background 0.3s ease, transform 0.3s ease;
}

.prize-cell.is-highlight {
  background: color-mix(in srgb, var(--t-accent) 20%, rgba(255, 255, 255, 0.08));
  border-color: var(--t-accent);
  box-shadow: 0 0 18px color-mix(in srgb, var(--t-accent) 40%, transparent);
  transform: scale(1.03);
}

.cell-top {
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(255, 242, 215, 0.68);
}

.cell-main {
  font-size: 1.55rem;
  font-weight: 800;
  line-height: 1.15;
  color: #fff8e8;
}

.cell-sub {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--t-accent);
}

.scratch-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: none;
  transition: opacity 0.45s ease;
}

.scratch-canvas.is-revealed {
  opacity: 0;
  pointer-events: none;
  cursor: default;
}

.particles-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 4;
}

/* Pièce d'or inclinée qui suit le curseur pour gratter */
.scratch-coin-cursor {
  position: absolute;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  pointer-events: none;
  z-index: 5;
  transform: translate(-50%, -50%) rotate(-18deg) scale(1);
  background: radial-gradient(circle at 32% 30%, #fff6c9 0%, #e4b64c 48%, #9b6c19 88%, #63420a 100%);
  border: 2px solid #fff2ba;
  box-shadow:
    0 6px 14px rgba(0, 0, 0, 0.55),
    inset 0 0 0 3px rgba(105, 68, 12, 0.55);
  transition: transform 0.08s ease;
}

.scratch-coin-cursor.is-pressing {
  transform: translate(-50%, -50%) rotate(-32deg) scale(0.92);
  box-shadow:
    0 3px 8px rgba(0, 0, 0, 0.65),
    inset 0 0 0 3px rgba(105, 68, 12, 0.65);
}

/* Pied de ticket */
.ticket-footer {
  margin-top: 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.85rem;
  flex-wrap: wrap;
}

.progress-wrap {
  flex: 1;
  min-width: 160px;
}

.progress-track {
  width: 100%;
  height: 6px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.38);
  overflow: hidden;
  margin-bottom: 0.35rem;
}

.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--t-accent);
  transition: width 0.15s ease;
}

.progress-label {
  font-size: 0.74rem;
  color: rgba(255, 248, 232, 0.82);
}

.result-pill {
  width: 100%;
  padding: 0.65rem 0.9rem;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  text-align: center;
}

.result-pill.is-win {
  background: rgba(34, 197, 94, 0.22);
  border: 1px solid rgba(134, 239, 172, 0.65);
}

.result-pill.is-win strong {
  font-size: 1.15rem;
  color: #bbf7d0;
  letter-spacing: 0.06em;
}

.result-pill.is-loss {
  background: rgba(15, 7, 10, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.result-pill.is-loss strong {
  font-size: 1rem;
  color: #fca5a5;
  letter-spacing: 0.08em;
}

.result-pill span {
  font-size: 0.8rem;
  color: rgba(255, 248, 235, 0.9);
}

.result-actions {
  width: 100%;
  display: flex;
  gap: 0.6rem;
}

.action-btn {
  padding: 0.62rem 1.05rem;
  border-radius: 12px;
  font-size: 0.84rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  cursor: pointer;
  border: 1px solid transparent;
  transition: transform 0.15s ease, filter 0.15s ease;
}

.action-btn.primary {
  flex: 1;
  background: linear-gradient(180deg, #fce49e 0%, #d49c36 100%);
  color: #291604;
  border-color: #fff2c6;
}

.action-btn.secondary {
  background: rgba(12, 6, 10, 0.52);
  color: #fff3d6;
  border-color: rgba(255, 255, 255, 0.28);
}

.action-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  filter: brightness(1.06);
}

.action-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
