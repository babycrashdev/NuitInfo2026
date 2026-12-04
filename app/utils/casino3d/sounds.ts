let audioCtx: AudioContext | null = null
let lastScratchAt = 0
let soundMuted = false

export function setCasinoSoundMuted(muted: boolean) {
  soundMuted = muted
}

function getCtx(): AudioContext | null {
  if (soundMuted || typeof window === 'undefined') return null
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    audioCtx = new Ctor()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function playChipSound() {
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(1650 + Math.random() * 260, now)
  osc.frequency.exponentialRampToValueAtTime(780, now + 0.055)
  gain.gain.setValueAtTime(0.11, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.07)
}

export function playCardSound() {
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.055), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  }
  const src = ctx.createBufferSource()
  src.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(2200, now)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.14, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  src.start(now)
}

export function playLeverSound() {
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(220, now)
  osc.frequency.exponentialRampToValueAtTime(85, now + 0.14)
  gain.gain.setValueAtTime(0.12, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.16)
}

export function playReelStopSound(reelIdx: number) {
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(280 + reelIdx * 65, now)
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.09)
  gain.gain.setValueAtTime(0.14, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.11)
}

export function playScratchTick() {
  const perfNow = performance.now()
  if (perfNow - lastScratchAt < 48) return
  lastScratchAt = perfNow
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.032), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.65
  }
  const src = ctx.createBufferSource()
  src.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.setValueAtTime(2600, now)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.065, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  src.start(now)
}

export function playWinFanfare(amount: number) {
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const isBig = amount >= 50
  const notes = isBig
    ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
    : [523.25, 659.25, 783.99, 1046.5]

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.075
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = isBig ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(freq, start)
    gain.gain.setValueAtTime(0.001, start)
    gain.gain.linearRampToValueAtTime(isBig ? 0.16 : 0.12, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, start + (idx === notes.length - 1 ? 0.65 : 0.28))
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(start)
    osc.stop(start + 0.7)
  })

  // Cascade de pièces dorées
  const coinCount = isBig ? 10 : 5
  for (let i = 0; i < coinCount; i++) {
    const t = now + 0.14 + i * 0.065
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(2200 + (i % 4) * 320, t)
    gain.gain.setValueAtTime(0.06, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.1)
  }
}
