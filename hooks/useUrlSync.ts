'use client'

import { useEffect, useRef } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useAtom, useSetAtom } from 'jotai'
import { searchQueryAtom, activeCategoriesAtom, selectedItemIdAtom } from '@/stores/atoms'

export function useUrlSync() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const mounted = useRef(false)

  const [searchQuery, setSearchQuery] = useAtom(searchQueryAtom)
  const [activeCategories, setActiveCategories] = useAtom(activeCategoriesAtom)
  const [selectedItemId, setSelectedItem] = useAtom(selectedItemIdAtom)

  // URL → atoms (once on mount)
  useEffect(() => {
    const q = searchParams.get('q') ?? ''
    const cat = searchParams.get('cat')
    const item = searchParams.get('item')

    if (q) setSearchQuery(q)
    if (cat) setActiveCategories(cat.split(',').filter(Boolean))
    if (item) setSelectedItem(item)

    mounted.current = true
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // atoms → URL
  useEffect(() => {
    if (!mounted.current) return
    const params = new URLSearchParams()
    if (searchQuery) params.set('q', searchQuery)
    if (activeCategories.length) params.set('cat', activeCategories.join(','))
    if (selectedItemId) params.set('item', selectedItemId)

    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }, [searchQuery, activeCategories, selectedItemId]) // eslint-disable-line react-hooks/exhaustive-deps
}
