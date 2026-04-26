import { ShelfCanvasLoader } from '@/components/scene/ShelfCanvasLoader'
import { ItemInfoPanel } from '@/components/ui-custom/ItemInfoPanel'
import { ThemeToggle } from '@/components/ui-custom/ThemeToggle'
import { FilterPanel } from '@/components/ui-custom/FilterPanel'
import { CameraHUD } from '@/components/ui-custom/CameraHUD'
import { UrlSync } from '@/components/UrlSync'
import { WarehouseLoader } from '@/components/WarehouseLoader'

export default function Home() {
  return (
    <div className="flex w-full h-screen overflow-hidden bg-slate-100 dark:bg-slate-900">
      <UrlSync />
      <WarehouseLoader />
      <FilterPanel />
      <div className="relative flex-1">
        <ShelfCanvasLoader />
        <div className="absolute top-4 right-4 z-10 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2">
          <ThemeToggle />
        </div>
        <ItemInfoPanel />
        <CameraHUD />
      </div>
    </div>
  )
}
