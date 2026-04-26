'use client'

import { useEffect } from 'react'
import { useSetAtom } from 'jotai'
import { warehouseConfigAtom, activeWarehouseIdAtom } from '@/stores/atoms'

const STORAGE_KEY = 'shelf3d_active_warehouse'

export function WarehouseLoader() {
  const setRacks = useSetAtom(warehouseConfigAtom)
  const setActiveId = useSetAtom(activeWarehouseIdAtom)

  useEffect(() => {
    async function load() {
      try {
        let id = localStorage.getItem(STORAGE_KEY)

        if (!id) {
          const list = await fetch('/api/warehouses').then(r => r.json())
          if (!list?.length) return
          id = list[0].id as string
          localStorage.setItem(STORAGE_KEY, id)
        }

        const data = await fetch(`/api/warehouses/${id}`).then(r => r.json())
        if (data?.config?.racks) {
          setActiveId(id as string)
          setRacks(data.config.racks)
        }
      } catch (err) {
        console.error('[WarehouseLoader] Failed to load warehouse:', err)
      }
    }
    load()
  }, [setRacks, setActiveId])

  return null
}
