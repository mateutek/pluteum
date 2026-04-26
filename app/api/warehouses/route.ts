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
