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
      let id = localStorage.getItem(STORAGE_KEY)

      if (!id) {
        const list = await fetch('/api/warehouses').then(r => r.json())
        if (!list?.length) return
        id = list[0].id as string
        localStorage.setItem(STORAGE_KEY, id)
      }

      setActiveId(id as string)
      const data = await fetch(`/api/warehouses/${id}`).then(r => r.json())
      if (data?.config?.racks) setRacks(data.config.racks)
    }
    load()
  }, [setRacks, setActiveId])

  return null
}
