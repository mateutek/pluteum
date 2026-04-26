import { atom } from 'jotai'
import type { ShelfItem, RackConfig } from '@/types/warehouse'

export type { ShelfItem }

export const itemsAtom = atom<ShelfItem[]>([])
export const selectedItemIdAtom = atom<string | null>(null)
export const hoveredItemIdAtom = atom<string | null>(null)
export const searchQueryAtom = atom<string>('')
export const activeCategoriesAtom = atom<string[]>([])

export const filteredItemsAtom = atom((get) => {
  const items = get(itemsAtom)
  const q = get(searchQueryAtom).toLowerCase()
  const cats = get(activeCategoriesAtom)
  return items.filter((item) => {
    const matchesSearch = !q || [item.name, item.category, item.ean, item.sku, item.isbn]
      .filter(Boolean).some(v => v!.toLowerCase().includes(q))
    const matchesCat = cats.length === 0 || cats.includes(item.category)
    return matchesSearch && matchesCat
  })
})

export const cameraResetAtom = atom(false)

export const toggleCategoryAtom = atom(null, (get, set, cat: string) => {
  const cats = get(activeCategoriesAtom)
  set(activeCategoriesAtom, cats.includes(cat) ? cats.filter((c) => c !== cat) : [...cats, cat])
})

export const warehouseConfigAtom = atom<RackConfig[]>([])
export const activeWarehouseIdAtom = atom<string | null>(null)
