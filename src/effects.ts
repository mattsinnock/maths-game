import * as THREE from 'three'
import { rodColor } from './rods'

export interface ParticleBurst {
  points: THREE.Points
  velocities: THREE.Vector3[]
  life: number
  maxLife: number
}

export function createExplosion(
  scene: THREE.Scene,
  x: number,
  y: number,
  cubeSize: number,
  segmentValues: { value: number; count: number }[],
): ParticleBurst {
  const positions: number[] = []
  const colors: number[] = []
  const velocities: THREE.Vector3[] = []
  const colorTmp = new THREE.Color()

  for (const seg of segmentValues) {
    for (let i = 0; i < seg.count; i++) {
      const px = x + (Math.random() - 0.5) * cubeSize * 0.8
      const py = y + (Math.random() - 0.5) * cubeSize * 0.8
      positions.push(px, py, 0)
      colorTmp.set(rodColor(seg.value))
      colors.push(colorTmp.r, colorTmp.g, colorTmp.b)
      velocities.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.3) * 5,
          0,
        ),
      )
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))

  const material = new THREE.PointsMaterial({
    size: cubeSize * 0.85,
    vertexColors: true,
    sizeAttenuation: false,
    transparent: true,
    opacity: 1,
  })

  const points = new THREE.Points(geometry, material)
  scene.add(points)

  return { points, velocities, life: 0, maxLife: 0.55 }
}

export function updateParticles(burst: ParticleBurst, dt: number): boolean {
  burst.life += dt
  const pos = burst.points.geometry.getAttribute('position') as THREE.BufferAttribute
  const arr = pos.array as Float32Array

  for (let i = 0; i < burst.velocities.length; i++) {
    const v = burst.velocities[i]
    v.y -= 9 * dt
    arr[i * 3] += v.x * cubeScale(dt)
    arr[i * 3 + 1] += v.y * cubeScale(dt)
  }
  pos.needsUpdate = true

  const t = burst.life / burst.maxLife
  ;(burst.points.material as THREE.PointsMaterial).opacity = 1 - t
  return burst.life < burst.maxLife
}

function cubeScale(dt: number): number {
  return dt * 60
}

export function disposeBurst(scene: THREE.Scene, burst: ParticleBurst): void {
  scene.remove(burst.points)
  burst.points.geometry.dispose()
  ;(burst.points.material as THREE.PointsMaterial).dispose()
}
