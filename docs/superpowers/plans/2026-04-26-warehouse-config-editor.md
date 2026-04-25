# Warehouse Config Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `/config` route with a 2D SVG floor plan editor for defining arbitrary warehouse rack layouts, persisted to Postgres/SQLite via Prisma, replacing the hardcoded grid in ShelfScene.

**Architecture:** Prisma handles DB (SQLite locally, Postgres in prod). Next.js API routes expose CRUD for warehouses. A new `warehouseConfigAtom` drives both the 3D view (via `buildItemsFromConfig`) and the SVG editor at `/config`. The SVG editor is a self-contained component tree under `components/config/`.

**Tech Stack:** Prisma ORM, SQLite (dev) / Postgres (prod), Next.js 16 API routes, Jotai atoms, React SVG (no extra canvas library), Vitest for pure-function tests.

---

## File Map

**Create:**
- `types/warehouse.ts` — `RackConfig`, `WarehouseConfig`, updated `ShelfItem`
- `prisma/schema.prisma` — DB schema
- `prisma/seed.ts` — seed a default warehouse
- `lib/db.ts` — Prisma client singleton
- `lib/buildItemsFromConfig.ts` — pure fn replacing `buildMockItems`
- `lib/buildItemsFromConfig.test.ts` — Vitest unit tests
- `vitest.config.ts` — test config
- `app/api/warehouses/route.ts` — GET list + POST create
- `app/api/warehouses/[id]/route.ts` — GET + PUT + DELETE
- `app/config/page.tsx` — editor page
- `components/config/TopBar.tsx` — warehouse selector, save, import, export
- `components/config/FloorPlanEditor.tsx` — SVG canvas, drag/rotate/zoom
- `components/config/RackRect.tsx` — single draggable rack SVG element
- `components/config/PropertyPanel.tsx` — selected rack form
- `.env.local.example`

**Modify:**
- `types/warehouse.ts` → replaces `ShelfItem` in `stores/atoms.ts` (import from shared types)
- `stores/atoms.ts` — import `ShelfItem` from types, add `warehouseConfigAtom`, `activeWarehouseIdAtom`
- `components/scene/ShelfScene.tsx` — use `warehouseConfigAtom` + `buildItemsFromConfig`
- `components/scene/RackUnit.tsx` — accept `label`, `width`, `depth`, `shelves` props
- `components/ui-custom/ItemInfoPanel.tsx` — replace `row/rack` display with rack label
- `package.json` — add Prisma, uuid deps

---

## Task 1: Install dependencies

**Files:** `package.json`

- [ ] **Step 1: Install runtime deps**

```bash
npm install prisma @prisma/client uuid
npm install -D @types/uuid vitest @vitejs/plugin-react
```

- [ ] **Step 2: Verify install succeeded**

```bash
npx prisma --version
```

Expected: prints Prisma version (e.g. `prisma: 6.x.x`)

---

## Task 2: Shared types

**Files:**
- Create: `types/warehouse.ts`

- [ ] **Step 1: Write `types/warehouse.ts`**

```ts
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
```

- [ ] **Step 2: Commit**

```bash
git add types/warehouse.ts
git commit -m "feat: add shared warehouse and ShelfItem types"
```

---

## Task 3: Vitest config

**Files:**
- Create: `vitest.config.ts`

- [ ] **Step 1: Write `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
```

- [ ] **Step 2: Add test script to `package.json`**

In `package.json` `"scripts"` object, add:
```json
"test": "vitest run"
```

- [ ] **Step 3: Commit**

```bash
git add vitest.config.ts package.json
git commit -m "chore: add Vitest config"
```

---

## Task 4: Prisma schema

**Files:**
- Create: `prisma/schema.prisma`
- Create: `.env.local.example`
- Create: `.env.local` (gitignored)

- [ ] **Step 1: Write `prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Warehouse {
  id        String   @id @default(uuid())
  name      String
  config    String   @default("{\"racks\":[]}")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

> Note: SQLite stores JSON as TEXT. For Postgres, change `provider` to `"postgresql"` and `config` field type to `Json`.

- [ ] **Step 2: Write `.env.local.example`**

```
DATABASE_URL=file:./prisma/dev.db
```

- [ ] **Step 3: Write `.env.local`**

```
DATABASE_URL=file:./prisma/dev.db
```

- [ ] **Step 4: Run initial migration**

```bash
npx prisma migrate dev --name init
```

Expected output: `✔ Generated Prisma Client` and migration file created in `prisma/migrations/`.

- [ ] **Step 5: Commit**

```bash
git add prisma/ .env.local.example
git commit -m "feat: add Prisma schema and initial SQLite migration"
```

---

## Task 5: Prisma client singleton

**Files:**
- Create: `lib/db.ts`

- [ ] **Step 1: Write `lib/db.ts`**

```ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

- [ ] **Step 2: Commit**

```bash
git add lib/db.ts
git commit -m "feat: add Prisma client singleton"
```

---

## Task 6: Seed script

**Files:**
- Create: `prisma/seed.ts`

- [ ] **Step 1: Write `prisma/seed.ts`**

