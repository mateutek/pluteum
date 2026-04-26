'use client'

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Box, Edges } from '@react-three/drei'
import { useAtomValue, useSetAtom, useStore } from 'jotai'
import * as THREE from 'three'
import { selectedItemIdAtom, hoveredItemIdAtom, ShelfItem as ShelfItemType } from '@/stores/atoms'
import { cameraState } from '@/lib/cameraState'

const CATEGORY_COLORS: Record<string, string> = {
  ELEC: '#3b82f6',
  FOOD: '#22c55e',
  TOOL: '#f59e0b',
  HW:   '#64748b',
  CHEM: '#ef4444',
}

interface ShelfItemProps {
  item: ShelfItemType
}

export function ShelfItem({ item }: ShelfItemProps) {
  const baseColor = CATEGORY_COLORS[item.category] ?? '#94a3b8'
  const groupRef = useRef<THREE.Group>(null)
  const matRef = useRef<THREE.MeshStandardMaterial>(null)
  const outlineRef = useRef<THREE.Group>(null)
  const emissiveColor = useMemo(() => new THREE.Color(baseColor), [baseColor])
  const selectedItemId = useAtomValue(selectedItemIdAtom)
  const hoveredItemId = useAtomValue(hoveredItemIdAtom)
  const setSelectedItem = useSetAtom(selectedItemIdAtom)
  const setHoveredItem = useSetAtom(hoveredItemIdAtom)
  const store = useStore()

  const isSelected = selectedItemId === item.id
  const isHovered = hoveredItemId === item.id

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const targetScale = isHovered || isSelected ? 1.1 : 1
    groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12)

    if (matRef.current) {
      if (isSelected) {
        const pulse = 0.15 + Math.sin(clock.getElapsedTime() * 2.5) * 0.15
        matRef.current.emissive = emissiveColor
        matRef.current.emissiveIntensity = pulse
      } else {
        matRef.current.emissive.set(isHovered ? '#818cf8' : '#000000')
        matRef.current.emissiveIntensity = isHovered ? 0.2 : 0
      }
    }

    if (outlineRef.current && isSelected) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 2.5) * 0.04
      outlineRef.current.scale.setScalar(s)
    }
  })

  return (
    <group ref={groupRef} position={item.position}>
      <Box
        args={[0.44, 0.55, 0.44]}
        onPointerDown={(e) => {
          const hovered = store.get(hoveredItemIdAtom)
          if (hovered === item.id) { e.stopPropagation(); setSelectedItem(hovered === selectedItemId ? null : item.id) }
        }}
        onPointerOver={(e) => { if (cameraState.isMoving) return; e.stopPropagation(); setHoveredItem(item.id) }}
        onPointerOut={() => setHoveredItem(null)}
      >
        <meshStandardMaterial
          ref={matRef}
          color={isHovered ? '#818cf8' : baseColor}
          roughness={0.85}
          metalness={0.0}
        />
      </Box>

      <Box args={[0.46, 0.04, 0.46]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#92400e" roughness={1} />
      </Box>

      {isSelected && (
        <group ref={outlineRef}>
          <Box args={[0.47, 0.58, 0.47]}>
            <meshBasicMaterial color="#ffffff" transparent opacity={0.0} />
            <Edges color="#ffffff" lineWidth={2} />
          </Box>
        </group>
      )}
      {isHovered && !isSelected && (
        <Box args={[0.46, 0.57, 0.46]}>
          <meshBasicMaterial color="#818cf8" transparent opacity={0.15} side={THREE.BackSide} />
        </Box>
      )}
    </group>
  )
}
