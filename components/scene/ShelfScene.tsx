'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useAtomValue, useSetAtom } from 'jotai'
import { useTheme } from 'next-themes'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Grid, Environment } from '@react-three/drei'
import * as THREE from 'three'
import { RackUnit } from './RackUnit'
import { ShelfItem } from './ShelfItem'
import { itemsAtom, filteredItemsAtom, selectedItemIdAtom, ShelfItem as ShelfItemType } from '@/stores/atoms'

// Layout: [1.1] | [1.2][2.1] | [2.2][3.1] | [3.2]
// Within each side: 3 rack units along Z with odd rack numbers on left, even on right
// Left side of row R: racks R.1, R.3, R.5   (ui=0,1,2 → rack = ui*2+1)
// Right side of row R: racks R.2, R.4, R.6  (ui=0,1,2 → rack = ui*2+2)
const N_ROWS = 3
const RACKS_PER_SIDE = 3   // rack units per side along Z
const SHELVES = 5
const SPOTS = 5

const RACK_WIDTH = 3.2       // along Z after 90° rotation
const RACK_DEPTH = 0.65      // along X after 90° rotation
const LEVEL_SPACING = 1.0
const SPOT_SPACING = 0.64
const ITEM_Y_OFFSET = 0.30
const AISLE_WIDTH = 1.5
const BACK_GAP = 0.05
const RACK_UNIT_GAP = 0.2   // gap between adjacent rack units on same side

// Build physical column X centers.
// Even-indexed cols = left side of corridor, odd = right side
const rawX: number[] = []
let cx = 0
for (let i = 0; i < 2 * N_ROWS; i++) {
  rawX.push(cx)
  cx += i % 2 === 0 ? (RACK_DEPTH + AISLE_WIDTH) : (RACK_DEPTH + BACK_GAP)
}
const xMid = (rawX[0] + rawX[rawX.length - 1]) / 2
const COLUMN_X = rawX.map(v => v - xMid)

// Z centers for rack units along each side, with small gaps between them
const UNIT_Z = Array.from({ length: RACKS_PER_SIDE }, (_, i) => -i * (RACK_WIDTH + RACK_UNIT_GAP))

// rotZ=0 → tip at -Z, rotZ=π → tip at +Z. Tip offset = 0.55 from center.
// Front arrow tip touches front edge (z=+1.6): center = 1.6 + 0.55 = 2.15
// Back  arrow tip touches back  edge (z=-8.4): center = -8.4 - 0.55 = -8.95
const CORRIDOR_Z_FRONT = RACK_WIDTH / 2 + 0.55                                    //  2.15
const CORRIDOR_Z_BACK  = UNIT_Z[RACKS_PER_SIDE - 1] - RACK_WIDTH / 2 - 0.55    // -8.95

const CATEGORIES = ['ELEC', 'FOOD', 'TOOL', 'HW', 'CHEM']

// shape +Y → world +Z. rotZ rotates tip direction in XZ plane.
// rotZ=0 → tip toward +Z (viewer), π → tip toward -Z, π/2 → tip toward -X, -π/2 → tip toward +X
function FloorArrow({ x, z, rotZ }: { x: number; z: number; rotZ: number }) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null)

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.opacity = 0.4 + Math.abs(Math.sin(clock.getElapsedTime() * 2.5)) * 0.6
    }
  })

  const shape = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, 0.55)
    s.lineTo(0.38, 0.12)
    s.lineTo(0.18, 0.12)
    s.lineTo(0.18, -0.55)
    s.lineTo(-0.18, -0.55)
    s.lineTo(-0.18, 0.12)
    s.lineTo(-0.38, 0.12)
    s.closePath()
    return s
  }, [])

  return (
    <group position={[x, 0.01, z]} rotation={[-Math.PI / 2, 0, rotZ]}>
      <mesh>
        <shapeGeometry args={[shape]} />
        <meshBasicMaterial ref={matRef} color="#eab308" transparent opacity={1} depthWrite={false} />
      </mesh>
    </group>
  )
}

