/**
 * Audio Manager pro dispečink IZS (Web Audio API)
 * Generuje syntetické realistické zvukové efekty bez nutnosti externích audio souborů:
 * - Vyzvánění linky 155
 * - Výstražné pípnutí / alarm příchozího tísňového hovoru
 * - Autentický radio-bip (MDC/squelch chirp) při změně statusu posádky
 * - Potvrzovací tón výjezdu
 * - Zvukový metronom pro T-CPR
 * - Globální správa ztlumení (Mute toggle) a hlasitosti
 */

export class SoundManager {
  private audioCtx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private isMuted: boolean = false
  private masterVolume: number = 1.0

  private isRinging: boolean = false
  private ringTimer: number | null = null

  constructor() {
    // Načtení uloženého nastavení ztlumení z localStorage, pokud je k dispozici
    if (typeof window !== 'undefined') {
      try {
        const savedMute = localStorage.getItem('izs_sound_muted')
        if (savedMute !== null) {
          this.isMuted = savedMute === 'true'
        }
      } catch {}
    }
  }

  /**
   * Získá nebo inicializuje AudioContext a hlavní master GainNode
   */
  private getAudioContext(): { ctx: AudioContext; master: GainNode } | null {
    if (typeof window === 'undefined') return null

    if (!this.audioCtx) {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext

      if (AudioCtxClass) {
        this.audioCtx = new AudioCtxClass()
        this.masterGain = this.audioCtx.createGain()
        this.masterGain.gain.setValueAtTime(
          this.isMuted ? 0 : this.masterVolume,
          this.audioCtx.currentTime,
        )
        this.masterGain.connect(this.audioCtx.destination)
      }
    }

    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {})
    }

    if (!this.audioCtx || !this.masterGain) return null

    return { ctx: this.audioCtx, master: this.masterGain }
  }

  /**
   * Zjistí, zda je zvuk ztlumený
   */
  public getMuted(): boolean {
    return this.isMuted
  }

  /**
   * Nastaví stav ztlumení (Mute)
   */
  public setMuted(muted: boolean): void {
    this.isMuted = muted

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('izs_sound_muted', String(muted))
      } catch {}
    }

    if (this.masterGain && this.audioCtx) {
      try {
        this.masterGain.gain.setValueAtTime(
          muted ? 0 : this.masterVolume,
          this.audioCtx.currentTime,
        )
      } catch {}
    }

    // Pokud se ztlumí, okamžitě umlčet i běžící vyzvánění
    if (muted && this.isRinging) {
      this.stopPhoneRinging()
    }
  }

  /**
   * Přepne stav ztlumení
   */
  public toggleMute(): boolean {
    this.setMuted(!this.isMuted)
    return this.isMuted
  }

  /**
   * Nastaví celkovou hlasitost (0.0 až 1.0)
   */
  public setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume))
    if (!this.isMuted && this.masterGain && this.audioCtx) {
      try {
        this.masterGain.gain.setValueAtTime(this.masterVolume, this.audioCtx.currentTime)
      } catch {}
    }
  }

  /**
   * Spustí realistické vyzvánění dispečerského telefonu linky 155
   */
  public startPhoneRinging(): void {
    if (this.isMuted || this.isRinging) return
    this.isRinging = true

    const playRingBurst = () => {
      if (!this.isRinging || this.isMuted) return
      const audio = this.getAudioContext()
      if (!audio) return

      const { ctx, master } = audio

      try {
        const now = ctx.currentTime

        // Standardní evropský tón vyzvánění (425 Hz + 450 Hz)
        const osc1 = ctx.createOscillator()
        const osc2 = ctx.createOscillator()
        const gain = ctx.createGain()

        osc1.type = 'sine'
        osc1.frequency.setValueAtTime(425, now)

        osc2.type = 'sine'
        osc2.frequency.setValueAtTime(450, now)

        gain.gain.setValueAtTime(0, now)
        gain.gain.linearRampToValueAtTime(0.18, now + 0.05)
        gain.gain.setValueAtTime(0.18, now + 0.95)
        gain.gain.linearRampToValueAtTime(0, now + 1.0)

        osc1.connect(gain)
        osc2.connect(gain)
        gain.connect(master)

        osc1.start(now)
        osc2.start(now)
        osc1.stop(now + 1.0)
        osc2.stop(now + 1.0)
      } catch {
        // Ignorovat případné restrikce autoplay před prvním kliknutím uživatele
      }

      this.ringTimer = window.setTimeout(playRingBurst, 3000)
    }

    playRingBurst()
  }

  /**
   * Zastaví vyzvánění telefonu
   */
  public stopPhoneRinging(): void {
    this.isRinging = false
    if (this.ringTimer !== null) {
      window.clearTimeout(this.ringTimer)
      this.ringTimer = null
    }
  }

  /**
   * Pípnutí / alarm nového příchozího tísňového hovoru (urgentní 2-tónové upozornění)
   */
  public playIncomingCallAlarm(): void {
    if (this.isMuted) return
    const audio = this.getAudioContext()
    if (!audio) return

    const { ctx, master } = audio

    try {
      const now = ctx.currentTime

      // Dvoutónový pronikavý alarm (880 Hz -> 1320 Hz)
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(880, now)
      osc.frequency.setValueAtTime(880, now + 0.08)
      osc.frequency.setValueAtTime(1320, now + 0.09)
      osc.frequency.setValueAtTime(1320, now + 0.22)

      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(0.22, now + 0.02)
      gain.gain.setValueAtTime(0.22, now + 0.08)
      gain.gain.setValueAtTime(0.25, now + 0.09)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28)

      osc.connect(gain)
      gain.connect(master)

      osc.start(now)
      osc.stop(now + 0.28)
    } catch {}
  }

  /**
   * Autentický radio-bip při změně statusu posádky (MDC1200 / Roger chirp + krátký squelch šum)
   */
  public playRadioChirp(): void {
    if (this.isMuted) return
    const audio = this.getAudioContext()
    if (!audio) return

    const { ctx, master } = audio

    try {
      const now = ctx.currentTime

      // 1. Dvoudobý tón radiostanice (1560 Hz -> 2120 Hz)
      const toneOsc = ctx.createOscillator()
      const toneGain = ctx.createGain()

      toneOsc.type = 'triangle'
      toneOsc.frequency.setValueAtTime(1560, now)
      toneOsc.frequency.setValueAtTime(1560, now + 0.035)
      toneOsc.frequency.setValueAtTime(2120, now + 0.036)
      toneOsc.frequency.setValueAtTime(2120, now + 0.08)

      toneGain.gain.setValueAtTime(0, now)
      toneGain.gain.linearRampToValueAtTime(0.18, now + 0.008)
      toneGain.gain.setValueAtTime(0.18, now + 0.075)
      toneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)

      toneOsc.connect(toneGain)
      toneGain.connect(master)

      toneOsc.start(now)
      toneOsc.stop(now + 0.09)

      // 2. Krátký squelch burst (pásmově filtrovaný šum simulující klíčování radiostanice)
      const bufferSize = Math.floor(ctx.sampleRate * 0.03) // 30ms šumu
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const output = noiseBuffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1
      }

      const whiteNoise = ctx.createBufferSource()
      whiteNoise.buffer = noiseBuffer

      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(2400, now + 0.08)
      filter.Q.setValueAtTime(2.0, now + 0.08)

      const noiseGain = ctx.createGain()
      noiseGain.gain.setValueAtTime(0.08, now + 0.08)
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11)

      whiteNoise.connect(filter)
      filter.connect(noiseGain)
      noiseGain.connect(master)

      whiteNoise.start(now + 0.08)
      whiteNoise.stop(now + 0.11)
    } catch {}
  }

  /**
   * Zvukový klik metronomu pro T-CPR (komprese hrudníku ~110 bpm)
   */
  public playMetronomeTick(isAccent: boolean = false): void {
    if (this.isMuted) return
    const audio = this.getAudioContext()
    if (!audio) return

    const { ctx, master } = audio

    try {
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(isAccent ? 880 : 587, now)

      gain.gain.setValueAtTime(0.15, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)

      osc.connect(gain)
      gain.connect(master)

      osc.start(now)
      osc.stop(now + 0.08)
    } catch {}
  }

  /**
   * Potvrzovací tón při odeslání výjezdu posádky (stoupající trojtón)
   */
  public playDispatchAlert(): void {
    if (this.isMuted) return
    const audio = this.getAudioContext()
    if (!audio) return

    const { ctx, master } = audio

    try {
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(523.25, now) // C5
      osc.frequency.setValueAtTime(659.25, now + 0.08) // E5
      osc.frequency.setValueAtTime(783.99, now + 0.16) // G5

      gain.gain.setValueAtTime(0.14, now)
      gain.gain.setValueAtTime(0.14, now + 0.22)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38)

      osc.connect(gain)
      gain.connect(master)

      osc.start(now)
      osc.stop(now + 0.38)
    } catch {}
  }
}

export const soundManager = new SoundManager()
