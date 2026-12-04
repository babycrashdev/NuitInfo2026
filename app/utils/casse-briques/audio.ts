/**
 * Moteur audio synthétique 100% Web Audio API (zéro asset externe, SSR-safe).
 * Tous les sons sont générés à la volée dans un style arcade / BD percutant.
 */
export class BreakoutAudio {
  private ctx: AudioContext | null = null
  private noiseBuffer: AudioBuffer | null = null
  private muted = false

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.noiseBuffer = this.buildNoiseBuffer(this.ctx)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const duration = 0.8
    const length = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1
    }
    return buffer
  }

  public unlock(): void {
    this.ensureContext()
  }

  public setMuted(muted: boolean): void {
    this.muted = muted
  }

  public isMuted(): boolean {
    return this.muted
  }

  public playWallBounce(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(250, now)
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045)
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.095)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.16, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.11)
  }

  public playPaddleHit(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(220, now)
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.06)
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.13)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.24, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.15)
  }

  public playBrickCrack(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    // Tap sec
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(360, now)
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.06)
    oscGain.gain.setValueAtTime(0.14, now)
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)
    osc.connect(oscGain)
    oscGain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.07)

    // Bruit de fissure
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(1900, now)
      filter.Q.setValueAtTime(2.5, now)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.18, now)
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07)
      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + 0.08)
    }
  }

  public playBrickBreak(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.exponentialRampToValueAtTime(230, now + 0.08)
    oscGain.gain.setValueAtTime(0.2, now)
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085)
    osc.connect(oscGain)
    oscGain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.09)

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.setValueAtTime(1200, now)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.16, now)
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)
      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + 0.07)
    }
  }

  public playExplosion(intensity = 1): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const clamped = Math.max(0.5, Math.min(1.6, intensity))
    const dur = 0.28 + clamped * 0.14

    // Sub-bass impact
    const sub = ctx.createOscillator()
    const subGain = ctx.createGain()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(135, now)
    sub.frequency.exponentialRampToValueAtTime(36, now + dur * 0.85)
    subGain.gain.setValueAtTime(0.32 * Math.min(1.2, clamped), now)
    subGain.gain.exponentialRampToValueAtTime(0.001, now + dur)
    sub.connect(subGain)
    subGain.connect(ctx.destination)
    sub.start(now)
    sub.stop(now + dur + 0.02)

    // Bruit filtré sourd
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(950 * clamped, now)
      filter.frequency.exponentialRampToValueAtTime(140, now + dur)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.28 * Math.min(1.2, clamped), now)
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur)
      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + dur + 0.02)
    }
  }

  public playGrenadeThrow(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(290, now)
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.09)
    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.11)
  }

  public playRocketLaunch(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    // Sifflement montant
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(240, now)
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.28)
    gain.gain.setValueAtTime(0.11, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(750, now)
    filter.frequency.exponentialRampToValueAtTime(1800, now + 0.28)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.35)

    // Souffle jet
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const nFilter = ctx.createBiquadFilter()
      nFilter.type = 'bandpass'
      nFilter.frequency.setValueAtTime(1200, now)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.16, now)
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35)
      noise.connect(nFilter)
      nFilter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + 0.36)
    }
  }

  public playPowerUp(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const notes = [523.25, 659.25, 783.99] // Do5 - Mi5 - Sol5
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.055
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.17, t + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.15)
    })
  }

  public playCollapse(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(420, now)
      filter.frequency.linearRampToValueAtTime(180, now + 0.65)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.24, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68)
      noise.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + 0.7)
    }

    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(95, now)
    osc.frequency.linearRampToValueAtTime(52, now + 0.55)
    oscGain.gain.setValueAtTime(0.12, now)
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58)
    osc.connect(oscGain)
    oscGain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.6)
  }

  public playVictory(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085
      const dur = idx === notes.length - 1 ? 0.35 : 0.14
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.2, t + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + dur + 0.02)
    })
  }

  // --- Phase 2 : Tranchage Ninja ---

  public playTrowelSlash(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1450, now)
    osc.frequency.exponentialRampToValueAtTime(2900, now + 0.055)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.09, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.1)

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(3200, now)
      filter.Q.setValueAtTime(3.2, now)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.11, now)
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075)
      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + 0.085)
    }
  }

  public playBrickSlice(combo = 1): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const pitchBoost = Math.min(1.6, 1 + (combo - 1) * 0.12)
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(640 * pitchBoost, now)
    osc.frequency.exponentialRampToValueAtTime(240 * pitchBoost, now + 0.075)
    gain.gain.setValueAtTime(0.16, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.09)

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.setValueAtTime(1600, now)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.18, now)
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)
      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + 0.07)
    }
  }

  public playComboFanfare(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const notes = [659.25, 880, 1174.66]
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.045
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.18, t + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.16)
    })
  }

  public playBrickMiss(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(160, now)
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.11)
    gain.gain.setValueAtTime(0.13, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.13)
  }

  // --- Phase 3 : FPS 2.5D ---

  public playThrow(power = 0.3): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const dur = 0.12 + power * 0.08
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(380 + power * 420, now)
      filter.frequency.exponentialRampToValueAtTime(1400 + power * 900, now + dur)
      filter.Q.setValueAtTime(1.6, now)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.18 + power * 0.08, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur)
      noise.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + dur + 0.02)
    }
  }

  public playGlassBreak(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const freqs = [2400, 3150, 3900, 2750]
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.022
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, t)
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.09)
      gain.gain.setValueAtTime(0.11, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.11)
    })

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.setValueAtTime(2800, now)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.22, now)
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + 0.17)
    }
  }

  public playElectricZap(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(180, now)
    osc.frequency.setValueAtTime(420, now + 0.03)
    osc.frequency.setValueAtTime(130, now + 0.06)
    osc.frequency.setValueAtTime(520, now + 0.09)
    gain.gain.setValueAtTime(0.16, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.19)

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(2400, now)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.15, now)
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15)
      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + 0.16)
    }
  }

  public playWoodCrunch(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(190, now)
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.14)
    gain.gain.setValueAtTime(0.24, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.16)

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(800, now)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.2, now)
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + 0.13)
    }
  }

  public playCeramicBreak(): void {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(1350, now)
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.08)
    gain.gain.setValueAtTime(0.16, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.1)

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(2200, now)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.18, now)
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start(now)
      noise.stop(now + 0.1)
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
      this.noiseBuffer = null
    }
  }
}
