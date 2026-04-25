# Warehouse Config Editor — Design Spec
**Date:** 2026-04-26
**Status:** Approved

## Overview

New `/config` route providing a 2D SVG floor plan editor for defining arbitrary warehouse rack layouts. Replaces the hardcoded grid system in `ShelfScene`. Config persists to Postgres via Next.js API routes. The existing 3D view consumes the saved config dynamically.

---

## Data Model

Single `warehouses` table in Postgres. Racks stored as JSONB to avoid schema migrations as rack properties evolve.

```sql
CREATE TABLE warehouses (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  config     jsonb NOT NULL DEFAULT '{"racks":[]}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

### RackConfig shape (inside `config.racks[]`)

```ts
interface RackConfig {
  id: string           // uuid, client-generated
  label: string        // display name
  x: number            // floor plan center X (metres)
  y: number            // floor plan center Y (metres)
  rotation: number     // radians
  width: number        // rack width along spots axis (metres)
  depth: number        // rack depth (metres)
  height: number       // rack height (metres)
  shelves: number      // number of shelf levels
  spotsPerShelf: number
}
```

---

## API Routes

All routes under `/api/warehouses`. Full config is saved as one PUT — no per-rack endpoints.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/warehouses` | List all warehouses (id + name only) |
| POST | `/api/warehouses` | Create warehouse |
| GET | `/api/warehouses/[id]` | Fetch full config |
| PUT | `/api/warehouses/[id]` | Save full config (name + racks array) |
| DELETE | `/api/warehouses/[id]` | Delete warehouse |

---

## `/config` Page

### Layout

```
┌──────────────────────────────────────────────────────────┐
│ TopBar: [Warehouse ▾] [Name input] [Save] [Import] [Export] │
├─────────────────────────────────────┬────────────────────┤
│                                     │  Property Panel    │
│   SVG Floor Plan Canvas             │  (when rack        │
│                                     │   selected)        │
│   [rack][rack]                      │  Label             │
│       [rack]                        │  Width / Depth     │
│                                     │  Height            │
│   [+ Add Rack]  [⊞ Snap: 0.5m]     │  Shelves           │
│                                     │  Spots / shelf     │
│                                     │  Rotation °        │
│                                     │  [Delete Rack]     │
└─────────────────────────────────────┴────────────────────┘
```

### SVG Canvas

- Each rack renders as `<rect>` centered at `(x, y)` with `transform="rotate(deg)"`, colored by label hash
- Label text rendered inside rect
- **Click** → select (blue border ring); click empty space → deselect
- **Drag rect** → update `x/y` (with optional 0.5m grid snap)
- **Rotation handle** — circle at top edge of selected rack; drag in arc → update `rotation`
- **Add Rack** button — drops new rack at canvas center with defaults: `shelves=3, spotsPerShelf=5, width=3.2, depth=0.65, height=2.0`
- **Canvas navigation** — scroll wheel to zoom, drag on empty space to pan

### Property Panel

- Inputs update rack state live (no separate Apply step)
- Rotation shown in degrees (converted to radians for storage)
- Delete Rack button removes from config; requires no confirmation (undo via not saving)

### Save Flow

Save button → `PUT /api/warehouses/[id]` with full `{ name, config: { racks } }`. Unsaved changes indicated by dirty state marker in TopBar.

---

## JSON Import / Export

**Export:** `JSON.stringify({ name, racks })` → `<a download>` trigger → `.json` file

**Import:** `<input type="file" accept=".json">` → `FileReader` → parse → validate shape (check required fields on each rack) → load into editor state. Not auto-saved — user must hit Save after import.

---

## 3D View Integration

### Current state
`ShelfScene` calls `buildMockItems()` which hardcodes `N_ROWS=3`, `RACKS_PER_SIDE=3`, `SHELVES=5`, `SPOTS=5` and a fixed grid layout.

### New state
1. New Jotai atom: `warehouseConfigAtom` holds `RackConfig[]`
2. On app load: fetch active warehouse from `GET /api/warehouses/[id]`, set `warehouseConfigAtom`
3. Active warehouse ID stored in `localStorage` key `shelf3d_active_warehouse`
4. `buildMockItems()` replaced by `buildItemsFromConfig(racks: RackConfig[]): ShelfItem[]` — pure function mapping each rack's position/rotation/dimensions to `ShelfItem[]` with correct world-space positions
5. `RackUnit` component accepts rack dimensions from config instead of module-level constants
6. Warehouse selector added to existing top-right controls area (small `<select>` or dropdown)

### Position mapping
Each `RackConfig` defines world-space position directly (`x/y` in metres map 1:1 to Three.js `x/z`; rotation maps to `rotation[1]`). No row/column grid math needed.

---

## Database Client

Use **Prisma** as the ORM. Add `prisma/schema.prisma` with a single `Warehouse` model mapping to the table above. `config` field typed as `Json`.

Two database targets:
- **Local dev:** SQLite (`DATABASE_URL="file:./dev.db"`). Prisma supports SQLite natively; `Json` fields stored as text.
- **Production:** Postgres (`DATABASE_URL="postgresql://..."`).

Prisma schema uses `provider = env("DB_PROVIDER")` pattern — or maintain two schema files (`schema.sqlite.prisma`, `schema.postgres.prisma`) and switch via a `package.json` script. Simpler: single schema, `datasource db { provider = "sqlite" }` for dev, swap to `"postgresql"` for prod via env-driven postinstall or documented manual step.

Run `prisma migrate dev` locally (SQLite), `prisma migrate deploy` in CI/prod (Postgres).

---

## ShelfItem Type Changes

Current `ShelfItem` has grid-specific fields `row` and `rack` (integers). With arbitrary placement these have no meaning. Replace with:

```ts
interface ShelfItem {
  id: string              // "{rackId}.{shelf}.{spot}"
  name: string            // "{rackLabel}.{shelf}.{spot}"
  rackId: string          // uuid matching RackConfig.id
  shelf: number
  spot: number
  category: string
  position: [number, number, number]
  ean?: string
  sku?: string
  isbn?: string
}
```

`buildItemsFromConfig` generates items with the new shape. FilterPanel and ItemInfoPanel display `name` unchanged — no UI breakage.

---

## Error Handling

- API errors → toast notification (reuse shadcn/ui toast if available, else simple fixed banner)
- Import validation failure → inline error message below file input
- No warehouse found → prompt to create one on both `/` and `/config`

---

## Out of Scope

- Multi-user / auth
- Undo/redo history in editor
- Per-shelf category assignments (can be added later)
- Floor plan background image upload
