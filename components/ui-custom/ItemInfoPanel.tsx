'use client'

import { useAtom, useAtomValue } from 'jotai'
import { itemsAtom, selectedItemIdAtom, hoveredItemIdAtom, ShelfItem } from '@/stores/atoms'
import { Button } from '@/components/ui/button'

const CATEGORY_COLORS: Record<string, string> = {
  ELEC: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  FOOD: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  TOOL: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  HW:   'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200',
  CHEM: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
}

function ItemFields({ item }: { item: ShelfItem }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">Code</span>
        <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200">{item.name}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">Row · Rack · Shelf · Spot</span>
        <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
          {item.row} · {item.rack} · {item.shelf} · {item.spot}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">Category</span>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[item.category]}`}>
          {item.category}
        </span>
      </div>
    </div>
  )
}

export function ItemInfoPanel() {
  const items = useAtomValue(itemsAtom)
  const [selectedItemId, setSelectedItem] = useAtom(selectedItemIdAtom)
  const hoveredItemId = useAtomValue(hoveredItemIdAtom)

  const selected = items.find((i) => i.id === selectedItemId)
  const hovered = items.find((i) => i.id === hoveredItemId && i.id !== selectedItemId)

  if (!selected && !hovered) return null

  return (
    <div className="absolute bottom-6 right-6 w-80 space-y-2">
      {hovered && (
        <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-lg">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100">{hovered.name}</h3>
            <span className="text-xs text-slate-400 dark:text-slate-500">hover</span>
          </div>
          <ItemFields item={hovered} />
          <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">Click to select</p>
        </div>
      )}

      {selected && (
        <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-indigo-200 dark:border-indigo-700 rounded-xl p-4 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100">{selected.name}</h3>
            <Button variant="ghost" size="sm" onClick={() => setSelectedItem(null)} className="h-6 w-6 p-0 text-slate-400">✕</Button>
          </div>
          <ItemFields item={selected} />
        </div>
      )}
    </div>
  )
}
