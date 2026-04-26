'use client'

import { useState, useEffect } from 'react'
import type { RackConfig } from '@/types/warehouse'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

interface PropertyPanelProps {
  rack: RackConfig | null
  onChange: (updated: RackConfig) => void
  onDelete: () => void
}

function Field({ label, value, onChange, type = 'text', step }: {
  label: string
  value: string | number
  onChange: (v: string) => void
  type?: string
  step?: string
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</label>
      <Input
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 text-xs"
      />
    </div>
  )
}

export function PropertyPanel({ rack, onChange, onDelete }: PropertyPanelProps) {
  const [degInput, setDegInput] = useState('')
  useEffect(() => {
    if (rack) setDegInput(String((rack.rotation * 180) / Math.PI))
  }, [rack?.id])

  if (!rack) {
    return (
      <aside className="w-64 shrink-0 border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
        <p className="text-xs text-slate-400 dark:text-slate-500">Select a rack to edit its properties</p>
      </aside>
    )
  }

  function update(partial: Partial<RackConfig>) {
    onChange({ ...rack!, ...partial })
  }

  return (
    <aside className="w-64 shrink-0 border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3 overflow-y-auto">
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Rack Properties</h3>
      <Separator />

      <Field label="Label" value={rack.label} onChange={v => update({ label: v })} />

      <div className="grid grid-cols-2 gap-2">
        <Field label="X (m)" value={rack.x.toFixed(2)} onChange={v => update({ x: parseFloat(v) || 0 })} type="number" step="0.1" />
        <Field label="Y (m)" value={rack.y.toFixed(2)} onChange={v => update({ y: parseFloat(v) || 0 })} type="number" step="0.1" />
      </div>

      <Field
        label="Rotation (°)"
        value={degInput}
        onChange={v => {
          setDegInput(v)
          const n = parseFloat(v)
          if (!isNaN(n)) update({ rotation: (n * Math.PI) / 180 })
        }}
        type="number"
        step="1"
      />

      <div className="grid grid-cols-2 gap-2">
        <Field label="Width (m)" value={rack.width.toFixed(2)} onChange={v => update({ width: parseFloat(v) || 1 })} type="number" step="0.1" />
        <Field label="Depth (m)" value={rack.depth.toFixed(2)} onChange={v => update({ depth: parseFloat(v) || 0.1 })} type="number" step="0.05" />
      </div>

      <Field label="Height (m)" value={rack.height.toFixed(2)} onChange={v => update({ height: parseFloat(v) || 1 })} type="number" step="0.1" />

      <div className="grid grid-cols-2 gap-2">
        <Field label="Shelves" value={rack.shelves} onChange={v => update({ shelves: Math.max(1, parseInt(v) || 1) })} type="number" step="1" />
        <Field label="Spots/shelf" value={rack.spotsPerShelf} onChange={v => update({ spotsPerShelf: Math.max(1, parseInt(v) || 1) })} type="number" step="1" />
      </div>

      <Separator />
      <Button variant="destructive" size="sm" onClick={onDelete} className="w-full">
        Delete Rack
      </Button>
    </aside>
  )
}
