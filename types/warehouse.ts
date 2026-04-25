export interface RackConfig {
  id: string
  label: string
  x: number
  y: number
  rotation: number       // radians
  width: number          // metres along spots axis
  depth: number          // metres front-to-back
  height: number         // metres
  shelves: number
  spotsPerShelf: number
}

export interface WarehouseConfig {
  racks: RackConfig[]
}

export interface Warehouse {
  id: string
  name: string
  config: WarehouseConfig
  createdAt: string
  updatedAt: string
}

export interface ShelfItem {
  id: string                       // "{rackId}.{shelf}.{spot}"
  name: string                     // "{rackLabel}.{shelf}.{spot}"
  rackId: string
  rackLabel: string
  shelf: number
  spot: number
  category: string
  position: [number, number, number]
  ean?: string
  sku?: string
  isbn?: string
}
