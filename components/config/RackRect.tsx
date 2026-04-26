'use client'

import { useRef } from 'react'
import type { RackConfig } from '@/types/warehouse'

const PPM = 40

interface RackRectProps {
  rack: RackConfig
  selected: boolean
  scale: number
  onSelect: () => void
  onDragEnd: (dx: number, dy: number) => void
  onRotateEnd: (newRotation: number) => void
}

function labelColor(label: string): string {
  let hash = 0
  for (let i = 0; i < label.length; i++) hash = label.charCodeAt(i) + ((hash << 5) - hash)
  const hue = Math.abs(hash) % 360
  return `hsl(${hue},60%,55%)`
}

export function RackRect({ rack, selected, scale, onSelect, onDragEnd, onRotateEnd }: RackRectProps) {
  const dragStart = useRef<{ mx: number; my: number } | null>(null)

  const w = rack.width * PPM
  const d = rack.depth * PPM
  const cx = rack.x * PPM
  const cy = rack.y * PPM
  const deg = (rack.rotation * 180) / Math.PI
  const color = labelColor(rack.label)

  function handleMouseDown(e: React.MouseEvent) {
    e.stopPropagation()
    onSelect()
    dragStart.current = { mx: e.clientX, my: e.clientY }

    function onMove(ev: MouseEvent) {
      if (!dragStart.current) return
      const dx = (ev.clientX - dragStart.current.mx) / (PPM * scale)
      const dy = (ev.clientY - dragStart.current.my) / (PPM * scale)
      dragStart.current = { mx: ev.clientX, my: ev.clientY }
      onDragEnd(dx, dy)
    }

    function onUp() {
      dragStart.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  const handleX = cx
  const handleY = cy - d / 2 - 12
  const groupRef = useRef<SVGGElement>(null)

  function handleRotateMouseDown(e: React.MouseEvent) {
    e.stopPropagation()

    function onMove(ev: MouseEvent) {
      if (!groupRef.current) return
      const parent = groupRef.current.parentElement as SVGGraphicsElement | null
      const ctm = parent?.getScreenCTM()
      if (!ctm) return
      const svg = groupRef.current.ownerSVGElement
      if (!svg) return
      const svgPt = svg.createSVGPoint()
      svgPt.x = cx
      svgPt.y = cy
      const screenPt = svgPt.matrixTransform(ctm)
      const angle = Math.atan2(ev.clientY - screenPt.y, ev.clientX - screenPt.x)
      onRotateEnd(angle + Math.PI / 2)
    }

    function onUp() {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return (
    <g ref={groupRef} transform={`rotate(${deg}, ${cx}, ${cy})`}>
      <rect
        x={cx - w / 2}
        y={cy - d / 2}
        width={w}
        height={d}
        fill={color}
        fillOpacity={selected ? 0.85 : 0.6}
        stroke={selected ? '#6366f1' : '#475569'}
        strokeWidth={selected ? 2 : 1}
        rx={3}
        style={{ cursor: 'grab' }}
        onMouseDown={handleMouseDown}
      />
      <text
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={Math.max(8, Math.min(14, w / rack.label.length))}
        fill="#fff"
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {rack.label}
      </text>
      {selected && (
        <circle
          cx={handleX}
          cy={handleY}
          r={6}
          fill="#6366f1"
          stroke="#fff"
          strokeWidth={1.5}
          style={{ cursor: 'crosshair' }}
          onMouseDown={handleRotateMouseDown}
        />
      )}
    </g>
  )
}
