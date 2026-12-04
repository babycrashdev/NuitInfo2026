import type * as THREE from 'three'
import type { ScratchTicketConfig } from '~/utils/scratchTickets'
import { TOP_SHELF_TICKETS } from '~/utils/scratchTickets'
import {
  createCarpetTexture,
  createFeltTableTexture,
  createMarbleTexture,
  createRouletteWheelTexture,
  createSignTexture,
  createTabacFloorTexture,
  createWoodPanelTexture,
  ROULETTE_REDS,
} from './textures'

export interface BoxCollider {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  active?: () => boolean
}

export interface VitrineTicket3D {
  ticket: ScratchTicketConfig
  mesh: THREE.Mesh
  baseX: number
  baseY: number
  baseZ: number
}

export interface Casino3DWorld {
  colliders: BoxCollider[]
  isInsideWalkableArea: (x: number, z: number) => boolean
  leftDoorPivot: THREE.Group
  rightDoorPivot: THREE.Group
  vitrineTickets: VitrineTicket3D[]
  bjCardsGroup: THREE.Group
  pokerCardsGroup: THREE.Group
  pokerPotGroup: THREE.Group
  pokerPlayerChipsGroup: THREE.Group
  pokerSlidingChipsGroup: THREE.Group
  rouletteWheelMesh: THREE.Mesh
  rouletteBallPivot: THREE.Group
  rouletteBallMesh: THREE.Mesh
  updateRouletteTv: (history: number[], lastWinText?: string) => void
  slotReels: [THREE.Mesh, THREE.Mesh, THREE.Mesh]
  slotLeverPivot: THREE.Group
  slotLeverHitMesh: THREE.Mesh
  slotJackpotLight: THREE.MeshStandardMaterial
}

export const SLOT_GLYPHS = ['777', '💎', '🔔', '🍀', '🍒', '🍋']

function buildDetailedPerson(
  THREEMod: typeof THREE,
  options: {
    suitColor: string
    vestColor: string
    tieColor: string
    sunglasses?: boolean
    visor?: boolean
    glasses?: boolean
    apronColor?: string
    hairColor?: string
  },
): THREE.Group {
  const g = new THREEMod.Group()
  const suitMat = new THREEMod.MeshStandardMaterial({ color: options.suitColor, roughness: 0.62 })
  const vestMat = new THREEMod.MeshStandardMaterial({ color: options.vestColor, roughness: 0.55 })
  const skinMat = new THREEMod.MeshStandardMaterial({ color: '#dfa882', roughness: 0.52 })
  const shirtMat = new THREEMod.MeshStandardMaterial({ color: '#f5f4f0', roughness: 0.45 })
  const tieMat = new THREEMod.MeshStandardMaterial({ color: options.tieColor, roughness: 0.48 })
  const goldMat = new THREEMod.MeshStandardMaterial({ color: '#e6b856', roughness: 0.25, metalness: 0.88 })

  const legGeo = new THREEMod.CylinderGeometry(0.11, 0.095, 0.86, 14)
  for (const lx of [-0.14, 0.14]) {
    const leg = new THREEMod.Mesh(legGeo, suitMat)
    leg.position.set(lx, 0.43, 0)
    g.add(leg)
  }

  const torso = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.58, 0.7, 0.3), suitMat)
  torso.position.set(0, 1.18, 0)
  torso.castShadow = true
  g.add(torso)

  const vest = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.36, 0.58, 0.31), vestMat)
  vest.position.set(0, 1.14, 0.01)
  g.add(vest)

  if (options.apronColor) {
    const apron = new THREEMod.Mesh(
      new THREEMod.BoxGeometry(0.46, 0.68, 0.32),
      new THREEMod.MeshStandardMaterial({ color: options.apronColor, roughness: 0.72 }),
    )
    apron.position.set(0, 0.86, 0.015)
    g.add(apron)
  }

  const shirt = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.18, 0.3, 0.315), shirtMat)
  shirt.position.set(0, 1.34, 0.014)
  g.add(shirt)

  const tie = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.065, 0.24, 0.32), tieMat)
  tie.position.set(0, 1.3, 0.018)
  g.add(tie)

  const armGeo = new THREEMod.CapsuleGeometry(0.085, 0.44, 6, 10)
  const armL = new THREEMod.Mesh(armGeo, suitMat)
  armL.position.set(-0.34, 1.14, 0.05)
  armL.rotation.z = 0.16
  const armR = new THREEMod.Mesh(armGeo, suitMat)
  armR.position.set(0.34, 1.14, 0.05)
  armR.rotation.z = -0.16
  g.add(armL, armR)

  const neck = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.075, 0.085, 0.16, 12), skinMat)
  neck.position.set(0, 1.56, 0)
  g.add(neck)

  const head = new THREEMod.Mesh(new THREEMod.SphereGeometry(0.19, 22, 22), skinMat)
  head.position.set(0, 1.74, 0)
  g.add(head)

  const hair = new THREEMod.Mesh(
    new THREEMod.SphereGeometry(0.202, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREEMod.MeshStandardMaterial({ color: options.hairColor ?? (options.visor ? '#4d505d' : '#1f1b20'), roughness: 0.7 }),
  )
  hair.position.set(0, 1.76, 0)
  g.add(hair)

  if (options.sunglasses) {
    const shades = new THREEMod.Mesh(
      new THREEMod.BoxGeometry(0.27, 0.07, 0.06),
      new THREEMod.MeshStandardMaterial({ color: '#090a0f', metalness: 0.85, roughness: 0.15 }),
    )
    shades.position.set(0, 1.76, 0.17)
    g.add(shades)
  }

  if (options.glasses) {
    const rimMat = new THREEMod.MeshStandardMaterial({ color: '#c89b44', metalness: 0.8, roughness: 0.25 })
    for (const gx of [-0.065, 0.065]) {
      const rim = new THREEMod.Mesh(new THREEMod.TorusGeometry(0.042, 0.008, 8, 18), rimMat)
      rim.position.set(gx, 1.75, 0.185)
      g.add(rim)
    }
    const bridge = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.045, 0.01, 0.01), rimMat)
    bridge.position.set(0, 1.75, 0.185)
    g.add(bridge)
  }

  if (options.visor) {
    const visor = new THREEMod.Mesh(
      new THREEMod.CylinderGeometry(0.21, 0.24, 0.05, 18, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
      new THREEMod.MeshStandardMaterial({
        color: '#10b981',
        transparent: true,
        opacity: 0.84,
        roughness: 0.2,
      }),
    )
    visor.position.set(0, 1.83, 0.06)
    g.add(visor)
    const band = new THREEMod.Mesh(new THREEMod.TorusGeometry(0.2, 0.012, 8, 24), goldMat)
    band.rotation.x = Math.PI / 2
    band.position.set(0, 1.84, 0)
    g.add(band)
  }

  return g
}

function createChandelier(THREEMod: typeof THREE, goldMat: THREE.Material, color = '#f5be4f', scale = 1): THREE.Group {
  const g = new THREEMod.Group()
  const glowMat = new THREEMod.MeshStandardMaterial({
    color: '#fff6d6',
    emissive: color,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  })
  const rod = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.045, 0.045, 0.95, 12), goldMat)
  rod.position.y = 0.47
  g.add(rod)

  const ring1 = new THREEMod.Mesh(new THREEMod.TorusGeometry(1.55, 0.055, 14, 48), goldMat)
  ring1.rotation.x = Math.PI / 2
  g.add(ring1)

  const ring2 = new THREEMod.Mesh(new THREEMod.TorusGeometry(0.9, 0.04, 12, 36), goldMat)
  ring2.rotation.x = Math.PI / 2
  ring2.position.y = -0.32
  g.add(ring2)

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const bulb = new THREEMod.Mesh(new THREEMod.SphereGeometry(0.072, 10, 10), glowMat)
    bulb.position.set(Math.cos(a) * 1.55, 0.07, Math.sin(a) * 1.55)
    g.add(bulb)
  }
  g.scale.setScalar(scale)
  return g
}

