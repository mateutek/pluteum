'use client'

import { useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Stats } from '@react-three/drei'
import { Suspense } from 'react'
import { useAtomValue, useSetAtom } from 'jotai'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { ShelfScene } from './ShelfScene'
import { CameraController, DEFAULT_CAMERA_POS, DEFAULT_TARGET } from './CameraController'
import { hoveredItemIdAtom } from '@/stores/atoms'
import { cameraState } from '@/lib/cameraState'

export function ShelfCanvas() {
  const hoveredItemId = useAtomValue(hoveredItemIdAtom)
  const setHoveredItem = useSetAtom(hoveredItemIdAtom)
  const controlsRef = useRef<OrbitControlsImpl>(null)

  return (
    <Canvas
      camera={{ position: DEFAULT_CAMERA_POS.toArray() as [number, number, number], fov: 60 }}
      shadows={{ type: THREE.PCFShadowMap }}
      className="w-full h-full"
      style={{ cursor: hoveredItemId ? 'pointer' : 'auto' }}
    >
      <Suspense fallback={null}>
        <ShelfScene />
        <CameraController controlsRef={controlsRef} />
      </Suspense>
      <Stats className="stats-panel" />
      <OrbitControls
        ref={controlsRef}
        target={DEFAULT_TARGET.toArray() as [number, number, number]}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.1}
        minDistance={3}
        maxDistance={18}
        onStart={() => { cameraState.isMoving = true; setHoveredItem(null) }}
        onEnd={() => { cameraState.isMoving = false }}
      />
    </Canvas>
  )
}
