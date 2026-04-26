'use client'

import { useRef } from 'react'
import type { Warehouse, WarehouseConfig } from '@/types/warehouse'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface TopBarProps {
  warehouses: Pick<Warehouse, 'id' | 'name'>[]
  activeId: string | null
  name: string
  dirty: boolean
  onSwitchWarehouse: (id: string) => void
  onNameChange: (name: string) => void
  onSave: () => void
  onImport: (config: WarehouseConfig, name: string) => void
  onExport: () => void
  onCreateNew: () => void
}

export function TopBar({
  warehouses, activeId, name, dirty,
  onSwitchWarehouse, onNameChange, onSave, onImport, onExport, onCreateNew,
}: TopBarProps) {
  const fileRef = useRef<HTMLInputElement>(null)

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string)
        if (!Array.isArray(parsed?.racks)) {
          alert('Invalid warehouse file: missing "racks" array')
          return
        }
        onImport({ racks: parsed.racks }, parsed.name ?? file.name.replace('.json', ''))
      } catch {
        alert('Failed to parse JSON file')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <header className="h-14 shrink-0 flex items-center gap-3 px-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
      <a href="/" className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 mr-1">← View</a>

      <select
        value={activeId ?? ''}
        onChange={(e) => onSwitchWarehouse(e.target.value)}
        className="h-8 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-slate-700 dark:text-slate-300"
      >
        {warehouses.map(w => (
          <option key={w.id} value={w.id}>{w.name}</option>
        ))}
      </select>

      <Input
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        className="h-8 w-48 text-sm"
        placeholder="Warehouse name"
      />

      {dirty && <span className="text-xs text-amber-500 font-medium">Unsaved</span>}

      <div className="flex items-center gap-2 ml-auto">
        <Button size="sm" variant="outline" onClick={onCreateNew}>New</Button>
        <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>Import JSON</Button>
        <Button size="sm" variant="outline" onClick={onExport}>Export JSON</Button>
        <Button size="sm" onClick={onSave} disabled={!dirty}>Save</Button>
      </div>

      <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImportFile} />
    </header>
  )
}