/**
 * Suspension de table de casino réaliste (abat-jour vert émeraude & bordure laiton)
 */
function createTableLamp(THREEMod: typeof THREE, goldMat: THREE.Material, shadeColor = '#14532d'): THREE.Group {
  const g = new THREEMod.Group()
  const cord = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.018, 0.018, 2.35, 8), goldMat)
  cord.position.y = 1.18
  const shade = new THREEMod.Mesh(
    new THREEMod.ConeGeometry(0.54, 0.34, 24, 1, true),
    new THREEMod.MeshStandardMaterial({ color: shadeColor, roughness: 0.35, metalness: 0.15, side: THREEMod.DoubleSide }),
  )
  shade.position.y = 0
  const rim = new THREEMod.Mesh(new THREEMod.TorusGeometry(0.54, 0.02, 10, 28), goldMat)
  rim.rotation.x = Math.PI / 2
  rim.position.y = -0.17
  const bulb = new THREEMod.Mesh(
    new THREEMod.SphereGeometry(0.09, 12, 12),
    new THREEMod.MeshStandardMaterial({ color: '#fff8dc', emissive: '#ffcf70', emissiveIntensity: 2.0 }),
  )
  bulb.position.y = -0.08
  g.add(cord, shade, rim, bulb)
  return g
}

/**
 * Rouleau 3D de machine à sous à 6 faces exactes (prisme hexagonal)
 */
function createSixSidedSlotReel(THREEMod: typeof THREE, glyphs: string[]): THREE.Mesh {
  const radius = 0.27
  const width = 0.34
  const geo = new THREEMod.CylinderGeometry(radius, radius, width, 6, 1, false)
  geo.rotateZ(Math.PI / 2)

  const c = document.createElement('canvas')
  c.width = glyphs.length * 160
  c.height = 160
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#faf7f0'
  ctx.fillRect(0, 0, c.width, c.height)

  glyphs.forEach((glyph, i) => {
    const x = i * 160
    ctx.strokeStyle = '#d4cab5'
    ctx.lineWidth = 6
    ctx.strokeRect(x + 4, 4, 152, 152)

    ctx.save()
    ctx.translate(x + 80, 80)
    ctx.rotate(-Math.PI / 2)
    ctx.fillStyle = glyph === '777' ? '#b91c1c' : '#161820'
    ctx.font = glyph === '777' ? '900 62px system-ui, sans-serif' : '74px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(glyph, 0, 2)
    ctx.restore()
  })

  const tex = new THREEMod.CanvasTexture(c)
  tex.colorSpace = THREEMod.SRGBColorSpace
  const sideMat = new THREEMod.MeshStandardMaterial({ map: tex, roughness: 0.28 })
  const capMat = new THREEMod.MeshStandardMaterial({ color: '#d4a23e', metalness: 0.85, roughness: 0.25 })
  return new THREEMod.Mesh(geo, [sideMat, capMat, capMat])
}

function createCasinoStool(THREEMod: typeof THREE, goldMat: THREE.Material, velvetMat: THREE.Material): THREE.Group {
  const g = new THREEMod.Group()
  const base = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.24, 0.28, 0.05, 18), goldMat)
  base.position.y = 0.025
  const stem = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.04, 0.04, 0.64, 12), goldMat)
  stem.position.y = 0.34
  const footring = new THREEMod.Mesh(new THREEMod.TorusGeometry(0.19, 0.015, 8, 22), goldMat)
  footring.rotation.x = Math.PI / 2
  footring.position.y = 0.24
  const seat = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.22, 0.21, 0.1, 20), velvetMat)
  seat.position.y = 0.68
  g.add(base, stem, footring, seat)
  return g
}