```ts
import { PrismaClient } from '@prisma/client'
import { randomUUID } from 'crypto'

const prisma = new PrismaClient()

async function main() {
  const existing = await prisma.warehouse.findFirst()
  if (existing) { console.log('Seed skipped — warehouse exists'); return }

  const racks = []
  const N_ROWS = 3
  const RACKS_PER_SIDE = 3
  const RACK_WIDTH = 3.2
  const RACK_DEPTH = 0.65
  const AISLE_WIDTH = 1.5
  const BACK_GAP = 0.05
  const RACK_UNIT_GAP = 0.2

  const rawX: number[] = []
  let cx = 0
  for (let i = 0; i < 2 * N_ROWS; i++) {
    rawX.push(cx)
    cx += i % 2 === 0 ? (RACK_DEPTH + AISLE_WIDTH) : (RACK_DEPTH + BACK_GAP)
  }
  const xMid = (rawX[0] + rawX[rawX.length - 1]) / 2
  const colX = rawX.map(v => v - xMid)
  const unitZ = Array.from({ length: RACKS_PER_SIDE }, (_, i) => -i * (RACK_WIDTH + RACK_UNIT_GAP))

  for (let ci = 0; ci < 2 * N_ROWS; ci++) {
    const row = Math.floor(ci / 2) + 1
    const side = ci % 2
    for (let ui = 0; ui < RACKS_PER_SIDE; ui++) {
      const rackNum = ui * 2 + side + 1
      racks.push({
        id: randomUUID(),
        label: `${row}.${rackNum}`,
        x: colX[ci],
        y: unitZ[ui],
        rotation: side === 1 ? -Math.PI / 2 : Math.PI / 2,
        width: RACK_WIDTH,
        depth: RACK_DEPTH,
        height: 5.0,
        shelves: 5,
        spotsPerShelf: 5,
      })
    }
  }

  await prisma.warehouse.create({
    data: {
      name: 'Default Warehouse',
      config: JSON.stringify({ racks }),
    },
  })
  console.log('Seeded default warehouse with', racks.length, 'racks')
}

main().catch(console.error).finally(() => prisma.$disconnect())
```

- [ ] **Step 2: Add seed config to `package.json`**

In `package.json`, add at top level:
```json
"prisma": {
  "seed": "ts-node --esm prisma/seed.ts"
}
```

And add to `"scripts"`:
```json
"db:seed": "npx prisma db seed"
```

> Note: If `ts-node` ESM issues arise, run `npx tsx prisma/seed.ts` directly. Add `tsx` with `npm install -D tsx` if needed.

- [ ] **Step 3: Install tsx**

```bash
npm install -D tsx
```

Update seed config to use `tsx`:
```json
"prisma": {
  "seed": "tsx prisma/seed.ts"
}
```

- [ ] **Step 4: Run seed**

```bash
npx prisma db seed
```

Expected: `Seeded default warehouse with 18 racks`

- [ ] **Step 5: Commit**

```bash
git add prisma/seed.ts package.json package-lock.json
git commit -m "feat: add Prisma seed with default warehouse layout"
```

---

## Task 7: API routes — list + create

**Files:**
- Create: `app/api/warehouses/route.ts`

- [ ] **Step 1: Write `app/api/warehouses/route.ts`**

```ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  const warehouses = await prisma.warehouse.findMany({
    select: { id: true, name: true, updatedAt: true },
    orderBy: { updatedAt: 'desc' },
  })
  return NextResponse.json(warehouses)
}

export async function POST(req: Request) {
  const body = await req.json()
  const name = (body.name as string | undefined)?.trim()
  if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })

  const warehouse = await prisma.warehouse.create({
    data: { name, config: JSON.stringify({ racks: [] }) },
  })
  return NextResponse.json({ ...warehouse, config: JSON.parse(warehouse.config) }, { status: 201 })
}
```

- [ ] **Step 2: Verify route compiles**

```bash
npx tsc --noEmit
```

Expected: no errors relating to `app/api/warehouses/route.ts`

- [ ] **Step 3: Commit**

```bash
git add app/api/warehouses/route.ts
git commit -m "feat: add GET /api/warehouses and POST /api/warehouses"
```

---

## Task 8: API routes — get + update + delete

**Files:**
- Create: `app/api/warehouses/[id]/route.ts`

- [ ] **Step 1: Write `app/api/warehouses/[id]/route.ts`**

```ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params
  const row = await prisma.warehouse.findUnique({ where: { id } })
  if (!row) return NextResponse.json({ error: 'not found' }, { status: 404 })
  return NextResponse.json({ ...row, config: JSON.parse(row.config) })
}

export async function PUT(req: Request, { params }: Params) {
  const { id } = await params
  const body = await req.json()
  const name = (body.name as string | undefined)?.trim()
  const config = body.config

  if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })
  if (!config || !Array.isArray(config.racks)) {
    return NextResponse.json({ error: 'config.racks must be an array' }, { status: 400 })
  }

  const row = await prisma.warehouse.update({
    where: { id },
    data: { name, config: JSON.stringify(config) },
  })
  return NextResponse.json({ ...row, config: JSON.parse(row.config) })
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params
  await prisma.warehouse.delete({ where: { id } })
  return new NextResponse(null, { status: 204 })
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors

- [ ] **Step 3: Smoke-test with curl (dev server must be running)**

```bash
# Start server in background first: npm run dev &
curl http://localhost:3000/api/warehouses
```

Expected: JSON array with one warehouse (seeded).

- [ ] **Step 4: Commit**

```bash
git add app/api/warehouses/[id]/route.ts
git commit -m "feat: add GET/PUT/DELETE /api/warehouses/[id]"
```

---

## Task 9: `buildItemsFromConfig` pure function

**Files:**
- Create: `lib/buildItemsFromConfig.ts`
- Create: `lib/buildItemsFromConfig.test.ts`

- [ ] **Step 1: Write the failing test first**

Create `lib/buildItemsFromConfig.test.ts`:

```ts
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
    // With 90° rotation, spot spread should shift from X axis to Z axis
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
```

- [ ] **Step 2: Run test — verify it fails**

```bash
npm test
```

Expected: FAIL with "Cannot find module './buildItemsFromConfig'"

- [ ] **Step 3: Write `lib/buildItemsFromConfig.ts`**

```ts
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
        // rotate localX around Y axis
        const worldX = rack.x + localX * cos
        const worldZ = rack.y + localX * sin
        items.push({
          id: `${rack.id}.${s + 1}.${p + 1}`,
          name: `${rack.label}.${s + 1}.${p + 1}`,
          rackId: rack.id,
          rackLabel: rack.label,
          shelf: s + 1,
          spot: p + 1,
          category: 'ELEC', // placeholder — items populated from external data source
          position: [worldX, localY, worldZ],
        })
      }
    }
  }
  return items
}
```

- [ ] **Step 4: Run tests — verify pass**

```bash
npm test
```

Expected: all 7 tests PASS

- [ ] **Step 5: Commit**

```bash
git add lib/buildItemsFromConfig.ts lib/buildItemsFromConfig.test.ts
git commit -m "feat: add buildItemsFromConfig pure function with tests"
```

---

## Task 10: Update atoms

**Files:**
- Modify: `stores/atoms.ts`

- [ ] **Step 1: Rewrite `stores/atoms.ts`**

```ts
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

// Warehouse config
export const warehouseConfigAtom = atom<RackConfig[]>([])
export const activeWarehouseIdAtom = atom<string | null>(null)
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: errors in `ItemInfoPanel` (references `item.row`/`item.rack`) and `ShelfScene` (references `buildMockItems`, old item shape) — these are expected and fixed in subsequent tasks.

- [ ] **Step 3: Commit**

```bash
git add stores/atoms.ts
git commit -m "feat: update atoms — import ShelfItem from types, add warehouseConfigAtom"
```

---

## Task 11: Update `ItemInfoPanel`

**Files:**
- Modify: `components/ui-custom/ItemInfoPanel.tsx`

- [ ] **Step 1: Replace `ItemFields` component to use new ShelfItem shape**

Replace the `ItemFields` function (lines 15–36) with:

```tsx
function ItemFields({ item }: { item: ShelfItem }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">Code</span>
        <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200">{item.name}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">Rack · Shelf · Spot</span>
        <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
          {item.rackLabel} · {item.shelf} · {item.spot}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">Category</span>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[item.category] ?? 'bg-slate-100 text-slate-800'}`}>
          {item.category}
        </span>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors in `ItemInfoPanel.tsx`

- [ ] **Step 3: Commit**

```bash
git add components/ui-custom/ItemInfoPanel.tsx
git commit -m "fix: update ItemInfoPanel to use rackLabel instead of row/rack"
```

---

## Task 12: Update `RackUnit`

**Files:**
- Modify: `components/scene/RackUnit.tsx`

- [ ] **Step 1: Replace `RackUnit` with dynamic-props version**

Replace the entire file content:

```tsx
'use client'

import { Text, Box, Cylinder, Billboard } from '@react-three/drei'
import * as THREE from 'three'

const LEVEL_SPACING = 1.0
const BOARD_H = 0.05
const UPRIGHT_R = 0.03

const metalMat = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.4, metalness: 0.85 })
const boardMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.6, metalness: 0.5 })

interface RackUnitProps {
  label: string
  width: number
  depth: number
  shelves: number
}

export function RackUnit({ label, width, depth, shelves }: RackUnitProps) {
  const totalHeight = shelves * LEVEL_SPACING
  const uprightXs = [-width / 2, -width / 4, 0, width / 4, width / 2]
  const uprightZs = [-depth / 2, depth / 2]

  return (
    <group>
      {uprightXs.map((x) =>
        uprightZs.map((z) => (
          <Cylinder
            key={`${x}-${z}`}
            args={[UPRIGHT_R, UPRIGHT_R, totalHeight, 8]}
            position={[x, totalHeight / 2, z]}
            material={metalMat}
          />
        ))
      )}

      {Array.from({ length: shelves }).map((_, i) => (
        <Box
          key={i}
          args={[width, BOARD_H, depth]}
          position={[0, i * LEVEL_SPACING, 0]}
          material={boardMat}
        />
      ))}

      {Array.from({ length: shelves }).map((_, i) => (
        <Box
          key={`brace-${i}`}
          args={[width, UPRIGHT_R * 2, UPRIGHT_R * 2]}
          position={[0, i * LEVEL_SPACING + LEVEL_SPACING * 0.6, -depth / 2]}
          material={metalMat}
        />
      ))}

      <Text
        position={[-width / 2 - 0.08, totalHeight * 0.55, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.22}
        color="#f97316"
        outlineWidth={0.018}
        outlineColor="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {`R${label}`}
      </Text>

      <Text
        position={[width / 2 + 0.08, totalHeight * 0.55, 0]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.22}
        color="#f97316"
        outlineWidth={0.018}
        outlineColor="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {`R${label}`}
      </Text>

      <Text
        position={[0, 0.01, depth / 2 + 0.3]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.13}
        color="#1e293b"
        outlineWidth={0.012}
        outlineColor="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {`RACK ${label}`}
      </Text>

      {Array.from({ length: shelves }).map((_, i) => (
        <Billboard key={`slabel-${i}`} position={[-width / 2 - 0.08, i * LEVEL_SPACING + 0.5, depth / 2 + 0.08]}>
          <Text
            fontSize={0.1}
            color="#f1f5f9"
            outlineWidth={0.01}
            outlineColor="#1e293b"
            anchorX="center"
            anchorY="middle"
          >
            {`S${i + 1}`}
          </Text>
        </Billboard>
      ))}
    </group>
  )
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: error in `ShelfScene.tsx` (still passing old props) — expected, fixed next task.

- [ ] **Step 3: Commit**

```bash
git add components/scene/RackUnit.tsx
git commit -m "feat: RackUnit accepts dynamic label/width/depth/shelves props"
```

---

## Task 13: Update `ShelfScene`

**Files:**
- Modify: `components/scene/ShelfScene.tsx`

- [ ] **Step 1: Replace entire `ShelfScene.tsx`**

```tsx
'use client'

