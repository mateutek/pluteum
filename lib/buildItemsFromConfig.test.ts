import { describe, it, expect } from 'vitest'
import { buildItemsFromConfig } from './buildItemsFromConfig'
import type { RackConfig } from '@/types/warehouse'

const rack: RackConfig = {
  id: 'rack-1',
  label: 'A1',
  x: 0,
  y: 0,
  rotation: 0,
  width: 3.2,
  depth: 0.65,
  height: 5.0,
  shelves: 2,
  spotsPerShelf: 3,
}

describe('buildItemsFromConfig', () => {
  it('produces shelves × spotsPerShelf items per rack', () => {
    const items = buildItemsFromConfig([rack])
    expect(items).toHaveLength(6)
  })

  it('item id format is rackId.shelf.spot', () => {
    const items = buildItemsFromConfig([rack])
    expect(items[0].id).toBe('rack-1.1.1')
  })

  it('item name format is rackLabel.shelf.spot', () => {
    const items = buildItemsFromConfig([rack])
    expect(items[0].name).toBe('A1.1.1')
  })

  it('item rackId matches rack id', () => {
    const items = buildItemsFromConfig([rack])
    expect(items.every(i => i.rackId === 'rack-1')).toBe(true)
  })

  it('shelf Y positions increase with shelf index', () => {
    const items = buildItemsFromConfig([rack])
    const shelf1Y = items.find(i => i.shelf === 1)!.position[1]
    const shelf2Y = items.find(i => i.shelf === 2)!.position[1]
    expect(shelf2Y).toBeGreaterThan(shelf1Y)
  })

  it('applies rack rotation to spot X positions', () => {
    const rotatedRack: RackConfig = { ...rack, rotation: Math.PI / 2 }
    const straightItems = buildItemsFromConfig([rack])
    const rotatedItems = buildItemsFromConfig([rotatedRack])
    const straightXSpread = Math.max(...straightItems.map(i => i.position[0])) - Math.min(...straightItems.map(i => i.position[0]))
    const rotatedZSpread = Math.max(...rotatedItems.map(i => i.position[2])) - Math.min(...rotatedItems.map(i => i.position[2]))
    expect(rotatedZSpread).toBeCloseTo(straightXSpread, 1)
  })

  it('handles multiple racks', () => {
    const rack2: RackConfig = { ...rack, id: 'rack-2', label: 'A2', x: 5 }
    const items = buildItemsFromConfig([rack, rack2])
    expect(items).toHaveLength(12)
    expect(items.filter(i => i.rackId === 'rack-1')).toHaveLength(6)
    expect(items.filter(i => i.rackId === 'rack-2')).toHaveLength(6)
  })
})
