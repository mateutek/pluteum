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
