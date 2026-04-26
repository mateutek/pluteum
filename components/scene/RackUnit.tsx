'use client'

import { useMemo } from 'react'
import { Text, Box, Cylinder, Billboard } from '@react-three/drei'
import * as THREE from 'three'

const LEVEL_SPACING = 1.0
const BOARD_H = 0.05
const UPRIGHT_R = 0.03

interface RackUnitProps {
  label: string
  width: number
  depth: number
  shelves: number
}

export function RackUnit({ label, width, depth, shelves }: RackUnitProps) {
  const metalMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.4, metalness: 0.85 }), [])
  const boardMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.6, metalness: 0.5 }), [])
  const totalHeight = shelves * LEVEL_SPACING
  const uprightXs = [-width / 2, -width / 4, 0, width / 4, width / 2]
  const uprightZs = [-depth / 2, depth / 2]

  return (
    <group>
      {uprightXs.map((x) =>
        uprightZs.map((z) => (
          <Cylinder
            key={`${x}-${z}`}
            args={[UPRIGHT_R, UPRIGHT_R, totalHeight, 8]}
            position={[x, totalHeight / 2, z]}
            material={metalMat}
          />
        ))
      )}

      {Array.from({ length: shelves }).map((_, i) => (
        <Box
          key={`shelf-${i}`}
          args={[width, BOARD_H, depth]}
          position={[0, i * LEVEL_SPACING, 0]}
          material={boardMat}
        />
      ))}

      {Array.from({ length: shelves }).map((_, i) => (
        <Box
          key={`brace-${i}`}
          args={[width, UPRIGHT_R * 2, UPRIGHT_R * 2]}
          position={[0, i * LEVEL_SPACING + LEVEL_SPACING * 0.6, -depth / 2]}
          material={metalMat}
        />
      ))}

      <Text
        position={[-width / 2 - 0.08, totalHeight * 0.55, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.22}
        color="#f97316"
        outlineWidth={0.018}
        outlineColor="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {`R${label}`}
      </Text>

      <Text
        position={[width / 2 + 0.08, totalHeight * 0.55, 0]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.22}
        color="#f97316"
        outlineWidth={0.018}
        outlineColor="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {`R${label}`}
      </Text>

      <Text
        position={[0, 0.01, depth / 2 + 0.3]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.13}
        color="#1e293b"
        outlineWidth={0.012}
        outlineColor="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {`RACK ${label}`}
      </Text>

      {Array.from({ length: shelves }).map((_, i) => (
        <Billboard key={`slabel-${i}`} position={[-width / 2 - 0.08, i * LEVEL_SPACING + 0.5, depth / 2 + 0.08]}>
          <Text
            fontSize={0.1}
            color="#f1f5f9"
            outlineWidth={0.01}
            outlineColor="#1e293b"
            anchorX="center"
            anchorY="middle"
          >
            {`S${i + 1}`}
          </Text>
        </Billboard>
      ))}
    </group>
  )
}
