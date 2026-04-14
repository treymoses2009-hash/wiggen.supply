import { getStore } from '@netlify/blobs'
import type { Config } from '@netlify/functions'

export default async (req: Request) => {
  const store = getStore({ name: 'orders', consistency: 'strong' })

  // List all orders
  if (req.method === 'GET') {
    const { blobs } = await store.list()
    const orders: any[] = []
    for (const blob of blobs) {
      const order = await store.get(blob.key, { type: 'json' })
      if (order) orders.push(order)
    }
    orders.sort((a: any, b: any) => (b.created_at || '').localeCompare(a.created_at || ''))
    return Response.json(orders)
  }

  // Place a new order
  if (req.method === 'POST') {
    const body = await req.json()
    const { items } = body

    if (!items || !Array.isArray(items) || items.length === 0) {
      return Response.json({ error: 'Cart is empty' }, { status: 400 })
    }

    const id = crypto.randomUUID()
    const total = items.reduce((sum: number, i: any) => sum + (i.price || 0) * (i.qty || 1), 0)

    const order = {
      id,
      items: items.map((i: any) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        qty: i.qty,
        size: i.size,
      })),
      total,
      status: 'pending',
      tracking_number: null,
      carrier: null,
      created_at: new Date().toISOString(),
    }

    await store.setJSON(id, order)
    return Response.json(order, { status: 201 })
  }

  // Update tracking info (admin)
  if (req.method === 'PATCH') {
    const body = await req.json()
    const { orderId, tracking, carrier } = body

    if (!orderId) {
      return Response.json({ error: 'Order ID required' }, { status: 400 })
    }

    const order = await store.get(orderId, { type: 'json' }) as any
    if (!order) {
      return Response.json({ error: 'Order not found' }, { status: 404 })
    }

    order.tracking_number = tracking || order.tracking_number
    order.carrier = carrier || order.carrier
    order.status = 'shipped'

    await store.setJSON(orderId, order)
    return Response.json(order)
  }

  return new Response('Method not allowed', { status: 405 })
}

export const config: Config = {
  path: '/.netlify/functions/orders',
}