import { useEffect, useRef } from 'react'
import { useAtomValue, useSetAtom } from 'jotai'
import { useTheme } from 'next-themes'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Grid, Environment } from '@react-three/drei'
import * as THREE from 'three'
import { useMemo } from 'react'
import { RackUnit } from './RackUnit'
import { ShelfItem } from './ShelfItem'
import { itemsAtom, selectedItemIdAtom, warehouseConfigAtom } from '@/stores/atoms'
import { buildItemsFromConfig } from '@/lib/buildItemsFromConfig'

function FloorArrow({ x, z, rotZ }: { x: number; z: number; rotZ: number }) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null)

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.opacity = 0.4 + Math.abs(Math.sin(clock.getElapsedTime() * 2.5)) * 0.6
    }
  })

  const shape = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, 0.55)
    s.lineTo(0.38, 0.12)
    s.lineTo(0.18, 0.12)
    s.lineTo(0.18, -0.55)
    s.lineTo(-0.18, -0.55)
    s.lineTo(-0.18, 0.12)
    s.lineTo(-0.38, 0.12)
    s.closePath()
    return s
  }, [])

  return (
    <group position={[x, 0.01, z]} rotation={[-Math.PI / 2, 0, rotZ]}>
      <mesh>
        <shapeGeometry args={[shape]} />
        <meshBasicMaterial ref={matRef} color="#eab308" transparent opacity={1} depthWrite={false} />
      </mesh>
    </group>
  )
}

export function ShelfScene() {
  const setItems = useSetAtom(itemsAtom)
  const racks = useAtomValue(warehouseConfigAtom)
  const allItems = useAtomValue(itemsAtom)
  const selectedItemId = useAtomValue(selectedItemIdAtom)
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  useEffect(() => {
    if (racks.length === 0) return
    setItems(buildItemsFromConfig(racks))
  }, [racks, setItems])

  const selectedItem = allItems.find(i => i.id === selectedItemId) ?? null
  const selectedRack = selectedItem ? racks.find(r => r.id === selectedItem.rackId) ?? null : null

  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow />
      <Environment preset="warehouse" />

      {racks.map((rack) => (
        <group
          key={rack.id}
          position={[rack.x, 0, rack.y]}
          rotation={[0, rack.rotation, 0]}
        >
          <RackUnit
            label={rack.label}
            width={rack.width}
            depth={rack.depth}
            shelves={rack.shelves}
          />
        </group>
      ))}

      {selectedRack && (
        <>
          <FloorArrow x={selectedRack.x} z={selectedRack.y - selectedRack.width / 2 - 0.55} rotZ={Math.PI} />
          <FloorArrow x={selectedRack.x} z={selectedRack.y + selectedRack.width / 2 + 0.55} rotZ={0} />
        </>
      )}

      {allItems.map((item) => (
        <ShelfItem key={item.id} item={item} />
      ))}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color={isDark ? '#374151' : '#9ca3af'} roughness={0.95} metalness={0.0} />
      </mesh>

      <ContactShadows position={[0, -0.01, 0]} opacity={0.5} scale={18} blur={2} far={6} />

      <Grid
        position={[0, -0.02, 0]}
        args={[20, 20]}
        cellSize={1}
        cellColor="#2d3748"
        sectionSize={4}
        sectionColor="#4a5568"
        fadeDistance={20}
        infiniteGrid
      />
    </>
  )
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no type errors (filteredItems is now unused in ShelfScene — note: ShelfScene now renders `allItems` directly; filtering is applied in FilterPanel which reads `filteredItemsAtom`. Verify `ShelfScene` should render filtered or all items.)

> **Note:** Currently `ShelfScene` renders `filteredItems` (only shown items). Keep this behaviour — change `allItems` reference to use `filteredItemsAtom` instead:

In the rewrite above, change:
```tsx
const allItems = useAtomValue(itemsAtom)
```
to:
```tsx
import { itemsAtom, selectedItemIdAtom, warehouseConfigAtom, filteredItemsAtom } from '@/stores/atoms'
// ...
const filteredItems = useAtomValue(filteredItemsAtom)
const allItems = useAtomValue(itemsAtom)
```

And in the JSX, render `filteredItems` (not `allItems`) in the map:
```tsx
{filteredItems.map((item) => (
  <ShelfItem key={item.id} item={item} />
))}
```

- [ ] **Step 3: Type-check again**

```bash
npx tsc --noEmit
```

