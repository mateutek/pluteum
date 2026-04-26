'use client'

import { useAtom, useAtomValue, useSetAtom } from 'jotai'
import { searchQueryAtom, activeCategoriesAtom, filteredItemsAtom, itemsAtom, selectedItemIdAtom, toggleCategoryAtom } from '@/stores/atoms'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'

const CATEGORIES = ['ELEC', 'FOOD', 'TOOL', 'HW', 'CHEM']

const CATEGORY_COLORS: Record<string, string> = {
  ELEC: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  FOOD: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  TOOL: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  HW:   'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200',
  CHEM: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
}

export function FilterPanel() {
  const [searchQuery, setSearchQuery] = useAtom(searchQueryAtom)
  const activeCategories = useAtomValue(activeCategoriesAtom)
  const toggleCategory = useSetAtom(toggleCategoryAtom)
  const [selectedItemId, setSelectedItem] = useAtom(selectedItemIdAtom)
  const filteredItems = useAtomValue(filteredItemsAtom)
  const totalItems = useAtomValue(itemsAtom).length

  return (
    <aside className="w-72 h-full flex flex-col border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shrink-0">
      <div className="p-4 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">Shelf Explorer</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {filteredItems.length} / {totalItems} items
          </p>
        </div>

        <Input
          placeholder="Search by code or category…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-8 text-sm"
        />

        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Category</p>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = activeCategories.includes(cat)
              return (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`text-xs px-2 py-0.5 rounded-full font-medium border transition-all
                    ${active
                      ? `${CATEGORY_COLORS[cat]} border-transparent ring-2 ring-offset-1 ring-slate-400 dark:ring-slate-500`
                      : `${CATEGORY_COLORS[cat]} border-transparent opacity-50 hover:opacity-80`
                    }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <Separator />

      <ScrollArea className="flex-1 min-h-0 px-4 py-2">
        <div className="space-y-1">
          {filteredItems.length === 0 && (
            <p className="text-xs text-slate-400 dark:text-slate-500 py-4 text-center">No items match</p>
          )}
          {filteredItems.map((item) => {
            const isSelected = selectedItemId === item.id
            return (
              <button
                key={item.id}
                onClick={() => setSelectedItem(isSelected ? null : item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors
                  ${isSelected
                    ? 'bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
              >
                <span className="text-xs font-mono font-medium">{item.name}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${CATEGORY_COLORS[item.category]}`}>
                  {item.category}
                </span>
              </button>
            )
          })}
        </div>
      </ScrollArea>
    </aside>
  )
}
