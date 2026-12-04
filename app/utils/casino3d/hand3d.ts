import type * as THREE from 'three'

export type HandPose = 'idle' | 'point' | 'push' | 'grab' | 'scratch'

export interface Hand3DController {
  group: THREE.Group
  setPose: (pose: HandPose) => void
  setScratchPointer: (nx: number, ny: number, pressing: boolean) => void
  update: (dt: number, isMoving: boolean, isSprinting: boolean) => void
}

/**
 * Main 3D première personne (en bas à droite de la caméra).
 * En mode grattage, la main s'incline proprement par la droite pour tenir la pièce d'or
 * sur la surface du ticket SANS masquer la zone grattée.
 */
export function createFirstPersonHand(THREEMod: typeof THREE): Hand3DController {
  const root = new THREEMod.Group()

  const skinMat = new THREEMod.MeshStandardMaterial({
    color: '#e6b18b',
    roughness: 0.52,
    metalness: 0.04,
  })
  const sleeveMat = new THREEMod.MeshStandardMaterial({
    color: '#161822',
    roughness: 0.72,
  })
  const cuffMat = new THREEMod.MeshStandardMaterial({
    color: '#f5f3ee',
    roughness: 0.45,
  })
  const goldMat = new THREEMod.MeshStandardMaterial({
    color: '#f4c85e',
    roughness: 0.2,
    metalness: 0.92,
  })

  // Avant-bras & manchette
  const sleeve = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.05, 0.062, 0.34, 16), sleeveMat)
  sleeve.rotation.x = Math.PI / 2.2
  sleeve.position.set(0.02, -0.05, 0.24)
  root.add(sleeve)

  const cuff = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.048, 0.051, 0.048, 16), cuffMat)
  cuff.rotation.x = Math.PI / 2.2
  cuff.position.set(0.01, -0.02, 0.09)
  root.add(cuff)

  const cufflink = new THREEMod.Mesh(new THREEMod.SphereGeometry(0.011, 12, 12), goldMat)
  cufflink.position.set(0.056, -0.015, 0.09)
  root.add(cufflink)

  // Paume affinée
  const palm = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.078, 0.032, 0.105), skinMat)
  palm.position.set(0, 0, -0.01)
  root.add(palm)

  // Pouce
  const thumb = new THREEMod.Mesh(new THREEMod.CapsuleGeometry(0.012, 0.046, 6, 10), skinMat)
  thumb.rotation.set(Math.PI / 2.3, 0, 0.58)
  thumb.position.set(-0.048, 0.002, -0.038)
  root.add(thumb)

  // Index articulé
  const indexFinger = new THREEMod.Group()
  indexFinger.position.set(-0.026, 0.002, -0.058)
  const indexMesh = new THREEMod.Mesh(new THREEMod.CapsuleGeometry(0.0105, 0.056, 6, 10), skinMat)
  indexMesh.rotation.x = Math.PI / 2
  indexMesh.position.set(0, 0, -0.03)
  indexFinger.add(indexMesh)
  root.add(indexFinger)

  const otherFingers = new THREEMod.Group()
  for (const f of [
    { x: -0.004, len: 0.06 },
    { x: 0.016, len: 0.054 },
    { x: 0.034, len: 0.044 },
  ]) {
    const m = new THREEMod.Mesh(new THREEMod.CapsuleGeometry(0.01, f.len, 6, 10), skinMat)
    m.rotation.x = Math.PI / 2
    m.position.set(f.x, 0, -0.058 - f.len / 2)
    otherFingers.add(m)
  }
  root.add(otherFingers)

  // Pièce d'or tenue sur la tranche entre pouce et index (visible uniquement en mode grattage)
  const scratchCoin = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.024, 0.024, 0.006, 24), goldMat)
  scratchCoin.rotation.set(Math.PI / 2.1, 0, 0.45)
  scratchCoin.position.set(-0.046, 0.008, -0.105)
  scratchCoin.visible = false
  root.add(scratchCoin)

  const basePos = new THREEMod.Vector3(0.32, -0.27, -0.52)
  const targetPos = basePos.clone()
  const baseRot = new THREEMod.Euler(0.14, -0.22, -0.12)
  const targetRot = baseRot.clone()

  root.position.copy(basePos)
  root.rotation.copy(baseRot)

  let currentPose: HandPose = 'idle'
  let bobTimer = 0
  let scratchNx = 0
  let scratchNy = 0
  let isScratchPressing = false

  function setPose(pose: HandPose) {
    currentPose = pose
    scratchCoin.visible = pose === 'scratch'
  }

  function setScratchPointer(nx: number, ny: number, pressing: boolean) {
    scratchNx = nx
    scratchNy = ny
    isScratchPressing = pressing
  }

  function update(dt: number, isMoving: boolean, isSprinting: boolean) {
    bobTimer += dt * (isMoving ? (isSprinting ? 12 : 8.5) : 1.8)

    if (currentPose === 'scratch') {
      // Décalage propre vers la droite/bas pour que la pièce touche le curseur sans cacher le ticket
      const worldX = scratchNx * 0.36 + 0.095
      const worldY = scratchNy * 0.22 - 0.045
      targetPos.set(worldX, worldY, isScratchPressing ? -0.61 : -0.56)
      targetRot.set(
        isScratchPressing ? -0.18 : -0.04,
        -0.42,
        -0.38,
      )
      otherFingers.rotation.x = -0.85
      indexFinger.rotation.x = -0.18
    }
    else if (currentPose === 'push') {
      targetPos.set(0.16, -0.16, -0.68)
      targetRot.set(0.82, -0.1, 0)
      otherFingers.rotation.x = 0.05
      indexFinger.rotation.x = 0.05
    }
    else if (currentPose === 'grab') {
      targetPos.set(0.2, -0.19, -0.64)
      targetRot.set(0.2, -0.18, -0.15)
      otherFingers.rotation.x = -0.55
      indexFinger.rotation.x = -0.35
    }
    else if (currentPose === 'point') {
      targetPos.set(0.26, -0.22, -0.58)
      targetRot.set(0.08, -0.14, -0.06)
      otherFingers.rotation.x = -0.85
      indexFinger.rotation.x = 0.04
    }
    else {
      const bobX = isMoving ? Math.cos(bobTimer) * 0.016 : Math.sin(bobTimer) * 0.004
      const bobY = isMoving ? Math.abs(Math.sin(bobTimer)) * 0.018 : Math.cos(bobTimer) * 0.006
      targetPos.set(basePos.x + bobX, basePos.y - bobY, basePos.z)
      targetRot.copy(baseRot)
      otherFingers.rotation.x = -0.22
      indexFinger.rotation.x = -0.12
    }

    const smooth = Math.min(1, dt * 18)
    root.position.lerp(targetPos, smooth)
    root.rotation.x += (targetRot.x - root.rotation.x) * smooth
    root.rotation.y += (targetRot.y - root.rotation.y) * smooth
    root.rotation.z += (targetRot.z - root.rotation.z) * smooth
  }

  return {
    group: root,
    setPose,
    setScratchPointer,
    update,
  }
}
