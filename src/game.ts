import * as THREE from 'three'
import {
  type FallSpeed,
  type GameMode,
  type Profile,
  driftSpeedPxPerSec,
  flySpeedPxPerSec,
} from './profiles'
import {
  type Problem,
  generateProblem,
  problemLabel,
  targetValue,
} from './problems'
import {
  rodColor,
  needsDarkText,
  rodBorderRadius,
  createRoundedRodShape,
  BORDER_DARK,
} from './rods'
import { SolutionRack } from './rack'
import * as audio from './audio'
import {
  createExplosion,
  disposeBurst,
  updateParticles,
  type ParticleBurst,
} from './effects'

type GamePhase = 'playing' | 'flying' | 'celebrating'

interface FlyingRod {
  value: number
  x: number
  y: number
  mesh: THREE.Group
}

export interface GameCallbacks {
  onStreakChange: (streak: number, best: number) => void
}

export class GameController {
  private canvas: HTMLCanvasElement
  private labelEl: HTMLElement
  private rack: SolutionRack
  private callbacks: GameCallbacks

  private renderer!: THREE.WebGLRenderer
  private scene!: THREE.Scene
  private camera!: THREE.OrthographicCamera

  private profile!: Profile
  private mode: GameMode = 'addition'
  private speed: FallSpeed = 'slow'
  private cubeSize = 16
  private paddingBottom = 28

  private problem!: Problem
  private addendsGroup!: THREE.Group
  private addendX = 0
  private phase: GamePhase = 'playing'
  private flying: FlyingRod | null = null
  private particles: ParticleBurst[] = []
  private streak = 0
  private wrongCount = 0
  private rackLocked = false
  private celebrateTimer = 0

  private boundResize = () => this.resize()
  private lastTime = 0
  private running = false

  constructor(
    canvasId: string,
    labelId: string,
    rack: SolutionRack,
    callbacks: GameCallbacks,
  ) {
    this.canvas = document.getElementById(canvasId) as HTMLCanvasElement
    this.labelEl = document.getElementById(labelId)!
    this.rack = rack
    this.callbacks = callbacks

    this.rack.onSelect((v) => this.onRackSelect(v))
    this.initThree()
    window.addEventListener('resize', this.boundResize)
  }

  start(profile: Profile, mode: GameMode, speed: FallSpeed): void {
    this.profile = profile
    this.mode = mode
    this.speed = speed
    this.streak = 0
    this.wrongCount = 0
    this.resize()
    this.newRound()
    if (!this.running) {
      this.running = true
      this.lastTime = performance.now()
      this.renderer.setAnimationLoop((t) => this.loop(t))
    }
  }

  updateSettings(profile: Profile, mode: GameMode, speed: FallSpeed): void {
    const profileChanged = profile.id !== this.profile?.id
    this.profile = profile
    this.mode = mode
    this.speed = speed
    this.resize()
    if (profileChanged || this.phase === 'playing') {
      this.newRound()
    }
  }

  getStreak(): number {
    return this.streak
  }

  dispose(): void {
    this.running = false
    this.renderer.setAnimationLoop(null)
    window.removeEventListener('resize', this.boundResize)
    this.renderer.dispose()
  }

