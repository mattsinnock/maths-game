import * as THREE from 'three'

/** Classic Cuisenaire colours by rod value (1–10 cycle extended for 11–20). */
const BASE_COLORS: Record<number, string> = {
  1: '#ffffff',
  2: '#e74c3c',
  3: '#58d68d',
  4: '#f5b7c8',
  5: '#f4d03f',
  6: '#1e8449',
  7: '#2c3e50',
  8: '#d35400',
  9: '#5dade2',
  10: '#e67e22',
}

const BORDER_DARK = '#5c4a32'
const SEGMENT_LINE = 'rgba(255, 255, 255, 0.85)'

/** Corner radius shared by DOM rack and Three.js rods (proportional to cube). */
export function rodBorderRadius(cubeSizePx: number): number {
  return Math.min(Math.max(4, cubeSizePx * 0.22), 10)
}

export function rodColor(value: number): string {
  const key = ((value - 1) % 10) + 1
  return BASE_COLORS[key] ?? '#cccccc'
}

export function needsDarkText(value: number): boolean {
  const c = rodColor(value)
  return c === '#ffffff' || c === '#f4d03f' || c === '#58d68d' || c === '#f5b7c8' || c === '#5dade2'
}

export interface RodDomOptions {
  value: number
  cubeSizePx: number
  interactive?: boolean
  pulse?: boolean
}

/** Build a vertical rod element for the DOM rack. */
export function createRodElement(opts: RodDomOptions): HTMLButtonElement {
  const { value, cubeSizePx, interactive = true, pulse = false } = opts
  const height = value * cubeSizePx
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'rack-rod' + (pulse ? ' rack-rod--pulse' : '')
  btn.dataset.value = String(value)
  const radius = rodBorderRadius(cubeSizePx)
  btn.style.width = `${cubeSizePx}px`
  btn.style.height = `${height}px`
  btn.style.borderRadius = `${radius}px`
  btn.style.backgroundColor = rodColor(value)
  btn.setAttribute('aria-label', `Rod ${value}`)

  if (value === 1) {
    btn.style.border = `2px solid ${BORDER_DARK}`
  }

  for (let i = 1; i < value; i++) {
    const seg = document.createElement('span')
    seg.className = 'rod-segment-line'
    seg.style.bottom = `${i * cubeSizePx}px`
    btn.appendChild(seg)
  }

  const label = document.createElement('span')
  label.className = 'rod-label'
  label.textContent = String(value)
  if (!needsDarkText(value)) {
    label.classList.add('rod-label--light')
  }
  btn.appendChild(label)

  if (!interactive) {
    btn.disabled = true
    btn.tabIndex = -1
  }

  return btn
}

/** Rounded-rect shape for a vertical rod (origin bottom-left, width × height). */
export function createRoundedRodShape(
  width: number,
  height: number,
  radius: number,
): THREE.Shape {
  const r = Math.min(radius, width / 2, height / 2)
  const w = width
  const h = height
  const s = new THREE.Shape()
  s.moveTo(r, 0)
  s.lineTo(w - r, 0)
  s.quadraticCurveTo(w, 0, w, r)
  s.lineTo(w, h - r)
  s.quadraticCurveTo(w, h, w - r, h)
  s.lineTo(r, h)
  s.quadraticCurveTo(0, h, 0, h - r)
  s.lineTo(0, r)
  s.quadraticCurveTo(0, 0, r, 0)
  return s
}

export { BORDER_DARK, SEGMENT_LINE }
