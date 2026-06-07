export type ProfileId = 'billie' | 'keeley'
export type GameMode = 'addition' | 'subtraction'
export type FallSpeed = 'slow' | 'medium'

export interface Profile {
  id: ProfileId
  name: string
  maxSum: number
}

export const PROFILES: Profile[] = [
  { id: 'billie', name: 'Billie', maxSum: 10 },
  { id: 'keeley', name: 'Keeley', maxSum: 20 },
]

const STORAGE_KEY = 'maths-rods-state'

export interface SavedState {
  profileId: ProfileId
  mode: GameMode
  speed: FallSpeed
  soundEnabled: boolean
  bestStreak: Record<ProfileId, number>
}

const DEFAULT_STATE: SavedState = {
  profileId: 'billie',
  mode: 'addition',
  speed: 'slow',
  soundEnabled: true,
  bestStreak: { billie: 0, keeley: 0 },
}

export function loadState(): SavedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_STATE }
    const parsed = JSON.parse(raw) as Partial<SavedState>
    return {
      ...DEFAULT_STATE,
      ...parsed,
      bestStreak: { ...DEFAULT_STATE.bestStreak, ...parsed.bestStreak },
    }
  } catch {
    return { ...DEFAULT_STATE }
  }
}

export function saveState(state: SavedState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function getProfile(id: ProfileId): Profile {
  return PROFILES.find((p) => p.id === id) ?? PROFILES[0]
}

export function driftSpeedPxPerSec(speed: FallSpeed): number {
  return speed === 'slow' ? 45 : 85
}

export function flySpeedPxPerSec(speed: FallSpeed): number {
  return speed === 'slow' ? 320 : 480
}
