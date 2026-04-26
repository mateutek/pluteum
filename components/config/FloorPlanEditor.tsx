'use client'

import { useRef, useState, useEffect } from 'react'
import { v4 as uuid } from 'uuid'
import type { RackConfig } from '@/types/warehouse'
import { RackRect } from './RackRect'
import { Button } from '@/components/ui/button'

const SNAP = 0.1
const PPM  = 40

function snap(v: number) {
  return Math.round(v / SNAP) * SNAP
}

function gridSpacing(scale: number): number {
  const target = 40 / (PPM * scale)
  const pow = Math.floor(Math.log10(target))
  const frac = target / Math.pow(10, pow)
  const nice = frac < 1.5 ? 1 : frac < 3.5 ? 2 : frac < 7.5 ? 5 : 10
  return nice * Math.pow(10, pow)
}

interface FloorPlanEditorProps {
  racks: RackConfig[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (racks: RackConfig[]) => void
}

export function FloorPlanEditor({ racks, selectedId, onSelect, onChange }: FloorPlanEditorProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [pan, setPan] = useState({ x: 400, y: 300 })
  const [scale, setScale] = useState(1)
  const panStart = useRef<{ mx: number; my: number; px: number; py: number } | null>(null)

  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    const handler = (e: WheelEvent) => {
      e.preventDefault()
      setScale(s => Math.min(3, Math.max(0.2, s - e.deltaY * 0.001)))
    }
    el.addEventListener('wheel', handler, { passive: false })
    return () => el.removeEventListener('wheel', handler)
  }, [])

  function handleSvgMouseDown(e: React.MouseEvent) {
    if (e.button !== 0) return
    panStart.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y }
    onSelect(null)

    function onMove(ev: MouseEvent) {
      if (!panStart.current) return
      setPan({
        x: panStart.current.px + ev.clientX - panStart.current.mx,
        y: panStart.current.py + ev.clientY - panStart.current.my,
      })
    }
    function onUp() {
      panStart.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  function updateRack(id: string, partial: Partial<RackConfig>) {
    onChange(racks.map(r => r.id === id ? { ...r, ...partial } : r))
  }

  function addRack() {
    const newRack: RackConfig = {
      id: uuid(),
      label: `R${racks.length + 1}`,
      x: 0,
      y: 0,
      rotation: 0,
      width: 3.2,
      depth: 0.65,
      height: 5.0,
      shelves: 3,
      spotsPerShelf: 5,
    }
    onChange([...racks, newRack])
    onSelect(newRack.id)
  }

  return (
    <div className="relative flex-1 overflow-hidden bg-slate-50 dark:bg-slate-950">
      <svg
        ref={svgRef}
        className="w-full h-full"
        onMouseDown={handleSvgMouseDown}
        style={{ cursor: 'default' }}
      >
        <defs>
          {(() => {
            const minor = gridSpacing(scale) * PPM
            const major = minor * 5
            return (
              <>
                <pattern id="grid-minor" width={minor} height={minor} patternUnits="userSpaceOnUse"
                  x={0} y={0} patternTransform={`translate(${pan.x},${pan.y}) scale(${scale})`}>
                  <path d={`M ${minor} 0 L 0 0 0 ${minor}`} fill="none" stroke="#cbd5e1" strokeWidth="0.5" />
                </pattern>
                <pattern id="grid-major" width={major} height={major} patternUnits="userSpaceOnUse"
                  x={0} y={0} patternTransform={`translate(${pan.x},${pan.y}) scale(${scale})`}>
                  <path d={`M ${major} 0 L 0 0 0 ${major}`} fill="none" stroke="#94a3b8" strokeWidth="1" />
                </pattern>
              </>
            )
          })()}
        </defs>
        <rect width="100%" height="100%" fill="url(#grid-minor)" />
        <rect width="100%" height="100%" fill="url(#grid-major)" />

        <g transform={`translate(${pan.x},${pan.y}) scale(${scale})`}>
          <line x1={-10} y1={0} x2={10} y2={0} stroke="#ef4444" strokeWidth={1 / scale} />
          <line x1={0} y1={-10} x2={0} y2={10} stroke="#ef4444" strokeWidth={1 / scale} />

          {racks.map(rack => (
            <RackRect
              key={rack.id}
              rack={rack}
              selected={rack.id === selectedId}
              scale={scale}
              onSelect={() => onSelect(rack.id)}
              onDragEnd={(dx, dy) =>
                updateRack(rack.id, { x: snap(rack.x + dx), y: snap(rack.y + dy) })
              }
              onRotateEnd={(newRot) =>
                updateRack(rack.id, { rotation: newRot })
              }
            />
          ))}
        </g>
      </svg>

      <div className="absolute bottom-4 left-4 flex gap-2">
        <Button size="sm" onClick={addRack}>+ Add Rack</Button>
        <span className="text-xs text-slate-400 self-center">Scroll to zoom · Drag canvas to pan</span>
      </div>
    </div>
  )
}
