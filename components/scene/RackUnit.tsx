'use client'

import { Text, Box, Cylinder, Billboard } from '@react-three/drei'
import * as THREE from 'three'

const RACK_WIDTH = 3.2
const RACK_DEPTH = 0.65
const SHELF_LEVELS = 5
const LEVEL_SPACING = 1.0
const BOARD_H = 0.05
const UPRIGHT_R = 0.03
const TOTAL_HEIGHT = SHELF_LEVELS * LEVEL_SPACING

const metalMat = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.4, metalness: 0.85 })
const boardMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.6, metalness: 0.5 })

const uprightXs = [-RACK_WIDTH / 2, -RACK_WIDTH / 4, 0, RACK_WIDTH / 4, RACK_WIDTH / 2]
const uprightZs = [-RACK_DEPTH / 2, RACK_DEPTH / 2]

interface RackUnitProps {
  position: [number, number, number]
  rowNumber: number
  rackNumber: number
}

export function RackUnit({ position, rowNumber, rackNumber }: RackUnitProps) {
  const label = `${rowNumber}.${rackNumber}`
  return (
    <group position={position}>
      {/* vertical uprights */}
      {uprightXs.map((x) =>
        uprightZs.map((z) => (
          <Cylinder
            key={`${x}-${z}`}
            args={[UPRIGHT_R, UPRIGHT_R, TOTAL_HEIGHT, 8]}
            position={[x, TOTAL_HEIGHT / 2, z]}
            material={metalMat}
          />
        ))
      )}

      {/* shelf boards */}
      {Array.from({ length: SHELF_LEVELS }).map((_, i) => (
        <Box
          key={i}
          args={[RACK_WIDTH, BOARD_H, RACK_DEPTH]}
          position={[0, i * LEVEL_SPACING, 0]}
          material={boardMat}
        />
      ))}

      {/* back cross-braces */}
      {Array.from({ length: SHELF_LEVELS }).map((_, i) => (
        <Box
          key={`brace-${i}`}
          args={[RACK_WIDTH, UPRIGHT_R * 2, UPRIGHT_R * 2]}
          position={[0, i * LEVEL_SPACING + LEVEL_SPACING * 0.6, -RACK_DEPTH / 2]}
          material={metalMat}
        />
      ))}

      {/* rack label — left endcap */}
      <Text
        position={[-RACK_WIDTH / 2 - 0.08, TOTAL_HEIGHT * 0.55, 0]}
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

      {/* rack label — right endcap */}
      <Text
        position={[RACK_WIDTH / 2 + 0.08, TOTAL_HEIGHT * 0.55, 0]}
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

      {/* floor marker — front of rack */}
      <Text
        position={[0, 0.01, RACK_DEPTH / 2 + 0.3]}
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

      {/* shelf number labels — billboard, always face camera */}
      {Array.from({ length: SHELF_LEVELS }).map((_, i) => (
        <Billboard key={`slabel-${i}`} position={[-RACK_WIDTH / 2 - 0.08, i * LEVEL_SPACING + 0.5, RACK_DEPTH / 2 + 0.08]}>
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
