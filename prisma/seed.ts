import * as dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

import { PrismaLibSql } from '@prisma/adapter-libsql'
import { PrismaClient } from '@prisma/client'
import { randomUUID } from 'crypto'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set')
const adapter = new PrismaLibSql({ url })
const prisma = new PrismaClient({ adapter })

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
