import * as THREE from 'three'
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js'
import type { GameController } from './game'
import { rodColor } from './rods'
import { getProfile, type ProfileId } from './profiles'

/**
 * WebXR for Quest Browser: VR entry button + controller select on 3D rod pickets.
 */
export function initWebXR(game: GameController, vrButtonEl: HTMLElement): void {
  const renderer = game.getRenderer()
  renderer.xr.enabled = true

  if (!('xr' in navigator)) {
    vrButtonEl.setAttribute('title', 'WebXR not available')
    vrButtonEl.setAttribute('disabled', 'true')
    return
  }

  const vrBtn = VRButton.createButton(renderer)
  vrBtn.classList.add('icon-btn', 'vr-btn')
  vrBtn.id = 'vr-btn'
  vrButtonEl.replaceWith(vrBtn)

  const scene = game.getScene()
  const controller0 = renderer.xr.getController(0)
  const rayGeom = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -0.6),
  ])
  controller0.add(
    new THREE.Line(rayGeom, new THREE.LineBasicMaterial({ color: 0x1e8449 })),
  )
  scene.add(controller0)

  const vrRack = new THREE.Group()
  vrRack.name = 'vr-rack'
  vrRack.visible = false
  scene.add(vrRack)

  const raycaster = new THREE.Raycaster()
  const pickMeshes: THREE.Mesh[] = []

  const rebuildVrRack = (maxSum: number) => {
    while (vrRack.children.length) {
      const c = vrRack.children[0]
      vrRack.remove(c)
      if (c instanceof THREE.Mesh) {
        c.geometry.dispose()
        ;(c.material as THREE.Material).dispose()
      }
    }
    pickMeshes.length = 0
    const cs = 0.06
    for (let v = 1; v <= maxSum; v++) {
      const h = v * cs
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(cs * 0.9, h, cs * 0.5),
        new THREE.MeshStandardMaterial({ color: rodColor(v) }),
      )
      mesh.position.set((v - 1) * cs * 1.5, h / 2 + 0.3, -1.2)
      mesh.userData.rodValue = v
      vrRack.add(mesh)
      pickMeshes.push(mesh)
    }
  }

  renderer.xr.addEventListener('sessionstart', () => {
    vrRack.visible = true
    const profileSelect = document.getElementById('profile-select') as HTMLSelectElement
    const profile = getProfile((profileSelect?.value ?? 'keeley') as ProfileId)
    rebuildVrRack(profile.maxSum)

    const session = renderer.xr.getSession()
    session?.addEventListener('select', () => {
      controller0.updateMatrixWorld(true)
      raycaster.setFromXRController(controller0)
      const hits = raycaster.intersectObjects(pickMeshes, false)
      if (hits[0]?.object.userData.rodValue) {
        game.selectRod(hits[0].object.userData.rodValue as number)
      }
    })
  })

  renderer.xr.addEventListener('sessionend', () => {
    vrRack.visible = false
  })
}
