// Small wrappers around browser features that may be missing. All fail quietly.

let audio: AudioContext | null = null

/** Call from a user gesture (e.g. "Start turn") so later sounds are allowed. */
export function unlockAudio() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
  } catch {
    audio = null
  }
}

function tone(freq: number, ms: number, type: OscillatorType = 'sine', gain = 0.2) {
  if (!audio) return
  const t = audio.currentTime
  const osc = audio.createOscillator()
  const g = audio.createGain()
  osc.type = type
  osc.frequency.value = freq
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000)
  osc.connect(g).connect(audio.destination)
  osc.start(t)
  osc.stop(t + ms / 1000)
}

export function vibrate(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // Not supported (e.g. iOS Safari).
  }
}

export function tick() {
  tone(880, 120)
  vibrate(60)
}

export function buzzer() {
  tone(180, 900, 'sawtooth', 0.25)
  tone(120, 900, 'square', 0.12)
  vibrate([300, 100, 300])
}

export function ding() {
  tone(1320, 90, 'triangle', 0.15)
}

let lock: WakeLockSentinel | null = null
let wanted = false

async function acquire() {
  if (!wanted || lock || document.visibilityState !== 'visible') return
  try {
    lock = await navigator.wakeLock?.request('screen')
    lock?.addEventListener('release', () => (lock = null))
  } catch {
    lock = null
  }
}

/** Keep the screen on while a game is in progress. */
export function keepAwake(on: boolean) {
  wanted = on
  if (on) void acquire()
  else {
    void lock?.release()
    lock = null
  }
}

document.addEventListener('visibilitychange', () => void acquire())