function buildMockItems(): ShelfItemType[] {
  const items: ShelfItemType[] = []
  for (let ci = 0; ci < 2 * N_ROWS; ci++) {
    const row = Math.floor(ci / 2) + 1
    const side = ci % 2   // 0 = left, 1 = right
    const x = COLUMN_X[ci]
    for (let ui = 0; ui < RACKS_PER_SIDE; ui++) {
      const rack = ui * 2 + side + 1  // left: 1,3,5  right: 2,4,6
      for (let s = 0; s < SHELVES; s++) {
        for (let p = 0; p < SPOTS; p++) {
          const y = s * LEVEL_SPACING + ITEM_Y_OFFSET
          const z = UNIT_Z[ui] + (p - (SPOTS - 1) / 2) * SPOT_SPACING
          items.push({
            id: `${row}.${rack}.${s + 1}.${p + 1}`,
            name: `${row}.${rack}.${s + 1}.${p + 1}`,
            row, rack,
            shelf: s + 1,
            spot: p + 1,
            category: CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)],
            position: [x, y, z],
          })
        }
      }
    }
  }
  return items
}

export function ShelfScene() {
  const setItems = useSetAtom(itemsAtom)
  const filteredItems = useAtomValue(filteredItemsAtom)
  const items = useAtomValue(itemsAtom)
  const selectedItemId = useAtomValue(selectedItemIdAtom)
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  const selectedItem = items.find(i => i.id === selectedItemId) ?? null
  const corridorX = selectedItem !== null
    ? (COLUMN_X[2 * (selectedItem.row - 1)] + COLUMN_X[2 * (selectedItem.row - 1) + 1]) / 2
    : null
  // which rack unit along Z and which side (0=left/odd, 1=right/even)
  const rackUnitIdx  = selectedItem ? Math.floor((selectedItem.rack - 1) / 2) : 0
  const rackSide     = selectedItem ? (selectedItem.rack - 1) % 2 : 0
  const rackZ        = UNIT_Z[rackUnitIdx] ?? 0
  // left rack (side=0) is at negative X → arrow points -X → rotZ = π/2
  // right rack (side=1) is at positive X → arrow points +X → rotZ = -π/2
  const rackArrowRotZ = rackSide === 0 ? Math.PI / 2 : -Math.PI / 2

  useEffect(() => {
    setItems(buildMockItems())
  }, [setItems])

  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow />
      <Environment preset="warehouse" />

      {COLUMN_X.map((colX, ci) => {
        const side = ci % 2
        return UNIT_Z.map((unitZ, ui) => {
          const rackNumber = ui * 2 + side + 1
          return (
            <group key={`${ci}-${ui}`} position={[colX, 0, unitZ]} rotation={[0, side === 1 ? -Math.PI / 2 : Math.PI / 2, 0]}>
              <RackUnit
                rowNumber={Math.floor(ci / 2) + 1}
                rackNumber={rackNumber}
              />
            </group>
          )
        })
      })}

      {corridorX !== null && (
        <>
          <FloorArrow x={corridorX} z={CORRIDOR_Z_FRONT} rotZ={0} />
          <FloorArrow x={corridorX} z={CORRIDOR_Z_BACK}  rotZ={Math.PI} />
          <FloorArrow x={corridorX} z={rackZ}            rotZ={rackArrowRotZ} />
        </>
      )}

      {filteredItems.map((item) => (
        <ShelfItem key={item.id} item={item} />
      ))}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color={isDark ? '#374151' : '#9ca3af'} roughness={0.95} metalness={0.0} />
      </mesh>

      <ContactShadows position={[0, -0.01, 0]} opacity={0.5} scale={18} blur={2} far={6} />

      <Grid
        position={[0, -0.02, 0]}
        args={[20, 20]}
        cellSize={1}
        cellColor="#2d3748"
        sectionSize={4}
        sectionColor="#4a5568"
        fadeDistance={20}
        infiniteGrid
      />
    </>
  )
}