  private initThree(): void {
    this.scene = new THREE.Scene()
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.camera = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10)
    this.scene.background = null
  }

  private resize(): void {
    const parent = this.canvas.parentElement!
    const w = parent.clientWidth
    const h = parent.clientHeight
    this.canvas.width = w * this.renderer.getPixelRatio()
    this.canvas.height = h * this.renderer.getPixelRatio()
    this.canvas.style.width = `${w}px`
    this.canvas.style.height = `${h}px`

    this.camera.left = 0
    this.camera.right = w
    this.camera.top = h
    this.camera.bottom = 0
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)

    const maxSum = this.profile?.maxSum ?? 10
    const rackScroll = document.getElementById('rack-scroll')
    const rackH = rackScroll?.clientHeight ?? h
    const layoutH = Math.min(h, rackH)
    this.cubeSize = Math.floor((layoutH - this.paddingBottom - 8) / maxSum)
    this.cubeSize = Math.max(10, Math.min(this.cubeSize, 28))

    if (this.profile) {
      this.rack.rebuild(this.profile.maxSum, this.cubeSize)
    }
    this.rebuildAddendsMesh()
  }

  private newRound(): void {
    this.clearFlying()
    this.clearParticles()
    this.phase = 'playing'
    this.rackLocked = false
    this.rack.setLocked(false)
    this.wrongCount = 0

    this.problem = generateProblem(this.mode, this.profile.maxSum)
    this.labelEl.textContent = problemLabel(this.problem)
    this.spawnAddends()
  }

  private spawnAddends(): void {
    if (this.addendsGroup) {
      this.scene.remove(this.addendsGroup)
      this.disposeGroup(this.addendsGroup)
    }
    this.addendsGroup = this.buildProblemGroup(this.problem)
    this.scene.add(this.addendsGroup)
    this.addendX = this.camera.right + this.cubeSize * 2
    this.addendsGroup.position.x = this.addendX
    this.positionAddendsY()
  }

  private positionAddendsY(): void {
    this.addendsGroup.position.y = this.paddingBottom
  }

  private getStackHeight(problem: Problem): number {
    return problem.kind === 'addition'
      ? problem.a + problem.b
      : problem.a
  }

  private buildProblemGroup(problem: Problem): THREE.Group {
    const g = new THREE.Group()
    const cs = this.cubeSize

    if (problem.kind === 'addition') {
      const bottom = this.buildRodMesh(problem.a, problem.a, 0, cs, false, String(problem.a))
      const top = this.buildRodMesh(problem.b, problem.b, problem.a * cs, cs, false, String(problem.b))
      g.add(bottom, top)
    } else {
      // Subtraction: one-colour minuend with cube lines; gap at bottom; no subtrahend block.
      const full = this.buildRodMesh(problem.a, problem.a, 0, cs, false)
      this.addCenteredLabel(
        full,
        String(problem.a),
        cs,
        cs,
        needsDarkText(problem.a),
        true,
        (problem.a - 0.5) * cs,
      )
      g.add(full)
      g.add(this.buildGapMesh(problem.diff, cs))
    }

    return g
  }

  private buildGapMesh(diff: number, cs: number): THREE.Group {
    const g = new THREE.Group()
    if (diff <= 0) return g
    // Gap is the answer — show dashed rod only, no numeral.
    const mesh = this.buildRodMesh(diff, diff, 0, cs, true, undefined, false)
    g.add(mesh)
    return g
  }

  private buildRodMesh(
    displayValue: number,
    colorValue: number,
    yOffset: number,
    cs: number,
    dashed = false,
    labelText?: string,
    showSegments = true,
  ): THREE.Group {
    const g = new THREE.Group()
    g.position.y = yOffset
    const h = displayValue * cs
    const radius = rodBorderRadius(cs)

    const shape = createRoundedRodShape(cs, h, radius)
    const geom = new THREE.ShapeGeometry(shape)
    const mat = new THREE.MeshBasicMaterial({
      color: rodColor(colorValue),
      transparent: dashed,
      opacity: dashed ? 0.35 : 1,
    })
    const plane = new THREE.Mesh(geom, mat)
    g.add(plane)

    if (displayValue === 1 && !dashed) {
      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(geom),
        new THREE.LineBasicMaterial({ color: BORDER_DARK }),
      )
      g.add(edge)
    }

    if (showSegments) {
      for (let i = 1; i < displayValue; i++) {
        const line = new THREE.Mesh(
          new THREE.PlaneGeometry(cs, 1),
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.85,
            depthTest: false,
          }),
        )
        line.position.set(cs / 2, i * cs, 0.02)
        g.add(line)
      }
    }

    if (labelText !== undefined) {
      this.addCenteredLabel(g, labelText, cs, h, needsDarkText(colorValue), true)
    }

    return g
  }

  private addCenteredLabel(
    group: THREE.Group,
    text: string,
    cs: number,
    segmentHeight: number,
    darkText: boolean,
    /** Match DOM rack label size (addends / flying rod). */
    matchRackLabel = false,
    /** Y position of label centre (defaults to segment vertical centre). */
    centerY?: number,
  ): void {
    // Rack uses clamp(0.55rem, cube-size * 0.55, 1.1rem) — mirror the proportional size.
    const fontSize = matchRackLabel
      ? Math.max(13, Math.floor(cs * 0.85))
      : Math.max(11, Math.floor(cs * 0.52))
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const canvas = document.createElement('canvas')
    const size = Math.ceil(cs * 2 * dpr)
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    ctx.scale(dpr, dpr)
    const logical = cs * 2
    ctx.clearRect(0, 0, logical, logical)
    ctx.fillStyle = darkText ? '#2c1810' : '#ffffff'
    if (!darkText) {
      ctx.shadowColor = 'rgba(0,0,0,0.45)'
      ctx.shadowBlur = 3
    }
    ctx.font = `800 ${fontSize}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, logical / 2, logical / 2)

    const tex = new THREE.CanvasTexture(canvas)
    tex.needsUpdate = true
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
    )
    const spriteScale = matchRackLabel ? cs * 1.05 : cs * 0.85
    sprite.scale.set(spriteScale, spriteScale, 1)
    const y = centerY ?? segmentHeight / 2
    sprite.position.set(cs / 2, y, 0.5)
    group.add(sprite)
  }

  private buildFlyingMesh(value: number): THREE.Group {
    const cs = this.cubeSize
    const g = this.buildRodMesh(value, value, 0, cs, false, String(value))
    return g
  }

  private onRackSelect(value: number): void {
    if (this.phase !== 'playing' || this.rackLocked) return
    audio.unlockAudio()
    audio.playWhoosh()

    this.phase = 'flying'
    this.rackLocked = true
    this.rack.setLocked(true)

    const center = this.rack.getRodScreenCenter(value)
    const canvasRect = this.canvas.getBoundingClientRect()
    const startX = center ? center.x - canvasRect.left : 8
    const baselineY = this.paddingBottom

    const mesh = this.buildFlyingMesh(value)
    this.scene.add(mesh)
    mesh.position.x = startX
    mesh.position.y = baselineY

    this.flying = { value, x: startX, y: baselineY, mesh }
  }

  private loop(now: number): void {
    if (!this.running) return
    const dt = Math.min((now - this.lastTime) / 1000, 0.05)
    this.lastTime = now
    this.tick(dt)
    this.renderer.render(this.scene, this.camera)
  }

  private tick(dt: number): void {
    if (this.phase === 'celebrating') {
      this.celebrateTimer -= dt
      if (this.celebrateTimer <= 0) {
        this.newRound()
      }
    }

    if (this.phase === 'playing' || this.phase === 'flying') {
      const drift = driftSpeedPxPerSec(this.speed) * dt
      this.addendX -= drift
      this.addendsGroup.position.x = this.addendX

      if (this.addendX < -this.getStackHeight(this.problem) * this.cubeSize - 40) {
        this.respawnAddends()
      }
    }

    if (this.phase === 'flying' && this.flying) {
      const fly = flySpeedPxPerSec(this.speed) * dt
      this.flying.x += fly
      this.flying.mesh.position.x = this.flying.x
      this.checkCollision()
    }

    this.particles = this.particles.filter((p) => {
      const alive = updateParticles(p, dt)
      if (!alive) disposeBurst(this.scene, p)
      return alive
    })
  }

  private respawnAddends(): void {
    this.addendX = this.camera.right + this.cubeSize * 2
    this.addendsGroup.position.x = this.addendX
  }

  private checkCollision(): void {
    if (!this.flying) return

    const target = targetValue(this.problem)
    const addendLeft = this.addendX
    const addendRight = this.addendX + this.cubeSize
    const flyLeft = this.flying.x
    const flyRight = this.flying.x + this.cubeSize

    const overlapX = flyRight >= addendLeft && flyLeft <= addendRight
    if (!overlapX) return

    const correct = this.flying.value === target
    if (correct) {
      this.resolveCorrect()
    } else {
      this.resolveWrong()
    }
  }

  private resolveCorrect(): void {
    audio.playExplosion(true)
    audio.playSuccessChime()

    const x = this.addendX + this.cubeSize / 2
    const yBase = this.paddingBottom
    const segments =
      this.problem.kind === 'addition'
        ? [
            { value: this.problem.a, count: this.problem.a },
            { value: this.problem.b, count: this.problem.b },
          ]
        : [
            { value: this.problem.a, count: this.problem.a },
          ]

    this.particles.push(
      createExplosion(this.scene, x, yBase + (this.getStackHeight(this.problem) * this.cubeSize) / 2, this.cubeSize, segments),
    )

    this.scene.remove(this.addendsGroup)
    this.disposeGroup(this.addendsGroup)
    this.clearFlying()

    this.streak++
    this.callbacks.onStreakChange(this.streak, this.streak)

    this.phase = 'celebrating'
    this.celebrateTimer = 0.6
    this.rackLocked = false
    this.rack.setLocked(false)
  }

  private resolveWrong(): void {
    audio.playExplosion(false)
    const fly = this.flying!
    const x = fly.x + this.cubeSize / 2
    const y = fly.y + (fly.value * this.cubeSize) / 2

    this.particles.push(
      createExplosion(this.scene, x, y, this.cubeSize, [{ value: fly.value, count: fly.value }]),
    )
    this.clearFlying()

    this.wrongCount++
    if (this.wrongCount >= 2) {
      this.rack.pulseRod(targetValue(this.problem))
    }

    this.phase = 'playing'
    this.rackLocked = false
    this.rack.setLocked(false)
  }

  private clearFlying(): void {
    if (this.flying) {
      this.scene.remove(this.flying.mesh)
      this.disposeGroup(this.flying.mesh)
      this.flying = null
    }
  }

  private clearParticles(): void {
    for (const p of this.particles) disposeBurst(this.scene, p)
    this.particles = []
  }

  private disposeGroup(g: THREE.Group): void {
    g.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose()
        const m = obj.material
        if (Array.isArray(m)) m.forEach((x) => x.dispose())
        else m.dispose()
      }
      if (obj instanceof THREE.Sprite) {
        const m = obj.material as THREE.SpriteMaterial
        m.map?.dispose()
        m.dispose()
      }
    })
  }

  private rebuildAddendsMesh(): void {
    if (this.problem && this.addendsGroup) {
      this.scene.remove(this.addendsGroup)
      this.disposeGroup(this.addendsGroup)
      this.addendsGroup = this.buildProblemGroup(this.problem)
      this.scene.add(this.addendsGroup)
      this.addendsGroup.position.x = this.addendX
      this.positionAddendsY()
    }
  }

  /** Expose scene/camera for WebXR integration. */
  getScene(): THREE.Scene {
    return this.scene
  }

  getCamera(): THREE.OrthographicCamera {
    return this.camera
  }

  getRenderer(): THREE.WebGLRenderer {
    return this.renderer
  }

  getCubeSize(): number {
    return this.cubeSize
  }

  /** External select (VR raycast). */
  selectRod(value: number): void {
    this.onRackSelect(value)
  }
}
