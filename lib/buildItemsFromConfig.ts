import type { RackConfig, ShelfItem } from '@/types/warehouse'

const LEVEL_SPACING = 1.0
const ITEM_Y_OFFSET = 0.30
const SPOT_SPACING = 0.64

export function buildItemsFromConfig(racks: RackConfig[]): ShelfItem[] {
  const items: ShelfItem[] = []
  for (const rack of racks) {
    const cos = Math.cos(rack.rotation)
    const sin = Math.sin(rack.rotation)
    for (let s = 0; s < rack.shelves; s++) {
      for (let p = 0; p < rack.spotsPerShelf; p++) {
        const localX = (p - (rack.spotsPerShelf - 1) / 2) * SPOT_SPACING
        const localY = s * LEVEL_SPACING + ITEM_Y_OFFSET
        const worldX = rack.x + localX * cos
        const worldZ = rack.y + localX * sin
        items.push({
          id: `${rack.id}.${s + 1}.${p + 1}`,
          name: `${rack.label}.${s + 1}.${p + 1}`,
          rackId: rack.id,
          rackLabel: rack.label,
          shelf: s + 1,
          spot: p + 1,
          category: 'ELEC',
          position: [worldX, localY, worldZ],
        })
      }
    }
  }
  return items
}
