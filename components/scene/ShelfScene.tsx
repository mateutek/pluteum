'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useAtom, useAtomValue } from 'jotai'
import { useTheme } from 'next-themes'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Grid, Environment } from '@react-three/drei'
import * as THREE from 'three'
import { RackUnit } from './RackUnit'
import { ShelfItem } from './ShelfItem'
import { itemsAtom, selectedItemIdAtom, warehouseConfigAtom, filteredItemsAtom } from '@/stores/atoms'
import { buildItemsFromConfig } from '@/lib/buildItemsFromConfig'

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

export function ShelfScene() {
  const [allItems, setItems] = useAtom(itemsAtom)
  const racks = useAtomValue(warehouseConfigAtom)
  const filteredItems = useAtomValue(filteredItemsAtom)
  const selectedItemId = useAtomValue(selectedItemIdAtom)
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  useEffect(() => {
    if (racks.length === 0) return
    setItems(buildItemsFromConfig(racks))
  }, [racks, setItems])

  const selectedItem = useMemo(
    () => allItems.find(i => i.id === selectedItemId) ?? null,
    [allItems, selectedItemId]
  )
  const selectedRack = useMemo(
    () => selectedItem ? racks.find(r => r.id === selectedItem.rackId) ?? null : null,
    [racks, selectedItem]
  )

  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow />
      <Environment preset="warehouse" />

      {racks.map((rack) => (
        <group
          key={rack.id}
          position={[rack.x, 0, rack.y]}
          rotation={[0, rack.rotation, 0]}
        >
          <RackUnit
            label={rack.label}
            width={rack.width}
            depth={rack.depth}
            shelves={rack.shelves}
          />
        </group>
      ))}

      {selectedRack && (
        <>
          <FloorArrow x={selectedRack.x} z={selectedRack.y - selectedRack.width / 2 - 0.55} rotZ={Math.PI} />
          <FloorArrow x={selectedRack.x} z={selectedRack.y + selectedRack.width / 2 + 0.55} rotZ={0} />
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
