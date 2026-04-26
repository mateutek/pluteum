'use client'

import { useSetAtom } from 'jotai'
import { cameraResetAtom } from '@/stores/atoms'
import { Button } from '@/components/ui/button'

export function CameraHUD() {
  const resetCamera = useSetAtom(cameraResetAtom)

  return (
    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 shadow-lg">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => resetCamera(true)}
        className="h-8 gap-1.5 text-xs text-slate-700 dark:text-slate-300"
      >
        ⌂ Home
      </Button>
      <span className="text-xs text-slate-400 dark:text-slate-500 select-none">
        WASD / ↑↓←→ pan · Space / C lift
      </span>
    </div>
  )
}
