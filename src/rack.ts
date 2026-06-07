import { createRodElement } from './rods'

export type RackSelectHandler = (value: number) => void

export class SolutionRack {
  private track: HTMLElement
  private scrollEl: HTMLElement
  private handler: RackSelectHandler | null = null
  private locked = false
  private maxSum = 10

  constructor(trackId: string, scrollId: string) {
    this.track = document.getElementById(trackId)!
    this.scrollEl = document.getElementById(scrollId)!
    this.track.addEventListener('click', (e) => this.onClick(e))
  }

  onSelect(handler: RackSelectHandler): void {
    this.handler = handler
  }

  setLocked(locked: boolean): void {
    this.locked = locked
    this.track.classList.toggle('rack-track--locked', locked)
  }

  rebuild(maxSum: number, cubeSizePx: number): void {
    this.maxSum = maxSum
    this.track.innerHTML = ''
    this.track.style.setProperty('--cube-size', `${cubeSizePx}px`)
    const gap = Math.max(6, cubeSizePx * 0.45)

    for (let v = 1; v <= maxSum; v++) {
      const rod = createRodElement({ value: v, cubeSizePx, interactive: true })
      rod.style.marginRight = `${gap}px`
      this.track.appendChild(rod)
    }
  }

  pulseRod(value: number): void {
    const btn = this.track.querySelector(`[data-value="${value}"]`)
    btn?.classList.add('rack-rod--pulse')
    window.setTimeout(() => btn?.classList.remove('rack-rod--pulse'), 1200)
  }

  getRackPanelLeft(): number {
    return this.scrollEl.getBoundingClientRect().right
  }

  getRodScreenCenter(value: number): { x: number; y: number } | null {
    const btn = this.track.querySelector(`[data-value="${value}"]`) as HTMLElement | null
    if (!btn) return null
    const r = btn.getBoundingClientRect()
    return { x: r.right, y: r.top + r.height / 2 }
  }

  private onClick(e: Event): void {
    if (this.locked) return
    const target = (e.target as HTMLElement).closest('[data-value]') as HTMLElement | null
    if (!target) return
    const value = parseInt(target.dataset.value ?? '0', 10)
    if (value >= 1 && value <= this.maxSum && this.handler) {
      this.handler(value)
    }
  }
}
