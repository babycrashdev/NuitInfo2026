import type * as THREE from 'three'

export type HandPose = 'idle' | 'point' | 'push' | 'grab' | 'scratch'

export interface Hand3DController {
  group: THREE.Group
  setPose: (pose: HandPose) => void
  setScratchPointer: (nx: number, ny: number, pressing: boolean) => void
  update: (dt: number, isMoving: boolean, isSprinting: boolean) => void
}

/**
 * Bras + Main 3D première personne réaliste (avant-bras, manche de costume,
 * manchette blanche, montre dorée, coude et haut du bras qui restent ancrés hors champ).
 */
export function createFirstPersonHand(THREEMod: typeof THREE): Hand3DController {
  const root = new THREEMod.Group()

  const skinMat = new THREEMod.MeshStandardMaterial({
    color: '#e5af88',
    roughness: 0.5,
    metalness: 0.04,
  })
  const sleeveMat = new THREEMod.MeshStandardMaterial({
    color: '#181a24',
    roughness: 0.72,
  })
  const cuffMat = new THREEMod.MeshStandardMaterial({
    color: '#f7f5f0',
    roughness: 0.42,
  })
  const leatherWatchMat = new THREEMod.MeshStandardMaterial({
    color: '#3a1c12',
    roughness: 0.58,
  })
  const goldMat = new THREEMod.MeshStandardMaterial({
    color: '#f4c85e',
    roughness: 0.18,
    metalness: 0.92,
  })

  // ==================== BRAS COMPLET (POIGNET -> AVANT-BRAS -> COUDE -> BRAS) ====================
  const wrist = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.038, 0.042, 0.065, 16), skinMat)
  wrist.rotation.x = Math.PI / 2.08
  wrist.position.set(0.004, -0.008, 0.055)
  root.add(wrist)

  // Montre bracelet cuir + cadran or au poignet
  const watchBand = new THREEMod.Mesh(new THREEMod.TorusGeometry(0.041, 0.007, 8, 20), leatherWatchMat)
  watchBand.position.set(0.005, -0.009, 0.062)
  const watchFace = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.018, 0.018, 0.008, 18), goldMat)
  watchFace.position.set(0.005, 0.032, 0.062)
  root.add(watchBand, watchFace)

  // Manchette de chemise blanche + bouton de manchette or
  const cuff = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.047, 0.05, 0.058, 18), cuffMat)
  cuff.rotation.x = Math.PI / 2.12
  cuff.position.set(0.01, -0.018, 0.105)
  root.add(cuff)

  const cufflink = new THREEMod.Mesh(new THREEMod.SphereGeometry(0.01, 12, 12), goldMat)
  cufflink.position.set(0.056, -0.014, 0.105)
  root.add(cufflink)

  // Avant-bras complet en costume sombre (long pour ne jamais flotter dans le cadre)
  const forearm = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.052, 0.066, 0.56, 18), sleeveMat)
  forearm.rotation.set(Math.PI / 2.22, 0, -0.1)
  forearm.position.set(0.042, -0.072, 0.39)
  root.add(forearm)

  // Articulation coude + haut du bras qui part vers l'épaule droite (hors champ)
  const elbow = new THREEMod.Mesh(new THREEMod.SphereGeometry(0.068, 16, 16), sleeveMat)
  elbow.position.set(0.072, -0.12, 0.65)
  root.add(elbow)

  const upperArm = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.068, 0.076, 0.55, 16), sleeveMat)
  upperArm.rotation.set(0.55, 0, -0.42)
  upperArm.position.set(0.19, -0.22, 0.85)
  root.add(upperArm)

  // ==================== MAIN & DOIGTS ====================
  const palm = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.078, 0.032, 0.102), skinMat)
  palm.position.set(0, 0, -0.012)
  root.add(palm)

  const thumb = new THREEMod.Mesh(new THREEMod.CapsuleGeometry(0.012, 0.046, 6, 10), skinMat)
  thumb.rotation.set(Math.PI / 2.3, 0, 0.58)
  thumb.position.set(-0.048, 0.002, -0.038)
  root.add(thumb)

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

  // Pièce d'or tenue sur la tranche entre pouce et index (en mode grattage)
  const scratchCoin = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.024, 0.024, 0.006, 24), goldMat)
  scratchCoin.rotation.set(Math.PI / 2.1, 0, 0.45)
  scratchCoin.position.set(-0.046, 0.008, -0.105)
  scratchCoin.visible = false
  root.add(scratchCoin)

  const basePos = new THREEMod.Vector3(0.32, -0.26, -0.52)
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
    bobTimer += dt * (isMoving ? (isSprinting ? 13 : 9.2) : 1.9)

    if (currentPose === 'scratch') {
      // Le bras entier pivote naturellement depuis l'épaule droite pour suivre la pièce sans lag
      const worldX = scratchNx * 0.36 + 0.092
      const worldY = scratchNy * 0.22 - 0.042
      targetPos.set(worldX, worldY, isScratchPressing ? -0.61 : -0.56)
      targetRot.set(
        (isScratchPressing ? -0.16 : -0.04) + scratchNy * 0.14,
        -0.38 - scratchNx * 0.28,
        -0.34 - scratchNx * 0.12,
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

    // Réactivité ultra-fluide (quasi-instantanée en mode grattage)
    const speed = currentPose === 'scratch' ? 34 : 24
    const smooth = Math.min(1, dt * speed)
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
