/**
 * Procedural Web Audio API engine for MEMORA 3D Museum ambient soundscape,
 * optional serene background music, and subtle spatial interaction chimes.
 */

export class MuseumAudioEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private ambientGain: GainNode | null = null
  private musicGain: GainNode | null = null
  private ambientEnabled = false
  private musicEnabled = false
  private musicTimer: number | null = null
  private chordIndex = 0
  private activeOscillators: OscillatorNode[] = []

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0.5
      this.masterGain.connect(this.ctx.destination)

      this.ambientGain = this.ctx.createGain()
      this.ambientGain.gain.value = 0.0
      this.ambientGain.connect(this.masterGain)

      this.musicGain = this.ctx.createGain()
      this.musicGain.gain.value = 0.0
      this.musicGain.connect(this.masterGain)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  public setVolume(value: number): void {
    const ctx = this.ctx
    if (!ctx || !this.masterGain) return
    this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, value)), ctx.currentTime, 0.08)
  }

  public toggleAmbient(enable: boolean): boolean {
    const ctx = this.ensureContext()
    if (!ctx || !this.ambientGain) return false
    this.ambientEnabled = enable

    if (enable && this.activeOscillators.length === 0) {
      // Soft museum atrium spatial drone (warm filtered harmonics)
      const freqs = [73.42, 110.0, 146.83] // D2, A2, D3
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 340
      filter.connect(this.ambientGain)

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator()
        const oscGain = ctx.createGain()
        osc.type = idx === 0 ? 'sine' : 'triangle'
        osc.frequency.value = f
        oscGain.gain.value = idx === 0 ? 0.14 : 0.05
        osc.connect(oscGain)
        oscGain.connect(filter)
        osc.start()
        this.activeOscillators.push(osc)
      })
    }

    this.ambientGain.gain.setTargetAtTime(enable ? 0.35 : 0.0, ctx.currentTime, 0.35)
    return this.ambientEnabled
  }

  public toggleMusic(enable: boolean): boolean {
    const ctx = this.ensureContext()
    if (!ctx || !this.musicGain) return false
    this.musicEnabled = enable

    this.musicGain.gain.setTargetAtTime(enable ? 0.28 : 0.0, ctx.currentTime, 0.4)

    if (enable && this.musicTimer === null) {
      const chords = [
        [293.66, 349.23, 440.0, 523.25], // Dm7
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [246.94, 293.66, 369.99, 440.0], // Bm7
        [220.0, 261.63, 329.63, 392.0], // Am7
      ]

      const playPadChord = () => {
        if (!this.musicEnabled || !this.ctx || !this.musicGain) return
        const now = this.ctx.currentTime
        const notes = chords[this.chordIndex % chords.length]
        this.chordIndex++

        notes.forEach((freq) => {
          if (!this.ctx || !this.musicGain) return
          const osc = this.ctx.createOscillator()
          const gain = this.ctx.createGain()
          osc.type = 'sine'
          osc.frequency.value = freq

          gain.gain.setValueAtTime(0.0001, now)
          gain.gain.exponentialRampToValueAtTime(0.055, now + 1.4)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.2)

          osc.connect(gain)
          gain.connect(this.musicGain)
          osc.start(now)
          osc.stop(now + 5.4)
        })
      }

      playPadChord()
      this.musicTimer = window.setInterval(playPadChord, 4800)
    } else if (!enable && this.musicTimer !== null) {
      window.clearInterval(this.musicTimer)
      this.musicTimer = null
    }

    return this.musicEnabled
  }

  public playChime(pitch = 587.33): void {
    if (!this.ambientEnabled && !this.musicEnabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(pitch, now)
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.25, now + 0.18)
    gain.gain.setValueAtTime(0.06, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45)
    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.48)
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer)
      this.musicTimer = null
    }
    this.activeOscillators.forEach((osc) => {
      try {
        osc.stop()
      } catch {
        // ignore already stopped
      }
    })
    this.activeOscillators = []
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
    }
  }
}
