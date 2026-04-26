'use client'

import { Suspense } from 'react'
import { useUrlSync } from '@/hooks/useUrlSync'

function UrlSyncInner() {
  useUrlSync()
  return null
}

export function UrlSync() {
  return (
    <Suspense fallback={null}>
      <UrlSyncInner />
    </Suspense>
  )
}
