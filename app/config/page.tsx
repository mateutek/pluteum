'use client'

import { useState, useEffect } from 'react'
import { v4 as uuid } from 'uuid'
import type { Warehouse, RackConfig, WarehouseConfig } from '@/types/warehouse'
import { TopBar } from '@/components/config/TopBar'
import { FloorPlanEditor } from '@/components/config/FloorPlanEditor'
import { PropertyPanel } from '@/components/config/PropertyPanel'

const STORAGE_KEY = 'shelf3d_active_warehouse'

export default function ConfigPage() {
  const [warehouses, setWarehouses] = useState<Pick<Warehouse, 'id' | 'name'>[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [racks, setRacks] = useState<RackConfig[]>([])
  const [savedRacks, setSavedRacks] = useState<RackConfig[]>([])
  const [savedName, setSavedName] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const dirty = name !== savedName || JSON.stringify(racks) !== JSON.stringify(savedRacks)

  async function loadWarehouses() {
    const res = await fetch('/api/warehouses')
    if (!res.ok) throw new Error(`Failed to load warehouses: ${res.status}`)
    const list = await res.json()
    setWarehouses(list)
    return list as Pick<Warehouse, 'id' | 'name'>[]
  }

  async function loadWarehouse(id: string) {
    const res = await fetch(`/api/warehouses/${id}`)
    if (!res.ok) throw new Error(`Failed to load warehouse: ${res.status}`)
    const data: Warehouse = await res.json()
    setActiveId(id)
    setName(data.name)
    setRacks(data.config.racks)
    setSavedRacks(data.config.racks)
    setSavedName(data.name)
    localStorage.setItem(STORAGE_KEY, id)
  }

  useEffect(() => {
    loadWarehouses().then(list => {
      if (!list.length) return
      const stored = localStorage.getItem(STORAGE_KEY)
      const id = list.find(w => w.id === stored)?.id ?? list[0].id
      return loadWarehouse(id)
    }).catch(err => console.error('[ConfigPage] Failed to load on mount:', err))
  }, [])

  async function handleSave() {
    if (!activeId) return
    const res = await fetch(`/api/warehouses/${activeId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, config: { racks } }),
    })
    if (res.ok) {
      setSavedRacks(racks)
      setSavedName(name)
    }
  }

  async function handleCreateNew() {
    const newName = `Warehouse ${warehouses.length + 1}`
    const res = await fetch('/api/warehouses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName }),
    })
    if (!res.ok) throw new Error(`Failed to create warehouse: ${res.status}`)
    const created: Warehouse = await res.json()
    await loadWarehouses()
    await loadWarehouse(created.id)
  }

  function handleImport(config: WarehouseConfig, importedName: string) {
    setName(importedName)
    setRacks(config.racks.map(r => ({ ...r, id: r.id ?? uuid() })))
    setSelectedId(null)
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify({ name, racks }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${name.replace(/\s+/g, '-').toLowerCase()}.json`
    a.click()
  }

  const selectedRack = racks.find(r => r.id === selectedId) ?? null

  function updateRack(updated: RackConfig) {
    setRacks(prev => prev.map(r => r.id === updated.id ? updated : r))
  }

  function deleteRack() {
    setRacks(prev => prev.filter(r => r.id !== selectedId))
    setSelectedId(null)
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-100 dark:bg-slate-900">
      <TopBar
        warehouses={warehouses}
        activeId={activeId}
        name={name}
        dirty={dirty}
        onSwitchWarehouse={loadWarehouse}
        onNameChange={setName}
        onSave={handleSave}
        onImport={handleImport}
        onExport={handleExport}
        onCreateNew={handleCreateNew}
      />
      <div className="flex flex-1 min-h-0">
        <FloorPlanEditor
          racks={racks}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onChange={setRacks}
        />
        <PropertyPanel
          rack={selectedRack}
          onChange={updateRack}
          onDelete={deleteRack}
        />
      </div>
    </div>
  )
}