export function buildCasino3DWorld(
  THREEMod: typeof THREE,
  scene: THREE.Scene,
  isDoorsOpen: () => boolean,
): Casino3DWorld {
  const WALL_H = 6.2
  const DOOR_HALF_W = 1.95
  const colliders: BoxCollider[] = []

  // ==================== PALETTE UNIFIÉE & MATÉRIAUX RÉALISTES ====================
  const marbleTex = createMarbleTexture(THREEMod)
  const carpetTex = createCarpetTexture(THREEMod)
  const hallWallTex = createWoodPanelTexture(THREEMod, '#381713', '#4e1822', 6)
  const tabacWallTex = createWoodPanelTexture(THREEMod, '#522c1b', '#7b3e2e', 5)
  const vipWallTex = createWoodPanelTexture(THREEMod, '#311410', '#44151e', 7)

  const goldMat = new THREEMod.MeshStandardMaterial({ color: '#d8a648', roughness: 0.24, metalness: 0.88 })
  const brassMat = new THREEMod.MeshStandardMaterial({ color: '#c4933f', roughness: 0.32, metalness: 0.82 })
  const darkRedMat = new THREEMod.MeshStandardMaterial({ color: '#58101c', roughness: 0.36, metalness: 0.2 })
  const velvetRedMat = new THREEMod.MeshStandardMaterial({ color: '#7a1324', roughness: 0.78 })
  const hallWallMat = new THREEMod.MeshStandardMaterial({ map: hallWallTex, roughness: 0.72 })
  const tabacWallMat = new THREEMod.MeshStandardMaterial({ map: tabacWallTex, roughness: 0.68 })
  const vipWallMat = new THREEMod.MeshStandardMaterial({ map: vipWallTex, roughness: 0.72 })
  const facadeMat = new THREEMod.MeshStandardMaterial({ color: '#7b433b', roughness: 0.72 })
  const marbleMat = new THREEMod.MeshStandardMaterial({ map: marbleTex, roughness: 0.32, metalness: 0.12 })
  const woodMat = new THREEMod.MeshStandardMaterial({ color: '#421b15', roughness: 0.42, metalness: 0.14 })
  const oakWoodMat = new THREEMod.MeshStandardMaterial({ color: '#6b3b22', roughness: 0.48, metalness: 0.1 })
  const leatherMat = new THREEMod.MeshStandardMaterial({ color: '#1d0d0f', roughness: 0.52 })
  const glassMat = new THREEMod.MeshPhysicalMaterial({
    color: '#fff4e6',
    transparent: true,
    opacity: 0.32,
    roughness: 0.18,
  })

  // ==================== ÉCLAIRAGE CHALEUREUX & COHÉRENT ====================
  scene.add(new THREEMod.AmbientLight('#ffe5c4', 0.56))

  // Extérieur
  const canopyLight = new THREEMod.PointLight('#ffd284', 32, 24, 1.35)
  canopyLight.position.set(0, 4.9, 15.0)
  scene.add(canopyLight)

  // Hall Central
  const hallLight = new THREEMod.PointLight('#ffd48a', 38, 26, 1.3)
  hallLight.position.set(0, 5.2, 1.2)
  hallLight.castShadow = true
  scene.add(hallLight)

  // Pièce Gauche — Kiosque Tabac-Presse Jeux (lumière chaude de boutique boisée)
  const tabacMainLight = new THREEMod.PointLight('#ffdfaa', 36, 22, 1.28)
  tabacMainLight.position.set(-14.8, 4.9, 0)
  const tabacCounterLight = new THREEMod.PointLight('#fff1cf', 24, 14, 1.35)
  tabacCounterLight.position.set(-17.8, 3.1, 0)
  scene.add(tabacMainLight, tabacCounterLight)

  // Pièce Droite — Grand Salon de Jeux Réaliste (ambiance chaude + pools lumineux par table)
  const vipAmbientCenter = new THREEMod.PointLight('#ffd185', 28, 26, 1.35)
  vipAmbientCenter.position.set(17.5, 5.4, 0)
  const bjSpot = new THREEMod.PointLight('#ffe4a8', 24, 12, 1.4)
  bjSpot.position.set(15.6, 3.4, -6.4)
  const rlSpot = new THREEMod.PointLight('#ffe09e', 26, 13, 1.4)
  rlSpot.position.set(15.6, 3.4, -0.4)
  const pkSpot = new THREEMod.PointLight('#ffe4a8', 24, 12, 1.4)
  pkSpot.position.set(15.6, 3.4, 5.8)
  const slotWarmLight = new THREEMod.PointLight('#ffcf78', 26, 14, 1.35)
  slotWarmLight.position.set(22.4, 3.6, 0)
  scene.add(vipAmbientCenter, bjSpot, rlSpot, pkSpot, slotWarmLight)

  // ==================== EXTÉRIEUR (z = 12..25) ====================
  const starPos: number[] = []
  for (let i = 0; i < 280; i++) {
    starPos.push((Math.random() - 0.5) * 95, 10 + Math.random() * 28, -20 + Math.random() * 65)
  }
  const starGeo = new THREEMod.BufferGeometry()
  starGeo.setAttribute('position', new THREEMod.Float32BufferAttribute(starPos, 3))
  scene.add(new THREEMod.Points(starGeo, new THREEMod.PointsMaterial({ color: '#fff8e8', size: 0.22 })))

  const plaza = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(36, 15),
    new THREEMod.MeshStandardMaterial({ color: '#272630', roughness: 0.9 }),
  )
  plaza.rotation.x = -Math.PI / 2
  plaza.position.set(0, 0, 19.5)
  scene.add(plaza)

  const outerCarpet = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(3.8, 11.5),
    new THREEMod.MeshStandardMaterial({ color: '#8f1328', roughness: 0.74 }),
  )
  outerCarpet.rotation.x = -Math.PI / 2
  outerCarpet.position.set(0, 0.015, 17.6)
  scene.add(outerCarpet)

  for (const sx of [-2.1, 2.1]) {
    for (const sz of [14.2, 16.8, 19.4]) {
      const post = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.04, 0.06, 0.95, 12), goldMat)
      post.position.set(sx, 0.475, sz)
      scene.add(post)
    }
    const rope = new THREEMod.Mesh(
      new THREEMod.CylinderGeometry(0.03, 0.03, 5.2, 10),
      velvetRedMat,
    )
    rope.rotation.x = Math.PI / 2
    rope.position.set(sx, 0.78, 16.8)
    scene.add(rope)
  }

  const canopyRoof = new THREEMod.Mesh(new THREEMod.BoxGeometry(11.0, 0.48, 4.8), marbleMat)
  canopyRoof.position.set(0, 5.25, 14.4)
  scene.add(canopyRoof)

  const casinoMainSign = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(5.8, 1.4),
    new THREEMod.MeshBasicMaterial({ map: createSignTexture(THREEMod, 'GRAND CASINO', '#fff2be', '#3a0a14') }),
  )
  casinoMainSign.position.set(0, 6.28, 16.85)
  scene.add(casinoMainSign)

  for (const cx of [-4.5, 4.5]) {
    const col = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.42, 0.46, 5.25, 20), marbleMat)
    col.position.set(cx, 2.625, 16.2)
    scene.add(col)
    const lantern = new THREEMod.Mesh(
      new THREEMod.SphereGeometry(0.22, 14, 14),
      new THREEMod.MeshStandardMaterial({ color: '#ffcf70', emissive: '#e59a28', emissiveIntensity: 1.6 }),
    )
    lantern.position.set(cx * 0.72, 4.45, 15.2)
    scene.add(lantern)
    colliders.push({ minX: cx - 0.7, maxX: cx + 0.7, minZ: 15.5, maxZ: 16.9 })
  }

  const bouncer = buildDetailedPerson(THREEMod, {
    suitColor: '#11131b',
    vestColor: '#171922',
    tieColor: '#6b1220',
    sunglasses: true,
  })
  bouncer.position.set(3.0, 0, 15.4)
  bouncer.rotation.y = -0.32
  scene.add(bouncer)
  colliders.push({ minX: 2.45, maxX: 3.55, minZ: 14.85, maxZ: 15.95 })

  // Façade avant (z = 12) + double porte battante ouvrable/fermable
  const frontLeft = new THREEMod.Mesh(new THREEMod.BoxGeometry(7.05, WALL_H, 0.55), facadeMat)
  frontLeft.position.set(-5.475, WALL_H / 2, 12)
  const frontRight = new THREEMod.Mesh(new THREEMod.BoxGeometry(7.05, WALL_H, 0.55), facadeMat)
  frontRight.position.set(5.475, WALL_H / 2, 12)
  const transom = new THREEMod.Mesh(new THREEMod.BoxGeometry(4.3, WALL_H - 4.25, 0.6), darkRedMat)
  transom.position.set(0, 4.25 + (WALL_H - 4.25) / 2, 12)
  scene.add(frontLeft, frontRight, transom)

  function createDoorLeaf(side: 'left' | 'right'): THREE.Group {
    const pivot = new THREEMod.Group()
    const w = DOOR_HALF_W - 0.04
    const h = 4.25
    const ox = side === 'left' ? w / 2 : -w / 2
    const glass = new THREEMod.Mesh(new THREEMod.BoxGeometry(w - 0.16, h - 0.72, 0.08), glassMat)
    glass.position.set(ox, h / 2, 0)
    const topRail = new THREEMod.Mesh(new THREEMod.BoxGeometry(w, 0.36, 0.12), darkRedMat)
    topRail.position.set(ox, h - 0.18, 0)
    const botRail = new THREEMod.Mesh(new THREEMod.BoxGeometry(w, 0.56, 0.12), darkRedMat)
    botRail.position.set(ox, 0.28, 0)
    const hBar = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.028, 0.028, w * 0.68, 12), goldMat)
    hBar.rotation.z = Math.PI / 2
    hBar.position.set(ox, 1.32, 0.11)
    const vBar = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.028, 0.028, 0.52, 12), goldMat)
    vBar.position.set(side === 'left' ? w - 0.24 : -w + 0.24, 1.56, 0.11)
    pivot.add(glass, topRail, botRail, hBar, vBar)
    return pivot
  }

  const leftDoorPivot = createDoorLeaf('left')
  leftDoorPivot.position.set(-DOOR_HALF_W, 0, 12)
  const rightDoorPivot = createDoorLeaf('right')
  rightDoorPivot.position.set(DOOR_HALF_W, 0, 12)
  scene.add(leftDoorPivot, rightDoorPivot)

  colliders.push({
    minX: -DOOR_HALF_W,
    maxX: DOOR_HALF_W,
    minZ: 11.55,
    maxZ: 12.45,
    active: () => !isDoorsOpen(),
  })

  // ==================== PIÈCE 1 : HALL CENTRAL D'ACCUEIL (x=-9..9, z=-10..12) ====================
  const hallFloor = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(18, 22),
    new THREEMod.MeshStandardMaterial({ map: carpetTex, roughness: 0.85 }),
  )
  hallFloor.rotation.x = -Math.PI / 2
  hallFloor.position.set(0, 0, 1)
  scene.add(hallFloor)

  const hallCeiling = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(18, 22),
    new THREEMod.MeshStandardMaterial({ color: '#1b0d10', roughness: 0.9 }),
  )
  hallCeiling.rotation.x = Math.PI / 2
  hallCeiling.position.set(0, WALL_H, 1)
  scene.add(hallCeiling)

  const chHall = createChandelier(THREEMod, goldMat, '#ffcf70', 1.05)
  chHall.position.set(0, WALL_H - 0.95, 2.2)
  scene.add(chHall)

  const hallBackWall = new THREEMod.Mesh(new THREEMod.PlaneGeometry(18, WALL_H), hallWallMat)
  hallBackWall.position.set(0, WALL_H / 2, -10)
  scene.add(hallBackWall)

  // Cloisons gauche (x=-9) et droite (x=+9) proprement alignées avec arches dorées (z = -2.3..+2.3)
  function addArchPartition(xPos: number, signText: string, faceDir: 1 | -1) {
    const north = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.45, WALL_H, 7.7), hallWallMat)
    north.position.set(xPos, WALL_H / 2, -6.15)
    const south = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.45, WALL_H, 9.7), hallWallMat)
    south.position.set(xPos, WALL_H / 2, 7.15)
    const lintel = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.56, WALL_H - 4.2, 4.6), woodMat)
    lintel.position.set(xPos, 4.2 + (WALL_H - 4.2) / 2, 0)
    for (const az of [-2.3, 2.3]) {
      const pil = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.68, 4.3, 0.3), goldMat)
      pil.position.set(xPos, 2.15, az)
      scene.add(pil)
    }
    const sign = new THREEMod.Mesh(
      new THREEMod.PlaneGeometry(4.3, 0.9),
      new THREEMod.MeshBasicMaterial({ map: createSignTexture(THREEMod, signText, '#f9dc8c', '#2a0d12') }),
    )
    sign.position.set(xPos + faceDir * 0.35, 5.1, 0)
    sign.rotation.y = faceDir === 1 ? Math.PI / 2 : -Math.PI / 2
    scene.add(north, south, lintel, sign)
  }

  addArchPartition(-9, '← KIOSQUE · JEUX À GRATTER', 1)
  addArchPartition(9, 'SALON DE JEUX →', -1)

  // Comptoir Accueil + Agent
  const deskBase = new THREEMod.Mesh(new THREEMod.BoxGeometry(4.8, 1.12, 1.35), woodMat)
  deskBase.position.set(0, 0.56, -4.6)
  const deskTop = new THREEMod.Mesh(new THREEMod.BoxGeometry(5.1, 0.12, 1.55), marbleMat)
  deskTop.position.set(0, 1.18, -4.6)
  const accueilSign = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(4.2, 0.92),
    new THREEMod.MeshBasicMaterial({ map: createSignTexture(THREEMod, 'ACCUEIL', '#f9dc8c', '#2a0d12') }),
  )
  accueilSign.position.set(0, 3.55, -4.6)
  const receptionAgent = buildDetailedPerson(THREEMod, {
    suitColor: '#191b24',
    vestColor: '#6d1222',
    tieColor: '#16181f',
  })
  receptionAgent.position.set(0, 0, -5.85)
  scene.add(deskBase, deskTop, accueilSign, receptionAgent)
  colliders.push({ minX: -2.7, maxX: 2.7, minZ: -5.5, maxZ: -3.7 })

  // ==================== PIÈCE 2 : KIOSQUE TABAC-PRESSE & JEUX À GRATTER (SANS CLOPES) (x=-21..-9, z=-7..7) ====================
  const tFloor = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(12, 14),
    new THREEMod.MeshStandardMaterial({ map: createTabacFloorTexture(THREEMod), roughness: 0.58 }),
  )
  tFloor.rotation.x = -Math.PI / 2
  tFloor.position.set(-15, 0, 0)
  const tCeil = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(12, 14),
    new THREEMod.MeshStandardMaterial({ color: '#261411', roughness: 0.88 }),
  )
  tCeil.rotation.x = Math.PI / 2
  tCeil.position.set(-15, WALL_H, 0)
  const tBack = new THREEMod.Mesh(new THREEMod.PlaneGeometry(14, WALL_H), tabacWallMat)
  tBack.position.set(-21, WALL_H / 2, 0)
  tBack.rotation.y = Math.PI / 2
  const tNorth = new THREEMod.Mesh(new THREEMod.PlaneGeometry(12, WALL_H), tabacWallMat)
  tNorth.position.set(-15, WALL_H / 2, -7)
  const tSouth = new THREEMod.Mesh(new THREEMod.PlaneGeometry(12, WALL_H), tabacWallMat)
  tSouth.position.set(-15, WALL_H / 2, 7)
  tSouth.rotation.y = Math.PI
  scene.add(tFloor, tCeil, tBack, tNorth, tSouth)

  // Suspensions chaleureuses de kiosque-tabac chic
  for (const lz of [-2.4, 2.4]) {
    const lamp = createTableLamp(THREEMod, brassMat, '#7c1d24')
    lamp.position.set(-16.2, 3.85, lz)
    scene.add(lamp)
  }

  // Enseigne intérieure au-dessus du comptoir du buraliste (ZÉRO cigarette !)
  const tabacSign = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(5.6, 1.05),
    new THREEMod.MeshBasicMaterial({ map: createSignTexture(THREEMod, 'PRESSE · JEUX · GRATTAGE', '#fae096', '#331214') }),
  )
  tabacSign.position.set(-20.82, 4.15, 0)
  tabacSign.rotation.y = Math.PI / 2
  scene.add(tabacSign)

  // Rayonnages muraux derrière le tabagiste : magazines, presse, présentoirs jeux & bocaux de bonbons (PAS de clopes)
  const shelfBack = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.45, 3.1, 7.6), oakWoodMat)
  shelfBack.position.set(-20.68, 1.55, 0)
  scene.add(shelfBack)

  const magColors = ['#b91c1c', '#1d4ed8', '#15803d', '#d97706', '#7e22ce', '#0f766e', '#be123c', '#ca8a04']
  for (let row = 0; row < 3; row++) {
    const sy = 1.05 + row * 0.72
    const plank = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.55, 0.06, 7.4), woodMat)
    plank.position.set(-20.5, sy, 0)
    scene.add(plank)
    // Magazines, revues, pochettes FDJ & bocaux de confiseries
    for (let m = 0; m < 12; m++) {
      const mz = -3.3 + m * 0.6
      if (row === 0 && m % 3 === 0) {
        // Bocal de bonbons en verre coloré
        const jar = new THREEMod.Mesh(
          new THREEMod.CylinderGeometry(0.11, 0.11, 0.28, 12),
          new THREEMod.MeshStandardMaterial({ color: magColors[(m + row) % magColors.length], roughness: 0.25, metalness: 0.1 }),
        )
        jar.position.set(-20.38, sy + 0.17, mz)
        const lid = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.115, 0.115, 0.04, 12), brassMat)
        lid.position.set(-20.38, sy + 0.32, mz)
        scene.add(jar, lid)
      }
      else {
        // Magazine / Journal / Pochette Jeux
        const mag = new THREEMod.Mesh(
          new THREEMod.BoxGeometry(0.06, 0.44, 0.34),
          new THREEMod.MeshStandardMaterial({ color: magColors[(m * 3 + row) % magColors.length], roughness: 0.5 }),
        )
        mag.position.set(-20.38, sy + 0.25, mz)
        mag.rotation.z = 0.12
        scene.add(mag)
      }
    }
  }

  // Grand Comptoir en bois du Tabagiste + Vitrine vitrée inclinée à tickets (x = -18.0, z = -3.6..3.6)
  const tabacDesk = new THREEMod.Mesh(new THREEMod.BoxGeometry(1.15, 1.02, 7.4), oakWoodMat)
  tabacDesk.position.set(-18.0, 0.51, 0)
  const tabacCounterTop = new THREEMod.Mesh(new THREEMod.BoxGeometry(1.3, 0.08, 7.6), woodMat)
  tabacCounterTop.position.set(-18.0, 1.06, 0)
  // Vitrine inclinée transparente au centre du comptoir pour les 8 tickets à gratter
  const tabacVitrineBase = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.92, 0.08, 5.2), darkRedMat)
  tabacVitrineBase.position.set(-17.92, 1.13, 0)
  const tabacVitrineGlass = new THREEMod.Mesh(new THREEMod.BoxGeometry(1.06, 0.72, 5.4), glassMat)
  tabacVitrineGlass.position.set(-17.92, 1.46, 0)
  scene.add(tabacDesk, tabacCounterTop, tabacVitrineBase, tabacVitrineGlass)

  // Caisse enregistreuse rétro en laiton sur le côté droit du comptoir (z = -3.1)
  const registerBody = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.48, 0.38, 0.46), brassMat)
  registerBody.position.set(-18.05, 1.29, -3.15)
  const registerTop = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.32, 0.18, 0.36), woodMat)
  registerTop.position.set(-18.08, 1.56, -3.15)
  scene.add(registerBody, registerTop)

  // Tapis de grattage + pot à stylos & pièces porte-bonheur sur le côté gauche du comptoir (z = +3.1)
  const scratchMatPad = new THREEMod.Mesh(
    new THREEMod.BoxGeometry(0.55, 0.02, 0.72),
    new THREEMod.MeshStandardMaterial({ color: '#14532d', roughness: 0.85 }),
  )
  scratchMatPad.position.set(-17.85, 1.11, 3.15)
  const penCup = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.06, 0.055, 0.16, 12), brassMat)
  penCup.position.set(-17.85, 1.18, 2.65)
  scene.add(scratchMatPad, penCup)

  // LE TABAGISTE (Buraliste) chaleureux derrière le comptoir !
  const tabagiste = buildDetailedPerson(THREEMod, {
    suitColor: '#3a2218',
    vestColor: '#6f1d24',
    tieColor: '#c99738',
    apronColor: '#251a17',
    glasses: true,
    hairColor: '#5c524a',
  })
  tabagiste.position.set(-19.35, 0, -0.35)
  tabagiste.rotation.y = Math.PI / 2
  scene.add(tabagiste)

  // Les 8 tickets à gratter 3D posés en vitrine sur le comptoir du tabagiste
  const vitrineTickets: VitrineTicket3D[] = TOP_SHELF_TICKETS.map((ticket, idx) => {
    const tc = document.createElement('canvas')
    tc.width = 160
    tc.height = 220
    const tctx = tc.getContext('2d')!
    tctx.fillStyle = ticket.primaryColor
    tctx.fillRect(0, 0, 160, 220)
    tctx.strokeStyle = ticket.accentColor
    tctx.lineWidth = 8
    tctx.strokeRect(6, 6, 148, 208)
    tctx.fillStyle = ticket.accentColor
    tctx.font = '900 44px system-ui, sans-serif'
    tctx.textAlign = 'center'
    tctx.fillText(ticket.badge, 80, 56)
    tctx.fillStyle = ticket.foilStyle === 'gold' ? '#e6bc58' : '#cbd5e1'
    tctx.fillRect(22, 82, 116, 86)
    tctx.fillStyle = '#18080c'
    tctx.font = '800 22px system-ui, sans-serif'
    tctx.fillText(ticket.price === 0 ? 'GRATUIT' : `${ticket.price} C`, 80, 198)

    const tex = new THREEMod.CanvasTexture(tc)
    tex.colorSpace = THREEMod.SRGBColorSpace
    const cardMesh = new THREEMod.Mesh(
      new THREEMod.BoxGeometry(0.045, 0.5, 0.39),
      [
        new THREEMod.MeshStandardMaterial({ map: tex, roughness: 0.3 }),
        new THREEMod.MeshStandardMaterial({ color: ticket.secondaryColor }),
        new THREEMod.MeshStandardMaterial({ color: ticket.secondaryColor }),
        new THREEMod.MeshStandardMaterial({ color: ticket.secondaryColor }),
        new THREEMod.MeshStandardMaterial({ color: ticket.secondaryColor }),
        new THREEMod.MeshStandardMaterial({ color: ticket.secondaryColor }),
      ],
    )
    const bx = -17.78
    const by = 1.44
    const bz = -2.1 + idx * 0.6
    cardMesh.position.set(bx, by, bz)
    cardMesh.rotation.z = -0.24
    cardMesh.userData = { vitrineTicketId: ticket.id }
    scene.add(cardMesh)
    return { ticket, mesh: cardMesh, baseX: bx, baseY: by, baseZ: bz }
  })
  colliders.push({ minX: -20.8, maxX: -17.15, minZ: -3.9, maxZ: 3.9 })

  // Présentoir à journaux / revues (côté nord)
  const newsRack = new THREEMod.Mesh(new THREEMod.BoxGeometry(3.2, 1.55, 0.6), oakWoodMat)
  newsRack.position.set(-14.2, 0.775, -6.35)
  scene.add(newsRack)
  for (let i = 0; i < 6; i++) {
    const paper = new THREEMod.Mesh(
      new THREEMod.BoxGeometry(0.42, 0.52, 0.06),
      new THREEMod.MeshStandardMaterial({ color: magColors[i % magColors.length], roughness: 0.55 }),
    )
    paper.position.set(-15.45 + i * 0.5, 1.28, -6.0)
    paper.rotation.x = -0.2
    scene.add(paper)
  }
  colliders.push({ minX: -16.1, maxX: -12.3, minZ: -6.9, maxZ: -5.75 })

  // Coin grattage : petit mange-debout en bois + 2 tabourets (côté sud)
  const scratchTablePed = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.12, 0.24, 1.05, 16), brassMat)
  scratchTablePed.position.set(-13.8, 0.525, 5.2)
  const scratchTableTop = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.68, 0.68, 0.08, 24), oakWoodMat)
  scratchTableTop.position.set(-13.8, 1.06, 5.2)
  const stStool1 = createCasinoStool(THREEMod, brassMat, velvetRedMat)
  stStool1.position.set(-14.75, 0, 5.2)
  const stStool2 = createCasinoStool(THREEMod, brassMat, velvetRedMat)
  stStool2.position.set(-12.85, 0, 5.2)
  scene.add(scratchTablePed, scratchTableTop, stStool1, stStool2)
  colliders.push({ minX: -15.1, maxX: -12.5, minZ: 4.3, maxZ: 6.1 })

  // ==================== PIÈCE 3 : GRAND SALON DE JEUX RÉALISTE (x=9..26, z=-10..10) ====================
  const vFloor = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(17, 20),
    new THREEMod.MeshStandardMaterial({ map: carpetTex, roughness: 0.85 }),
  )
  vFloor.rotation.x = -Math.PI / 2
  vFloor.position.set(17.5, 0, 0)
  const vCeil = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(17, 20),
    new THREEMod.MeshStandardMaterial({ color: '#1b0d10', roughness: 0.9 }),
  )
  vCeil.rotation.x = Math.PI / 2
  vCeil.position.set(17.5, WALL_H, 0)
  const vBack = new THREEMod.Mesh(new THREEMod.PlaneGeometry(20, WALL_H), vipWallMat)
  vBack.position.set(26, WALL_H / 2, 0)
  vBack.rotation.y = -Math.PI / 2
  const vNorth = new THREEMod.Mesh(new THREEMod.PlaneGeometry(17, WALL_H), vipWallMat)
  vNorth.position.set(17.5, WALL_H / 2, -10)
  const vSouth = new THREEMod.Mesh(new THREEMod.PlaneGeometry(17, WALL_H), vipWallMat)
  vSouth.position.set(17.5, WALL_H / 2, 10)
  vSouth.rotation.y = Math.PI
  scene.add(vFloor, vCeil, vBack, vNorth, vSouth)

  // Grand lustre central + colonnes acajou & laiton réalistes sur les murs
  const chVip = createChandelier(THREEMod, goldMat, '#ffcf70', 0.92)
  chVip.position.set(18.5, WALL_H - 0.9, 0)
  scene.add(chVip)

  for (const colPos of [
    [13.5, -9.8], [21.5, -9.8], [13.5, 9.8], [21.5, 9.8], [25.8, -5.8], [25.8, 5.8],
  ] as [number, number][]) {
    const pil = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.45, WALL_H, 0.45), woodMat)
    pil.position.set(colPos[0], WALL_H / 2, colPos[1])
    const cap = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.56, 0.22, 0.56), goldMat)
    cap.position.set(colPos[0], WALL_H - 0.15, colPos[1])
    scene.add(pil, cap)
  }

  // Petit Bar Lounge réaliste au coin nord-est (x=23.6, z=-8.2)
  const barBase = new THREEMod.Mesh(new THREEMod.BoxGeometry(3.4, 1.08, 1.15), woodMat)
  barBase.position.set(23.5, 0.54, -8.3)
  const barTop = new THREEMod.Mesh(new THREEMod.BoxGeometry(3.6, 0.1, 1.32), marbleMat)
  barTop.position.set(23.5, 1.12, -8.3)
  scene.add(barBase, barTop)
  const bottleColors = ['#15803d', '#b45309', '#7f1d1d', '#f59e0b']
  for (let b = 0; b < 6; b++) {
    const bottle = new THREEMod.Mesh(
      new THREEMod.CylinderGeometry(0.045, 0.055, 0.32, 10),
      new THREEMod.MeshStandardMaterial({ color: bottleColors[b % bottleColors.length], roughness: 0.15, metalness: 0.2 }),
    )
    bottle.position.set(22.2 + b * 0.48, 1.33, -8.55)
    scene.add(bottle)
  }
  colliders.push({ minX: 21.4, maxX: 25.8, minZ: -9.4, maxZ: -7.3 })

  // 1) TABLE DE BLACKJACK 3D RÉALISTE (x=15.6, z=-6.4)
  const bjFeltMat = new THREEMod.MeshStandardMaterial({ map: createFeltTableTexture(THREEMod, 'blackjack'), roughness: 0.86 })
  const bjTable = new THREEMod.Mesh(new THREEMod.CylinderGeometry(1.55, 1.25, 0.95, 32), woodMat)
  bjTable.position.set(15.6, 0.475, -6.4)
  const bjFelt = new THREEMod.Mesh(new THREEMod.CylinderGeometry(1.45, 1.45, 0.06, 32), bjFeltMat)
  bjFelt.position.set(15.6, 0.97, -6.4)
  bjFelt.rotation.y = Math.PI / 2
  const bjRail = new THREEMod.Mesh(new THREEMod.TorusGeometry(1.48, 0.095, 12, 36), leatherMat)
  bjRail.rotation.x = Math.PI / 2
  bjRail.position.set(15.6, 1.0, -6.4)
  const bjFootRail = new THREEMod.Mesh(new THREEMod.TorusGeometry(1.32, 0.025, 10, 32), brassMat)
  bjFootRail.rotation.x = Math.PI / 2
  bjFootRail.position.set(15.6, 0.18, -6.4)
  const bjLamp = createTableLamp(THREEMod, brassMat, '#14532d')
  bjLamp.position.set(15.6, 3.7, -6.4)
  const bjCroupier = buildDetailedPerson(THREEMod, { suitColor: '#171922', vestColor: '#5c101c', tieColor: '#16181f', visor: true })
  bjCroupier.position.set(17.4, 0, -6.4)
  bjCroupier.rotation.y = -Math.PI / 2
  const bjSign = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(2.1, 0.48),
    new THREEMod.MeshBasicMaterial({ map: createSignTexture(THREEMod, '♠ BLACKJACK', '#f9dc8c', '#1c0c10') }),
  )
  bjSign.position.set(15.6, 2.85, -6.4)
  bjSign.rotation.y = -Math.PI / 2
  const bjCardsGroup = new THREEMod.Group()
  bjCardsGroup.position.set(15.6, 1.01, -6.4)
  scene.add(bjTable, bjFelt, bjRail, bjFootRail, bjLamp, bjCroupier, bjSign, bjCardsGroup)
  colliders.push({ minX: 13.9, maxX: 17.7, minZ: -8.2, maxZ: -4.6 })

  // 2) TABLE DE ROULETTE 3D RÉALISTE + ÉCRAN TV ÉCLAIRÉ (x=15.6, z=-0.4)
  const rlFeltMat = new THREEMod.MeshStandardMaterial({ map: createFeltTableTexture(THREEMod, 'roulette'), roughness: 0.86 })
  const rlTable = new THREEMod.Mesh(new THREEMod.BoxGeometry(2.25, 0.95, 3.3), woodMat)
  rlTable.position.set(15.6, 0.475, -0.4)
  const rlFelt = new THREEMod.Mesh(new THREEMod.BoxGeometry(2.0, 0.06, 3.04), rlFeltMat)
  rlFelt.position.set(15.6, 0.97, -0.4)
  const rlBowl = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.78, 0.84, 0.18, 32), woodMat)
  rlBowl.position.set(15.6, 1.06, 0.35)
  const rouletteWheelMesh = new THREEMod.Mesh(
    new THREEMod.CylinderGeometry(0.7, 0.7, 0.06, 37),
    [goldMat, new THREEMod.MeshStandardMaterial({ map: createRouletteWheelTexture(THREEMod), roughness: 0.28 }), goldMat],
  )
  rouletteWheelMesh.position.set(15.6, 1.16, 0.35)
  const rlTurret = new THREEMod.Mesh(new THREEMod.ConeGeometry(0.12, 0.24, 16), goldMat)
  rlTurret.position.set(15.6, 1.28, 0.35)

  const rouletteBallPivot = new THREEMod.Group()
  rouletteBallPivot.position.set(15.6, 1.21, 0.35)
  const rouletteBallMesh = new THREEMod.Mesh(
    new THREEMod.SphereGeometry(0.036, 14, 14),
    new THREEMod.MeshStandardMaterial({ color: '#fffdf5', roughness: 0.15 }),
  )
  rouletteBallMesh.position.set(0, 0, -0.58)
  rouletteBallPivot.add(rouletteBallMesh)

  const rlLamp = createTableLamp(THREEMod, brassMat, '#14532d')
  rlLamp.position.set(15.6, 3.7, -0.4)

  // Panneau TV éclairé debout à côté de la roue
  const tvCanvas = document.createElement('canvas')
  tvCanvas.width = 256
  tvCanvas.height = 512
  const tvCtx = tvCanvas.getContext('2d')!
  const tvTex = new THREEMod.CanvasTexture(tvCanvas)
  tvTex.colorSpace = THREEMod.SRGBColorSpace

  function updateRouletteTv(history: number[], lastWinText = 'FAITES VOS JEUX') {
    tvCtx.fillStyle = '#0c0b10'
    tvCtx.fillRect(0, 0, 256, 512)
    tvCtx.strokeStyle = '#e5bc62'
    tvCtx.lineWidth = 8
    tvCtx.strokeRect(6, 6, 244, 500)

    tvCtx.fillStyle = '#fae096'
    tvCtx.font = '800 22px system-ui, sans-serif'
    tvCtx.textAlign = 'center'
    tvCtx.fillText('ROULETTE LIVE', 128, 42)

    const latest = history[0]
    if (latest !== undefined) {
      const col = latest === 0 ? '#15803d' : ROULETTE_REDS.has(latest) ? '#b91c1c' : '#1e202b'
      tvCtx.fillStyle = col
      tvCtx.fillRect(46, 62, 164, 92)
      tvCtx.strokeStyle = '#fff2be'
      tvCtx.lineWidth = 3
      tvCtx.strokeRect(46, 62, 164, 92)
      tvCtx.fillStyle = '#ffffff'
      tvCtx.font = '900 56px system-ui, sans-serif'
      tvCtx.fillText(String(latest), 128, 126)
    }
    else {
      tvCtx.fillStyle = '#1b1a22'
      tvCtx.fillRect(46, 62, 164, 92)
      tvCtx.fillStyle = '#fae096'
      tvCtx.font = '700 20px system-ui, sans-serif'
      tvCtx.fillText('PRÊT', 128, 115)
    }

    tvCtx.fillStyle = '#f3cc70'
    tvCtx.font = '700 14px system-ui, sans-serif'
    tvCtx.fillText(lastWinText.slice(0, 26), 128, 182)

    tvCtx.fillStyle = 'rgba(255,255,255,0.65)'
    tvCtx.font = '700 13px system-ui, sans-serif'
    tvCtx.fillText('DERNIERS TIRAGES', 128, 214)

    history.slice(0, 10).forEach((num, idx) => {
      const y = 236 + idx * 25
      const isZero = num === 0
      const isRed = ROULETTE_REDS.has(num)
      const xPos = isRed ? 54 : isZero ? 128 : 202
      tvCtx.fillStyle = isZero ? '#16a34a' : isRed ? '#dc2626' : '#334155'
      tvCtx.fillRect(xPos - 26, y - 14, 52, 20)
      tvCtx.fillStyle = '#ffffff'
      tvCtx.font = '800 15px system-ui, sans-serif'
      tvCtx.fillText(String(num), xPos, y + 1)
    })

    tvTex.needsUpdate = true
  }
  updateRouletteTv([])

  const tvStand = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.05, 0.07, 1.5, 12), brassMat)
  tvStand.position.set(16.6, 1.65, -1.75)
  const tvFrame = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.12, 1.25, 0.66), leatherMat)
  tvFrame.position.set(16.6, 2.25, -1.75)
  tvFrame.rotation.y = 0.25
  const tvScreen = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(0.58, 1.16),
    new THREEMod.MeshBasicMaterial({ map: tvTex }),
  )
  tvScreen.position.set(16.52, 2.25, -1.75)
  tvScreen.rotation.y = -Math.PI / 2 + 0.25

  const rlCroupier = buildDetailedPerson(THREEMod, { suitColor: '#171922', vestColor: '#5c101c', tieColor: '#16181f', visor: true })
  rlCroupier.position.set(17.4, 0, -0.1)
  rlCroupier.rotation.y = -Math.PI / 2
  scene.add(rlTable, rlFelt, rlBowl, rouletteWheelMesh, rlTurret, rouletteBallPivot, rlLamp, tvStand, tvFrame, tvScreen, rlCroupier)
  colliders.push({ minX: 14.2, maxX: 17.7, minZ: -2.25, maxZ: 1.45 })

  // 3) TABLE DE POKER 3D RÉALISTE (x=15.6, z=5.8)
  const pkFeltMat = new THREEMod.MeshStandardMaterial({ map: createFeltTableTexture(THREEMod, 'poker'), roughness: 0.86 })
  const pkTable = new THREEMod.Mesh(new THREEMod.CylinderGeometry(1.48, 1.24, 0.95, 32), woodMat)
  pkTable.scale.set(0.96, 1, 1.42)
  pkTable.position.set(15.6, 0.475, 5.8)
  const pkFelt = new THREEMod.Mesh(new THREEMod.CylinderGeometry(1.38, 1.38, 0.06, 32), pkFeltMat)
  pkFelt.scale.set(0.96, 1, 1.42)
  pkFelt.position.set(15.6, 0.97, 5.8)
  pkFelt.rotation.y = Math.PI / 2
  const pkRail = new THREEMod.Mesh(new THREEMod.TorusGeometry(1.42, 0.095, 12, 36), leatherMat)
  pkRail.rotation.x = Math.PI / 2
  pkRail.scale.set(0.96, 1.42, 1)
  pkRail.position.set(15.6, 1.0, 5.8)
  const pkLamp = createTableLamp(THREEMod, brassMat, '#14532d')
  pkLamp.position.set(15.6, 3.7, 5.8)
  const pkCroupier = buildDetailedPerson(THREEMod, { suitColor: '#171922', vestColor: '#5c101c', tieColor: '#16181f', visor: true })
  pkCroupier.position.set(17.4, 0, 5.8)
  pkCroupier.rotation.y = -Math.PI / 2
  const pkSign = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(2.1, 0.48),
    new THREEMod.MeshBasicMaterial({ map: createSignTexture(THREEMod, '♦ POKER', '#f9dc8c', '#1c0c10') }),
  )
  pkSign.position.set(15.6, 2.85, 5.8)
  pkSign.rotation.y = -Math.PI / 2

  const pokerCardsGroup = new THREEMod.Group()
  pokerCardsGroup.position.set(15.6, 1.01, 5.8)
  const pokerPotGroup = new THREEMod.Group()
  pokerPotGroup.position.set(15.6, 1.01, 5.8)
  const pokerPlayerChipsGroup = new THREEMod.Group()
  pokerPlayerChipsGroup.position.set(14.75, 1.01, 6.65)
  const pokerSlidingChipsGroup = new THREEMod.Group()
  pokerSlidingChipsGroup.position.set(15.6, 1.01, 5.8)

  const chipColors = ['#e5b84c', '#b91c1c', '#1d4ed8']
  chipColors.forEach((col, stackIdx) => {
    const mat = new THREEMod.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.4 })
    for (let i = 0; i < 6; i++) {
      const chip = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.055, 0.055, 0.022, 16), mat)
      chip.position.set(stackIdx * 0.13 - 0.13, 0.015 + i * 0.024, (stackIdx % 2) * 0.08)
      pokerPlayerChipsGroup.add(chip)
    }
  })

  scene.add(
    pkTable,
    pkFelt,
    pkRail,
    pkLamp,
    pkCroupier,
    pkSign,
    pokerCardsGroup,
    pokerPotGroup,
    pokerPlayerChipsGroup,
    pokerSlidingChipsGroup,
  )
  colliders.push({ minX: 14.0, maxX: 17.7, minZ: 3.7, maxZ: 7.9 })

  // 4) BANC DE 3 MACHINES À SOUS 777 RÉALISTES (mur est : x = 24.0, z = -2.4, 0, +2.4)
  function createDecorSlotCabinet(zPos: number, label: string) {
    const g = new THREEMod.Group()
    g.position.set(24.0, 0, zPos)
    g.rotation.y = -Math.PI / 2
    const body = new THREEMod.Mesh(new THREEMod.BoxGeometry(1.55, 2.35, 1.05), woodMat)
    body.position.set(0, 1.175, 0)
    const trim = new THREEMod.Mesh(new THREEMod.BoxGeometry(1.62, 0.14, 1.1), brassMat)
    trim.position.set(0, 2.38, 0)
    const hdr = new THREEMod.Mesh(
      new THREEMod.PlaneGeometry(1.36, 0.34),
      new THREEMod.MeshBasicMaterial({ map: createSignTexture(THREEMod, label, '#fae096', '#4a0e18') }),
    )
    hdr.position.set(0, 2.06, 0.54)
    const screen = new THREEMod.Mesh(
      new THREEMod.BoxGeometry(1.24, 0.54, 0.08),
      new THREEMod.MeshStandardMaterial({ color: '#1b1113', roughness: 0.4 }),
    )
    screen.position.set(0, 1.46, 0.52)
    g.add(body, trim, hdr, screen)
    scene.add(g)
  }
  createDecorSlotCabinet(-2.45, 'ROYAL 777')
  createDecorSlotCabinet(2.45, 'GOLD 777')

  // Machine à sous 777 centrale JOUABLE avec levier mécanique tirable !
  const slotGroup = new THREEMod.Group()
  slotGroup.position.set(24.0, 0, 0)
  slotGroup.rotation.y = -Math.PI / 2

  const slotBody = new THREEMod.Mesh(new THREEMod.BoxGeometry(1.72, 2.45, 1.1), darkRedMat)
  slotBody.position.set(0, 1.225, 0)
  slotGroup.add(slotBody)

  const slotTrimL = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.08, 2.45, 1.14), brassMat)
  slotTrimL.position.set(-0.84, 1.225, 0)
  const slotTrimR = new THREEMod.Mesh(new THREEMod.BoxGeometry(0.08, 2.45, 1.14), brassMat)
  slotTrimR.position.set(0.84, 1.225, 0)
  slotGroup.add(slotTrimL, slotTrimR)

  const slotJackpotLight = new THREEMod.MeshStandardMaterial({
    color: '#ffe896',
    emissive: '#f5b841',
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.85,
  })
  const slotCrown = new THREEMod.Mesh(new THREEMod.BoxGeometry(1.82, 0.16, 1.16), slotJackpotLight)
  slotCrown.position.set(0, 2.48, 0)
  slotGroup.add(slotCrown)

  const slotHeader = new THREEMod.Mesh(
    new THREEMod.PlaneGeometry(1.52, 0.36),
    new THREEMod.MeshBasicMaterial({ map: createSignTexture(THREEMod, 'JACKPOT 777', '#fff0a8', '#5c0c19') }),
  )
  slotHeader.position.set(0, 2.15, 0.56)
  slotGroup.add(slotHeader)

  const winBack = new THREEMod.Mesh(
    new THREEMod.BoxGeometry(1.42, 0.62, 0.14),
    new THREEMod.MeshStandardMaterial({ color: '#110a0e', roughness: 0.6 }),
  )
  winBack.position.set(0, 1.5, 0.49)
  slotGroup.add(winBack)

  const paylineBar = new THREEMod.Mesh(
    new THREEMod.BoxGeometry(1.48, 0.018, 0.02),
    new THREEMod.MeshBasicMaterial({ color: '#fde047' }),
  )
  paylineBar.position.set(0, 1.5, 0.66)
  slotGroup.add(paylineBar)

  const reel0 = createSixSidedSlotReel(THREEMod, SLOT_GLYPHS)
  reel0.position.set(-0.44, 1.5, 0.38)
  const reel1 = createSixSidedSlotReel(THREEMod, SLOT_GLYPHS)
  reel1.position.set(0, 1.5, 0.38)
  const reel2 = createSixSidedSlotReel(THREEMod, SLOT_GLYPHS)
  reel2.position.set(0.44, 1.5, 0.38)
  slotGroup.add(reel0, reel1, reel2)

  // Levier mécanique 3D tirable (avec socle laiton + bras chromé + grosse boule rouge + hitbox généreuse)
  const leverMount = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.11, 0.13, 0.16, 16), brassMat)
  leverMount.rotation.z = Math.PI / 2
  leverMount.position.set(0.92, 1.32, 0.14)
  slotGroup.add(leverMount)

  const slotLeverPivot = new THREEMod.Group()
  slotLeverPivot.position.set(0.98, 1.32, 0.14)
  const leverArm = new THREEMod.Mesh(new THREEMod.CylinderGeometry(0.032, 0.032, 0.68, 14), goldMat)
  leverArm.position.y = 0.34
  const leverKnob = new THREEMod.Mesh(
    new THREEMod.SphereGeometry(0.115, 20, 20),
    new THREEMod.MeshStandardMaterial({ color: '#dc2626', emissive: '#7f1d1d', emissiveIntensity: 0.45, roughness: 0.18 }),
  )
  leverKnob.position.y = 0.72
  // Hitbox invisible généreuse couvrant tout le levier + la boule pour attraper/tirer facilement à la souris !
  const slotLeverHitMesh = new THREEMod.Mesh(
    new THREEMod.BoxGeometry(0.44, 0.96, 0.44),
    new THREEMod.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  )
  slotLeverHitMesh.position.y = 0.44
  slotLeverHitMesh.userData = { isSlotLever: true }
  slotLeverPivot.add(leverArm, leverKnob, slotLeverHitMesh)
  slotGroup.add(slotLeverPivot)

  scene.add(slotGroup)

  // Tabourets de casino devant les machines latérales
  for (const sz of [-2.45, 2.45]) {
    const stool = createCasinoStool(THREEMod, brassMat, velvetRedMat)
    stool.position.set(22.65, 0, sz)
    scene.add(stool)
  }

  colliders.push({ minX: 23.0, maxX: 25.4, minZ: -3.45, maxZ: 3.45 })

  // Vérification exacte de la zone marchable multi-pièces (alignée au millimètre)
  function isInsideWalkableArea(x: number, z: number): boolean {
    const inExterior = x >= -11.2 && x <= 11.2 && z >= 12.1 && z <= 24.5
    const inFrontDoor = x >= -1.55 && x <= 1.55 && z >= 11.2 && z <= 12.8
    const inHall = x >= -8.45 && x <= 8.45 && z >= -9.4 && z <= 11.45
    const inLeftArch = x >= -9.8 && x <= -8.1 && z >= -1.85 && z <= 1.85
    const inTabac = x >= -20.35 && x <= -9.45 && z >= -6.35 && z <= 6.35
    const inRightArch = x >= 8.1 && x <= 9.8 && z >= -1.85 && z <= 1.85
    const inVipRoom = x >= 9.45 && x <= 25.35 && z >= -9.35 && z <= 9.35
    return inExterior || inFrontDoor || inHall || inLeftArch || inTabac || inRightArch || inVipRoom
  }

  return {
    colliders,
    isInsideWalkableArea,
    leftDoorPivot,
    rightDoorPivot,
    vitrineTickets,
    bjCardsGroup,
    pokerCardsGroup,
    pokerPotGroup,
    pokerPlayerChipsGroup,
    pokerSlidingChipsGroup,
    rouletteWheelMesh,
    rouletteBallPivot,
    rouletteBallMesh,
    updateRouletteTv,
    slotReels: [reel0, reel1, reel2],
    slotLeverPivot,
    slotLeverHitMesh,
    slotJackpotLight,
  }
}
