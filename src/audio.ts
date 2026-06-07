let ctx: AudioContext | null = null
let muted = false

export function setMuted(m: boolean): void {
  muted = m
}

export function isMuted(): boolean {
  return muted
}

export function unlockAudio(): void {
  if (!ctx) {
    ctx = new AudioContext()
  }
  if (ctx.state === 'suspended') {
    void ctx.resume()
  }
}

function ensureCtx(): AudioContext | null {
  if (muted) return null
  if (!ctx) {
    ctx = new AudioContext()
  }
  if (ctx.state === 'suspended') {
    void ctx.resume()
  }
  return ctx
}

/** Short whoosh when solution rod launches. */
export function playWhoosh(): void {
  const ac = ensureCtx()
  if (!ac) return

  const duration = 0.18
  const now = ac.currentTime
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  const filter = ac.createBiquadFilter()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(180, now)
  osc.frequency.exponentialRampToValueAtTime(60, now + duration)

  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(800, now)
  filter.frequency.exponentialRampToValueAtTime(200, now + duration)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ac.destination)
  osc.start(now)
  osc.stop(now + duration + 0.05)
}

/** Pop when something explodes. */
export function playExplosion(correct: boolean): void {
  const ac = ensureCtx()
  if (!ac) return

  const duration = correct ? 0.25 : 0.15
  const now = ac.currentTime

  for (let i = 0; i < (correct ? 4 : 2); i++) {
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.type = 'square'
    const base = correct ? 200 + i * 80 : 120 + i * 40
    osc.frequency.setValueAtTime(base, now + i * 0.02)
    osc.frequency.exponentialRampToValueAtTime(40, now + duration + i * 0.02)

    gain.gain.setValueAtTime(0.08, now + i * 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration + i * 0.02)

    osc.connect(gain)
    gain.connect(ac.destination)
    osc.start(now + i * 0.02)
    osc.stop(now + duration + 0.1)
  }
}

export function playSuccessChime(): void {
  const ac = ensureCtx()
  if (!ac) return
  const now = ac.currentTime
  ;[523.25, 659.25, 783.99].forEach((freq, i) => {
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, now + i * 0.08)
    gain.gain.exponentialRampToValueAtTime(0.06, now + i * 0.08 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.2)
    osc.connect(gain)
    gain.connect(ac.destination)
    osc.start(now + i * 0.08)
    osc.stop(now + i * 0.08 + 0.25)
  })
}