Expected: no errors

- [ ] **Step 4: Commit**

```bash
git add components/scene/ShelfScene.tsx
git commit -m "feat: ShelfScene consumes warehouseConfigAtom and buildItemsFromConfig"
```

---

## Task 14: Warehouse loader on main page

Fetch active warehouse on app load, populate `warehouseConfigAtom`.

**Files:**
- Create: `components/WarehouseLoader.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Write `components/WarehouseLoader.tsx`**

```tsx
'use client'

import { useEffect } from 'react'
import { useSetAtom } from 'jotai'
import { warehouseConfigAtom, activeWarehouseIdAtom } from '@/stores/atoms'

const STORAGE_KEY = 'shelf3d_active_warehouse'

export function WarehouseLoader() {
  const setRacks = useSetAtom(warehouseConfigAtom)
  const setActiveId = useSetAtom(activeWarehouseIdAtom)

  useEffect(() => {
    async function load() {
      // Try stored ID first, fall back to first warehouse
      let id = localStorage.getItem(STORAGE_KEY)

      if (!id) {
        const list = await fetch('/api/warehouses').then(r => r.json())
        if (!list?.length) return
        id = list[0].id
        localStorage.setItem(STORAGE_KEY, id)
      }

      setActiveId(id)
      const data = await fetch(`/api/warehouses/${id}`).then(r => r.json())
      if (data?.config?.racks) setRacks(data.config.racks)
    }
    load()
  }, [setRacks, setActiveId])

  return null
}
```

- [ ] **Step 2: Add `WarehouseLoader` to `app/page.tsx`**

Replace `app/page.tsx` content:

```tsx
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
```

- [ ] **Step 3: Start dev server and verify 3D view loads warehouse from DB**

```bash
npm run dev
```

Open http://localhost:3000. 3D scene should render racks from the seeded warehouse (same layout as before, now driven by DB).

- [ ] **Step 4: Commit**

```bash
git add components/WarehouseLoader.tsx app/page.tsx
git commit -m "feat: load active warehouse from API on app start"
```

---

## Task 15: `RackRect` SVG component

Single draggable rack rectangle for the floor plan editor.

**Files:**
- Create: `components/config/RackRect.tsx`

- [ ] **Step 1: Write `components/config/RackRect.tsx`**

```tsx
'use client'

import { useRef } from 'react'
import type { RackConfig } from '@/types/warehouse'

// pixels per metre
const PPM = 40

interface RackRectProps {
  rack: RackConfig
  selected: boolean
  scale: number
  onSelect: () => void
  onDragEnd: (dx: number, dy: number) => void
  onRotateEnd: (newRotation: number) => void
}

function labelColor(label: string): string {
  let hash = 0
  for (let i = 0; i < label.length; i++) hash = label.charCodeAt(i) + ((hash << 5) - hash)
  const hue = Math.abs(hash) % 360
  return `hsl(${hue},60%,55%)`
}

