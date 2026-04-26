'use client'

import dynamic from 'next/dynamic'

const ShelfCanvas = dynamic(
  () => import('@/components/scene/ShelfCanvas').then((m) => m.ShelfCanvas),
  { ssr: false }
)

export function ShelfCanvasLoader() {
  return <ShelfCanvas />
}
