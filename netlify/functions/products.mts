import { getStore } from '@netlify/blobs'
import type { Config } from '@netlify/functions'

const DEFAULT_PRODUCTS = [
  {
    id: '1',
    name: 'Nike Dunk Low Retro "Panda"',
    price: 145,
    size: 'US 10',
    image: 'https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=600&h=600&fit=crop&q=80',
    tag: 'Popular',
  },
  {
    id: '2',
    name: 'Jordan 4 Retro "Military Black"',
    price: 215,
    size: 'US 9.5',
    image: 'https://images.unsplash.com/photo-1597045566677-8cf032ed6634?w=600&h=600&fit=crop&q=80',
    tag: null,
  },
  {
    id: '3',
    name: 'New Balance 550 White Green',
    price: 132,
    size: 'US 11',
    image: 'https://images.unsplash.com/photo-1539185441755-769473a23570?w=600&h=600&fit=crop&q=80',
    tag: 'New',
  },
  {
    id: '4',
    name: 'Yeezy Slide "Onyx"',
    price: 88,
    size: 'US 10',
    image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&h=600&fit=crop&q=80',
    tag: null,
  },
  {
    id: '5',
    name: 'Nike Air Force 1 Low Triple White',
    price: 110,
    size: 'US 12',
    image: 'https://images.unsplash.com/photo-1584735175315-9d5df23860e6?w=600&h=600&fit=crop&q=80',
    tag: null,
  },
  {
    id: '6',
    name: 'Adidas Samba OG "Cloud White"',
    price: 118,
    size: 'US 9',
    image: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600&h=600&fit=crop&q=80',
    tag: 'Hot',
  },
]

export default async (req: Request) => {
  const store = getStore('products')

  if (req.method === 'GET') {
    const existing = await store.get('catalog', { type: 'json' }) as any[] | null
    if (existing && existing.length > 0) {
      return Response.json(existing)
    }

    // Seed default products on first request
    await store.setJSON('catalog', DEFAULT_PRODUCTS)
    return Response.json(DEFAULT_PRODUCTS)
  }

  return new Response('Method not allowed', { status: 405 })
}

export const config: Config = {
  path: '/.netlify/functions/products',
}