export function RackRect({ rack, selected, scale, onSelect, onDragEnd, onRotateEnd }: RackRectProps) {
  const dragStart = useRef<{ mx: number; my: number } | null>(null)

  const w = rack.width * PPM
  const d = rack.depth * PPM
  const cx = rack.x * PPM
  const cy = rack.y * PPM
  const deg = (rack.rotation * 180) / Math.PI
  const color = labelColor(rack.label)

  function handleMouseDown(e: React.MouseEvent) {
    e.stopPropagation()
    onSelect()
    dragStart.current = { mx: e.clientX, my: e.clientY }

    function onMove(ev: MouseEvent) {
      if (!dragStart.current) return
      const dx = (ev.clientX - dragStart.current.mx) / (PPM * scale)
      const dy = (ev.clientY - dragStart.current.my) / (PPM * scale)
      dragStart.current = { mx: ev.clientX, my: ev.clientY }
      onDragEnd(dx, dy)
    }

    function onUp() {
      dragStart.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  // Rotation handle: circle at top edge of rect, before rotation applied
  const handleX = cx
  const handleY = cy - d / 2 - 12
  const rotStart = useRef<{ mx: number; my: number } | null>(null)

  function handleRotateMouseDown(e: React.MouseEvent) {
    e.stopPropagation()
    rotStart.current = { mx: e.clientX, my: e.clientY }

    function onMove(ev: MouseEvent) {
      const angle = Math.atan2(ev.clientY - cy, ev.clientX - cx)
      onRotateEnd(angle + Math.PI / 2)
    }

    function onUp() {
      rotStart.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return (
    <g transform={`rotate(${deg}, ${cx}, ${cy})`}>
      <rect
        x={cx - w / 2}
        y={cy - d / 2}
        width={w}
        height={d}
        fill={color}
        fillOpacity={selected ? 0.85 : 0.6}
        stroke={selected ? '#6366f1' : '#475569'}
        strokeWidth={selected ? 2 : 1}
        rx={3}
        style={{ cursor: 'grab' }}
        onMouseDown={handleMouseDown}
      />
      <text
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={Math.max(8, Math.min(14, w / rack.label.length))}
        fill="#fff"
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {rack.label}
      </text>
      {selected && (
        <circle
          cx={handleX}
          cy={handleY}
          r={6}
          fill="#6366f1"
          stroke="#fff"
          strokeWidth={1.5}
          style={{ cursor: 'crosshair' }}
          onMouseDown={handleRotateMouseDown}
        />
      )}
    </g>
  )
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors in `RackRect.tsx`

- [ ] **Step 3: Commit**

```bash
git add components/config/RackRect.tsx
git commit -m "feat: add RackRect SVG draggable rack component"
```

---

## Task 16: `PropertyPanel` component

**Files:**
- Create: `components/config/PropertyPanel.tsx`

- [ ] **Step 1: Write `components/config/PropertyPanel.tsx`**

```tsx
'use client'

import type { RackConfig } from '@/types/warehouse'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

interface PropertyPanelProps {
  rack: RackConfig | null
  onChange: (updated: RackConfig) => void
  onDelete: () => void
}

function Field({ label, value, onChange, type = 'text', step }: {
  label: string
  value: string | number
  onChange: (v: string) => void
  type?: string
  step?: string
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</label>
      <Input
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 text-xs"
      />
    </div>
  )
}

export function PropertyPanel({ rack, onChange, onDelete }: PropertyPanelProps) {
  if (!rack) {
    return (
      <aside className="w-64 shrink-0 border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
        <p className="text-xs text-slate-400 dark:text-slate-500">Select a rack to edit its properties</p>
      </aside>
    )
  }

  function update(partial: Partial<RackConfig>) {
    onChange({ ...rack!, ...partial })
  }

  const degStr = ((rack.rotation * 180) / Math.PI).toFixed(1)

  return (
    <aside className="w-64 shrink-0 border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3 overflow-y-auto">
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Rack Properties</h3>
      <Separator />

      <Field label="Label" value={rack.label} onChange={v => update({ label: v })} />

      <div className="grid grid-cols-2 gap-2">
        <Field label="X (m)" value={rack.x.toFixed(2)} onChange={v => update({ x: parseFloat(v) || 0 })} type="number" step="0.1" />
        <Field label="Y (m)" value={rack.y.toFixed(2)} onChange={v => update({ y: parseFloat(v) || 0 })} type="number" step="0.1" />
      </div>

      <Field
        label="Rotation (°)"
        value={degStr}
        onChange={v => update({ rotation: ((parseFloat(v) || 0) * Math.PI) / 180 })}
        type="number"
        step="1"
      />

      <div className="grid grid-cols-2 gap-2">
        <Field label="Width (m)" value={rack.width.toFixed(2)} onChange={v => update({ width: parseFloat(v) || 1 })} type="number" step="0.1" />
        <Field label="Depth (m)" value={rack.depth.toFixed(2)} onChange={v => update({ depth: parseFloat(v) || 0.1 })} type="number" step="0.05" />
      </div>

      <Field label="Height (m)" value={rack.height.toFixed(2)} onChange={v => update({ height: parseFloat(v) || 1 })} type="number" step="0.1" />

      <div className="grid grid-cols-2 gap-2">
        <Field label="Shelves" value={rack.shelves} onChange={v => update({ shelves: Math.max(1, parseInt(v) || 1) })} type="number" step="1" />
        <Field label="Spots/shelf" value={rack.spotsPerShelf} onChange={v => update({ spotsPerShelf: Math.max(1, parseInt(v) || 1) })} type="number" step="1" />
      </div>

      <Separator />
      <Button variant="destructive" size="sm" onClick={onDelete} className="w-full">
        Delete Rack
      </Button>
    </aside>
  )
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors

- [ ] **Step 3: Commit**

```bash
git add components/config/PropertyPanel.tsx
git commit -m "feat: add PropertyPanel component for rack property editing"
```

---

## Task 17: `FloorPlanEditor` SVG canvas

**Files:**
- Create: `components/config/FloorPlanEditor.tsx`

- [ ] **Step 1: Write `components/config/FloorPlanEditor.tsx`**

```tsx
'use client'

import { useRef, useState, useCallback } from 'react'
import { v4 as uuid } from 'uuid'
import type { RackConfig } from '@/types/warehouse'
import { RackRect } from './RackRect'
import { Button } from '@/components/ui/button'

const SNAP = 0.5   // metres
const PPM  = 40    // pixels per metre

function snap(v: number) {
  return Math.round(v / SNAP) * SNAP
}

interface FloorPlanEditorProps {
  racks: RackConfig[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (racks: RackConfig[]) => void
}

export function FloorPlanEditor({ racks, selectedId, onSelect, onChange }: FloorPlanEditorProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [pan, setPan] = useState({ x: 400, y: 300 })
  const [scale, setScale] = useState(1)
  const panStart = useRef<{ mx: number; my: number; px: number; py: number } | null>(null)

  function handleSvgMouseDown(e: React.MouseEvent) {
    if (e.button !== 0) return
    panStart.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y }
    onSelect(null)

    function onMove(ev: MouseEvent) {
      if (!panStart.current) return
      setPan({
        x: panStart.current.px + ev.clientX - panStart.current.mx,
        y: panStart.current.py + ev.clientY - panStart.current.my,
      })
    }
    function onUp() {
      panStart.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  function handleWheel(e: React.WheelEvent) {
    e.preventDefault()
    setScale(s => Math.min(3, Math.max(0.2, s - e.deltaY * 0.001)))
  }

  function updateRack(id: string, partial: Partial<RackConfig>) {
    onChange(racks.map(r => r.id === id ? { ...r, ...partial } : r))
  }

  function addRack() {
    const newRack: RackConfig = {
      id: uuid(),
      label: `R${racks.length + 1}`,
      x: 0,
      y: 0,
      rotation: 0,
      width: 3.2,
      depth: 0.65,
      height: 5.0,
      shelves: 3,
      spotsPerShelf: 5,
    }
    onChange([...racks, newRack])
    onSelect(newRack.id)
  }

  return (
    <div className="relative flex-1 overflow-hidden bg-slate-50 dark:bg-slate-950">
      <svg
        ref={svgRef}
        className="w-full h-full"
        onMouseDown={handleSvgMouseDown}
        onWheel={handleWheel}
        style={{ cursor: 'default' }}
      >
        {/* grid */}
        <defs>
          <pattern id="grid-minor" width={SNAP * PPM} height={SNAP * PPM} patternUnits="userSpaceOnUse"
            x={pan.x} y={pan.y} patternTransform={`scale(${scale})`}>
            <path d={`M ${SNAP * PPM} 0 L 0 0 0 ${SNAP * PPM}`} fill="none" stroke="#cbd5e1" strokeWidth="0.5" />
          </pattern>
          <pattern id="grid-major" width={SNAP * PPM * 4} height={SNAP * PPM * 4} patternUnits="userSpaceOnUse"
            x={pan.x} y={pan.y} patternTransform={`scale(${scale})`}>
            <path d={`M ${SNAP * PPM * 4} 0 L 0 0 0 ${SNAP * PPM * 4}`} fill="none" stroke="#94a3b8" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid-minor)" />
        <rect width="100%" height="100%" fill="url(#grid-major)" />

        <g transform={`translate(${pan.x},${pan.y}) scale(${scale})`}>
          {/* origin crosshair */}
          <line x1={-10} y1={0} x2={10} y2={0} stroke="#ef4444" strokeWidth={1} />
          <line x1={0} y1={-10} x2={0} y2={10} stroke="#ef4444" strokeWidth={1} />

          {racks.map(rack => (
            <RackRect
              key={rack.id}
              rack={rack}
              selected={rack.id === selectedId}
              scale={scale}
              onSelect={() => onSelect(rack.id)}
              onDragEnd={(dx, dy) =>
                updateRack(rack.id, { x: snap(rack.x + dx), y: snap(rack.y + dy) })
              }
              onRotateEnd={(newRot) =>
                updateRack(rack.id, { rotation: newRot })
              }
            />
          ))}
        </g>
      </svg>

      <div className="absolute bottom-4 left-4 flex gap-2">
        <Button size="sm" onClick={addRack}>+ Add Rack</Button>
        <span className="text-xs text-slate-400 self-center">Scroll to zoom · Drag canvas to pan</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors

- [ ] **Step 3: Commit**

```bash
git add components/config/FloorPlanEditor.tsx components/config/RackRect.tsx
git commit -m "feat: add FloorPlanEditor SVG canvas with drag/rotate/zoom"
```

---

## Task 18: `TopBar` component

**Files:**
- Create: `components/config/TopBar.tsx`

- [ ] **Step 1: Write `components/config/TopBar.tsx`**

```tsx
'use client'

import { useRef } from 'react'
import type { Warehouse, WarehouseConfig } from '@/types/warehouse'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface TopBarProps {
  warehouses: Pick<Warehouse, 'id' | 'name'>[]
  activeId: string | null
  name: string
  dirty: boolean
  onSwitchWarehouse: (id: string) => void
  onNameChange: (name: string) => void
  onSave: () => void
  onImport: (config: WarehouseConfig, name: string) => void
  onExport: () => void
  onCreateNew: () => void
}

export function TopBar({
  warehouses, activeId, name, dirty,
  onSwitchWarehouse, onNameChange, onSave, onImport, onExport, onCreateNew,
}: TopBarProps) {
  const fileRef = useRef<HTMLInputElement>(null)

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string)
        if (!Array.isArray(parsed?.racks)) {
          alert('Invalid warehouse file: missing "racks" array')
          return
        }
        onImport({ racks: parsed.racks }, parsed.name ?? file.name.replace('.json', ''))
      } catch {
        alert('Failed to parse JSON file')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <header className="h-14 shrink-0 flex items-center gap-3 px-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
      <select
        value={activeId ?? ''}
        onChange={(e) => onSwitchWarehouse(e.target.value)}
        className="h-8 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-slate-700 dark:text-slate-300"
      >
        {warehouses.map(w => (
          <option key={w.id} value={w.id}>{w.name}</option>
        ))}
      </select>

      <Input
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        className="h-8 w-48 text-sm"
        placeholder="Warehouse name"
      />

      {dirty && <span className="text-xs text-amber-500 font-medium">Unsaved</span>}

      <div className="flex items-center gap-2 ml-auto">
        <Button size="sm" variant="outline" onClick={onCreateNew}>New</Button>
        <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>Import JSON</Button>
        <Button size="sm" variant="outline" onClick={onExport}>Export JSON</Button>
        <Button size="sm" onClick={onSave} disabled={!dirty}>Save</Button>
      </div>

      <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImportFile} />
    </header>
  )
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors

- [ ] **Step 3: Commit**

```bash
git add components/config/TopBar.tsx
git commit -m "feat: add TopBar with warehouse selector, save, import/export"
```

---

## Task 19: `/config` page

Assembles all config components. Handles state: loaded warehouse, local edits, save/import/export.

**Files:**
- Create: `app/config/page.tsx`

- [ ] **Step 1: Write `app/config/page.tsx`**

```tsx
'use client'

import { useState, useEffect, useCallback } from 'react'
import { v4 as uuid } from 'uuid'
import type { Warehouse, RackConfig, WarehouseConfig } from '@/types/warehouse'
import { TopBar } from '@/components/config/TopBar'
import { FloorPlanEditor } from '@/components/config/FloorPlanEditor'
import { PropertyPanel } from '@/components/config/PropertyPanel'

const STORAGE_KEY = 'shelf3d_active_warehouse'

export default function ConfigPage() {
  const [warehouses, setWarehouses] = useState<Pick<Warehouse, 'id' | 'name'>[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [racks, setRacks] = useState<RackConfig[]>([])
  const [savedRacks, setSavedRacks] = useState<RackConfig[]>([])
  const [savedName, setSavedName] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const dirty = name !== savedName || JSON.stringify(racks) !== JSON.stringify(savedRacks)

  async function loadWarehouses() {
    const list = await fetch('/api/warehouses').then(r => r.json())
    setWarehouses(list)
    return list as Pick<Warehouse, 'id' | 'name'>[]
  }

  async function loadWarehouse(id: string) {
    const data: Warehouse = await fetch(`/api/warehouses/${id}`).then(r => r.json())
    setActiveId(id)
    setName(data.name)
    setRacks(data.config.racks)
    setSavedRacks(data.config.racks)
    setSavedName(data.name)
    localStorage.setItem(STORAGE_KEY, id)
  }

  useEffect(() => {
    loadWarehouses().then(list => {
      if (!list.length) return
      const stored = localStorage.getItem(STORAGE_KEY)
      const id = list.find(w => w.id === stored)?.id ?? list[0].id
      loadWarehouse(id)
    })
  }, [])

  async function handleSave() {
    if (!activeId) return
    const res = await fetch(`/api/warehouses/${activeId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, config: { racks } }),
    })
    if (res.ok) {
      setSavedRacks(racks)
      setSavedName(name)
    }
  }

  async function handleCreateNew() {
    const newName = `Warehouse ${warehouses.length + 1}`
    const res = await fetch('/api/warehouses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName }),
    })
    const created: Warehouse = await res.json()
    await loadWarehouses()
    await loadWarehouse(created.id)
  }

  function handleImport(config: WarehouseConfig, importedName: string) {
    setName(importedName)
    setRacks(config.racks.map(r => ({ ...r, id: r.id ?? uuid() })))
    setSelectedId(null)
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify({ name, racks }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${name.replace(/\s+/g, '-').toLowerCase()}.json`
    a.click()
  }

  const selectedRack = racks.find(r => r.id === selectedId) ?? null

  function updateRack(updated: RackConfig) {
    setRacks(prev => prev.map(r => r.id === updated.id ? updated : r))
  }

  function deleteRack() {
    setRacks(prev => prev.filter(r => r.id !== selectedId))
    setSelectedId(null)
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-100 dark:bg-slate-900">
      <TopBar
        warehouses={warehouses}
        activeId={activeId}
        name={name}
        dirty={dirty}
        onSwitchWarehouse={loadWarehouse}
        onNameChange={setName}
        onSave={handleSave}
        onImport={handleImport}
        onExport={handleExport}
        onCreateNew={handleCreateNew}
      />
      <div className="flex flex-1 min-h-0">
        <FloorPlanEditor
          racks={racks}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onChange={setRacks}
        />
        <PropertyPanel
          rack={selectedRack}
          onChange={updateRack}
          onDelete={deleteRack}
        />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: no errors

- [ ] **Step 3: Run dev server, open `/config`**

```bash
npm run dev
```

Open http://localhost:3000/config. Verify:
- Warehouse loaded from DB with racks visible on SVG canvas
- Click rack → selected (blue border), PropertyPanel shows properties
- Drag rack → updates position
- Edit label in panel → updates rack label
- Save button becomes active on any change
- Save → request to PUT /api/warehouses/[id] succeeds

- [ ] **Step 4: Commit**

```bash
git add app/config/page.tsx
git commit -m "feat: add /config warehouse editor page"
```

---

## Task 20: Navigation link between views

Add a link from main view to config and back.

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Add config link to top-right corner in `app/page.tsx`**

In `app/page.tsx`, inside the top-right controls `div`, add a link before `<ThemeToggle />`:

```tsx
import Link from 'next/link'
// ...
<div className="absolute top-4 right-4 z-10 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 flex items-center gap-3">
  <Link href="/config" className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
    Configure
  </Link>
  <ThemeToggle />
</div>
```

- [ ] **Step 2: Add back-link in `app/config/page.tsx`**

At the start of the TopBar (before the warehouse select), add inside `TopBar.tsx`:

After `<header ...>` opening tag, before the `<select>`:
```tsx
<a href="/" className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 mr-1">← View</a>
```

- [ ] **Step 3: Verify navigation works in browser**

Click "Configure" from main view → lands on /config. Click "← View" → returns to 3D view.

- [ ] **Step 4: Commit**

```bash
git add app/page.tsx components/config/TopBar.tsx
git commit -m "feat: add navigation links between 3D view and config editor"
```

---

## Task 21: Final type-check and test run

- [ ] **Step 1: Full type-check**

```bash
npx tsc --noEmit
```

Expected: no errors

- [ ] **Step 2: Run all tests**

```bash
npm test
```

Expected: all tests PASS

- [ ] **Step 3: Build**

```bash
npm run build
```

Expected: build succeeds with no errors

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "chore: final type-check and build verification"
```
