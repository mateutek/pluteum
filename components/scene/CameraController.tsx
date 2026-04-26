'use client'

import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useAtom, useAtomValue } from 'jotai'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { cameraResetAtom, selectedItemIdAtom, itemsAtom } from '@/stores/atoms'

const MOVE_SPEED = 0.08
const LERP_SPEED = 0.06
const BOUNDS_X: [number, number] = [-10, 10]
const BOUNDS_Y: [number, number] = [0.5, 14]
const BOUNDS_Z: [number, number] = [-12, 10]

export const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 4, 9)
export const DEFAULT_TARGET = new THREE.Vector3(0, 2, -2.5)

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

const keys = new Set<string>()

interface CameraControllerProps {
  controlsRef: React.RefObject<OrbitControlsImpl | null>
}

export function CameraController({ controlsRef }: CameraControllerProps) {
  const { camera } = useThree()
  const [shouldReset, setShouldReset] = useAtom(cameraResetAtom)
  const selectedItemId = useAtomValue(selectedItemIdAtom)
  const items = useAtomValue(itemsAtom)

  const lerpTarget = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null)
  const initialFocusDone = useRef(false)

  // Focus camera on item when loaded from URL
  useEffect(() => {
    if (initialFocusDone.current) return
    if (!selectedItemId || items.length === 0) return

    const item = items.find((i) => i.id === selectedItemId)
    if (!item) return

    const [ix, , iz] = item.position
    lerpTarget.current = {
      pos: new THREE.Vector3(ix, 4, iz + 7),
      target: new THREE.Vector3(ix, 2, iz),
    }
    initialFocusDone.current = true
  }, [selectedItemId, items])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyC'].includes(e.code)) {
        e.preventDefault()
        keys.add(e.code)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  useFrame(() => {
    const controls = controlsRef.current
    if (!controls) return

    if (shouldReset) {
      lerpTarget.current = null
      camera.position.copy(DEFAULT_CAMERA_POS)
      controls.target.copy(DEFAULT_TARGET)
      controls.update()
      setShouldReset(false)
      return
    }

    // Smooth camera fly-to
    if (lerpTarget.current) {
      camera.position.lerp(lerpTarget.current.pos, LERP_SPEED)
      controls.target.lerp(lerpTarget.current.target, LERP_SPEED)
      controls.update()
      if (camera.position.distanceTo(lerpTarget.current.pos) < 0.05) {
        camera.position.copy(lerpTarget.current.pos)
        controls.target.copy(lerpTarget.current.target)
        controls.update()
        lerpTarget.current = null
      }
      return
    }

    let fwd = 0, strafe = 0, lift = 0
    if (keys.has('KeyW') || keys.has('ArrowUp'))    fwd    += MOVE_SPEED
    if (keys.has('KeyS') || keys.has('ArrowDown'))  fwd    -= MOVE_SPEED
    if (keys.has('KeyA') || keys.has('ArrowLeft'))  strafe -= MOVE_SPEED
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += MOVE_SPEED
    if (keys.has('Space'))                          lift   += MOVE_SPEED
    if (keys.has('KeyC'))                                    lift -= MOVE_SPEED
    if (fwd === 0 && strafe === 0 && lift === 0) return

    const forward = new THREE.Vector3()
      .subVectors(controls.target, camera.position)
      .setY(0)
      .normalize()

    const right = new THREE.Vector3()
      .crossVectors(forward, new THREE.Vector3(0, 1, 0))
      .normalize()

    const delta = new THREE.Vector3()
      .addScaledVector(forward, fwd)
      .addScaledVector(right, strafe)

    camera.position.x = clamp(camera.position.x + delta.x, BOUNDS_X[0], BOUNDS_X[1])
    camera.position.y = clamp(camera.position.y + lift,    BOUNDS_Y[0], BOUNDS_Y[1])
    camera.position.z = clamp(camera.position.z + delta.z, BOUNDS_Z[0], BOUNDS_Z[1])
    controls.target.x = clamp(controls.target.x + delta.x, BOUNDS_X[0], BOUNDS_X[1])
    controls.target.y = clamp(controls.target.y + lift,    BOUNDS_Y[0], BOUNDS_Y[1])
    controls.target.z = clamp(controls.target.z + delta.z, BOUNDS_Z[0], BOUNDS_Z[1])
    controls.update()
  })

  return null
}
