import './style.css'
import {
  getProfile,
  loadState,
  saveState,
  type FallSpeed,
  type GameMode,
  type ProfileId,
  type SavedState,
  PROFILES,
} from './profiles'
import { SolutionRack } from './rack'
import { GameController } from './game'
import * as audio from './audio'
import { initWebXR } from './webxr'

const state: SavedState = loadState()

const profileSelect = document.getElementById('profile-select') as HTMLSelectElement
const modeSelect = document.getElementById('mode-select') as HTMLSelectElement
const speedSelect = document.getElementById('speed-select') as HTMLSelectElement
const streakDisplay = document.getElementById('streak-display')!
const soundToggle = document.getElementById('sound-toggle') as HTMLButtonElement
const helpBtn = document.getElementById('help-btn')!
const helpDialog = document.getElementById('help-dialog') as HTMLDialogElement
const rackPrompt = document.getElementById('rack-prompt')!
const portraitHint = document.getElementById('portrait-hint')!
const vrButton = document.getElementById('vr-btn')!

PROFILES.forEach((p) => {
  const opt = document.createElement('option')
  opt.value = p.id
  opt.textContent = p.name
  profileSelect.appendChild(opt)
})

profileSelect.value = state.profileId
modeSelect.value = state.mode
speedSelect.value = state.speed
audio.setMuted(!state.soundEnabled)
soundToggle.setAttribute('aria-pressed', String(state.soundEnabled))

const rack = new SolutionRack('rack-track', 'rack-scroll')

let bestStreak = { ...state.bestStreak }
let currentStreak = 0

const game = new GameController('fall-canvas', 'problem-label', rack, {
  onStreakChange(streak, _best) {
    currentStreak = streak
    const profileId = profileSelect.value as ProfileId
    if (streak > bestStreak[profileId]) {
      bestStreak[profileId] = streak
      persist()
    }
    updateStreakUI()
  },
})

function updateStreakUI(): void {
  const profileId = profileSelect.value as ProfileId
  const best = bestStreak[profileId]
  streakDisplay.textContent = `streak: ${currentStreak}${best > 0 ? ` (best ${best})` : ''}`
}

function persist(): void {
  saveState({
    profileId: profileSelect.value as ProfileId,
    mode: modeSelect.value as GameMode,
    speed: speedSelect.value as FallSpeed,
    soundEnabled: !audio.isMuted(),
    bestStreak,
  })
}

function applySettings(): void {
  const profile = getProfile(profileSelect.value as ProfileId)
  const mode = modeSelect.value as GameMode
  const speed = speedSelect.value as FallSpeed

  rackPrompt.textContent =
    mode === 'addition' ? 'Pick the matching rod' : 'Pick the gap rod'

  currentStreak = 0
  game.updateSettings(profile, mode, speed)
  updateStreakUI()
  persist()
}

profileSelect.addEventListener('change', () => {
  currentStreak = 0
  applySettings()
})

modeSelect.addEventListener('change', applySettings)
speedSelect.addEventListener('change', applySettings)

soundToggle.addEventListener('click', () => {
  audio.unlockAudio()
  const next = audio.isMuted()
  audio.setMuted(!next)
  const on = !audio.isMuted()
  soundToggle.setAttribute('aria-pressed', String(on))
  soundToggle.title = on ? 'Sound on' : 'Sound off'
  persist()
})

helpBtn.addEventListener('click', () => helpDialog.showModal())

document.getElementById('app')!.addEventListener(
  'click',
  () => audio.unlockAudio(),
  { once: true },
)

function checkPortrait(): void {
  const portrait = window.matchMedia('(orientation: portrait) and (max-width: 900px)').matches
  portraitHint.hidden = !portrait
}

window.addEventListener('resize', checkPortrait)
window.addEventListener('orientationchange', checkPortrait)
checkPortrait()

applySettings()
game.start(
  getProfile(state.profileId),
  state.mode,
  state.speed,
)

initWebXR(game, vrButton)
